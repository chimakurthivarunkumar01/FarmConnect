"""
Inventory management service with stock tracking and atomic transactions.
"""
import logging
from typing import Dict, List, Optional
from sqlalchemy.orm import Session
from sqlalchemy import and_
from datetime import datetime

from app.models.product import Product
from app.models.inventory_history import InventoryHistory, InventoryAction
from fastapi import HTTPException, status

logger = logging.getLogger(__name__)


class InventoryService:
    """Service for managing product inventory with atomic transactions."""
    
    def __init__(self, db: Session):
        """Initialize with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db
    
    def get_stock_level(self, product_id: int) -> Dict:
        """Get current stock quantity for product.
        
        Args:
            product_id: Product ID to check stock for
            
        Returns:
            Dictionary containing:
            - product_id: int
            - current_stock: int
            - min_level: int
            - is_low: bool (True if current_stock < min_level)
            - warning_message: str
            
        Raises:
            HTTPException: If product not found
        """
        product = self._get_product_or_raise(product_id)
        
        is_low = product.stock_quantity < product.min_stock_level
        warning_message = ""
        
        if is_low:
            shortage = product.min_stock_level - product.stock_quantity
            warning_message = f"Low stock alert: {shortage} units below minimum level"
        
        logger.info(f"Stock check for product {product_id}: {product.stock_quantity} units")
        
        return {
            "product_id": product_id,
            "current_stock": product.stock_quantity,
            "min_level": product.min_stock_level,
            "is_low": is_low,
            "warning_message": warning_message
        }
    
    def update_stock(
        self,
        product_id: int,
        quantity_change: int,
        action: str,
        recorded_by_id: int,
        order_id: Optional[int] = None,
        notes: Optional[str] = None
    ) -> Dict:
        """Update stock with atomic transaction.
        
        Args:
            product_id: Product ID to update
            quantity_change: Change in quantity (positive for restock, negative for deduction)
            action: Type of action - "order_placed", "restock", "adjustment", "manual_update"
            recorded_by_id: User ID recording the change
            order_id: Associated order ID (optional)
            notes: Additional notes about the change (optional)
            
        Returns:
            Dictionary containing:
            - success: bool
            - new_quantity: int
            - history_id: int
            - error: str (if applicable)
            
        Raises:
            HTTPException: If operation is invalid
        """
        product = self._get_product_or_raise(product_id)
        
        # Validate action type
        valid_actions = ["order_placed", "restock", "adjustment", "manual_update"]
        if action not in valid_actions:
            error_msg = f"Invalid action: {action}. Must be one of {valid_actions}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=error_msg
            )
        
        # Store quantity before change
        quantity_before = product.stock_quantity
        quantity_after = quantity_before + quantity_change
        
        # Prevent negative stock
        if quantity_after < 0:
            error_msg = f"Insufficient stock. Current: {quantity_before}, Requested reduction: {-quantity_change}"
            logger.warning(error_msg)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=error_msg
            )
        
        try:
            # Update product stock
            product.stock_quantity = quantity_after
            product.updated_at = datetime.utcnow()
            
            # Create inventory history record
            history = InventoryHistory(
                product_id=product_id,
                action=InventoryAction(action),
                quantity_before=quantity_before,
                quantity_after=quantity_after,
                quantity_changed=quantity_change,
                order_id=order_id,
                notes=notes,
                recorded_by_id=recorded_by_id,
                recorded_at=datetime.utcnow()
            )
            
            self.db.add(history)
            self.db.commit()
            self.db.refresh(history)
            
            logger.info(
                f"Stock updated for product {product_id}: {quantity_before} -> {quantity_after} "
                f"(change: {quantity_change}, action: {action})"
            )
            
            return {
                "success": True,
                "new_quantity": quantity_after,
                "history_id": history.id,
                "error": None
            }
            
        except Exception as e:
            self.db.rollback()
            error_msg = f"Stock update failed: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def check_stock_available(self, product_id: int, quantity_needed: int) -> Dict:
        """Check if enough stock exists.
        
        Args:
            product_id: Product ID to check
            quantity_needed: Quantity required
            
        Returns:
            Dictionary containing:
            - available: bool (True if enough stock exists)
            - current_stock: int
            - requested: int
            - shortage: int (0 if available, otherwise units short)
            
        Raises:
            HTTPException: If product not found
        """
        product = self._get_product_or_raise(product_id)
        
        available = product.stock_quantity >= quantity_needed
        shortage = max(0, quantity_needed - product.stock_quantity)
        
        logger.info(
            f"Stock availability check for product {product_id}: "
            f"requested={quantity_needed}, available={product.stock_quantity}, "
            f"sufficient={available}"
        )
        
        return {
            "available": available,
            "current_stock": product.stock_quantity,
            "requested": quantity_needed,
            "shortage": shortage
        }
    
    def deduct_stock_for_order(
        self,
        product_id: int,
        quantity: int,
        order_id: int,
        user_id: int
    ) -> Dict:
        """Deduct stock for order placement (atomic operation).
        
        Args:
            product_id: Product ID to deduct from
            quantity: Quantity to deduct
            order_id: Associated order ID
            user_id: User ID making the deduction
            
        Returns:
            Same as update_stock
            
        Raises:
            HTTPException: If operation is invalid or insufficient stock
        """
        # Check availability first
        availability = self.check_stock_available(product_id, quantity)
        if not availability["available"]:
            error_msg = (
                f"Insufficient stock for order. "
                f"Required: {quantity}, Available: {availability['current_stock']}, "
                f"Shortage: {availability['shortage']}"
            )
            logger.warning(error_msg)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=error_msg
            )
        
        # Deduct stock with order context
        return self.update_stock(
            product_id=product_id,
            quantity_change=-quantity,
            action="order_placed",
            recorded_by_id=user_id,
            order_id=order_id,
            notes=f"Order placement - Quantity: {quantity}"
        )
    
    def restock_product(
        self,
        product_id: int,
        quantity: int,
        user_id: int,
        notes: Optional[str] = None
    ) -> Dict:
        """Add stock for restocking.
        
        Args:
            product_id: Product ID to restock
            quantity: Quantity to add
            user_id: User ID performing restock
            notes: Additional notes (optional)
            
        Returns:
            Same as update_stock
            
        Raises:
            HTTPException: If product not found or quantity is invalid
        """
        if quantity <= 0:
            error_msg = "Restock quantity must be positive"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=error_msg
            )
        
        return self.update_stock(
            product_id=product_id,
            quantity_change=quantity,
            action="restock",
            recorded_by_id=user_id,
            notes=notes or f"Restock - Added {quantity} units"
        )
    
    def get_low_stock_products(self, threshold_percent: float = 0.2) -> List[Dict]:
        """Get all products with low stock.
        
        Low stock is defined as:
        - Current stock < min_level OR
        - Current stock < (initial_stock * threshold_percent)
        
        Args:
            threshold_percent: Percentage threshold (default 0.2 = 20%)
            
        Returns:
            List of dictionaries containing:
            - product_id: int
            - name: str
            - current_stock: int
            - min_level: int
            - initial_stock: int
        """
        try:
            # Query products with low stock
            products = self.db.query(Product).filter(
                and_(
                    Product.is_active == True,
                    Product.stock_quantity < Product.min_stock_level
                )
            ).all()
            
            low_stock_list = []
            for product in products:
                low_stock_list.append({
                    "product_id": product.id,
                    "name": product.name,
                    "current_stock": product.stock_quantity,
                    "min_level": product.min_stock_level,
                    "initial_stock": product.initial_stock or 0
                })
            
            logger.info(f"Found {len(low_stock_list)} products with low stock")
            return low_stock_list
            
        except Exception as e:
            error_msg = f"Failed to fetch low stock products: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_inventory_history(self, product_id: int, limit: int = 100) -> List[Dict]:
        """Get recent stock changes for product.
        
        Args:
            product_id: Product ID to get history for
            limit: Maximum number of records to return (default 100)
            
        Returns:
            List of inventory history records (most recent first)
            
        Raises:
            HTTPException: If product not found
        """
        self._get_product_or_raise(product_id)
        
        try:
            history_records = self.db.query(InventoryHistory).filter(
                InventoryHistory.product_id == product_id
            ).order_by(
                InventoryHistory.recorded_at.desc()
            ).limit(limit).all()
            
            logger.info(f"Retrieved {len(history_records)} inventory history records for product {product_id}")
            
            return history_records
            
        except Exception as e:
            error_msg = f"Failed to fetch inventory history: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    # Private helper methods
    
    def _get_product_or_raise(self, product_id: int) -> Product:
        """Get product by ID or raise HTTPException.
        
        Args:
            product_id: Product ID to retrieve
            
        Returns:
            Product object
            
        Raises:
            HTTPException: If product not found
        """
        product = self.db.query(Product).filter(Product.id == product_id).first()
        
        if not product:
            error_msg = f"Product with ID {product_id} not found"
            logger.warning(error_msg)
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=error_msg
            )
        
        return product
