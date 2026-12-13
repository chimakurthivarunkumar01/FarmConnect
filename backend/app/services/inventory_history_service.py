"""
Inventory history service for tracking and auditing stock changes.
"""
import csv
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Optional
from sqlalchemy import func, and_, desc
from sqlalchemy.orm import Session

from app.models.inventory_history import InventoryHistory, InventoryAction
from app.models.product import Product
from app.models.order import Order
from app.models.user import User

logger = logging.getLogger(__name__)


class InventoryHistoryService:
    """Service for recording and querying inventory history for audit trails."""

    def __init__(self, db: Session):
        """
        Initialize with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db

    def record_stock_change(
        self,
        product_id: int,
        action: str,
        quantity_before: int,
        quantity_after: int,
        recorded_by_id: int,
        order_id: int = None,
        notes: str = None,
    ) -> InventoryHistory:
        """
        Create and save InventoryHistory record for stock changes.
        
        Args:
            product_id: ID of the product whose stock changed
            action: Type of action - "order_placed", "restock", "adjustment", "manual_update"
            quantity_before: Stock quantity before the change
            quantity_after: Stock quantity after the change
            recorded_by_id: ID of the user who recorded the change
            order_id: Optional ID of the order that triggered this change
            notes: Optional additional notes about the change
            
        Returns:
            Created InventoryHistory record
            
        Raises:
            ValueError: If action is not a valid action type
            RuntimeError: If database operation fails
        """
        try:
            # Validate action is a valid enum value
            valid_actions = [action.value for action in InventoryAction]
            if action not in valid_actions:
                raise ValueError(f"Invalid action '{action}'. Must be one of: {', '.join(valid_actions)}")

            # Calculate quantity changed (signed integer)
            quantity_changed = quantity_after - quantity_before

            # Verify product exists
            product = self.db.query(Product).filter(Product.id == product_id).first()
            if not product:
                raise ValueError(f"Product with ID {product_id} not found")

            # Verify user exists if recorded_by_id is provided
            if recorded_by_id:
                user = self.db.query(User).filter(User.id == recorded_by_id).first()
                if not user:
                    raise ValueError(f"User with ID {recorded_by_id} not found")

            # Create inventory history record
            history_record = InventoryHistory(
                product_id=product_id,
                action=InventoryAction(action),
                quantity_before=quantity_before,
                quantity_after=quantity_after,
                quantity_changed=quantity_changed,
                order_id=order_id,
                notes=notes,
                recorded_by_id=recorded_by_id,
                recorded_at=datetime.utcnow(),
            )

            # Save to database
            self.db.add(history_record)
            self.db.commit()
            self.db.refresh(history_record)

            logger.info(
                f"Inventory history recorded: Product {product_id}, Action {action}, "
                f"Change {quantity_changed}, User {recorded_by_id}"
            )

            return history_record

        except Exception as e:
            self.db.rollback()
            logger.error(f"Error recording inventory history: {str(e)}")
            raise RuntimeError(f"Failed to record inventory history: {str(e)}")

    def get_product_history(
        self,
        product_id: int,
        start_date: datetime = None,
        end_date: datetime = None,
        limit: int = 100,
    ) -> List[InventoryHistory]:
        """
        Get history for specific product within optional date range.
        
        Args:
            product_id: ID of the product
            start_date: Optional start date for filtering
            end_date: Optional end date for filtering
            limit: Maximum number of records to return (default 100)
            
        Returns:
            List of InventoryHistory records ordered by recorded_at DESC (newest first)
            
        Raises:
            ValueError: If product not found
        """
        try:
            # Verify product exists
            product = self.db.query(Product).filter(Product.id == product_id).first()
            if not product:
                raise ValueError(f"Product with ID {product_id} not found")

            # Build query
            query = self.db.query(InventoryHistory).filter(
                InventoryHistory.product_id == product_id
            )

            # Apply date filters if provided
            if start_date:
                query = query.filter(InventoryHistory.recorded_at >= start_date)
            if end_date:
                query = query.filter(InventoryHistory.recorded_at <= end_date)

            # Order by recorded_at DESC (newest first) and apply limit
            history = query.order_by(desc(InventoryHistory.recorded_at)).limit(limit).all()

            logger.info(f"Retrieved {len(history)} history records for product {product_id}")
            return history

        except Exception as e:
            logger.error(f"Error retrieving product history: {str(e)}")
            raise

    def get_action_summary(
        self,
        product_id: int,
        start_date: datetime = None,
        end_date: datetime = None,
    ) -> Dict:
        """
        Aggregate inventory history by action type for specified product and date range.
        
        Args:
            product_id: ID of the product
            start_date: Optional start date for filtering
            end_date: Optional end date for filtering
            
        Returns:
            Dictionary with:
            {
                "product_id": int,
                "total_orders": int,
                "total_restocks": int,
                "total_adjustments": int,
                "total_manual": int,
                "net_change": int,
                "period": str,
                "start_date": str or None,
                "end_date": str or None
            }
            
        Raises:
            ValueError: If product not found
        """
        try:
            # Verify product exists
            product = self.db.query(Product).filter(Product.id == product_id).first()
            if not product:
                raise ValueError(f"Product with ID {product_id} not found")

            # Build query
            query = self.db.query(InventoryHistory).filter(
                InventoryHistory.product_id == product_id
            )

            # Apply date filters
            if start_date:
                query = query.filter(InventoryHistory.recorded_at >= start_date)
            if end_date:
                query = query.filter(InventoryHistory.recorded_at <= end_date)

            # Get all records for this product in the period
            records = query.all()

            # Count by action type
            action_counts = {
                "total_orders": 0,
                "total_restocks": 0,
                "total_adjustments": 0,
                "total_manual": 0,
            }

            net_change = 0
            for record in records:
                if record.action == InventoryAction.ORDER_PLACED:
                    action_counts["total_orders"] += 1
                elif record.action == InventoryAction.RESTOCK:
                    action_counts["total_restocks"] += 1
                elif record.action == InventoryAction.ADJUSTMENT:
                    action_counts["total_adjustments"] += 1
                elif record.action == InventoryAction.MANUAL_UPDATE:
                    action_counts["total_manual"] += 1

                net_change += record.quantity_changed

            # Format period string
            period_str = "all_time"
            if start_date and end_date:
                period_str = f"{start_date.date()} to {end_date.date()}"
            elif start_date:
                period_str = f"from {start_date.date()}"
            elif end_date:
                period_str = f"until {end_date.date()}"

            summary = {
                "product_id": product_id,
                "total_orders": action_counts["total_orders"],
                "total_restocks": action_counts["total_restocks"],
                "total_adjustments": action_counts["total_adjustments"],
                "total_manual": action_counts["total_manual"],
                "net_change": net_change,
                "period": period_str,
                "start_date": start_date.isoformat() if start_date else None,
                "end_date": end_date.isoformat() if end_date else None,
            }

            logger.info(f"Retrieved action summary for product {product_id}")
            return summary

        except Exception as e:
            logger.error(f"Error retrieving action summary: {str(e)}")
            raise

    def get_low_stock_history(self, days: int = 7) -> List[Dict]:
        """
        Get products that went low on stock in the last N days.
        
        Args:
            days: Number of days to look back (default 7)
            
        Returns:
            List of dictionaries with:
            [
                {
                    "product_id": int,
                    "product_name": str,
                    "min_date": datetime,
                    "quantity_at_time": int,
                    "action_count": int
                }
            ]
        """
        try:
            cutoff_date = datetime.utcnow() - timedelta(days=days)

            # Query for products that had low stock events in the period
            # Group by product_id to find minimum quantities recorded
            low_stock_records = (
                self.db.query(
                    InventoryHistory.product_id,
                    Product.name,
                    func.min(InventoryHistory.recorded_at).label("min_date"),
                    func.min(InventoryHistory.quantity_after).label("min_quantity"),
                    func.count(InventoryHistory.id).label("action_count"),
                )
                .join(Product, InventoryHistory.product_id == Product.id)
                .filter(InventoryHistory.recorded_at >= cutoff_date)
                .group_by(InventoryHistory.product_id, Product.name)
                .having(func.min(InventoryHistory.quantity_after) < 10)  # Low stock threshold
                .all()
            )

            # Format results
            results = [
                {
                    "product_id": record[0],
                    "product_name": record[1],
                    "min_date": record[2],
                    "quantity_at_time": int(record[3]),
                    "action_count": record[4],
                }
                for record in low_stock_records
            ]

            logger.info(f"Retrieved {len(results)} products with low stock history in last {days} days")
            return results

        except Exception as e:
            logger.error(f"Error retrieving low stock history: {str(e)}")
            raise

    def get_user_actions(
        self,
        user_id: int,
        start_date: datetime = None,
        end_date: datetime = None,
        limit: int = 100,
    ) -> List[InventoryHistory]:
        """
        Get all inventory changes recorded by specific user.
        
        Args:
            user_id: ID of the user
            start_date: Optional start date for filtering
            end_date: Optional end date for filtering
            limit: Maximum number of records to return (default 100)
            
        Returns:
            List of InventoryHistory records ordered by recorded_at DESC
            
        Raises:
            ValueError: If user not found
        """
        try:
            # Verify user exists
            user = self.db.query(User).filter(User.id == user_id).first()
            if not user:
                raise ValueError(f"User with ID {user_id} not found")

            # Build query
            query = self.db.query(InventoryHistory).filter(
                InventoryHistory.recorded_by_id == user_id
            )

            # Apply date filters if provided
            if start_date:
                query = query.filter(InventoryHistory.recorded_at >= start_date)
            if end_date:
                query = query.filter(InventoryHistory.recorded_at <= end_date)

            # Order by recorded_at DESC (newest first) and apply limit
            actions = query.order_by(desc(InventoryHistory.recorded_at)).limit(limit).all()

            logger.info(f"Retrieved {len(actions)} actions recorded by user {user_id}")
            return actions

        except Exception as e:
            logger.error(f"Error retrieving user actions: {str(e)}")
            raise

    def validate_history_integrity(self, product_id: int) -> Dict:
        """
        Verify inventory history is consistent with current stock.
        
        Calculates cumulative changes from history and compares with current_stock_quantity.
        
        Args:
            product_id: ID of the product to validate
            
        Returns:
            Dictionary with:
            {
                "valid": bool,
                "calculated_stock": int,
                "actual_stock": int,
                "discrepancy": int,
                "product_id": int,
                "product_name": str,
                "total_records": int
            }
            
        Raises:
            ValueError: If product not found
        """
        try:
            # Get product
            product = self.db.query(Product).filter(Product.id == product_id).first()
            if not product:
                raise ValueError(f"Product with ID {product_id} not found")

            # Get initial stock (from first record or assume 0 if no records exist)
            first_record = (
                self.db.query(InventoryHistory)
                .filter(InventoryHistory.product_id == product_id)
                .order_by(InventoryHistory.recorded_at)
                .first()
            )

            if first_record:
                calculated_stock = first_record.quantity_before
            else:
                calculated_stock = 0

            # Get all history records and calculate cumulative stock
            history_records = (
                self.db.query(InventoryHistory)
                .filter(InventoryHistory.product_id == product_id)
                .order_by(InventoryHistory.recorded_at)
                .all()
            )

            for record in history_records:
                calculated_stock += record.quantity_changed

            # Compare with actual stock
            actual_stock = product.available_quantity
            discrepancy = actual_stock - calculated_stock

            is_valid = discrepancy == 0

            result = {
                "valid": is_valid,
                "calculated_stock": calculated_stock,
                "actual_stock": actual_stock,
                "discrepancy": discrepancy,
                "product_id": product_id,
                "product_name": product.name,
                "total_records": len(history_records),
            }

            if is_valid:
                logger.info(f"Inventory history for product {product_id} is valid")
            else:
                logger.warning(
                    f"Inventory history discrepancy for product {product_id}: "
                    f"calculated={calculated_stock}, actual={actual_stock}, discrepancy={discrepancy}"
                )

            return result

        except Exception as e:
            logger.error(f"Error validating inventory history: {str(e)}")
            raise

    def export_history_csv(self, product_id: int, filepath: str) -> bool:
        """
        Export product inventory history to CSV file.
        
        Args:
            product_id: ID of the product to export
            filepath: Full path where CSV file should be saved
            
        Returns:
            True if export was successful
            
        Raises:
            ValueError: If product not found
            IOError: If file cannot be written
        """
        try:
            # Verify product exists
            product = self.db.query(Product).filter(Product.id == product_id).first()
            if not product:
                raise ValueError(f"Product with ID {product_id} not found")

            # Get all history records for the product
            history = (
                self.db.query(InventoryHistory)
                .filter(InventoryHistory.product_id == product_id)
                .order_by(InventoryHistory.recorded_at)
                .all()
            )

            # Write to CSV
            try:
                with open(filepath, "w", newline="", encoding="utf-8") as csvfile:
                    fieldnames = [
                        "Date",
                        "Action",
                        "Quantity Before",
                        "Quantity After",
                        "Change",
                        "User",
                        "Order ID",
                        "Notes",
                    ]
                    writer = csv.DictWriter(csvfile, fieldnames=fieldnames)

                    # Write header
                    writer.writeheader()

                    # Write data rows
                    for record in history:
                        # Get user name if recorded_by_id exists
                        user_name = "System"
                        if record.recorded_by_id:
                            user = self.db.query(User).filter(User.id == record.recorded_by_id).first()
                            if user:
                                user_name = user.full_name or "Unknown"

                        writer.writerow(
                            {
                                "Date": record.recorded_at.isoformat() if record.recorded_at else "",
                                "Action": record.action.value if record.action else "",
                                "Quantity Before": record.quantity_before,
                                "Quantity After": record.quantity_after,
                                "Change": record.quantity_changed,
                                "User": user_name,
                                "Order ID": record.order_id or "",
                                "Notes": record.notes or "",
                            }
                        )

                logger.info(f"Exported {len(history)} records to {filepath}")
                return True

            except IOError as e:
                logger.error(f"Error writing CSV file: {str(e)}")
                raise IOError(f"Failed to write CSV file at {filepath}: {str(e)}")

        except Exception as e:
            logger.error(f"Error exporting history to CSV: {str(e)}")
            raise
