"""
Tests for ProductImage model to verify structure.
"""
import pytest
from datetime import datetime
from sqlalchemy import inspect
from app.models import ProductImage


def test_product_image_model_exists():
    """Test that ProductImage model exists and has correct tablename."""
    assert hasattr(ProductImage, "__tablename__")
    assert ProductImage.__tablename__ == "product_images"


def test_product_image_has_all_required_fields():
    """Test that ProductImage model has all required fields."""
    mapper = inspect(ProductImage)
    columns = {col.name for col in mapper.columns}
    
    required_fields = {
        "id",
        "product_id",
        "file_path",
        "file_name",
        "file_size",
        "image_width",
        "image_height",
        "thumbnail_path",
        "display_order",
        "is_primary",
        "alt_text",
        "uploaded_at",
        "uploaded_by_id",
    }
    
    assert required_fields.issubset(columns), f"Missing fields: {required_fields - columns}"


def test_product_image_primary_key():
    """Test that ProductImage has correct primary key."""
    mapper = inspect(ProductImage)
    pk_columns = {col.name for col in mapper.primary_key}
    assert pk_columns == {"id"}


def test_product_image_foreign_keys():
    """Test that ProductImage has correct foreign keys."""
    mapper = inspect(ProductImage)
    
    # Check relationships exist
    assert "product" in {rel.key for rel in mapper.relationships}
    assert "uploaded_by" in {rel.key for rel in mapper.relationships}


def test_product_image_constraints():
    """Test that ProductImage has unique constraint on (product_id, display_order)."""
    mapper = inspect(ProductImage)
    
    # The constraint should be a table-level constraint, check table args
    has_unique_constraint = False
    for constraint in mapper.mapped_table.constraints:
        if hasattr(constraint, "columns"):
            col_names = {col.name for col in constraint.columns}
            if col_names == {"product_id", "display_order"}:
                has_unique_constraint = True
                break
    
    assert has_unique_constraint, "Missing unique constraint on (product_id, display_order)"


def test_product_image_indexes():
    """Test that ProductImage has indexes."""
    mapper = inspect(ProductImage)
    
    # Check for indexes
    indexes = [idx.name for idx in mapper.mapped_table.indexes]
    
    assert len(indexes) > 0, "ProductImage should have indexes"


def test_product_image_field_types():
    """Test that ProductImage fields have correct types."""
    mapper = inspect(ProductImage)
    
    for column in mapper.columns:
        col_type_str = str(column.type).upper()
        
        if column.name == "id":
            assert column.primary_key
        elif column.name == "product_id":
            assert column.foreign_keys
        elif column.name == "uploaded_by_id":
            assert column.foreign_keys
        elif column.name == "file_size":
            # Should be Integer
            assert "INTEGER" in col_type_str
        elif column.name in ("image_width", "image_height"):
            # Should be Integer
            assert "INTEGER" in col_type_str
        elif column.name == "display_order":
            # Should be Integer with default
            assert "INTEGER" in col_type_str
        elif column.name == "is_primary":
            # Should be Boolean
            assert "BOOLEAN" in col_type_str or "BOOL" in col_type_str
        elif column.name in ("file_path", "file_name", "thumbnail_path"):
            # Should be String/VARCHAR
            assert "VARCHAR" in col_type_str or "CHAR" in col_type_str


def test_product_image_relationships_exist():
    """Test ProductImage relationships are defined."""
    mapper = inspect(ProductImage)
    relationships = {rel.key for rel in mapper.relationships}
    
    assert "product" in relationships, "Missing product relationship"
    assert "uploaded_by" in relationships, "Missing uploaded_by relationship"


def test_product_image_repr():
    """Test ProductImage has __repr__ method."""
    assert hasattr(ProductImage, "__repr__")
    
    # Can't test the actual output without instantiation, but check method exists
    img = ProductImage()
    repr_str = repr(img)
    assert "ProductImage" in repr_str
