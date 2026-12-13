"""
Sales Dashboard API endpoints.

Provides comprehensive dashboard metrics for farmers including sales summary,
top products, revenue breakdown, customer insights, growth metrics, and alerts.
"""
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from datetime import datetime
from typing import Optional

from app.core.database import get_db
from app.core.dependencies import get_current_user, require_farmer
from app.models.user import User
from app.services.analytics_service import AnalyticsService
from pydantic import BaseModel

router = APIRouter(prefix="/api/dashboard", tags=["dashboard"])


# ============================================================================
# RESPONSE SCHEMAS
# ============================================================================

class SalesSummaryData(BaseModel):
    """Sales summary data."""
    total_sales: float
    total_orders: int
    avg_order_value: float
    revenue_by_day: list


class TopProduct(BaseModel):
    """Top product data."""
    product_id: int
    name: str
    units_sold: float
    revenue: float


class OrderStatusData(BaseModel):
    """Order status breakdown."""
    pending: int
    confirmed: int
    completed: int
    cancelled: int
    total: int


class RevenueItem(BaseModel):
    """Revenue breakdown item."""
    product_id: int
    name: str
    revenue: float
    percentage: float


class CustomerInsights(BaseModel):
    """Customer insights data."""
    total_customers: int
    repeat_rate: float
    avg_frequency: float


class GrowthMetrics(BaseModel):
    """Growth metrics data."""
    mom_growth: float
    revenue_growth: float
    order_growth: float


class LowStockAlert(BaseModel):
    """Low stock alert data."""
    product_id: int
    name: str
    current_stock: int
    min_level: int


class AlertsData(BaseModel):
    """Alerts section."""
    low_stock: list[LowStockAlert]
    pending_orders: int


class DashboardSummaryResponse(BaseModel):
    """Complete sales dashboard summary response."""
    timestamp: str
    period_days: int
    sales_summary: SalesSummaryData
    top_products: list[TopProduct]
    order_status: OrderStatusData
    revenue_breakdown: list[RevenueItem]
    customer_insights: CustomerInsights
    growth_metrics: GrowthMetrics
    alerts: AlertsData


# ============================================================================
# ENDPOINTS
# ============================================================================

@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    days: int = Query(30, ge=1, le=365, description="Number of days to look back for metrics"),
    current_user: User = Depends(require_farmer),
    db: Session = Depends(get_db)
):
    """
    GET /api/dashboard/summary
    
    Get complete sales dashboard summary with all key metrics.
    
    Query Parameters:
    - days: Number of days to look back for metrics (default 30, max 365)
    
    Returns: Complete dashboard data with:
    - timestamp: ISO datetime of calculation
    - period_days: Number of days analyzed
    - sales_summary: Total sales, orders, average order value, daily revenue trend
    - top_products: Best-selling products with units sold and revenue
    - order_status: Breakdown of orders by status
    - revenue_breakdown: Revenue contribution by product with percentages
    - customer_insights: Total customers, repeat rate, average frequency
    - growth_metrics: MOM growth, revenue growth, order growth
    - alerts: Low stock warnings and pending order count
    
    Requires: Farmer role
    """
    try:
        # Initialize analytics service
        analytics = AnalyticsService(db)
        
        # Get complete metrics snapshot from analytics service
        metrics_snapshot = analytics.calculate_metrics_snapshot(current_user.id)
        
        # Build dashboard response
        dashboard_data = {
            "timestamp": datetime.utcnow().isoformat(),
            "period_days": days,
            "sales_summary": {
                "total_sales": metrics_snapshot["sales_summary"]["total_sales"],
                "total_orders": metrics_snapshot["sales_summary"]["total_orders"],
                "avg_order_value": metrics_snapshot["sales_summary"]["avg_order_value"],
                "revenue_by_day": metrics_snapshot["sales_summary"]["revenue_by_day"]
            },
            "top_products": [
                {
                    "product_id": product["product_id"],
                    "name": product["name"],
                    "units_sold": product["units_sold"],
                    "revenue": product["revenue"]
                }
                for product in metrics_snapshot["top_products"]
            ],
            "order_status": {
                "pending": metrics_snapshot["order_breakdown"]["pending"],
                "confirmed": metrics_snapshot["order_breakdown"]["confirmed"],
                "completed": metrics_snapshot["order_breakdown"]["completed"],
                "cancelled": metrics_snapshot["order_breakdown"]["cancelled"],
                "total": metrics_snapshot["order_breakdown"]["total"]
            },
            "revenue_breakdown": [
                {
                    "product_id": item["product_id"],
                    "name": item["name"],
                    "revenue": item["revenue"],
                    "percentage": item["percentage"]
                }
                for item in metrics_snapshot["revenue_by_product"]
            ],
            "customer_insights": {
                "total_customers": metrics_snapshot["customer_insights"]["total_customers"],
                "repeat_rate": metrics_snapshot["customer_insights"]["repeat_rate"],
                "avg_frequency": metrics_snapshot["customer_insights"]["avg_frequency"]
            },
            "growth_metrics": {
                "mom_growth": metrics_snapshot["growth_metrics"]["mom_growth"],
                "revenue_growth": metrics_snapshot["growth_metrics"]["revenue_growth"],
                "order_growth": metrics_snapshot["growth_metrics"]["order_growth"]
            },
            "alerts": {
                "low_stock": [
                    {
                        "product_id": alert["product_id"],
                        "name": alert["name"],
                        "current_stock": alert["current_stock"],
                        "min_level": alert["min_level"]
                    }
                    for alert in metrics_snapshot["low_stock_alerts"]
                ],
                "pending_orders": metrics_snapshot["order_breakdown"]["pending"]
            }
        }
        
        return DashboardSummaryResponse(**dashboard_data)
        
    except HTTPException:
        # Re-raise HTTP exceptions from analytics service
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to generate dashboard summary: {str(e)}"
        )


class MonthlySalesResponse(BaseModel):
    """12-month sales trend response."""
    months: list


@router.get("/sales/12-month", response_model=MonthlySalesResponse)
def get_12_month_sales_trend(
    current_user: User = Depends(require_farmer),
    db: Session = Depends(get_db)
):
    """
    GET /api/dashboard/sales/12-month
    
    Get 12-month sales trend for the current year.
    
    Returns: Monthly sales data with:
    - months: List of objects containing {month: string, sales: float}
      Months are in chronological order (January through December)
      Includes months with zero sales
    
    Requires: Farmer role
    """
    try:
        analytics = AnalyticsService(db)
        return analytics.get_12_month_sales(current_user.id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to calculate 12-month sales: {str(e)}"
        )
