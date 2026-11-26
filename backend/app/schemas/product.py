"""
Pydantic schemas for product operations.
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List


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
    """Create product image schema."""
    image_url: str
    is_primary: bool = False


class ProductImageResponse(ProductImageCreate):
    """Product image response schema."""
    id: int
    product_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True


class ProductCreate(BaseModel):
    """Create product schema."""
    category_id: int
    name: str
    description: Optional[str] = None
    price_per_unit: float = Field(gt=0)
    unit: str = "kg"
    available_quantity: float = Field(ge=0)
    minimum_order_quantity: float = Field(default=1, ge=0)
    product_grade: Optional[str] = None
    quality_info: Optional[str] = None
    origin_location: Optional[str] = None
    harvesting_date: Optional[datetime] = None
    manufacturing_date: Optional[datetime] = None
    packaging_info: Optional[str] = None
    storage_info: Optional[str] = None


class ProductUpdate(BaseModel):
    """Update product schema."""
    name: Optional[str] = None
    description: Optional[str] = None
    price_per_unit: Optional[float] = Field(None, gt=0)
    available_quantity: Optional[float] = Field(None, ge=0)
    minimum_order_quantity: Optional[float] = Field(None, ge=0)
    product_grade: Optional[str] = None
    quality_info: Optional[str] = None
    packaging_info: Optional[str] = None


class ProductResponse(ProductCreate):
    """Product response schema."""
    id: int
    seller_id: int
    is_verified: bool
    is_active: bool
    approval_status: str
    created_at: datetime
    updated_at: datetime
    images: List[ProductImageResponse] = []
    
    class Config:
        from_attributes = True


class ProductListResponse(BaseModel):
    """Product list response with minimal info."""
    id: int
    name: str
    price_per_unit: float
    unit: str
    available_quantity: float
    seller_id: int
    category_id: int
    is_verified: bool
    approval_status: str
    
    class Config:
        from_attributes = True
