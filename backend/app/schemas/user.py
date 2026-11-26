"""
Pydantic schemas for user operations.
"""
from pydantic import BaseModel, EmailStr, Field
from datetime import datetime
from typing import Optional
from app.models.user import UserRole


class UserBase(BaseModel):
    """Base user schema."""
    email: EmailStr
    full_name: str
    phone_number: str
    role: UserRole


class UserRegister(UserBase):
    """User registration schema."""
    password: str = Field(min_length=8)


class UserLogin(BaseModel):
    """User login schema."""
    email: EmailStr
    password: str


class UserResponse(UserBase):
    """User response schema."""
    id: int
    is_active: bool
    is_verified: bool
    created_at: datetime
    
    class Config:
        from_attributes = True


class UserUpdate(BaseModel):
    """User update schema."""
    full_name: Optional[str] = None
    phone_number: Optional[str] = None
    email: Optional[EmailStr] = None


class TokenResponse(BaseModel):
    """Token response schema."""
    access_token: str
    token_type: str
    user: UserResponse


class AddressCreate(BaseModel):
    """Create address schema."""
    address_line_1: str
    address_line_2: Optional[str] = None
    city: str
    state: str
    postal_code: str
    country: str = "India"
    latitude: Optional[str] = None
    longitude: Optional[str] = None
    is_primary: bool = False


class AddressUpdate(AddressCreate):
    """Update address schema."""
    pass


class AddressResponse(AddressCreate):
    """Address response schema."""
    id: int
    user_id: int
    created_at: datetime
    
    class Config:
        from_attributes = True
