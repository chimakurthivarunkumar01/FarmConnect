"""
Delivery Management API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole
from app.models.delivery import Delivery, DeliveryTracking

router = APIRouter(prefix="/api/deliveries", tags=["deliveries"])

@router.get("")
def list_deliveries(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List deliveries."""
    if current_user.role == UserRole.DELIVERY_PARTNER:
        deliveries = db.query(Delivery).filter(Delivery.delivery_partner_id == current_user.id).all()
    else:
        deliveries = db.query(Delivery).all()
    
    return [{"id": d.id, "order_id": d.order_id, "status": d.status} for d in deliveries]

@router.put("/{delivery_id}/accept")
def accept_delivery(
    delivery_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Accept delivery assignment."""
    if current_user.role != UserRole.DELIVERY_PARTNER:
        raise HTTPException(status_code=403, detail="Only delivery partners")
    
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    
    delivery.delivery_partner_id = current_user.id
    delivery.status = "assigned"
    db.add(delivery)
    db.commit()
    return {"message": "Delivery accepted"}

@router.put("/{delivery_id}/status")
def update_delivery_status(
    delivery_id: int,
    new_status: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update delivery status."""
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    
    if delivery.delivery_partner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    delivery.status = new_status
    db.add(delivery)
    db.commit()
    return {"message": f"Delivery status updated to {new_status}"}

@router.get("/{delivery_id}/track")
def track_delivery(delivery_id: int, db: Session = Depends(get_db)):
    """Track delivery in real-time."""
    delivery = db.query(Delivery).filter(Delivery.id == delivery_id).first()
    if not delivery:
        raise HTTPException(status_code=404, detail="Delivery not found")
    
    tracking = db.query(DeliveryTracking).filter(DeliveryTracking.delivery_id == delivery_id).all()
    
    return {
        "delivery_id": delivery_id,
        "status": delivery.status,
        "tracking_history": [
            {"status": t.status, "timestamp": t.timestamp, "latitude": t.latitude, "longitude": t.longitude}
            for t in tracking
        ]
    }
