"""
Authentication API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import timedelta
from app.core.database import get_db
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_token,
)
from app.core.dependencies import get_current_user
from app.models.user import User, UserRole
from app.schemas.user import (
    UserRegister,
    UserLogin,
    UserResponse,
    TokenResponse,
)
from app.schemas.auth import (
    PasswordResetRequest,
    PasswordReset,
    RefreshTokenResponse,
)

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse)
def register(user_data: UserRegister, db: Session = Depends(get_db)):
    """Register a new user."""
    
    # Check if user already exists
    existing_user = db.query(User).filter(User.email == user_data.email).first()
    if existing_user:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Email already registered"
        )
    
    # Create new user
    user = User(
        email=user_data.email,
        full_name=user_data.full_name,
        phone_number=user_data.phone_number,
        hashed_password=hash_password(user_data.password),
        role=user_data.role,
    )
    
    db.add(user)
    db.commit()
    db.refresh(user)
    
    return user


@router.post("/login", response_model=TokenResponse)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    """Login user and return access token."""
    
    user = db.query(User).filter(User.email == credentials.email).first()
    
    if not user or not verify_password(credentials.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password"
        )
    
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User account is inactive"
        )
    
    # Create access token
    access_token = create_access_token(
        data={"sub": user.id, "role": user.role.value}
    )
    
    return TokenResponse(
        access_token=access_token,
        token_type="bearer",
        user=UserResponse.from_orm(user)
    )


@router.post("/refresh", response_model=RefreshTokenResponse)
def refresh_token(current_user: User = Depends(get_current_user)):
    """Refresh access token using current valid token."""
    
    access_token = create_access_token(
        data={"sub": current_user.id, "role": current_user.role.value}
    )
    
    return RefreshTokenResponse(
        access_token=access_token,
        token_type="bearer"
    )


@router.get("/me", response_model=UserResponse)
def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Get current authenticated user profile."""
    return current_user


@router.post("/request-password-reset")
def request_password_reset(
    request_data: PasswordResetRequest,
    db: Session = Depends(get_db)
):
    """Request password reset (generates reset token)."""
    
    user = db.query(User).filter(User.email == request_data.email).first()
    
    if not user:
        # Don"t reveal if email exists for security
        return {"message": "If email exists, password reset link will be sent"}
    
    # Generate reset token (normally would be sent via email)
    reset_token = create_access_token(
        data={"sub": user.id, "type": "reset"},
        expires_delta=timedelta(hours=1)
    )
    
    # In production, send reset_token via email
    # For now, return it for demo (don"t do this in production!)
    return {
        "message": "Password reset token generated",
        "reset_token": reset_token,  # Only for demo/testing
        "note": "In production, this would be sent via email"
    }


@router.post("/reset-password")
def reset_password(
    reset_data: PasswordReset,
    db: Session = Depends(get_db)
):
    """Reset password using reset token."""
    
    payload = decode_token(reset_data.token)
    
    if not payload or payload.get("type") != "reset":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired reset token"
        )
    
    user_id = payload.get("sub")
    user = db.query(User).filter(User.id == int(user_id)).first()
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )
    
    user.hashed_password = hash_password(reset_data.new_password)
    db.add(user)
    db.commit()
    
    return {"message": "Password reset successfully"}


@router.post("/logout")
def logout(current_user: User = Depends(get_current_user)):
    """Logout user (note: JWT is stateless, so this is mainly for client-side cleanup)."""
    return {"message": f"User {current_user.email} logged out successfully"}
