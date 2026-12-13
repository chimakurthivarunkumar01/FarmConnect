"""
Orders API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import text
from datetime import datetime
from typing import Optional, List
import logging
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderResponse, OrderItemCreate, OrderItemResponse
from app.services.inventory_service import InventoryService
from pydantic import BaseModel

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/orders", tags=["orders"])


# Schema for order status update
class OrderStatusUpdate(BaseModel):
    """Update order status schema."""
    status: str


# Schema for farmer summary stats
class OrderSummaryResponse(BaseModel):
    """Order summary stats for farmer."""
    total_orders: int
    completed: int
    pending: int
    cancelled: int


# ============================================================================
# SPECIFIC ROUTES (must come before generic {order_id} routes)
# ============================================================================

@router.get("/seller/{farmer_id}/summary", response_model=OrderSummaryResponse)
def get_farmer_order_summary(
    farmer_id: int,
    db: Session = Depends(get_db)
):
    """
    GET /api/orders/seller/{farmer_id}/summary
    Get order summary for farmer (public stats - no auth required).
    
    Returns:
    {
        "total_orders": int,
        "completed": int,
        "pending": int,
        "cancelled": int
    }
    """
    # Verify the farmer exists
    farmer = db.query(User).filter(User.id == farmer_id, User.role.in_([UserRole.FARMER, UserRole.MANUFACTURER])).first()
    if not farmer:
        raise HTTPException(status_code=404, detail="Farmer not found")
    
    # Get all orders for this farmer
    orders = db.query(Order).filter(Order.seller_id == farmer_id).all()
    
    total_orders = len(orders)
    completed = sum(1 for o in orders if o.status == OrderStatus.DELIVERED)
    pending = sum(1 for o in orders if o.status in [OrderStatus.PENDING, OrderStatus.CONFIRMED, OrderStatus.PROCESSING, OrderStatus.SHIPPED])
    cancelled = sum(1 for o in orders if o.status == OrderStatus.CANCELLED)
    
    return OrderSummaryResponse(
        total_orders=total_orders,
        completed=completed,
        pending=pending,
        cancelled=cancelled
    )


@router.get("/buyer/my-purchases", response_model=dict)
def get_my_purchases(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    GET /api/orders/buyer/my-purchases
    Get current buyer's orders (purchases).
    
    Query Parameters:
    - skip: pagination offset (default 0)
    - limit: items per page (default 20, max 100)
    - status: filter by status (pending, confirmed, shipped, delivered, cancelled)
    
    Returns:
    {
        "total": int,
        "items": List[OrderResponse]
    }
    
    Requires: Buyer/Retailer role
    """
    # Only retailers/buyers can access this endpoint
    if current_user.role != UserRole.RETAILER:
        raise HTTPException(status_code=403, detail="Only retailers can access this endpoint")
    
    # Build query: orders where buyer_id matches current user
    query = db.query(Order).filter(Order.buyer_id == current_user.id)
    
    # Apply status filter if provided
    if status:
        try:
            order_status = OrderStatus(status.lower())
            query = query.filter(Order.status == order_status)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status. Must be one of: {', '.join([s.value for s in OrderStatus])}"
            )
    
    # Get total count before pagination
    total = query.count()
    
    # Apply pagination
    orders = query.offset(skip).limit(limit).all()
    
    return {
        "total": total,
        "items": orders
    }


# ============================================================================
# GENERIC ROUTES (paths with {order_id} etc)
# ============================================================================

@router.get("", response_model=dict)
def list_farmer_orders(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    status: Optional[str] = Query(None),
    start_date: Optional[datetime] = Query(None),
    end_date: Optional[datetime] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    GET /api/orders
    List farmer's orders (orders for their products).
    
    Query Parameters:
    - skip: pagination offset (default 0)
    - limit: items per page (default 20, max 100)
    - status: filter by status (pending, confirmed, shipped, delivered, cancelled)
    - start_date: filter orders after this date
    - end_date: filter orders before this date
    
    Returns:
    {
        "total": int,
        "items": List[OrderResponse]
    }
    
    Requires: Farmer role
    """
    # Only farmers can access this endpoint
    if current_user.role not in [UserRole.FARMER, UserRole.MANUFACTURER]:
        raise HTTPException(status_code=403, detail="Only farmers can access this endpoint")
    
    # Build base query: orders where seller_id matches current farmer
    query = db.query(Order).filter(Order.seller_id == current_user.id)
    
    # Apply status filter if provided
    if status:
        try:
            order_status = OrderStatus(status.lower())
            query = query.filter(Order.status == order_status)
        except ValueError:
            raise HTTPException(
                status_code=400,
                detail=f"Invalid status. Must be one of: {', '.join([s.value for s in OrderStatus])}"
            )
    
    # Apply date range filters
    if start_date:
        query = query.filter(Order.created_at >= start_date)
    if end_date:
        query = query.filter(Order.created_at <= end_date)
    
    # Get total count before pagination
    total = query.count()
    
    # Apply pagination
    orders = query.offset(skip).limit(limit).all()
    
    return {
        "total": total,
        "items": orders
    }


@router.post("", response_model=OrderResponse)
def create_order(
    order: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    POST /api/orders
    Create order with automatic inventory deduction.
    
    Flow:
    1. Validate stock availability for each item
    2. Create Order record (atomic transaction)
    3. Create OrderItem records for each item
    4. Deduct stock from product using InventoryService
    5. Create InventoryHistory record
    
    Request Body:
    {
        "seller_id": int (farmer ID),
        "items": [
            {
                "product_id": int,
                "quantity": float (must be > 0),
                "unit_price": float (must be > 0)
            }
        ],
        "delivery_address_id": int,
        "notes": str (optional)
    }
    
    Returns: OrderResponse with created order and items
    
    Raises:
    - 403: If user is not a retailer
    - 404: If seller, product, or delivery address not found
    - 400: If stock unavailable, item validation fails, etc.
    """
    # Only retailers can create orders
    if current_user.role != UserRole.RETAILER:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only retailers can create orders"
        )
    
    # Verify seller exists
    seller = db.query(User).filter(
        User.id == order.seller_id,
        User.role.in_([UserRole.FARMER, UserRole.MANUFACTURER])
    ).first()
    if not seller:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Seller (farmer) not found"
        )
    
    # Validate items list is not empty
    if not order.items or len(order.items) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Order must contain at least one item"
        )
    
    # Initialize inventory service
    inventory_service = InventoryService(db)
    
    # STEP 1: Validate stock availability for ALL items BEFORE creating order
    # This ensures atomicity - if ANY item is unavailable, we reject the entire order
    stock_validation_results = []
    for item in order.items:
        # Get product
        product = db.query(Product).filter(Product.id == item.product_id).first()
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Product with ID {item.product_id} not found"
            )
        
        # Check stock availability
        availability = inventory_service.check_stock_available(
            product_id=item.product_id,
            quantity_needed=int(item.quantity)
        )
        
        # If not available, reject immediately
        if not availability["available"]:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=(
                    f"Insufficient stock for product '{product.name}' (ID: {product.id}). "
                    f"Requested: {int(item.quantity)} units, Available: {availability['current_stock']} units, "
                    f"Shortage: {availability['shortage']} units"
                )
            )
        
        stock_validation_results.append({
            "product_id": item.product_id,
            "product_name": product.name,
            "requested_quantity": int(item.quantity),
            "available_stock": availability["current_stock"]
        })
        
        logger.info(
            f"Stock validation passed for product {item.product_id}: "
            f"requested={int(item.quantity)}, available={availability['current_stock']}"
        )
    
    # STEP 2: Begin atomic transaction for order creation and inventory deduction
    try:
        # Calculate total amount
        total_amount = sum(item.quantity * item.unit_price for item in order.items)
        
        # Generate order number
        order_count = db.query(Order).count()
        order_number = f"ORD-{datetime.utcnow().strftime('%Y%m%d')}-{order_count + 1:06d}"
        
        # Create Order record
        db_order = Order(
            order_number=order_number,
            seller_id=order.seller_id,
            buyer_id=current_user.id,
            status=OrderStatus.PENDING,
            total_amount=total_amount,
            delivery_address_id=order.delivery_address_id,
            notes=order.notes,
            created_at=datetime.utcnow(),
            updated_at=datetime.utcnow()
        )
        
        db.add(db_order)
        db.flush()  # Flush to get the order ID without committing
        
        logger.info(f"Created order {db_order.order_number} (ID: {db_order.id})")
        
        # STEP 3: Create OrderItem records for each item
        for item in order.items:
            order_item = OrderItem(
                order_id=db_order.id,
                product_id=item.product_id,
                quantity=item.quantity,
                unit_price=item.unit_price,
                total_price=item.quantity * item.unit_price
            )
            db.add(order_item)
            logger.info(
                f"Created order item for product {item.product_id}: "
                f"quantity={item.quantity}, unit_price={item.unit_price}"
            )
        
        db.flush()  # Flush order items
        
        # STEP 4: Deduct stock for each item using InventoryService
        # This creates InventoryHistory records automatically
        for item in order.items:
            deduction_result = inventory_service.deduct_stock_for_order(
                product_id=item.product_id,
                quantity=int(item.quantity),
                order_id=db_order.id,
                user_id=current_user.id
            )
            
            if not deduction_result.get("success"):
                # This should not happen as we checked availability above
                # But handle it just in case
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail=f"Stock deduction failed for product {item.product_id}: {deduction_result.get('error')}"
                )
            
            logger.info(
                f"Stock deducted for product {item.product_id}: "
                f"quantity={int(item.quantity)}, new_stock={deduction_result['new_quantity']}, "
                f"history_id={deduction_result['history_id']}"
            )
        
        # STEP 5: Commit the entire transaction (all or nothing)
        db.commit()
        db.refresh(db_order)
        
        logger.info(
            f"Order {db_order.order_number} (ID: {db_order.id}) successfully created with "
            f"{len(order.items)} items and inventory deducted"
        )
        
        return db_order
        
    except HTTPException:
        # Re-raise HTTPException as-is
        db.rollback()
        raise
    except Exception as e:
        # Catch any other exception and rollback
        db.rollback()
        error_msg = f"Order creation failed: {str(e)}"
        logger.error(error_msg, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=error_msg
        )


@router.get("/{order_id}", response_model=OrderResponse)
def get_order_details(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    GET /api/orders/{order_id}
    Get order details.
    
    Requires: Farmer who sells in this order OR buyer of this order
    
    Returns: OrderResponse with full details
    """
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Check authorization: farmer who sells OR buyer
    if order.seller_id != current_user.id and order.buyer_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to view this order")
    
    return order


@router.get("/{order_id}/items", response_model=List[OrderItemResponse])
def get_order_items(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    GET /api/orders/{order_id}/items
    Get items in an order.
    
    Requires: Farmer who sells in this order OR buyer of this order
    
    Returns: List[OrderItemResponse] with item details
    """
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Check authorization
    if order.seller_id != current_user.id and order.buyer_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized to view this order")
    
    items = db.query(OrderItem).filter(OrderItem.order_id == order_id).all()
    return items


@router.put("/{order_id}/status", response_model=OrderResponse)
def update_order_status(
    order_id: int,
    status_update: OrderStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    PUT /api/orders/{order_id}/status
    Update order status.
    
    Body: {"status": "pending|confirmed|shipped|delivered|cancelled"}
    
    Requires: Farmer who sells in this order (authorization check)
    
    Valid statuses: pending, confirmed, shipped, delivered, cancelled
    
    Returns: Updated OrderResponse
    """
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    # Only the seller (farmer) can update order status
    if order.seller_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Only the seller can update order status")
    
    # Validate the new status
    try:
        new_status = OrderStatus(status_update.status.lower())
    except ValueError:
        valid_statuses = [s.value for s in OrderStatus]
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status. Must be one of: {', '.join(valid_statuses)}"
        )
    
    # Update the order status
    order.status = new_status
    order.updated_at = datetime.utcnow()
    
    db.add(order)
    db.commit()
    db.refresh(order)
    
    return order


@router.post("/{order_id}/cancel")
def cancel_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Cancel order."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.buyer_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    if order.status not in [OrderStatus.PENDING, OrderStatus.ACCEPTED]:
        raise HTTPException(status_code=400, detail="Cannot cancel this order")
    
    order.status = OrderStatus.CANCELLED
    db.add(order)
    db.commit()
    return {"message": "Order cancelled"}

