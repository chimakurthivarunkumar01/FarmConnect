"""
Analytics service for sales dashboard calculations.

Provides methods for calculating key metrics such as sales summaries, revenue trends,
product performance, customer insights, and growth metrics for farmer dashboards.
"""
import logging
from typing import Dict, List, Optional
from datetime import datetime, timedelta
from sqlalchemy.orm import Session
from sqlalchemy import and_, func, desc
from fastapi import HTTPException, status

from app.models.order import Order, OrderItem, OrderStatus
from app.models.product import Product
from app.models.user import User

logger = logging.getLogger(__name__)


class AnalyticsService:
    """Service for calculating analytics and metrics for sales dashboard."""
    
    def __init__(self, db: Session):
        """Initialize with database session.
        
        Args:
            db: SQLAlchemy database session
        """
        self.db = db
    
    def get_sales_summary(self, farmer_id: int, days: int = 30) -> Dict:
        """Calculate sales summary for farmer dashboard.
        
        Returns total sales, order count, average order value, and daily revenue trend
        for the specified period.
        
        Args:
            farmer_id: Farmer/seller ID to get summary for
            days: Number of days to look back (default 30)
            
        Returns:
            Dictionary containing:
            - total_sales: float (total revenue in period)
            - total_orders: int (number of orders)
            - avg_order_value: float (average revenue per order)
            - revenue_by_day: List[dict] with keys {date, revenue}
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Calculate date range
            end_date = datetime.utcnow()
            start_date = end_date - timedelta(days=days)
            
            # Query orders for the farmer in the period
            orders = self.db.query(Order).filter(
                and_(
                    Order.seller_id == farmer_id,
                    Order.created_at >= start_date,
                    Order.created_at <= end_date,
                    Order.status != OrderStatus.CANCELLED
                )
            ).all()
            
            # Calculate totals
            total_sales = sum(order.total_amount for order in orders)
            total_orders = len(orders)
            avg_order_value = total_sales / total_orders if total_orders > 0 else 0.0
            
            # Build daily revenue trend
            revenue_by_day = {}
            for order in orders:
                date_key = order.created_at.date().isoformat()
                if date_key not in revenue_by_day:
                    revenue_by_day[date_key] = 0.0
                revenue_by_day[date_key] += order.total_amount
            
            # Sort by date and convert to list of dicts
            revenue_trend = [
                {"date": date, "revenue": float(revenue)}
                for date, revenue in sorted(revenue_by_day.items())
            ]
            
            logger.info(
                f"Sales summary for farmer {farmer_id} ({days} days): "
                f"total_sales={total_sales}, orders={total_orders}, avg={avg_order_value}"
            )
            
            return {
                "total_sales": float(total_sales),
                "total_orders": total_orders,
                "avg_order_value": float(avg_order_value),
                "revenue_by_day": revenue_trend
            }
            
        except Exception as e:
            error_msg = f"Failed to calculate sales summary: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_top_products(self, farmer_id: int, limit: int = 5) -> List[Dict]:
        """Get best-selling products for farmer.
        
        Returns list of products sorted by units sold (descending).
        
        Args:
            farmer_id: Farmer/seller ID
            limit: Maximum number of products to return (default 5)
            
        Returns:
            List of dicts with keys:
            - product_id: int
            - name: str
            - units_sold: float
            - revenue: float
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Query order items for products sold by farmer
            top_products = self.db.query(
                OrderItem.product_id,
                Product.name,
                func.sum(OrderItem.quantity).label("units_sold"),
                func.sum(OrderItem.total_price).label("revenue")
            ).join(
                Product, OrderItem.product_id == Product.id
            ).join(
                Order, OrderItem.order_id == Order.id
            ).filter(
                and_(
                    Product.seller_id == farmer_id,
                    Order.status != OrderStatus.CANCELLED
                )
            ).group_by(
                OrderItem.product_id,
                Product.name
            ).order_by(
                desc("units_sold")
            ).limit(limit).all()
            
            result = [
                {
                    "product_id": product[0],
                    "name": product[1],
                    "units_sold": float(product[2] or 0),
                    "revenue": float(product[3] or 0)
                }
                for product in top_products
            ]
            
            logger.info(f"Top {limit} products for farmer {farmer_id}: found {len(result)}")
            return result
            
        except Exception as e:
            error_msg = f"Failed to fetch top products: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_order_status_breakdown(self, farmer_id: int) -> Dict:
        """Get count of orders by status.
        
        Returns breakdown of all orders by their current status.
        
        Args:
            farmer_id: Farmer/seller ID
            
        Returns:
            Dictionary containing:
            - pending: int
            - confirmed: int
            - completed: int (shipped + delivered)
            - cancelled: int
            - total: int
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Query all orders by status
            orders = self.db.query(Order).filter(
                Order.seller_id == farmer_id
            ).all()
            
            # Count by status
            status_counts = {
                "pending": 0,
                "confirmed": 0,
                "completed": 0,
                "cancelled": 0
            }
            
            for order in orders:
                if order.status == OrderStatus.CANCELLED:
                    status_counts["cancelled"] += 1
                elif order.status in [OrderStatus.CONFIRMED, OrderStatus.ACCEPTED]:
                    status_counts["confirmed"] += 1
                elif order.status in [OrderStatus.DELIVERED, OrderStatus.SHIPPED]:
                    status_counts["completed"] += 1
                elif order.status == OrderStatus.PENDING:
                    status_counts["pending"] += 1
            
            status_counts["total"] = len(orders)
            
            logger.info(f"Order status breakdown for farmer {farmer_id}: {status_counts}")
            return status_counts
            
        except Exception as e:
            error_msg = f"Failed to get order status breakdown: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_revenue_by_product(self, farmer_id: int) -> List[Dict]:
        """Get revenue contribution by product.
        
        Returns products sorted by revenue (descending) with percentage contribution.
        
        Args:
            farmer_id: Farmer/seller ID
            
        Returns:
            List of dicts with keys:
            - product_id: int
            - name: str
            - revenue: float
            - percentage: float (% of total revenue)
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Query revenue by product (non-cancelled orders)
            revenue_by_product = self.db.query(
                OrderItem.product_id,
                Product.name,
                func.sum(OrderItem.total_price).label("revenue")
            ).join(
                Product, OrderItem.product_id == Product.id
            ).join(
                Order, OrderItem.order_id == Order.id
            ).filter(
                and_(
                    Product.seller_id == farmer_id,
                    Order.status != OrderStatus.CANCELLED
                )
            ).group_by(
                OrderItem.product_id,
                Product.name
            ).order_by(
                desc("revenue")
            ).all()
            
            # Calculate total revenue for percentage calculation
            total_revenue = sum(item[2] or 0 for item in revenue_by_product)
            
            result = []
            for product_id, name, revenue in revenue_by_product:
                revenue = float(revenue or 0)
                percentage = (revenue / total_revenue * 100) if total_revenue > 0 else 0.0
                result.append({
                    "product_id": product_id,
                    "name": name,
                    "revenue": revenue,
                    "percentage": float(percentage)
                })
            
            logger.info(f"Revenue breakdown for farmer {farmer_id}: {len(result)} products")
            return result
            
        except Exception as e:
            error_msg = f"Failed to get revenue by product: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_customer_insights(self, farmer_id: int) -> Dict:
        """Get customer-related insights.
        
        Returns total unique customers, repeat customer rate, and average order frequency.
        
        Args:
            farmer_id: Farmer/seller ID
            
        Returns:
            Dictionary containing:
            - total_customers: int (unique buyers)
            - repeat_rate: float (percentage of repeat customers)
            - avg_frequency: float (average orders per customer)
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Get all orders for farmer
            orders = self.db.query(Order).filter(
                and_(
                    Order.seller_id == farmer_id,
                    Order.status != OrderStatus.CANCELLED
                )
            ).all()
            
            # Count unique buyers
            unique_buyers = set()
            buyer_order_counts = {}
            
            for order in orders:
                unique_buyers.add(order.buyer_id)
                buyer_order_counts[order.buyer_id] = buyer_order_counts.get(order.buyer_id, 0) + 1
            
            total_customers = len(unique_buyers)
            
            # Calculate repeat customer rate (customers with 2+ orders)
            repeat_customers = sum(1 for count in buyer_order_counts.values() if count >= 2)
            repeat_rate = (repeat_customers / total_customers * 100) if total_customers > 0 else 0.0
            
            # Calculate average order frequency
            avg_frequency = len(orders) / total_customers if total_customers > 0 else 0.0
            
            logger.info(
                f"Customer insights for farmer {farmer_id}: "
                f"total={total_customers}, repeat_rate={repeat_rate}%, avg_frequency={avg_frequency}"
            )
            
            return {
                "total_customers": total_customers,
                "repeat_rate": float(repeat_rate),
                "avg_frequency": float(avg_frequency)
            }
            
        except Exception as e:
            error_msg = f"Failed to get customer insights: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_growth_metrics(self, farmer_id: int, days: int = 90) -> Dict:
        """Calculate growth metrics over time period.
        
        Returns month-over-month growth for revenue and orders.
        
        Args:
            farmer_id: Farmer/seller ID
            days: Number of days to analyze (default 90 for 3 months)
            
        Returns:
            Dictionary containing:
            - mom_growth: float (month-over-month growth as percentage)
            - revenue_growth: float (% change in revenue from first to second half)
            - order_growth: float (% change in order count from first to second half)
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            end_date = datetime.utcnow()
            start_date = end_date - timedelta(days=days)
            
            # Get orders in the period
            orders = self.db.query(Order).filter(
                and_(
                    Order.seller_id == farmer_id,
                    Order.created_at >= start_date,
                    Order.created_at <= end_date,
                    Order.status != OrderStatus.CANCELLED
                )
            ).all()
            
            # Split into two halves
            mid_date = start_date + timedelta(days=days // 2)
            first_half_orders = [o for o in orders if o.created_at < mid_date]
            second_half_orders = [o for o in orders if o.created_at >= mid_date]
            
            # Calculate metrics for each half
            first_half_revenue = sum(o.total_amount for o in first_half_orders)
            second_half_revenue = sum(o.total_amount for o in second_half_orders)
            
            first_half_count = len(first_half_orders)
            second_half_count = len(second_half_orders)
            
            # Calculate growth percentages
            revenue_growth = 0.0
            if first_half_revenue > 0:
                revenue_growth = ((second_half_revenue - first_half_revenue) / first_half_revenue) * 100
            
            order_growth = 0.0
            if first_half_count > 0:
                order_growth = ((second_half_count - first_half_count) / first_half_count) * 100
            
            # MOM growth (average of revenue and order growth)
            mom_growth = (revenue_growth + order_growth) / 2
            
            logger.info(
                f"Growth metrics for farmer {farmer_id} ({days} days): "
                f"mom={mom_growth}%, revenue={revenue_growth}%, orders={order_growth}%"
            )
            
            return {
                "mom_growth": float(mom_growth),
                "revenue_growth": float(revenue_growth),
                "order_growth": float(order_growth)
            }
            
        except Exception as e:
            error_msg = f"Failed to calculate growth metrics: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def get_low_stock_alerts(self, farmer_id: int) -> List[Dict]:
        """Get products below minimum stock level.
        
        Returns list of products with current stock below configured minimum.
        
        Args:
            farmer_id: Farmer/seller ID
            
        Returns:
            List of dicts with keys:
            - product_id: int
            - name: str
            - current_stock: int
            - min_level: int
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Query products below minimum stock
            low_stock_products = self.db.query(Product).filter(
                and_(
                    Product.seller_id == farmer_id,
                    Product.is_active == True,
                    Product.stock_quantity < Product.min_stock_level
                )
            ).order_by(
                desc(Product.min_stock_level - Product.stock_quantity)
            ).all()
            
            result = [
                {
                    "product_id": product.id,
                    "name": product.name,
                    "current_stock": int(product.stock_quantity),
                    "min_level": product.min_stock_level
                }
                for product in low_stock_products
            ]
            
            logger.info(f"Low stock alerts for farmer {farmer_id}: found {len(result)} products")
            return result
            
        except Exception as e:
            error_msg = f"Failed to get low stock alerts: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    def calculate_metrics_snapshot(self, farmer_id: int) -> Dict:
        """Calculate complete dashboard snapshot with all key metrics.
        
        Combines all analytics methods to provide comprehensive dashboard data.
        
        Args:
            farmer_id: Farmer/seller ID
            
        Returns:
            Dictionary containing all dashboard metrics:
            - sales_summary: Dict from get_sales_summary()
            - top_products: List from get_top_products()
            - order_breakdown: Dict from get_order_status_breakdown()
            - revenue_by_product: List from get_revenue_by_product()
            - customer_insights: Dict from get_customer_insights()
            - growth_metrics: Dict from get_growth_metrics()
            - low_stock_alerts: List from get_low_stock_alerts()
            
        Raises:
            HTTPException: If farmer doesn't exist or calculation fails
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            logger.info(f"Calculating complete metrics snapshot for farmer {farmer_id}")
            
            # Gather all metrics
            snapshot = {
                "sales_summary": self.get_sales_summary(farmer_id),
                "top_products": self.get_top_products(farmer_id),
                "order_breakdown": self.get_order_status_breakdown(farmer_id),
                "revenue_by_product": self.get_revenue_by_product(farmer_id),
                "customer_insights": self.get_customer_insights(farmer_id),
                "growth_metrics": self.get_growth_metrics(farmer_id),
                "low_stock_alerts": self.get_low_stock_alerts(farmer_id),
                "timestamp": datetime.utcnow().isoformat()
            }
            
            logger.info(f"Metrics snapshot calculated successfully for farmer {farmer_id}")
            return snapshot
            
        except HTTPException:
            # Re-raise HTTP exceptions as-is
            raise
        except Exception as e:
            error_msg = f"Failed to calculate metrics snapshot: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    # Private helper methods
    
    def get_12_month_sales(self, farmer_id: int) -> Dict:
        """Calculate 12-month sales trend for current year.
        
        Returns monthly sales data for all 12 months of the current year,
        including months with zero sales.
        
        Args:
            farmer_id: Farmer/seller ID to get data for
            
        Returns:
            Dictionary containing:
            - months: List[dict] with keys {month: str, sales: float}
              Months are in chronological order (January through December)
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        self._validate_farmer_exists(farmer_id)
        
        try:
            # Get current year
            current_year = datetime.utcnow().year
            
            # Month names
            month_names = [
                "January", "February", "March", "April", "May", "June",
                "July", "August", "September", "October", "November", "December"
            ]
            
            # Initialize all months with zero sales
            monthly_sales = {i: 0.0 for i in range(1, 13)}
            
            # Query orders for farmer in current year (excluding cancelled)
            orders = self.db.query(Order).filter(
                and_(
                    Order.seller_id == farmer_id,
                    func.year(Order.created_at) == current_year,
                    Order.status != OrderStatus.CANCELLED
                )
            ).all()
            
            # Aggregate sales by month
            for order in orders:
                month = order.created_at.month
                monthly_sales[month] += order.total_amount
            
            # Build response with month names and sales
            result = {
                "months": [
                    {
                        "month": month_names[i - 1],  # i is 1-indexed
                        "sales": float(monthly_sales[i])
                    }
                    for i in range(1, 13)
                ]
            }
            
            logger.info(
                f"12-month sales data for farmer {farmer_id}, year {current_year}: "
                f"total={sum(monthly_sales.values())}"
            )
            
            return result
            
        except HTTPException:
            raise
        except Exception as e:
            error_msg = f"Failed to calculate 12-month sales for farmer {farmer_id}: {str(e)}"
            logger.error(error_msg)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=error_msg
            )
    
    # Private helper methods
    
    def _validate_farmer_exists(self, farmer_id: int) -> None:
        """Validate that farmer exists.
        
        Args:
            farmer_id: Farmer/seller ID to validate
            
        Raises:
            HTTPException: If farmer doesn't exist
        """
        farmer = self.db.query(User).filter(
            and_(
                User.id == farmer_id,
                User.role == "farmer"
            )
        ).first()
        
        if not farmer:
            error_msg = f"Farmer with ID {farmer_id} not found"
            logger.warning(error_msg)
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=error_msg
            )
