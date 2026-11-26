"""
Configuration management for FarmConnect backend.
"""
import os
from functools import lru_cache
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""
    
    # Database
    database_url: str = os.getenv(
        "DATABASE_URL",
        "postgresql://farmconnect_user:farmconnect_password@localhost:5432/farmconnect_db"
    )
    
    # JWT
    secret_key: str = os.getenv("SECRET_KEY", "dev-secret-key-change-in-production-min-32-characters")
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30
    
    # API
    api_url: str = "http://localhost:8000"
    frontend_url: str = "http://localhost:5173"
    environment: str = os.getenv("ENVIRONMENT", "development")
    
    # External APIs
    google_maps_api_key: str = os.getenv("GOOGLE_MAPS_API_KEY", "")
    cloudinary_cloud_name: str = os.getenv("CLOUDINARY_CLOUD_NAME", "")
    cloudinary_api_key: str = os.getenv("CLOUDINARY_API_KEY", "")
    cloudinary_api_secret: str = os.getenv("CLOUDINARY_API_SECRET", "")
    
    # Razorpay
    razorpay_key_id: str = os.getenv("RAZORPAY_KEY_ID", "rzp_test_demo_key")
    razorpay_key_secret: str = os.getenv("RAZORPAY_KEY_SECRET", "rzp_test_demo_secret")
    
    # Email
    smtp_server: str = os.getenv("SMTP_SERVER", "smtp.gmail.com")
    smtp_port: int = 587
    sender_email: str = os.getenv("SENDER_EMAIL", "")
    sender_password: str = os.getenv("SENDER_PASSWORD", "")
    
    # Redis
    redis_url: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    
    # App settings
    app_name: str = "FarmConnect"
    app_version: str = "1.0.0"
    debug: bool = environment == "development"
    
    class Config:
        env_file = ".env"
        case_sensitive = False


@lru_cache()
def get_settings() -> Settings:
    """Get cached settings instance."""
    return Settings()
