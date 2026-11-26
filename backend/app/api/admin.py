"""
Admin Management API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import require_admin
from app.models.user import User, UserRole
from app.models.product import Product
from app.models.order import Order
from app.models.dispute import Dispute

router = APIRouter(prefix="/api/admin", tags=["admin"])

@router.get("/users")
def list_all_users(current_user: User = Depends(require_admin), db: Session = Depends(get_db)):
    """List all users (admin only)."""
    users = db.query(User).limit(100).all()
    return [
        {
            "id": u.id,
            "email": u.email,
            "full_name": u.full_name,
            "role": u.role,
            "is_active": u.is_active,
            "is_verified": u.is_verified,
            "created_at": u.created_at
        }
        for u in users
    ]

@router.put("/users/{user_id}/verify")
def verify_user(
    user_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Verify user account (admin only)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.is_verified = True
    db.add(user)
    db.commit()
    return {"message": f"User {user.email} verified"}

@router.put("/users/{user_id}/status")
def update_user_status(
    user_id: int,
    is_active: bool,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Activate/deactivate user (admin only)."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    user.is_active = is_active
    db.add(user)
    db.commit()
    return {"message": f"User status updated to {is_active}"}

@router.get("/products/pending-approval")
def list_pending_products(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """List products pending approval."""
    products = db.query(Product).filter(Product.is_verified == False).all()
    return [
        {
            "id": p.id,
            "name": p.name,
            "seller_id": p.seller_id,
            "category": p.category,
            "created_at": p.created_at
        }
        for p in products
    ]

@router.put("/products/{product_id}/approve")
def approve_product(
    product_id: int,
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Approve product listing."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    product.is_verified = True
    db.add(product)
    db.commit()
    return {"message": f"Product {product.name} approved"}

@router.get("/analytics")
def get_platform_analytics(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """Get platform analytics dashboard."""
    total_users = db.query(User).count()
    total_products = db.query(Product).count()
    total_orders = db.query(Order).count()
    
    farmers = db.query(User).filter(User.role == UserRole.FARMER).count()
    retailers = db.query(User).filter(User.role == UserRole.RETAILER).count()
    
    return {
        "total_users": total_users,
        "total_products": total_products,
        "total_orders": total_orders,
        "user_breakdown": {
            "farmers": farmers,
            "retailers": retailers,
            "manufacturers": db.query(User).filter(User.role == UserRole.MANUFACTURER).count(),
            "delivery_partners": db.query(User).filter(User.role == UserRole.DELIVERY_PARTNER).count()
        },
        "pending_products": db.query(Product).filter(Product.is_verified == False).count(),
        "pending_disputes": db.query(Dispute).count()
    }

@router.get("/disputes")
def list_disputes(
    current_user: User = Depends(require_admin),
    db: Session = Depends(get_db)
):
    """List all disputes."""
    disputes = db.query(Dispute).all()
    return [{"id": d.id, "order_id": d.order_id, "status": d.status} for d in disputes]
