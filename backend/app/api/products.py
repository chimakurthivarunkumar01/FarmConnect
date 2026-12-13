"""
Product Management API endpoints.
"""
import logging
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File, Form
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_farmer
from app.models.user import User, UserRole
from app.models.product import Product, ProductCategory, ProductBatch
from app.models.product_image import ProductImage
from app.models.inventory_history import InventoryHistory, InventoryAction
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductResponse,
    ProductCategoryCreate, ProductCategoryResponse, 
    ProductImageResponse
)
from app.services.image_storage_service import ImageStorageService
from datetime import datetime

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/products", tags=["products"])

# PRODUCTS ENDPOINTS

@router.get("", response_model=list[ProductResponse])
def list_products(
    skip: int = Query(0, ge=0),
    limit: int = Query(20, le=100),
    category: str = Query(None),
    min_price: float = Query(None),
    max_price: float = Query(None),
    search: str = Query(None),
    db: Session = Depends(get_db)
):
    """List all products with filters."""
    query = db.query(Product)
    
    if search:
        query = query.filter(or_(
            Product.name.ilike(f"%{search}%"),
            Product.description.ilike(f"%{search}%")
        ))
    
    if category:
        query = query.filter(Product.category == category)
    
    if min_price:
        query = query.filter(Product.price_per_unit >= min_price)
    
    if max_price:
        query = query.filter(Product.price_per_unit <= max_price)
    
    products = query.offset(skip).limit(limit).all()
    return products

@router.post("", response_model=ProductResponse)
def create_product_with_photos(
    name: str = Form(...),
    description: str = Form(...),
    category: str = Form(...),
    price_per_unit: float = Form(...),
    unit: str = Form(default="kg"),
    origin_location: str = Form(...),
    photos: list[UploadFile] = File(default=[]),
    current_user: User = Depends(require_farmer),
    db: Session = Depends(get_db)
):
    """
    Create new product with multi-file photo upload.
    
    Endpoint: POST /api/products/
    - Requires auth and farmer role
    - Consumes: multipart/form-data
    - Body:
      - name: str
      - description: str
      - category: str (must exist in ProductCategory)
      - price_per_unit: float
      - unit: str
      - origin_location: str
      - photos: List[UploadFile] (1-5 files)
    
    Returns: ProductResponse with all images
    """
    try:
        # Validate required fields
        if not name or len(name) < 3:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product name is required and must be at least 3 characters"
            )
        
        if not description or len(description) < 10:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product description is required and must be at least 10 characters"
            )
        
        if price_per_unit <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Price per unit must be greater than 0"
            )
        
        # Validate photo count
        if not photos or len(photos) == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product must have at least 1 photo"
            )
        
        if len(photos) > 5:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Product can have at most 5 photos"
            )
        
        # Verify category exists
        db_category = db.query(ProductCategory).filter(
            ProductCategory.name.ilike(category)
        ).first()
        
        if not db_category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Category '{category}' not found"
            )
        
        # Create product record
        db_product = Product(
            seller_id=current_user.id,
            category_id=db_category.id,
            name=name,
            description=description,
            price_per_unit=price_per_unit,
            unit=unit,
            origin_location=origin_location,
            available_quantity=0,  # Will be set during inventory creation
            is_verified=False,
            verification_status="UNVERIFIED",
            is_active=True
        )
        
        db.add(db_product)
        db.flush()  # Flush to get product ID without committing
        
        # Initialize image storage service
        image_service = ImageStorageService()
        
        # Process and store images
        product_images = []
        images_to_delete = []  # Track for cleanup if something fails
        
        try:
            for index, photo in enumerate(photos):
                # Save image using ImageStorageService
                save_result = image_service.save_product_image(
                    file=photo,
                    product_id=db_product.id,
                    user_id=current_user.id
                )
                
                if not save_result['success']:
                    # Cleanup on error
                    for img_id in images_to_delete:
                        image_service.delete_image_by_id(
                            img_id, 
                            storage_type="products", 
                            entity_id=db_product.id
                        )
                    db.rollback()
                    raise HTTPException(
                        status_code=status.HTTP_400_BAD_REQUEST,
                        detail=f"Photo '{photo.filename}' upload failed: {save_result['error']}"
                    )
                
                images_to_delete.append(save_result['image_id'])
                
                # Create ProductImage record with display_order
                is_primary = (index == 0)  # First photo is primary
                display_order = index + 1  # 1-based ordering
                
                product_image = ProductImage(
                    product_id=db_product.id,
                    uploaded_by_id=current_user.id,
                    file_path=save_result['file_path'],
                    file_name=save_result['file_name'],
                    file_size=save_result['file_size'],
                    image_width=save_result['image_width'],
                    image_height=save_result['image_height'],
                    thumbnail_path=save_result['thumbnail_path'],
                    display_order=display_order,
                    is_primary=is_primary,
                    alt_text=f"{name} - Photo {display_order}"
                )
                
                db.add(product_image)
                product_images.append(product_image)
                
                logger.info(
                    f"Product image created: product_id={db_product.id}, "
                    f"image_id={save_result['image_id']}, display_order={display_order}"
                )
        
        except Exception as e:
            # Cleanup uploaded images on error
            for img_id in images_to_delete:
                image_service.delete_image_by_id(
                    img_id, 
                    storage_type="products", 
                    entity_id=db_product.id
                )
            db.rollback()
            logger.error(f"Error processing product images: {str(e)}")
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Error processing product images: {str(e)}"
            )
        
        # Create initial InventoryHistory record for creation
        initial_stock = 0  # Initial stock is 0, farmer will update it
        inventory_history = InventoryHistory(
            product_id=db_product.id,
            action=InventoryAction.MANUAL_UPDATE,
            quantity_before=0,
            quantity_after=initial_stock,
            quantity_changed=initial_stock,
            recorded_by_id=current_user.id,
            notes="Product created with initial stock"
        )
        db.add(inventory_history)
        
        logger.info(
            f"Product created: product_id={db_product.id}, seller_id={current_user.id}, "
            f"name='{name}', photos_count={len(product_images)}"
        )
        
        # Commit all changes
        db.commit()
        db.refresh(db_product)
        
        return db_product
        
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        logger.error(f"Error creating product: {str(e)}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error creating product: {str(e)}"
        )

@router.get("/{product_id}", response_model=ProductResponse)
def get_product(product_id: int, db: Session = Depends(get_db)):
    """Get product details."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product

@router.put("/{product_id}", response_model=ProductResponse)
def update_product(
    product_id: int,
    product_update: ProductUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update product."""
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if db_product.seller_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_data = product_update.dict(exclude_unset=True)
    for field, value in update_data.items():
        setattr(db_product, field, value)
    
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete product."""
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if db_product.seller_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db.delete(db_product)
    db.commit()
    return {"message": "Product deleted"}

@router.put("/{product_id}/inventory")
def update_inventory(
    product_id: int,
    new_quantity: float,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update product inventory."""
    db_product = db.query(Product).filter(Product.id == product_id).first()
    if not db_product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    if db_product.seller_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    db_product.available_quantity = new_quantity
    db.add(db_product)
    db.commit()
    return {"message": "Inventory updated", "new_quantity": new_quantity}

# CATEGORIES ENDPOINTS

@router.get("/categories", response_model=list[ProductCategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    """List all categories."""
    categories = db.query(ProductCategory).all()
    return categories

@router.post("/categories", response_model=ProductCategoryResponse)
def create_category(
    category: ProductCategoryCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create category (admin only)."""
    if current_user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Admin only")
    
    db_category = ProductCategory(**category.dict())
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category
