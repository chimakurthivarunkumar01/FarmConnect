"""
User profile models for farmers, manufacturers, and retailers.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text, Enum
from sqlalchemy.orm import relationship
from app.core.database import Base
import enum


class VerificationStatus(str, enum.Enum):
    """Verification status for farmer profiles."""
    UNVERIFIED = "unverified"
    PENDING = "pending"
    VERIFIED = "verified"
    REJECTED = "rejected"


class FarmerProfilePhoto(Base):
    """Farmer profile photo model."""
    __tablename__ = "farmer_profile_photos"
    
    id = Column(Integer, primary_key=True, index=True)
    farmer_id = Column(Integer, ForeignKey("farmer_profiles.id"), nullable=False)
    file_path = Column(String(500), nullable=False)
    file_name = Column(String(255), nullable=False)
    file_size = Column(Integer)  # bytes
    image_width = Column(Integer)
    image_height = Column(Integer)
    thumbnail_path = Column(String(500))
    upload_date = Column(DateTime, default=datetime.utcnow)
    
    # Relationship
    farmer = relationship("FarmerProfile", foreign_keys=[farmer_id], back_populates="photos")


class FarmerProfile(Base):
    """Enhanced Farmer profile model."""
    __tablename__ = "farmer_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    business_name = Column(String(255), nullable=False)
    display_name = Column(String(255))  # Public display name
    business_registration_number = Column(String(100))
    land_size_acres = Column(Float)
    primary_crops = Column(String(500))  # Comma-separated
    description = Column(Text)
    bio = Column(Text)  # Biography/description for public display
    phone_number = Column(String(20))  # Contact phone number
    social_media = Column(Text)  # JSON object with social media links
    aadhar_number = Column(String(50))
    pan_number = Column(String(50))
    bank_account_number = Column(String(100))
    bank_ifsc_code = Column(String(50))
    
    # Photo relationship - one-to-one
    profile_photo_id = Column(Integer, ForeignKey("farmer_profile_photos.id"))
    
    # Verification fields
    is_verified = Column(Boolean, default=False, index=True)
    verified_at = Column(DateTime)  # When the farmer was verified
    verification_status = Column(Enum(VerificationStatus), default=VerificationStatus.UNVERIFIED, index=True)
    verification_documents = Column(Text)  # JSON array of document URLs
    
    # Profile completion tracking
    is_profile_complete = Column(Boolean, default=False, index=True)
    
    # Metrics (denormalized for performance)
    total_products = Column(Integer, default=0)
    average_rating = Column(Float, default=0.0)
    total_reviews = Column(Integer, default=0)
    total_orders = Column(Integer, default=0)
    
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="farmer_profile")
    profile_photo = relationship("FarmerProfilePhoto", foreign_keys=[profile_photo_id], viewonly=True)
    photos = relationship("FarmerProfilePhoto", foreign_keys="FarmerProfilePhoto.farmer_id", back_populates="farmer", cascade="all, delete-orphan")


class ManufacturerProfile(Base):
    """Manufacturer profile model."""
    __tablename__ = "manufacturer_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    business_name = Column(String(255), nullable=False)
    business_registration_number = Column(String(100))
    manufacturing_license_number = Column(String(100))
    fssai_license_number = Column(String(100))
    primary_products = Column(String(500))  # Comma-separated
    description = Column(Text)
    factory_location = Column(String(255))
    production_capacity = Column(String(100))
    pan_number = Column(String(50))
    bank_account_number = Column(String(100))
    bank_ifsc_code = Column(String(50))
    is_verified = Column(Boolean, default=False)
    verification_documents = Column(Text)  # JSON array of document URLs
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="manufacturer_profile")


class RetailerProfile(Base):
    """Retail shop owner profile model."""
    __tablename__ = "retailer_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    shop_name = Column(String(255), nullable=False)
    shop_registration_number = Column(String(100))
    shop_address = Column(String(500))
    shop_phone = Column(String(20))
    business_category = Column(String(100))  # Grocery, supermarket, etc.
    monthly_purchase_volume = Column(String(100))
    description = Column(Text)
    gst_number = Column(String(50))
    pan_number = Column(String(50))
    bank_account_number = Column(String(100))
    bank_ifsc_code = Column(String(50))
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="retailer_profile")


class DeliveryPartner(Base):
    """Delivery partner model."""
    __tablename__ = "delivery_partners"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    vehicle_type = Column(String(50))  # Bike, Auto, Truck, etc.
    vehicle_registration = Column(String(50))
    capacity_tons = Column(Float)
    operating_areas = Column(String(500))  # Comma-separated cities
    is_active = Column(Boolean, default=True)
    documents = Column(Text)  # JSON array of license URLs
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="delivery_partner")
