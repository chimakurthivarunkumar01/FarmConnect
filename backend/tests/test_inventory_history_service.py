"""
Tests for InventoryHistoryService.
"""
import pytest
import csv
import os
from datetime import datetime, timedelta
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base
from app.models.inventory_history import InventoryHistory, InventoryAction
from app.models.product import Product, ProductCategory
from app.models.order import Order, OrderStatus
from app.models.user import User, UserRole
from app.services.inventory_history_service import InventoryHistoryService


# Create in-memory SQLite database for testing
@pytest.fixture(scope="function")
def db_session():
    """Create a test database session."""
    engine = create_engine("sqlite:///:memory:")
    Base.metadata.create_all(engine)
    Session = sessionmaker(bind=engine)
    session = Session()
    yield session
    session.close()


@pytest.fixture
def sample_user(db_session):
    """Create a sample user for testing."""
    user = User(
        email="test@example.com",
        phone_number="9999999999",
        hashed_password="hashed_pwd",
        full_name="Test User",
        role=UserRole.FARMER,
        is_active=True,
        is_verified=True
    )
    db_session.add(user)
    db_session.commit()
    return user


@pytest.fixture
def sample_category(db_session):
    """Create a sample product category."""
    category = ProductCategory(name="Vegetables")
    db_session.add(category)
    db_session.commit()
    return category


@pytest.fixture
def sample_product(db_session, sample_user, sample_category):
    """Create a sample product."""
    product = Product(
        seller_id=sample_user.id,
        category_id=sample_category.id,
        name="Tomato",
        description="Fresh tomatoes",
        price_per_unit=50.0,
        unit="kg",
        available_quantity=100,
        stock_quantity=100,
        is_active=True
    )
    db_session.add(product)
    db_session.commit()
    return product


@pytest.fixture
def sample_order(db_session, sample_user, sample_product):
    """Create a sample order."""
    buyer = User(
        email="buyer@example.com",
        phone_number="8888888888",
        hashed_password="hashed_pwd",
        full_name="Buyer User",
        role=UserRole.RETAILER,
        is_active=True,
        is_verified=True
    )
    db_session.add(buyer)
    db_session.commit()
    
    order = Order(
        order_number="ORD-001",
        seller_id=sample_user.id,
        buyer_id=buyer.id,
        status=OrderStatus.CONFIRMED,
        total_amount=5000.0
    )
    db_session.add(order)
    db_session.commit()
    return order


@pytest.fixture
def service(db_session):
    """Create InventoryHistoryService instance."""
    return InventoryHistoryService(db_session)


class TestRecordStockChange:
    """Test record_stock_change method."""
    
    def test_record_stock_change_order_placed(self, service, db_session, sample_product, sample_user):
        """Test recording stock change for order placed."""
        result = service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,
            recorded_by_id=sample_user.id,
            order_id=1,
            notes="Order from retailer"
        )
        
        assert result.product_id == sample_product.id
        assert result.action == InventoryAction.ORDER_PLACED
        assert result.quantity_before == 100
        assert result.quantity_after == 90
        assert result.quantity_changed == -10
        assert result.recorded_by_id == sample_user.id
        assert result.order_id == 1
        assert result.notes == "Order from retailer"
    
    def test_record_stock_change_restock(self, service, db_session, sample_product, sample_user):
        """Test recording stock change for restock."""
        result = service.record_stock_change(
            product_id=sample_product.id,
            action="restock",
            quantity_before=90,
            quantity_after=150,
            recorded_by_id=sample_user.id,
            notes="Restocked inventory"
        )
        
        assert result.action == InventoryAction.RESTOCK
        assert result.quantity_changed == 60
    
    def test_record_stock_change_manual_update(self, service, sample_product, sample_user):
        """Test recording stock change for manual update."""
        result = service.record_stock_change(
            product_id=sample_product.id,
            action="manual_update",
            quantity_before=150,
            quantity_after=140,
            recorded_by_id=sample_user.id,
            notes="Manual adjustment"
        )
        
        assert result.action == InventoryAction.MANUAL_UPDATE
        assert result.quantity_changed == -10
    
    def test_record_stock_change_adjustment(self, service, sample_product, sample_user):
        """Test recording stock change for adjustment."""
        result = service.record_stock_change(
            product_id=sample_product.id,
            action="adjustment",
            quantity_before=140,
            quantity_after=135,
            recorded_by_id=sample_user.id,
            notes="Inventory count discrepancy"
        )
        
        assert result.action == InventoryAction.ADJUSTMENT
        assert result.quantity_changed == -5
    
    def test_record_stock_change_invalid_action(self, service, sample_product, sample_user):
        """Test that invalid action raises error."""
        with pytest.raises(RuntimeError, match="Failed to record inventory history"):
            service.record_stock_change(
                product_id=sample_product.id,
                action="invalid_action",
                quantity_before=100,
                quantity_after=90,
                recorded_by_id=sample_user.id
            )
    
    def test_record_stock_change_product_not_found(self, service, sample_user):
        """Test that non-existent product raises error."""
        with pytest.raises(RuntimeError, match="Failed to record inventory history"):
            service.record_stock_change(
                product_id=999,
                action="order_placed",
                quantity_before=100,
                quantity_after=90,
                recorded_by_id=sample_user.id
            )
    
    def test_record_stock_change_user_not_found(self, service, sample_product):
        """Test that non-existent user raises error."""
        with pytest.raises(RuntimeError, match="Failed to record inventory history"):
            service.record_stock_change(
                product_id=sample_product.id,
                action="order_placed",
                quantity_before=100,
                quantity_after=90,
                recorded_by_id=999
            )
    
    def test_record_stock_change_persists_to_database(self, db_session, sample_product, sample_user):
        """Test that recorded change is saved to database."""
        service = InventoryHistoryService(db_session)
        
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=85,
            recorded_by_id=sample_user.id
        )
        
        # Verify it was saved by querying the database
        saved_record = db_session.query(InventoryHistory).filter(
            InventoryHistory.product_id == sample_product.id
        ).first()
        
        assert saved_record is not None
        assert saved_record.quantity_changed == -15


class TestGetProductHistory:
    """Test get_product_history method."""
    
    def test_get_product_history_all_records(self, service, db_session, sample_product, sample_user):
        """Test retrieving all history records for a product."""
        # Create multiple history records
        for i in range(3):
            service.record_stock_change(
                product_id=sample_product.id,
                action="order_placed",
                quantity_before=100 - (i * 10),
                quantity_after=90 - (i * 10),
                recorded_by_id=sample_user.id
            )
        
        history = service.get_product_history(sample_product.id)
        
        assert len(history) == 3
        # Should be ordered by recorded_at DESC (newest first)
        assert history[0].recorded_at >= history[1].recorded_at
    
    def test_get_product_history_with_date_filter(self, service, db_session, sample_product, sample_user):
        """Test retrieving history with date range filter."""
        now = datetime.utcnow()
        past_date = now - timedelta(days=10)
        
        # Record one in the past
        past_record = InventoryHistory(
            product_id=sample_product.id,
            action=InventoryAction.RESTOCK,
            quantity_before=50,
            quantity_after=100,
            quantity_changed=50,
            recorded_by_id=sample_user.id,
            recorded_at=past_date
        )
        db_session.add(past_record)
        db_session.commit()
        
        # Record one in the present
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,
            recorded_by_id=sample_user.id
        )
        
        # Filter to only records from the last 5 days
        start_date = now - timedelta(days=5)
        history = service.get_product_history(sample_product.id, start_date=start_date)
        
        assert len(history) == 1  # Only the recent record
    
    def test_get_product_history_with_limit(self, service, db_session, sample_product, sample_user):
        """Test retrieving history with limit."""
        # Create 5 history records
        for i in range(5):
            service.record_stock_change(
                product_id=sample_product.id,
                action="adjustment",
                quantity_before=100,
                quantity_after=100,
                recorded_by_id=sample_user.id
            )
        
        history = service.get_product_history(sample_product.id, limit=2)
        
        assert len(history) == 2
    
    def test_get_product_history_product_not_found(self, service):
        """Test that non-existent product raises ValueError."""
        with pytest.raises(ValueError, match="Product with ID 999 not found"):
            service.get_product_history(999)
    
    def test_get_product_history_empty_result(self, service, sample_product):
        """Test retrieving history for product with no records."""
        history = service.get_product_history(sample_product.id)
        
        assert history == []


class TestGetActionSummary:
    """Test get_action_summary method."""
    
    def test_get_action_summary_counts_actions(self, service, db_session, sample_product, sample_user):
        """Test that action summary correctly counts action types."""
        # Record different action types
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=95,
            recorded_by_id=sample_user.id
        )
        
        service.record_stock_change(
            product_id=sample_product.id,
            action="restock",
            quantity_before=95,
            quantity_after=120,
            recorded_by_id=sample_user.id
        )
        
        service.record_stock_change(
            product_id=sample_product.id,
            action="manual_update",
            quantity_before=120,
            quantity_after=115,
            recorded_by_id=sample_user.id
        )
        
        summary = service.get_action_summary(sample_product.id)
        
        assert summary["total_orders"] == 1
        assert summary["total_restocks"] == 1
        assert summary["total_manual"] == 1
        assert summary["total_adjustments"] == 0
        # Net change: -5 + 25 - 5 = 15
        assert summary["net_change"] == 15
    
    def test_get_action_summary_net_change_calculation(self, service, sample_product, sample_user):
        """Test that net change is calculated correctly."""
        # Start: 100
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,  # -10
            recorded_by_id=sample_user.id
        )
        
        service.record_stock_change(
            product_id=sample_product.id,
            action="restock",
            quantity_before=90,
            quantity_after=120,  # +30
            recorded_by_id=sample_user.id
        )
        
        summary = service.get_action_summary(sample_product.id)
        
        # Net change: -10 + 30 = 20
        assert summary["net_change"] == 20
    
    def test_get_action_summary_with_date_range(self, service, db_session, sample_product, sample_user):
        """Test action summary with date range filter."""
        now = datetime.utcnow()
        past_date = now - timedelta(days=10)
        
        # Record in the past
        past_record = InventoryHistory(
            product_id=sample_product.id,
            action=InventoryAction.RESTOCK,
            quantity_before=50,
            quantity_after=100,
            quantity_changed=50,
            recorded_by_id=sample_user.id,
            recorded_at=past_date
        )
        db_session.add(past_record)
        db_session.commit()
        
        # Record in the present
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,
            recorded_by_id=sample_user.id
        )
        
        # Get summary for last 5 days only
        start_date = now - timedelta(days=5)
        summary = service.get_action_summary(sample_product.id, start_date=start_date)
        
        assert summary["total_restocks"] == 0  # Past record excluded
        assert summary["total_orders"] == 1  # Recent record included
    
    def test_get_action_summary_product_not_found(self, service):
        """Test that non-existent product raises ValueError."""
        with pytest.raises(ValueError, match="Product with ID 999 not found"):
            service.get_action_summary(999)
    
    def test_get_action_summary_empty_history(self, service, sample_product):
        """Test action summary for product with no history."""
        summary = service.get_action_summary(sample_product.id)
        
        assert summary["total_orders"] == 0
        assert summary["total_restocks"] == 0
        assert summary["net_change"] == 0


class TestGetLowStockHistory:
    """Test get_low_stock_history method."""
    
    def test_get_low_stock_history_identifies_low_stock(self, service, db_session, sample_product, sample_user):
        """Test that products with low stock are identified."""
        # Record a low stock event (below 10 units threshold)
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=15,
            quantity_after=5,  # Below threshold of 10
            recorded_by_id=sample_user.id
        )
        
        low_stock_products = service.get_low_stock_history(days=7)
        
        assert len(low_stock_products) > 0
        assert low_stock_products[0]["product_id"] == sample_product.id
        assert low_stock_products[0]["quantity_at_time"] == 5
    
    def test_get_low_stock_history_respects_date_filter(self, service, db_session, sample_product, sample_user):
        """Test that low stock history respects the date range."""
        old_date = datetime.utcnow() - timedelta(days=15)
        
        # Create old low stock record
        old_record = InventoryHistory(
            product_id=sample_product.id,
            action=InventoryAction.ORDER_PLACED,
            quantity_before=15,
            quantity_after=5,
            quantity_changed=-10,
            recorded_by_id=sample_user.id,
            recorded_at=old_date
        )
        db_session.add(old_record)
        db_session.commit()
        
        # Look for low stock in last 7 days (should not find the old record)
        low_stock_products = service.get_low_stock_history(days=7)
        
        assert len(low_stock_products) == 0
    
    def test_get_low_stock_history_ignores_above_threshold(self, service, sample_product, sample_user):
        """Test that products above threshold are not included."""
        # Record stock above threshold
        service.record_stock_change(
            product_id=sample_product.id,
            action="adjustment",
            quantity_before=100,
            quantity_after=20,  # Still above threshold of 10
            recorded_by_id=sample_user.id
        )
        
        low_stock_products = service.get_low_stock_history(days=7)
        
        assert len(low_stock_products) == 0


class TestGetUserActions:
    """Test get_user_actions method."""
    
    def test_get_user_actions_retrieves_user_recorded_actions(self, service, db_session, sample_product, sample_user):
        """Test retrieving all actions recorded by a specific user."""
        # Create another user
        other_user = User(
            email="other@example.com",
            phone_number="7777777777",
            hashed_password="hashed_pwd",
            full_name="Other User",
            role=UserRole.FARMER,
            is_active=True,
            is_verified=True
        )
        db_session.add(other_user)
        db_session.commit()
        
        # Record by sample_user
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,
            recorded_by_id=sample_user.id
        )
        
        # Record by other_user
        service.record_stock_change(
            product_id=sample_product.id,
            action="restock",
            quantity_before=90,
            quantity_after=120,
            recorded_by_id=other_user.id
        )
        
        # Get actions by sample_user only
        actions = service.get_user_actions(sample_user.id)
        
        assert len(actions) == 1
        assert actions[0].recorded_by_id == sample_user.id
        assert actions[0].action == InventoryAction.ORDER_PLACED
    
    def test_get_user_actions_with_date_range(self, service, db_session, sample_product, sample_user):
        """Test retrieving user actions with date range."""
        now = datetime.utcnow()
        past_date = now - timedelta(days=10)
        
        # Record in past
        past_record = InventoryHistory(
            product_id=sample_product.id,
            action=InventoryAction.RESTOCK,
            quantity_before=50,
            quantity_after=100,
            quantity_changed=50,
            recorded_by_id=sample_user.id,
            recorded_at=past_date
        )
        db_session.add(past_record)
        db_session.commit()
        
        # Record in present
        service.record_stock_change(
            product_id=sample_product.id,
            action="adjustment",
            quantity_before=100,
            quantity_after=95,
            recorded_by_id=sample_user.id
        )
        
        # Get actions from last 5 days
        start_date = now - timedelta(days=5)
        actions = service.get_user_actions(sample_user.id, start_date=start_date)
        
        assert len(actions) == 1
        assert actions[0].action == InventoryAction.ADJUSTMENT
    
    def test_get_user_actions_user_not_found(self, service):
        """Test that non-existent user raises ValueError."""
        with pytest.raises(ValueError, match="User with ID 999 not found"):
            service.get_user_actions(999)
    
    def test_get_user_actions_empty_result(self, service, db_session, sample_user):
        """Test retrieving actions for user with no records."""
        actions = service.get_user_actions(sample_user.id)
        
        assert actions == []


class TestValidateHistoryIntegrity:
    """Test validate_history_integrity method."""
    
    def test_validate_history_integrity_valid(self, service, db_session, sample_product, sample_user):
        """Test validation passes when history matches current stock."""
        # Set initial quantity
        sample_product.available_quantity = 100
        db_session.commit()
        
        # Record changes that should total to 100
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,
            recorded_by_id=sample_user.id
        )
        
        service.record_stock_change(
            product_id=sample_product.id,
            action="restock",
            quantity_before=90,
            quantity_after=100,
            recorded_by_id=sample_user.id
        )
        
        # Update product to match the history
        sample_product.available_quantity = 100
        db_session.commit()
        
        result = service.validate_history_integrity(sample_product.id)
        
        assert result["valid"] is True
        assert result["calculated_stock"] == result["actual_stock"]
        assert result["discrepancy"] == 0
    
    def test_validate_history_integrity_discrepancy(self, service, db_session, sample_product, sample_user):
        """Test validation detects discrepancies."""
        # Record a change
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=85,
            recorded_by_id=sample_user.id
        )
        
        # Set actual stock to something different
        sample_product.available_quantity = 90
        db_session.commit()
        
        result = service.validate_history_integrity(sample_product.id)
        
        assert result["valid"] is False
        assert result["discrepancy"] == 5  # 90 - 85 = 5
    
    def test_validate_history_integrity_product_not_found(self, service):
        """Test that non-existent product raises ValueError."""
        with pytest.raises(ValueError, match="Product with ID 999 not found"):
            service.validate_history_integrity(999)
    
    def test_validate_history_integrity_no_history(self, service, sample_product):
        """Test validation for product with no history."""
        result = service.validate_history_integrity(sample_product.id)
        
        # Should report discrepancy between calculated (0) and actual (100)
        assert result["valid"] is False
        assert result["calculated_stock"] == 0
        assert result["actual_stock"] == 100


class TestExportHistoryCSV:
    """Test export_history_csv method."""
    
    def test_export_history_csv_creates_file(self, service, db_session, sample_product, sample_user, tmp_path):
        """Test that CSV export creates a file."""
        # Create some history records
        service.record_stock_change(
            product_id=sample_product.id,
            action="order_placed",
            quantity_before=100,
            quantity_after=90,
            recorded_by_id=sample_user.id,
            notes="Order #123"
        )
        
        service.record_stock_change(
            product_id=sample_product.id,
            action="restock",
            quantity_before=90,
            quantity_after=120,
            recorded_by_id=sample_user.id,
            notes="Restock delivery"
        )
        
        # Export to CSV
        filepath = str(tmp_path / "export.csv")
        result = service.export_history_csv(sample_product.id, filepath)
        
        assert result is True
        assert os.path.exists(filepath)
    
    def test_export_history_csv_content(self, service, db_session, sample_product, sample_user, tmp_path):
        """Test that CSV export contains correct data."""
        service.record_stock_change(
            product_id=sample_product.id,
            action="adjustment",
            quantity_before=100,
            quantity_after=95,
            recorded_by_id=sample_user.id,
            notes="Inventory count"
        )
        
        filepath = str(tmp_path / "export.csv")
        service.export_history_csv(sample_product.id, filepath)
        
        # Read and verify CSV content
        with open(filepath, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            rows = list(reader)
        
        assert len(rows) == 1
        assert rows[0]["Action"] == "adjustment"
        assert rows[0]["Quantity Before"] == "100"
        assert rows[0]["Quantity After"] == "95"
        assert rows[0]["Change"] == "-5"
        assert rows[0]["Notes"] == "Inventory count"
    
    def test_export_history_csv_product_not_found(self, service, tmp_path):
        """Test that non-existent product raises ValueError."""
        filepath = str(tmp_path / "export.csv")
        
        with pytest.raises(ValueError, match="Product with ID 999 not found"):
            service.export_history_csv(999, filepath)
    
    def test_export_history_csv_empty_history(self, service, sample_product, tmp_path):
        """Test exporting empty history."""
        filepath = str(tmp_path / "export.csv")
        result = service.export_history_csv(sample_product.id, filepath)
        
        assert result is True
        
        # Verify CSV has headers but no data rows
        with open(filepath, "r", encoding="utf-8") as f:
            reader = csv.DictReader(f)
            rows = list(reader)
        
        assert len(rows) == 0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
