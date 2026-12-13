"""
Farmer profile management API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File, Query
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_, desc
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_farmer
from app.models.user import User, UserRole
from app.models.profile import FarmerProfile, FarmerProfilePhoto
from app.models.product import Product
from app.models.order import Order
from app.models.review import Review
from app.schemas.farmer import (
    FarmerProfileUpdate,
    FarmerProfileResponse,
)
from app.services.image_storage_service import ImageStorageService
from typing import List, Optional

router = APIRouter(prefix="/api/farmers", tags=["farmers"])

# Initialize image storage service
image_service = ImageStorageService()


@router.get("/me", response_model=FarmerProfileResponse)
def get_current_farmer_profile(
    current_user: User = Depends(require_farmer),
    db: Session = Depends(get_db)
):
    """
    Get current user's farmer profile.
    
    **Authentication**: Required (farmer role)
    
    Returns the authenticated farmer's complete profile information
    including verification status, metrics, and profile photo URL.
    """
    farmer_profile = db.query(FarmerProfile).filter(
        FarmerProfile.user_id == current_user.id
    ).first()
    
    if not farmer_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer profile not found"
        )
    
    return farmer_profile


@router.put("/me", response_model=FarmerProfileResponse)
def update_current_farmer_profile(
    update_data: FarmerProfileUpdate,
    current_user: User = Depends(require_farmer),
    db: Session = Depends(get_db)
):
    """
    Update current user's farmer profile.
    
    **Authentication**: Required (farmer role)
    
    Updates farmer profile fields: display_name, bio, phone_number, location, social_media.
    All fields are optional - only provided fields will be updated.
    """
    farmer_profile = db.query(FarmerProfile).filter(
        FarmerProfile.user_id == current_user.id
    ).first()
    
    if not farmer_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer profile not found"
        )
    
    # Update only provided fields
    if update_data.display_name is not None:
        farmer_profile.display_name = update_data.display_name
    
    if update_data.bio is not None:
        farmer_profile.bio = update_data.bio
    
    if update_data.phone_number is not None:
        farmer_profile.phone_number = update_data.phone_number
    
    if update_data.location is not None:
        farmer_profile.location = update_data.location
    
    if update_data.social_media is not None:
        import json
        farmer_profile.social_media = json.dumps(update_data.social_media)
    
    db.add(farmer_profile)
    db.commit()
    db.refresh(farmer_profile)
    
    return farmer_profile


@router.get("/{farmer_id}", response_model=FarmerProfileResponse)
def get_farmer_profile(
    farmer_id: int,
    db: Session = Depends(get_db)
):
    """
    Get farmer profile by ID (public endpoint).
    
    **Authentication**: Not required
    
    Returns farmer's public profile information. 
    Non-authenticated users can view this endpoint.
    """
    farmer_profile = db.query(FarmerProfile).filter(
        FarmerProfile.id == farmer_id
    ).first()
    
    if not farmer_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer not found"
        )
    
    return farmer_profile


@router.get("", response_model=List[FarmerProfileResponse])
def list_farmers(
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(10, ge=1, le=100, description="Number of records to return"),
    location: Optional[str] = Query(None, description="Filter by location/village"),
    search: Optional[str] = Query(None, description="Search by display name or business name"),
    verified_only: bool = Query(False, description="Filter only verified farmers"),
    db: Session = Depends(get_db)
):
    """
    List farmers with pagination and filtering.
    
    **Authentication**: Not required
    
    Query Parameters:
    - **skip**: Pagination offset (default: 0)
    - **limit**: Number of results per page (default: 10, max: 100)
    - **location**: Filter by location/village
    - **search**: Search by farmer display name or business name
    - **verified_only**: Only return verified farmers
    
    Returns list of farmer profiles with applied filters and pagination.
    """
    query = db.query(FarmerProfile)
    
    # Apply verified filter
    if verified_only:
        query = query.filter(FarmerProfile.is_verified == True)
    
    # Apply location filter
    if location:
        query = query.filter(FarmerProfile.location.ilike(f"%{location}%"))
    
    # Apply search filter
    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                FarmerProfile.display_name.ilike(search_term),
                FarmerProfile.business_name.ilike(search_term),
            )
        )
    
    # Apply pagination
    total = query.count()
    farmers = query.offset(skip).limit(limit).all()
    
    return farmers


@router.post("/me/photo", response_model=dict)
def upload_farmer_profile_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(require_farmer),
    db: Session = Depends(get_db)
):
    """
    Upload farmer profile photo.
    
    **Authentication**: Required (farmer role)
    
    Uploads a single profile photo for the farmer. Accepts JPG, PNG, or WebP files.
    Maximum file size: 5MB.
    
    Returns the uploaded photo metadata and URL.
    """
    # Get farmer profile
    farmer_profile = db.query(FarmerProfile).filter(
        FarmerProfile.user_id == current_user.id
    ).first()
    
    if not farmer_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer profile not found"
        )
    
    # Upload image using image service
    upload_result = image_service.save_farmer_profile_photo(
        file=file,
        farmer_id=farmer_profile.id
    )
    
    if not upload_result['success']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=upload_result['error']
        )
    
    # Delete old photo if exists
    if farmer_profile.profile_photo_id:
        old_photo = db.query(FarmerProfilePhoto).filter(
            FarmerProfilePhoto.id == farmer_profile.profile_photo_id
        ).first()
        
        if old_photo:
            # Delete old image file
            image_service.delete_image_by_id(
                image_id=old_photo.file_name.split('/')[-2],  # Extract UUID from path
                storage_type="farmers",
                entity_id=farmer_profile.id
            )
            db.delete(old_photo)
            db.commit()
    
    # Create photo record in database
    photo = FarmerProfilePhoto(
        farmer_id=farmer_profile.id,
        file_path=upload_result['file_path'],
        file_name=upload_result['file_name'],
        file_size=upload_result['file_size'],
        image_width=upload_result['image_width'],
        image_height=upload_result['image_height'],
        thumbnail_path=upload_result['thumbnail_path']
    )
    
    db.add(photo)
    db.commit()
    db.refresh(photo)
    
    # Update farmer profile to reference the new photo
    farmer_profile.profile_photo_id = photo.id
    db.add(farmer_profile)
    db.commit()
    
    return {
        "success": True,
        "photo_id": photo.id,
        "file_name": upload_result['file_name'],
        "file_size": upload_result['file_size'],
        "image_width": upload_result['image_width'],
        "image_height": upload_result['image_height'],
        "url": upload_result['url'],
        "thumbnail_url": upload_result['thumbnail_url'],
        "message": "Profile photo uploaded successfully"
    }


@router.get("/{farmer_id}/products", response_model=List[dict])
def get_farmer_products(
    farmer_id: int,
    skip: int = Query(0, ge=0),
    limit: int = Query(10, ge=1, le=100),
    db: Session = Depends(get_db)
):
    """
    Get farmer's products.
    
    **Authentication**: Not required
    
    Returns list of active products from a specific farmer with pagination.
    
    Query Parameters:
    - **skip**: Pagination offset
    - **limit**: Number of results per page (max: 100)
    """
    # Verify farmer exists
    farmer_profile = db.query(FarmerProfile).filter(
        FarmerProfile.id == farmer_id
    ).first()
    
    if not farmer_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer not found"
        )
    
    # Get farmer's user_id
    user_id = farmer_profile.user_id
    
    # Query products
    products = db.query(Product).filter(
        and_(
            Product.seller_id == user_id,
            Product.is_active == True
        )
    ).offset(skip).limit(limit).all()
    
    # Format response
    result = []
    for product in products:
        product_dict = {
            "id": product.id,
            "name": product.name,
            "description": product.description,
            "price_per_unit": product.price_per_unit,
            "unit": product.unit,
            "available_quantity": product.available_quantity,
            "is_in_stock": product.is_in_stock,
            "category_id": product.category_id,
            "average_rating": product.average_rating,
            "total_reviews": product.total_reviews,
            "created_at": product.created_at,
            "images": [
                {
                    "id": img.id,
                    "file_path": img.file_path,
                    "thumbnail_path": img.thumbnail_path,
                    "display_order": img.display_order,
                    "is_primary": img.is_primary,
                }
                for img in product.images
            ]
        }
        result.append(product_dict)
    
    return result


@router.get("/{farmer_id}/stats", response_model=dict)
def get_farmer_statistics(
    farmer_id: int,
    db: Session = Depends(get_db)
):
    """
    Get farmer statistics.
    
    **Authentication**: Not required
    
    Returns farmer's business statistics:
    - Total products
    - Total orders
    - Average rating and total reviews
    - Total revenue
    
    Returns comprehensive farmer statistics for dashboard display.
    """
    # Verify farmer exists
    farmer_profile = db.query(FarmerProfile).filter(
        FarmerProfile.id == farmer_id
    ).first()
    
    if not farmer_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Farmer not found"
        )
    
    user_id = farmer_profile.user_id
    
    # Count total products
    total_products = db.query(Product).filter(
        and_(
            Product.seller_id == user_id,
            Product.is_active == True
        )
    ).count()
    
    # Count total orders (seller perspective)
    total_orders = db.query(Order).filter(
        Order.seller_id == user_id
    ).count()
    
    # Calculate total revenue from completed orders
    total_revenue = 0.0
    orders = db.query(Order).filter(
        Order.seller_id == user_id
    ).all()
    
    for order in orders:
        if order.total_amount:
            total_revenue += float(order.total_amount)
    
    # Get average rating and review count
    reviews = db.query(Review).filter(
        Review.seller_id == user_id
    ).all()
    
    total_reviews = len(reviews)
    average_rating = farmer_profile.average_rating or 0.0
    
    if total_reviews > 0:
        total_rating = sum(review.rating for review in reviews if review.rating)
        average_rating = total_rating / total_reviews if total_reviews > 0 else 0.0
    
    # Calculate average order value
    average_order_value = total_revenue / total_orders if total_orders > 0 else 0.0
    
    return {
        "farmer_id": farmer_id,
        "business_name": farmer_profile.business_name,
        "display_name": farmer_profile.display_name,
        "total_products": total_products,
        "total_orders": total_orders,
        "average_rating": average_rating,
        "total_reviews": total_reviews,
        "total_revenue": round(total_revenue, 2),
        "average_order_value": round(average_order_value, 2),
        "is_verified": farmer_profile.is_verified,
        "is_profile_complete": farmer_profile.is_profile_complete,
        "created_at": farmer_profile.created_at
    }
