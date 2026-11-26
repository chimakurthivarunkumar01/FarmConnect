"""
Product Management API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status, Query, UploadFile, File
from sqlalchemy.orm import Session
from sqlalchemy import and_, or_
from app.core.database import get_db
from app.core.dependencies import get_current_user, require_farmer
from app.models.user import User, UserRole
from app.models.product import Product, ProductCategory, ProductImage, ProductBatch
from app.schemas.product import (
    ProductCreate, ProductUpdate, ProductResponse,
    CategoryCreate, CategoryResponse, 
    ProductImageResponse, ProductBatchResponse
)
from datetime import datetime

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
        query = query.filter(Product.price_per_kg >= min_price)
    
    if max_price:
        query = query.filter(Product.price_per_kg <= max_price)
    
    products = query.offset(skip).limit(limit).all()
    return products

@router.post("", response_model=ProductResponse)
def create_product(
    product: ProductCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create new product (farmer/manufacturer only)."""
    if current_user.role not in [UserRole.FARMER, UserRole.MANUFACTURER]:
        raise HTTPException(status_code=403, detail="Only farmers and manufacturers can create products")
    
    db_product = Product(
        **product.dict(),
        seller_id=current_user.id,
        is_verified=False
    )
    db.add(db_product)
    db.commit()
    db.refresh(db_product)
    return db_product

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

@router.get("/categories", response_model=list[CategoryResponse])
def list_categories(db: Session = Depends(get_db)):
    """List all categories."""
    categories = db.query(ProductCategory).all()
    return categories

@router.post("/categories", response_model=CategoryResponse)
def create_category(
    category: CategoryCreate,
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
