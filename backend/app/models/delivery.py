"""
Delivery and tracking models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base


class Delivery(Base):
    """Delivery model."""
    __tablename__ = "deliveries"
    
    id = Column(Integer, primary_key=True, index=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    delivery_partner_id = Column(Integer, ForeignKey("users.id"))
    pickup_address_id = Column(Integer, ForeignKey("addresses.id"))
    delivery_address_id = Column(Integer, ForeignKey("addresses.id"))
    status = Column(String(50), default="pending")  # pending, assigned, picked_up, in_transit, delivered, failed
    estimated_delivery_date = Column(DateTime)
    actual_pickup_date = Column(DateTime)
    actual_delivery_date = Column(DateTime)
    pickup_latitude = Column(String(50))
    pickup_longitude = Column(String(50))
    delivery_latitude = Column(String(50))
    delivery_longitude = Column(String(50))
    distance_km = Column(Float)
    transportation_cost = Column(Float)
    proof_of_delivery_url = Column(String(500))
    notes = Column(Text)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    order = relationship("Order", back_populates="delivery")
    tracking_logs = relationship("DeliveryTracking", back_populates="delivery", cascade="all, delete-orphan")


class DeliveryTracking(Base):
    """Delivery tracking logs."""
    __tablename__ = "delivery_tracking"
    
    id = Column(Integer, primary_key=True, index=True)
    delivery_id = Column(Integer, ForeignKey("deliveries.id"), nullable=False)
    status = Column(String(50))
    latitude = Column(String(50))
    longitude = Column(String(50))
    notes = Column(Text)
    timestamp = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    delivery = relationship("Delivery", back_populates="tracking_logs")
