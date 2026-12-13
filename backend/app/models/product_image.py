"""
Product image model for storing product photos with metadata and ordering.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, UniqueConstraint, Index
from sqlalchemy.orm import relationship
from app.core.database import Base


class ProductImage(Base):
    """Product image model for storing and managing product photos."""
    __tablename__ = "product_images"
    
    # Primary key
    id = Column(Integer, primary_key=True, index=True)
    
    # Foreign keys
    product_id = Column(Integer, ForeignKey("products.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    
    # Image file information
    file_path = Column(String(500), nullable=False)  # Path to full-size image
    file_name = Column(String(255), nullable=False)  # Original filename
    file_size = Column(Integer, nullable=False)  # Size in bytes
    
    # Image dimensions
    image_width = Column(Integer, nullable=False)  # Width in pixels
    image_height = Column(Integer, nullable=False)  # Height in pixels
    
    # Thumbnail information
    thumbnail_path = Column(String(500), nullable=False)  # Path to thumbnail for lazy loading
    
    # Ordering and primary image flag
    display_order = Column(Integer, nullable=False, default=1)  # 1-5, position in product gallery
    is_primary = Column(Boolean, default=False)  # First photo shown in listings
    
    # Accessibility
    alt_text = Column(Text)  # Optional text for accessibility
    
    # Timestamps
    uploaded_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    
    # Relationships
    product = relationship("Product", back_populates="images", foreign_keys=[product_id])
    uploaded_by = relationship("User", foreign_keys=[uploaded_by_id])
    
    # Constraints
    __table_args__ = (
        # Unique constraint: only one photo per display position per product
        UniqueConstraint("product_id", "display_order", name="uq_product_display_order"),
        # Index for quick retrieval by product and display order
        Index("ix_product_id_display_order", "product_id", "display_order"),
    )
    
    def __repr__(self):
        return f"<ProductImage(id={self.id}, product_id={self.product_id}, display_order={self.display_order}, is_primary={self.is_primary})>"
