"""
Group purchase models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Text, Boolean, JSON
from sqlalchemy.orm import relationship
from app.core.database import Base


class GroupPurchase(Base):
    """Group purchase model."""
    __tablename__ = "group_purchases"
    
    id = Column(Integer, primary_key=True, index=True)
    group_number = Column(String(50), unique=True, nullable=False)
    creator_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    total_quantity_required = Column(Float, nullable=False)
    unit = Column(String(50), default="kg")
    status = Column(String(50), default="open")  # open, closed, supplier_selected, completed
    description = Column(Text)
    expected_delivery_date = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow)
    closed_at = Column(DateTime)
    
    # Relationships
    members = relationship("GroupPurchaseMember", back_populates="group_purchase", cascade="all, delete-orphan")


class GroupPurchaseMember(Base):
    """Members of a group purchase."""
    __tablename__ = "group_purchase_members"
    
    id = Column(Integer, primary_key=True, index=True)
    group_purchase_id = Column(Integer, ForeignKey("group_purchases.id"), nullable=False)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    quantity_committed = Column(Float, nullable=False)
    quantity_confirmed = Column(Float)  # After supplier is selected
    status = Column(String(50), default="pending")  # pending, committed, confirmed, completed
    joined_date = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    group_purchase = relationship("GroupPurchase", back_populates="members")
