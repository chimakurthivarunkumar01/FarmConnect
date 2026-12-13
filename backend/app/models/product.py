"""
Product and inventory models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, Enum
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base


class VerificationStatus(str, enum.Enum):
    """Enum for product verification status."""
    UNVERIFIED = "UNVERIFIED"
    PENDING = "PENDING"
    VERIFIED = "VERIFIED"
    REJECTED = "REJECTED"


class ProductCategory(Base):
    """Product category model."""
    __tablename__ = "product_categories"
    
    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(255), unique=True, nullable=False)
    description = Column(Text)
    image_url = Column(String(500))
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    products = relationship("Product", back_populates="category")


class Product(Base):
    """Product model."""
    __tablename__ = "products"
    
    id = Column(Integer, primary_key=True, index=True)
    seller_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    category_id = Column(Integer, ForeignKey("product_categories.id"), nullable=False)
    name = Column(String(255), nullable=False, index=True)
    description = Column(Text)
    price_per_unit = Column(Float, nullable=False)  # in INR
    unit = Column(String(50), default="kg")  # kg, quintal, tonne, etc.
    available_quantity = Column(Float, nullable=False, index=True)
    minimum_order_quantity = Column(Float, default=1)
    product_grade = Column(String(100))  # A, B, C, etc.
    quality_info = Column(Text)
    origin_location = Column(String(255), index=True)
    harvesting_date = Column(DateTime)
    manufacturing_date = Column(DateTime)
    packaging_info = Column(Text)
    storage_info = Column(Text)
    
    # Inventory Fields
    stock_quantity = Column(Integer, default=0)  # Current available stock
    initial_stock = Column(Integer)  # Tracking original quantity
    min_stock_level = Column(Integer, default=10)  # Low stock alert threshold
    
    # Verification Fields
    is_verified = Column(Boolean, default=False)
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.UNVERIFIED)
    verified_at = Column(DateTime)  # When product was verified
    view_count = Column(Integer, default=0)  # Popularity tracking
    
    # Status Fields
    is_active = Column(Boolean, default=True, index=True)
    approval_status = Column(String(50), default="pending")  # pending, approved, rejected
    
    # Metrics (denormalized for performance)
    total_reviews = Column(Integer, default=0)
    average_rating = Column(Float, default=0.0)
    total_sold = Column(Float, default=0)
    
    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    category = relationship("ProductCategory", back_populates="products")
    images = relationship("ProductImage", back_populates="product", cascade="all, delete-orphan")
    batches = relationship("ProductBatch", back_populates="product", cascade="all, delete-orphan")
    reviews = relationship("Review", back_populates="product")
    order_items = relationship("OrderItem", back_populates="product")
    price_history = relationship("PriceHistory", back_populates="product", cascade="all, delete-orphan")
    inventory_history = relationship("InventoryHistory", back_populates="product", cascade="all, delete-orphan", foreign_keys="InventoryHistory.product_id")





class ProductBatch(Base):
    """Product batch model for tracking."""
    __tablename__ = "product_batches"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    batch_number = Column(String(100), nullable=False)
    quantity = Column(Float, nullable=False)
    harvesting_date = Column(DateTime)
    manufacturing_date = Column(DateTime)
    expiry_date = Column(DateTime)
    quality_certificate_url = Column(String(500))
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    product = relationship("Product", back_populates="batches")


class PriceHistory(Base):
    """Price history for analytics."""
    __tablename__ = "price_history"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    price = Column(Float, nullable=False)
    quantity_available = Column(Float)
    recorded_date = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    product = relationship("Product", back_populates="price_history")



