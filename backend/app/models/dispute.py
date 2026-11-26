"""
Dispute and complaint models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Boolean
from sqlalchemy.orm import relationship
from app.core.database import Base


class Dispute(Base):
    """Dispute/complaint model."""
    __tablename__ = "disputes"
    
    id = Column(Integer, primary_key=True, index=True)
    dispute_number = Column(String(50), unique=True, nullable=False)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=False)
    complainant_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    respondent_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    category = Column(String(100))  # quality, delivery, payment, etc.
    description = Column(Text, nullable=False)
    status = Column(String(50), default="open")  # open, investigating, resolved, closed
    resolution = Column(Text)
    assigned_to_admin_id = Column(Integer, ForeignKey("users.id"))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    resolved_at = Column(DateTime)
    
    # Relationships
    order = relationship("Order", back_populates="dispute")
