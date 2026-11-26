"""
Orders API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.schemas.order import OrderCreate, OrderResponse, OrderItemCreate

router = APIRouter(prefix="/api/orders", tags=["orders"])

@router.get("", response_model=list[OrderResponse])
def list_user_orders(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List user's orders."""
    if current_user.role == UserRole.RETAILER:
        orders = db.query(Order).filter(Order.buyer_id == current_user.id).all()
    elif current_user.role in [UserRole.FARMER, UserRole.MANUFACTURER]:
        orders = db.query(Order).filter(Order.seller_id == current_user.id).all()
    else:
        orders = db.query(Order).all()
    return orders

@router.post("", response_model=OrderResponse)
def create_order(
    order: OrderCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create order (retailer only)."""
    if current_user.role != UserRole.RETAILER:
        raise HTTPException(status_code=403, detail="Only retailers can create orders")
    
    db_order = Order(
        buyer_id=current_user.id,
        seller_id=order.seller_id,
        total_amount=order.total_amount,
        status=OrderStatus.PENDING,
        notes=order.notes
    )
    
    db.add(db_order)
    db.commit()
    db.refresh(db_order)
    return db_order

@router.get("/{order_id}", response_model=OrderResponse)
def get_order(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get order details."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.buyer_id != current_user.id and order.seller_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    return order

@router.put("/{order_id}/status")
def update_order_status(
    order_id: int,
    new_status: OrderStatus,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update order status."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.seller_id != current_user.id and current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    order.status = new_status
    db.add(order)
    db.commit()
    return {"message": "Order status updated", "new_status": new_status}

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
