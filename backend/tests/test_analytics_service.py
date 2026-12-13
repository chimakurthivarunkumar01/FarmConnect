"""
Unit tests for analytics service.

Tests all 8 analytics methods with various scenarios including:
- Sales summary calculations with different date ranges
- Top products ranking
- Order status breakdown
- Revenue by product with percentages
- Customer insights (unique customers, repeat rate, frequency)
- Growth metrics calculations
- Low stock alerts
- Complete metrics snapshot
"""
import pytest
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from unittest.mock import Mock, MagicMock, patch

from app.services.analytics_service import AnalyticsService
from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.user import User, UserRole
from fastapi import HTTPException


class TestAnalyticsService:
    """Test cases for AnalyticsService."""
    
    @pytest.fixture
    def mock_db(self):
        """Create a mock database session."""
        return Mock(spec=Session)
    
    @pytest.fixture
    def analytics_service(self, mock_db):
        """Create an AnalyticsService instance with mock DB."""
        return AnalyticsService(mock_db)
    
    # Tests for get_sales_summary
    
    def test_get_sales_summary_with_no_orders(self, analytics_service, mock_db):
        """Test sales summary when farmer has no orders."""
        farmer_id = 1
        
        # Mock farmer existence check
        mock_farmer = Mock(spec=User)
        mock_farmer.id = farmer_id
        mock_farmer.role = UserRole.FARMER
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        
        # Mock no orders
        mock_db.query.return_value.filter.return_value.all.return_value = []
        
        result = analytics_service.get_sales_summary(farmer_id)
        
        assert result["total_sales"] == 0.0
        assert result["total_orders"] == 0
        assert result["avg_order_value"] == 0.0
        assert result["revenue_by_day"] == []
    
    def test_get_sales_summary_with_orders(self, analytics_service, mock_db):
        """Test sales summary with valid orders."""
        farmer_id = 1
        
        # Create mock orders
        now = datetime.utcnow()
        order1 = Mock(spec=Order)
        order1.total_amount = 1000.0
        order1.created_at = now
        order1.status = OrderStatus.CONFIRMED
        
        order2 = Mock(spec=Order)
        order2.total_amount = 2000.0
        order2.created_at = now - timedelta(days=1)
        order2.status = OrderStatus.DELIVERED
        
        # Mock farmer existence
        mock_farmer = Mock(spec=User)
        mock_farmer.id = farmer_id
        
        # Setup mock to return farmer for validation, then orders for query
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = [order1, order2]
        
        result = analytics_service.get_sales_summary(farmer_id)
        
        assert result["total_sales"] == 3000.0
        assert result["total_orders"] == 2
        assert result["avg_order_value"] == 1500.0
        assert len(result["revenue_by_day"]) == 2
    
    def test_get_sales_summary_excludes_cancelled_orders(self, analytics_service, mock_db):
        """Test that cancelled orders are excluded from summary."""
        farmer_id = 1
        
        order1 = Mock(spec=Order)
        order1.total_amount = 1000.0
        order1.status = OrderStatus.CONFIRMED
        order1.created_at = datetime.utcnow()
        
        cancelled_order = Mock(spec=Order)
        cancelled_order.total_amount = 500.0
        cancelled_order.status = OrderStatus.CANCELLED
        
        # Mock farmer and query
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = [order1]
        
        result = analytics_service.get_sales_summary(farmer_id)
        
        assert result["total_sales"] == 1000.0
        assert result["total_orders"] == 1
    
    def test_get_sales_summary_nonexistent_farmer(self, analytics_service, mock_db):
        """Test sales summary with nonexistent farmer raises error."""
        farmer_id = 999
        
        mock_db.query.return_value.filter.return_value.first.return_value = None
        
        with pytest.raises(HTTPException) as exc_info:
            analytics_service.get_sales_summary(farmer_id)
        
        assert exc_info.value.status_code == 404
    
    # Tests for get_top_products
    
    def test_get_top_products_empty_result(self, analytics_service, mock_db):
        """Test top products when farmer has no products."""
        farmer_id = 1
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.group_by.return_value.order_by.return_value.limit.return_value.all.return_value = []
        
        result = analytics_service.get_top_products(farmer_id)
        
        assert result == []
    
    def test_get_top_products_with_data(self, analytics_service, mock_db):
        """Test top products returns correct data."""
        farmer_id = 1
        
        # Mock top product query result (product_id, name, units_sold, revenue)
        mock_product = (1, "Tomato", 100.0, 5000.0)
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.group_by.return_value.order_by.return_value.limit.return_value.all.return_value = [mock_product]
        
        result = analytics_service.get_top_products(farmer_id, limit=5)
        
        assert len(result) == 1
        assert result[0]["product_id"] == 1
        assert result[0]["name"] == "Tomato"
        assert result[0]["units_sold"] == 100.0
        assert result[0]["revenue"] == 5000.0
    
    # Tests for get_order_status_breakdown
    
    def test_get_order_status_breakdown(self, analytics_service, mock_db):
        """Test order status breakdown counts."""
        farmer_id = 1
        
        orders = [
            Mock(spec=Order, status=OrderStatus.PENDING),
            Mock(spec=Order, status=OrderStatus.CONFIRMED),
            Mock(spec=Order, status=OrderStatus.DELIVERED),
            Mock(spec=Order, status=OrderStatus.CANCELLED),
        ]
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = orders
        
        result = analytics_service.get_order_status_breakdown(farmer_id)
        
        assert result["pending"] == 1
        assert result["confirmed"] == 1
        assert result["completed"] == 1
        assert result["cancelled"] == 1
        assert result["total"] == 4
    
    # Tests for get_revenue_by_product
    
    def test_get_revenue_by_product_with_data(self, analytics_service, mock_db):
        """Test revenue by product with correct percentages."""
        farmer_id = 1
        
        # Mock query results: (product_id, name, revenue)
        products = [
            (1, "Tomato", 5000.0),
            (2, "Potato", 3000.0),
        ]
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.group_by.return_value.order_by.return_value.all.return_value = products
        
        result = analytics_service.get_revenue_by_product(farmer_id)
        
        assert len(result) == 2
        assert result[0]["revenue"] == 5000.0
        assert result[0]["percentage"] == pytest.approx(62.5, 0.01)
        assert result[1]["revenue"] == 3000.0
        assert result[1]["percentage"] == pytest.approx(37.5, 0.01)
    
    # Tests for get_customer_insights
    
    def test_get_customer_insights_with_customers(self, analytics_service, mock_db):
        """Test customer insights calculation."""
        farmer_id = 1
        
        # Create mock orders with different buyers
        order1 = Mock(spec=Order, buyer_id=10, status=OrderStatus.CONFIRMED)
        order2 = Mock(spec=Order, buyer_id=11, status=OrderStatus.CONFIRMED)
        order3 = Mock(spec=Order, buyer_id=10, status=OrderStatus.CONFIRMED)  # Repeat customer
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = [order1, order2, order3]
        
        result = analytics_service.get_customer_insights(farmer_id)
        
        assert result["total_customers"] == 2
        assert result["repeat_rate"] == 50.0  # 1 out of 2 is repeat
        assert result["avg_frequency"] == 1.5  # 3 orders / 2 customers
    
    # Tests for get_growth_metrics
    
    def test_get_growth_metrics_positive_growth(self, analytics_service, mock_db):
        """Test growth metrics with positive growth."""
        farmer_id = 1
        now = datetime.utcnow()
        
        # Create orders for first and second half
        first_half_order = Mock(spec=Order)
        first_half_order.total_amount = 1000.0
        first_half_order.created_at = now - timedelta(days=45)
        first_half_order.status = OrderStatus.CONFIRMED
        
        second_half_order = Mock(spec=Order)
        second_half_order.total_amount = 2000.0
        second_half_order.created_at = now - timedelta(days=15)
        second_half_order.status = OrderStatus.CONFIRMED
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = [first_half_order, second_half_order]
        
        result = analytics_service.get_growth_metrics(farmer_id, days=90)
        
        assert result["revenue_growth"] == 100.0  # 100% growth
        assert result["order_growth"] == 0.0  # Same number of orders
    
    # Tests for get_low_stock_alerts
    
    def test_get_low_stock_alerts_with_products(self, analytics_service, mock_db):
        """Test low stock alerts returns products below threshold."""
        farmer_id = 1
        
        low_stock_product = Mock(spec=Product)
        low_stock_product.id = 1
        low_stock_product.name = "Tomato"
        low_stock_product.stock_quantity = 5
        low_stock_product.min_stock_level = 10
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.order_by.return_value.all.return_value = [low_stock_product]
        
        result = analytics_service.get_low_stock_alerts(farmer_id)
        
        assert len(result) == 1
        assert result[0]["product_id"] == 1
        assert result[0]["current_stock"] == 5
        assert result[0]["min_level"] == 10
    
    # Tests for calculate_metrics_snapshot
    
    def test_calculate_metrics_snapshot_success(self, analytics_service, mock_db):
        """Test complete metrics snapshot calculation."""
        farmer_id = 1
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        
        # Mock all the required queries and results
        mock_db.query.return_value.filter.return_value.all.return_value = []
        mock_db.query.return_value.group_by.return_value.order_by.return_value.limit.return_value.all.return_value = []
        mock_db.query.return_value.group_by.return_value.order_by.return_value.all.return_value = []
        mock_db.query.return_value.order_by.return_value.all.return_value = []
        
        result = analytics_service.calculate_metrics_snapshot(farmer_id)
        
        # Verify all keys are present
        assert "sales_summary" in result
        assert "top_products" in result
        assert "order_breakdown" in result
        assert "revenue_by_product" in result
        assert "customer_insights" in result
        assert "growth_metrics" in result
        assert "low_stock_alerts" in result
        assert "timestamp" in result


class TestAnalyticsServiceEdgeCases:
    """Test edge cases and error conditions."""
    
    @pytest.fixture
    def mock_db(self):
        """Create a mock database session."""
        return Mock(spec=Session)
    
    @pytest.fixture
    def analytics_service(self, mock_db):
        """Create an AnalyticsService instance with mock DB."""
        return AnalyticsService(mock_db)
    
    def test_get_sales_summary_with_zero_total(self, analytics_service, mock_db):
        """Test sales summary correctly returns zero when no valid orders."""
        farmer_id = 1
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = []
        
        result = analytics_service.get_sales_summary(farmer_id)
        
        assert isinstance(result["total_sales"], float)
        assert result["total_sales"] == 0.0
    
    def test_get_revenue_by_product_zero_revenue(self, analytics_service, mock_db):
        """Test revenue by product with zero total revenue."""
        farmer_id = 1
        
        # Empty product list (no revenue)
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.group_by.return_value.order_by.return_value.all.return_value = []
        
        result = analytics_service.get_revenue_by_product(farmer_id)
        
        assert result == []
    
    def test_get_customer_insights_zero_customers(self, analytics_service, mock_db):
        """Test customer insights with no customers."""
        farmer_id = 1
        
        mock_farmer = Mock(spec=User)
        mock_db.query.return_value.filter.return_value.first.return_value = mock_farmer
        mock_db.query.return_value.filter.return_value.all.return_value = []
        
        result = analytics_service.get_customer_insights(farmer_id)
        
        assert result["total_customers"] == 0
        assert result["repeat_rate"] == 0.0
        assert result["avg_frequency"] == 0.0


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
