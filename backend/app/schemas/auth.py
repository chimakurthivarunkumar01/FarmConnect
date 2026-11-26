"""
Pydantic schemas for authentication.
"""
from pydantic import BaseModel, EmailStr, Field
from typing import Optional

class PasswordResetRequest(BaseModel):
    """Request password reset schema."""
    email: EmailStr

class PasswordReset(BaseModel):
    """Password reset with token schema."""
    token: str
    new_password: str = Field(min_length=8)

class TokenRefresh(BaseModel):
    """Token refresh schema."""
    refresh_token: str

class RefreshTokenResponse(BaseModel):
    """Refresh token response schema."""
    access_token: str
    token_type: str

class ChangePassword(BaseModel):
    """Change password schema."""
    current_password: str
    new_password: str = Field(min_length=8)
