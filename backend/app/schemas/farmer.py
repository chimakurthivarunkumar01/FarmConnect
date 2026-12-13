"""
Pydantic schemas for farmer profile operations.
"""
from pydantic import BaseModel, Field, field_validator
from datetime import datetime
from typing import Optional, Dict
import re


class FarmerProfileBase(BaseModel):
    """Base farmer profile schema."""
    display_name: str = Field(min_length=2, max_length=100)
    bio: Optional[str] = Field(None, max_length=500)
    phone_number: str
    location: str = Field(min_length=2)
    social_media: Optional[Dict[str, str]] = None
    
    @field_validator('phone_number')
    @classmethod
    def validate_phone_number(cls, v: str) -> str:
        """Validate phone number format."""
        # Remove formatting characters for validation
        cleaned = re.sub(r'[\s\-\(\)]', '', v)
        pattern = r'^\+?1?\d{9,15}$'
        if not re.match(pattern, cleaned):
            raise ValueError('Phone number must be 9-15 digits, optionally starting with +1')
        return v
    
    @field_validator('display_name')
    @classmethod
    def validate_display_name(cls, v: str) -> str:
        """Validate display name contains only letters, numbers, and spaces."""
        # Allow letters, numbers, spaces, hyphens, and apostrophes
        if not re.match(r'^[a-zA-Z0-9\s\-\']+$', v):
            raise ValueError('Display name can only contain letters, numbers, spaces, hyphens, and apostrophes')
        return v
    
    @field_validator('location')
    @classmethod
    def validate_location(cls, v: str) -> str:
        """Validate location field."""
        if not v or not v.strip():
            raise ValueError('Location is required')
        return v.strip()


class FarmerProfileCreate(FarmerProfileBase):
    """Create farmer profile schema."""
    display_name: str = Field(min_length=2, max_length=100)
    phone_number: str
    location: str = Field(min_length=2)


class FarmerProfileUpdate(BaseModel):
    """Update farmer profile schema - all fields optional."""
    display_name: Optional[str] = Field(None, min_length=2, max_length=100)
    bio: Optional[str] = Field(None, max_length=500)
    phone_number: Optional[str] = None
    location: Optional[str] = Field(None, min_length=2)
    social_media: Optional[Dict[str, str]] = None
    
    @field_validator('phone_number')
    @classmethod
    def validate_phone_number(cls, v: Optional[str]) -> Optional[str]:
        """Validate phone number format if provided."""
        if v is None:
            return v
        cleaned = re.sub(r'[\s\-\(\)]', '', v)
        pattern = r'^\+?1?\d{9,15}$'
        if not re.match(pattern, cleaned):
            raise ValueError('Phone number must be 9-15 digits, optionally starting with +1')
        return v
    
    @field_validator('display_name')
    @classmethod
    def validate_display_name(cls, v: Optional[str]) -> Optional[str]:
        """Validate display name if provided."""
        if v is None:
            return v
        if not re.match(r'^[a-zA-Z0-9\s\-\']+$', v):
            raise ValueError('Display name can only contain letters, numbers, spaces, hyphens, and apostrophes')
        return v
    
    @field_validator('location')
    @classmethod
    def validate_location(cls, v: Optional[str]) -> Optional[str]:
        """Validate location if provided."""
        if v is None:
            return v
        if not v or not v.strip():
            raise ValueError('Location cannot be empty')
        return v.strip()


class FarmerProfileResponse(FarmerProfileBase):
    """Farmer profile response schema."""
    id: int
    user_id: int
    profile_photo_id: Optional[int] = None
    is_verified: bool
    verification_status: str
    verified_at: Optional[datetime] = None
    is_profile_complete: bool
    rating: float = Field(default=0.0, alias='average_rating')
    total_reviews: int
    total_products: int
    total_orders: int
    created_at: datetime
    
    class Config:
        from_attributes = True
        populate_by_name = True  # Allow both 'rating' and 'average_rating'


class FarmerProfilePhotoCreate(BaseModel):
    """Create farmer profile photo schema."""
    file_path: str
    file_name: str
    file_size: int
    image_width: int
    image_height: int
    thumbnail_path: str


class FarmerProfilePhotoResponse(FarmerProfilePhotoCreate):
    """Farmer profile photo response schema."""
    id: int
    farmer_id: int
    uploaded_at: datetime = Field(alias='upload_date')
    
    class Config:
        from_attributes = True
        populate_by_name = True  # Allow both 'uploaded_at' and 'upload_date'
