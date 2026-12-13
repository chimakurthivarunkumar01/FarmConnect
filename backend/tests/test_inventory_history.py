"""
Tests for InventoryHistory model structure and validation.
"""
import pytest
from datetime import datetime
from sqlalchemy import inspect
from app.models import InventoryHistory, InventoryAction


class TestInventoryHistoryModelStructure:
    """Test model structure without requiring database."""
    
    def test_model_has_all_required_fields(self):
        """Verify all required fields exist on the model."""
        required_fields = {
            'id', 'product_id', 'action', 'quantity_before', 'quantity_after',
            'quantity_changed', 'order_id', 'notes', 'recorded_by_id', 'recorded_at'
        }
        
        mapper = inspect(InventoryHistory)
        actual_fields = {col.name for col in mapper.columns}
        
        assert required_fields.issubset(actual_fields), \
            f"Missing fields: {required_fields - actual_fields}"
    
    def test_primary_key_field(self):
        """Test that id is the primary key."""
        mapper = inspect(InventoryHistory)
        pk_cols = {col.name for col in mapper.primary_key}
        assert pk_cols == {'id'}, "id should be the primary key"
    
    def test_product_id_is_foreign_key_not_nullable(self):
        """Test product_id is a foreign key to products and not nullable."""
        mapper = inspect(InventoryHistory)
        product_id_col = mapper.columns['product_id']
        
        assert not product_id_col.nullable, "product_id should not be nullable"
        assert len(product_id_col.foreign_keys) > 0, "product_id should have foreign key"
        
        # Check it references products table
        fk = list(product_id_col.foreign_keys)[0]
        assert 'products' in str(fk.column), "product_id should reference products table"
    
    def test_recorded_at_is_not_nullable_with_default(self):
        """Test recorded_at is not nullable and has default."""
        mapper = inspect(InventoryHistory)
        recorded_at_col = mapper.columns['recorded_at']
        
        assert not recorded_at_col.nullable, "recorded_at should not be nullable"
        assert recorded_at_col.default is not None, "recorded_at should have a default"
    
    def test_nullable_fields(self):
        """Test that optional fields are nullable."""
        mapper = inspect(InventoryHistory)
        nullable_fields = {'order_id', 'notes', 'recorded_by_id'}
        
        for field_name in nullable_fields:
            col = mapper.columns[field_name]
            assert col.nullable, f"{field_name} should be nullable"
    
    def test_action_is_enum(self):
        """Test that action field uses the enum type."""
        mapper = inspect(InventoryHistory)
        action_col = mapper.columns['action']
        
        # Should be an Enum column
        from sqlalchemy import Enum
        assert isinstance(action_col.type, Enum), "action should be an Enum type"
    
    def test_relationships_defined(self):
        """Test that all relationships are properly defined."""
        mapper = inspect(InventoryHistory)
        rel_names = {rel.key for rel in mapper.relationships}
        
        expected_relationships = {'product', 'order', 'recorded_by'}
        assert expected_relationships.issubset(rel_names), \
            f"Missing relationships: {expected_relationships - rel_names}"
    
    def test_product_relationship_target(self):
        """Test product relationship points to Product model."""
        mapper = inspect(InventoryHistory)
        product_rel = mapper.relationships['product']
        
        assert product_rel.mapper.class_.__name__ == 'Product', \
            "product relationship should point to Product model"
    
    def test_recorded_by_relationship_target(self):
        """Test recorded_by relationship points to User model."""
        mapper = inspect(InventoryHistory)
        recorded_by_rel = mapper.relationships['recorded_by']
        
        assert recorded_by_rel.mapper.class_.__name__ == 'User', \
            "recorded_by relationship should point to User model"
    
    def test_order_relationship_target(self):
        """Test order relationship points to Order model."""
        mapper = inspect(InventoryHistory)
        order_rel = mapper.relationships['order']
        
        assert order_rel.mapper.class_.__name__ == 'Order', \
            "order relationship should point to Order model"
    
    def test_composite_index_exists(self):
        """Test that composite index on (product_id, recorded_at) exists."""
        indexes = list(InventoryHistory.__table__.indexes)
        index_names = {idx.name for idx in indexes}
        
        assert 'ix_inventory_history_product_recorded_at' in index_names, \
            "Composite index on (product_id, recorded_at) should exist"
        
        # Verify the index contains the right columns
        composite_index = None
        for idx in indexes:
            if idx.name == 'ix_inventory_history_product_recorded_at':
                composite_index = idx
                break
        
        assert composite_index is not None
        indexed_cols = set(composite_index.columns.keys())
        assert indexed_cols == {'product_id', 'recorded_at'}, \
            f"Composite index should include product_id and recorded_at, got {indexed_cols}"
    
    def test_recorded_at_index_exists(self):
        """Test that index on recorded_at exists."""
        indexes = list(InventoryHistory.__table__.indexes)
        index_names = {idx.name for idx in indexes}
        
        assert 'ix_inventory_history_recorded_at' in index_names, \
            "Index on recorded_at should exist"
    
    def test_product_id_index_exists(self):
        """Test that index on product_id exists."""
        indexes = list(InventoryHistory.__table__.indexes)
        index_names = {idx.name for idx in indexes}
        
        assert 'ix_inventory_history_product_id' in index_names, \
            "Index on product_id should exist"


class TestInventoryActionEnum:
    """Test InventoryAction enum."""
    
    def test_all_required_actions_exist(self):
        """Test that all required action types are defined."""
        required_actions = {
            'ORDER_PLACED', 'RESTOCK', 'ADJUSTMENT', 'MANUAL_UPDATE'
        }
        
        actual_actions = {member.name for member in InventoryAction}
        
        assert required_actions.issubset(actual_actions), \
            f"Missing action types: {required_actions - actual_actions}"
    
    def test_action_enum_values(self):
        """Test enum value mappings."""
        assert InventoryAction.ORDER_PLACED.value == "order_placed"
        assert InventoryAction.RESTOCK.value == "restock"
        assert InventoryAction.ADJUSTMENT.value == "adjustment"
        assert InventoryAction.MANUAL_UPDATE.value == "manual_update"
    
    def test_enum_is_string_enum(self):
        """Test that InventoryAction is a string enum for database storage."""
        # String enums allow direct value comparison
        assert isinstance(InventoryAction.RESTOCK.value, str), \
            "InventoryAction should use string values"


class TestInventoryHistoryInstantiation:
    """Test model instantiation (without database)."""
    
    def test_instantiate_with_all_fields(self):
        """Test creating an instance with all fields."""
        now = datetime.utcnow()
        history = InventoryHistory(
            id=1,
            product_id=100,
            action=InventoryAction.RESTOCK,
            quantity_before=50,
            quantity_after=100,
            quantity_changed=50,
            order_id=200,
            notes="Test restock",
            recorded_by_id=300,
            recorded_at=now
        )
        
        assert history.id == 1
        assert history.product_id == 100
        assert history.action == InventoryAction.RESTOCK
        assert history.quantity_before == 50
        assert history.quantity_after == 100
        assert history.quantity_changed == 50
        assert history.order_id == 200
        assert history.notes == "Test restock"
        assert history.recorded_by_id == 300
        assert history.recorded_at == now
    
    def test_instantiate_with_required_fields_only(self):
        """Test creating instance with only required fields."""
        history = InventoryHistory(
            product_id=100,
            action=InventoryAction.ADJUSTMENT,
            quantity_before=100,
            quantity_after=90,
            quantity_changed=-10
        )
        
        assert history.product_id == 100
        assert history.action == InventoryAction.ADJUSTMENT
        assert history.order_id is None
        assert history.notes is None
        assert history.recorded_by_id is None
    
    def test_signed_quantity_changed_positive(self):
        """Test that signed quantity_changed works for restock (positive)."""
        history = InventoryHistory(
            product_id=1,
            action=InventoryAction.RESTOCK,
            quantity_before=50,
            quantity_after=100,
            quantity_changed=50
        )
        
        assert history.quantity_changed > 0, "Restock should have positive quantity_changed"
    
    def test_signed_quantity_changed_negative(self):
        """Test that signed quantity_changed works for orders (negative)."""
        history = InventoryHistory(
            product_id=1,
            action=InventoryAction.ORDER_PLACED,
            quantity_before=100,
            quantity_after=80,
            quantity_changed=-20
        )
        
        assert history.quantity_changed < 0, "Order should have negative quantity_changed"


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
