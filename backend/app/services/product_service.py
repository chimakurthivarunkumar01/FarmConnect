"""
Product management services.
"""
from sqlalchemy.orm import Session
from app.models.product import Product, ProductCategory
from app.schemas.product import ProductCreate, ProductUpdate
from fastapi import HTTPException, status


class ProductService:
    """Product business logic."""
    
    @staticmethod
    def create_product(db: Session, product_data: ProductCreate, seller_id: int) -> Product:
        """Create a new product listing."""
        
        # Verify category exists
        category = db.query(ProductCategory).filter(
            ProductCategory.id == product_data.category_id
        ).first()
        
        if not category:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product category not found"
            )
        
        # Create product
        db_product = Product(
            seller_id=seller_id,
            category_id=product_data.category_id,
            name=product_data.name,
            description=product_data.description,
            price_per_unit=product_data.price_per_unit,
            unit=product_data.unit,
            available_quantity=product_data.available_quantity,
            minimum_order_quantity=product_data.minimum_order_quantity,
            product_grade=product_data.product_grade,
            quality_info=product_data.quality_info,
            origin_location=product_data.origin_location,
            harvesting_date=product_data.harvesting_date,
            manufacturing_date=product_data.manufacturing_date,
            packaging_info=product_data.packaging_info,
            storage_info=product_data.storage_info,
        )
        
        db.add(db_product)
        db.commit()
        db.refresh(db_product)
        return db_product
    
    @staticmethod
    def get_product(db: Session, product_id: int) -> Product:
        """Get product by ID."""
        product = db.query(Product).filter(Product.id == product_id).first()
        
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found"
            )
        
        return product
    
    @staticmethod
    def update_product(
        db: Session, 
        product_id: int, 
        product_data: ProductUpdate,
        seller_id: int
    ) -> Product:
        """Update product listing."""
        
        product = ProductService.get_product(db, product_id)
        
        # Verify ownership
        if product.seller_id != seller_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to update this product"
            )
        
        # Update fields
        update_data = product_data.dict(exclude_unset=True)
        for field, value in update_data.items():
            setattr(product, field, value)
        
        db.commit()
        db.refresh(product)
        return product
    
    @staticmethod
    def delete_product(db: Session, product_id: int, seller_id: int) -> None:
        """Delete product listing."""
        
        product = ProductService.get_product(db, product_id)
        
        # Verify ownership
        if product.seller_id != seller_id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Not authorized to delete this product"
            )
        
        db.delete(product)
        db.commit()
    
    @staticmethod
    def search_products(
        db: Session,
        category_id: int = None,
        search_text: str = None,
        min_price: float = None,
        max_price: float = None,
        skip: int = 0,
        limit: int = 20
    ) -> tuple:
        """Search products with filters."""
        
        query = db.query(Product).filter(Product.is_active == True)
        
        if category_id:
            query = query.filter(Product.category_id == category_id)
        
        if search_text:
            query = query.filter(Product.name.ilike(f"%{search_text}%"))
        
        if min_price:
            query = query.filter(Product.price_per_unit >= min_price)
        
        if max_price:
            query = query.filter(Product.price_per_unit <= max_price)
        
        total = query.count()
        products = query.offset(skip).limit(limit).all()
        
        return products, total
