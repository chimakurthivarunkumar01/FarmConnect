"""
Inventory history model for stock tracking and auditing.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, Enum, Index
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base


class InventoryAction(str, enum.Enum):
    """Enum for inventory action types."""
    ORDER_PLACED = "order_placed"
    RESTOCK = "restock"
    ADJUSTMENT = "adjustment"
    MANUAL_UPDATE = "manual_update"


class InventoryHistory(Base):
    """Track inventory changes for auditing and analytics."""
    __tablename__ = "inventory_history"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False, index=True)
    action = Column(Enum(InventoryAction), nullable=False)
    quantity_before = Column(Integer, nullable=False)
    quantity_after = Column(Integer, nullable=False)
    quantity_changed = Column(Integer, nullable=False)  # Signed: positive=restock, negative=order
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    notes = Column(Text, nullable=True)
    recorded_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    recorded_at = Column(DateTime, default=datetime.utcnow, nullable=False, index=True)
    
    # Composite index for efficient querying
    __table_args__ = (
        Index('ix_inventory_history_product_recorded_at', 'product_id', 'recorded_at'),
    )
    
    # Relationships
    product = relationship("Product", back_populates="inventory_history", foreign_keys=[product_id])
    order = relationship("Order", foreign_keys=[order_id])
    recorded_by = relationship("User", foreign_keys=[recorded_by_id])
