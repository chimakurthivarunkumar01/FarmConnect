"""
Pydantic schemas for product operations including product creation with photo validation.

This module provides comprehensive schemas for:
- Product creation with multi-photo support
- Product updates with optional photo replacement
- Photo metadata and validation
- Product responses with farmer information
- Farmer profile information for product display
"""
from pydantic import BaseModel, Field, field_validator, model_validator
from datetime import datetime
from typing import Optional, List
from fastapi import UploadFile


# Constants for validation
ALLOWED_PHOTO_FORMATS = {'image/jpeg', 'image/png', 'image/webp'}
ALLOWED_EXTENSIONS = {'jpg', 'jpeg', 'png', 'webp'}
MAX_PROFILE_PHOTO_SIZE_MB = 5
MAX_PRODUCT_PHOTO_SIZE_MB = 10
MIN_PRODUCT_PHOTOS = 1
MAX_PRODUCT_PHOTOS = 5
ALLOWED_UNITS = {'kg', 'liter', 'bag', 'piece', 'box', 'bunch', 'container'}


class ProductCategoryCreate(BaseModel):
    """Create product category schema."""
    name: str
    description: Optional[str] = None
    image_url: Optional[str] = None


class ProductCategoryResponse(ProductCategoryCreate):
    """Product category response schema."""
    id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


class ProductImageCreate(BaseModel):
    """Create product image schema with file metadata."""
    file_path: str
    file_name: str
    display_order: int = Field(ge=1, le=5)
    is_primary: bool = False
    
    @field_validator('display_order')
    @classmethod
    def validate_display_order(cls, v: int) -> int:
        """Validate display order is between 1-5."""
        if not 1 <= v <= 5:
            raise ValueError('Display order must be between 1 and 5')
        return v


class ProductImageResponse(ProductImageCreate):
    """Product image response schema."""
    id: int
    product_id: int
    thumbnail_path: str
    uploaded_at: datetime
    
    class Config:
        from_attributes = True


class ProductBase(BaseModel):
    """Base product schema with common fields."""
    name: str = Field(min_length=3, max_length=200)
    description: str = Field(max_length=2000)
    category: str  # Must exist in ProductCategory - validated at API layer
    price_per_unit: float = Field(gt=0)
    unit: str = Field(default='kg')
    origin_location: Optional[str] = None
    
    @field_validator('price_per_unit')
    @classmethod
    def validate_price(cls, v: float) -> float:
        """Validate price is positive."""
        if v <= 0:
            raise ValueError('Price per unit must be greater than 0')
        return v
    
    @field_validator('unit')
    @classmethod
    def validate_unit(cls, v: str) -> str:
        """Validate unit is one of allowed values."""
        if v.lower() not in ALLOWED_UNITS:
            raise ValueError(f'Unit must be one of: {", ".join(ALLOWED_UNITS)}')
        return v.lower()


class ProductCreate(ProductBase):
    """Create product schema with photo validation."""
    photos: Optional[List[UploadFile]] = None
    
    @field_validator('photos')
    @classmethod
    def validate_photos(cls, v: Optional[List[UploadFile]]) -> Optional[List[UploadFile]]:
        """Validate product photos: format, size, and quantity."""
        if v is None:
            return v
        
        if len(v) < MIN_PRODUCT_PHOTOS or len(v) > MAX_PRODUCT_PHOTOS:
            raise ValueError(
                f'Product must have between {MIN_PRODUCT_PHOTOS} and {MAX_PRODUCT_PHOTOS} photos'
            )
        
        for photo in v:
            # Validate file name extension
            if not photo.filename:
                raise ValueError('Photo filename is required')
            
            file_ext = photo.filename.rsplit('.', 1)[-1].lower() if '.' in photo.filename else ''
            if file_ext not in ALLOWED_EXTENSIONS:
                raise ValueError(
                    f'Photo format .{file_ext} not allowed. Use: {", ".join(ALLOWED_EXTENSIONS)}'
                )
            
            # Validate file size
            if photo.size and photo.size > MAX_PRODUCT_PHOTO_SIZE_MB * 1024 * 1024:
                raise ValueError(
                    f'Photo "{photo.filename}" exceeds {MAX_PRODUCT_PHOTO_SIZE_MB}MB size limit'
                )
            
            # Validate MIME type
            if photo.content_type and photo.content_type not in ALLOWED_PHOTO_FORMATS:
                raise ValueError(
                    f'Photo "{photo.filename}" has unsupported format: {photo.content_type}. '
                    f'Use: {", ".join(ALLOWED_PHOTO_FORMATS)}'
                )
        
        return v


class ProductUpdate(ProductBase):
    """Update product schema - all fields optional."""
    name: Optional[str] = Field(None, min_length=3, max_length=200)
    description: Optional[str] = Field(None, max_length=2000)
    category: Optional[str] = None
    price_per_unit: Optional[float] = Field(None, gt=0)
    unit: Optional[str] = None
    origin_location: Optional[str] = None
    photos: Optional[List[UploadFile]] = None
    
    @field_validator('photos')
    @classmethod
    def validate_photos(cls, v: Optional[List[UploadFile]]) -> Optional[List[UploadFile]]:
        """Validate product photos if provided during update."""
        if v is None:
            return v
        
        if len(v) < MIN_PRODUCT_PHOTOS or len(v) > MAX_PRODUCT_PHOTOS:
            raise ValueError(
                f'Product must have between {MIN_PRODUCT_PHOTOS} and {MAX_PRODUCT_PHOTOS} photos'
            )
        
        for photo in v:
            if not photo.filename:
                raise ValueError('Photo filename is required')
            
            file_ext = photo.filename.rsplit('.', 1)[-1].lower() if '.' in photo.filename else ''
            if file_ext not in ALLOWED_EXTENSIONS:
                raise ValueError(
                    f'Photo format .{file_ext} not allowed. Use: {", ".join(ALLOWED_EXTENSIONS)}'
                )
            
            if photo.size and photo.size > MAX_PRODUCT_PHOTO_SIZE_MB * 1024 * 1024:
                raise ValueError(
                    f'Photo "{photo.filename}" exceeds {MAX_PRODUCT_PHOTO_SIZE_MB}MB size limit'
                )
            
            if photo.content_type and photo.content_type not in ALLOWED_PHOTO_FORMATS:
                raise ValueError(
                    f'Photo "{photo.filename}" has unsupported format: {photo.content_type}. '
                    f'Use: {", ".join(ALLOWED_PHOTO_FORMATS)}'
                )
        
        return v


class FarmerProfileResponse(BaseModel):
    """Farmer profile response for product display."""
    id: int
    user_id: int
    display_name: str
    location: str
    is_verified: bool
    is_profile_complete: bool
    rating: float = Field(default=0.0, alias='average_rating')
    total_reviews: int
    total_products: int
    
    class Config:
        from_attributes = True
        populate_by_name = True


class ProductResponse(BaseModel):
    """Product response schema."""
    id: int
    seller_id: int
    stock_quantity: int
    is_verified: bool
    verification_status: str
    images: List[ProductImageResponse] = []
    created_at: datetime
    updated_at: datetime
    
    class Config:
        from_attributes = True


class ProductListResponse(BaseModel):
    """Product list response with farmer and primary image info."""
    id: int
    name: str
    price_per_unit: float
    unit: str
    origin_location: Optional[str] = None
    farmer: Optional[FarmerProfileResponse] = None
    primary_image: Optional[ProductImageResponse] = None
    rating: float = Field(default=0.0, alias='average_rating')
    view_count: int = 0
    
    class Config:
        from_attributes = True
        populate_by_name = True
