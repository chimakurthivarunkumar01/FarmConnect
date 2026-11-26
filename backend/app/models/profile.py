"""
User profile models for farmers, manufacturers, and retailers.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, Boolean, Text
from sqlalchemy.orm import relationship
from app.core.database import Base


class FarmerProfile(Base):
    """Farmer profile model."""
    __tablename__ = "farmer_profiles"
    
    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False)
    business_name = Column(String(255), nullable=False)
    business_registration_number = Column(String(100))
    land_size_acres = Column(Float)
    primary_crops = Column(String(500))  # Comma-separated
    description = Column(Text)
    aadhar_number = Column(String(50))
    pan_number = Column(String(50))
    bank_account_number = Column(String(100))
    bank_ifsc_code = Column(String(50))
    is_verified = Column(Boolean, default=False)
    verification_documents = Column(Text)  # JSON array of document URLs
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    
    # Relationships
    user = relationship("User", back_populates="farmer_profile")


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
