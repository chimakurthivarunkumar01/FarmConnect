"""
User models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Boolean, DateTime, Enum, ForeignKey
from sqlalchemy.orm import relationship
import enum
from app.core.database import Base


class UserRole(str, enum.Enum):
    """User roles in the system."""
    FARMER = "farmer"
    MANUFACTURER = "manufacturer"
    RETAILER = "retailer"
    DELIVERY_PARTNER = "delivery_partner"
    ADMIN = "admin"


class User(Base):
    """User model."""
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(255), unique=True, index=True, nullable=False)
    phone_number = Column(String(20), nullable=False)
    hashed_password = Column(String(255), nullable=False)
    full_name = Column(String(255), nullable=False)
    role = Column(Enum(UserRole), nullable=False, default=UserRole.RETAILER)
    is_active = Column(Boolean, default=True)
    is_verified = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    farmer_profile = relationship("FarmerProfile", uselist=False, back_populates="user", foreign_keys="FarmerProfile.user_id")
    manufacturer_profile = relationship("ManufacturerProfile", uselist=False, back_populates="user", foreign_keys="ManufacturerProfile.user_id")
    retailer_profile = relationship("RetailerProfile", uselist=False, back_populates="user", foreign_keys="RetailerProfile.user_id")
    delivery_partner = relationship("DeliveryPartner", uselist=False, back_populates="user", foreign_keys="DeliveryPartner.user_id")
    addresses = relationship("Address", back_populates="user", cascade="all, delete-orphan", foreign_keys="Address.user_id")
    orders_as_seller = relationship("Order", foreign_keys="Order.seller_id", back_populates="seller")
    orders_as_buyer = relationship("Order", foreign_keys="Order.buyer_id", back_populates="buyer")
    reviews = relationship("Review", foreign_keys="Review.reviewer_id", back_populates="reviewer")
    notifications = relationship("Notification", foreign_keys="Notification.user_id", back_populates="user")


class Address(Base):
    """Address model."""
    __tablename__ = "addresses"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    address_line_1 = Column(String(255), nullable=False)
    address_line_2 = Column(String(255))
    city = Column(String(100), nullable=False)
    state = Column(String(100), nullable=False)
    postal_code = Column(String(20), nullable=False)
    country = Column(String(100), default="India")
    latitude = Column(String(50))
    longitude = Column(String(50))
    is_primary = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="addresses")
