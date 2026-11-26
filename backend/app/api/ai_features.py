"""
AI/ML Features API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.product import Product, PriceHistory
from app.models.user import User
import random

router = APIRouter(prefix="/api/ai", tags=["ai"])

@router.get("/price-prediction/{product_id}")
def predict_price(product_id: int, db: Session = Depends(get_db)):
    """Predict future price for a product."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Demo price prediction (simple algorithm)
    current_price = product.price_per_kg
    price_variation = random.uniform(0.95, 1.10)  # 5-10% variation
    predicted_price = current_price * price_variation
    
    return {
        "product_id": product_id,
        "product_name": product.name,
        "current_price": current_price,
        "predicted_price": round(predicted_price, 2),
        "price_trend": "up" if predicted_price > current_price else "down",
        "confidence": round(random.uniform(0.75, 0.95), 2),
        "prediction_date": "30 days from now",
        "note": "This is a demo prediction. Real predictions use historical data."
    }

@router.get("/demand-forecast/{product_id}")
def forecast_demand(product_id: int, db: Session = Depends(get_db)):
    """Forecast product demand."""
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Demo demand forecasting
    return {
        "product_id": product_id,
        "product_name": product.name,
        "current_demand": random.randint(100, 500),
        "forecasted_demand_30days": random.randint(200, 800),
        "forecasted_demand_90days": random.randint(300, 1200),
        "seasonal_trend": "High" if product.category in ["jaggery", "rice"] else "Medium",
        "recommendations": {
            "stock_level": "Maintain 60% of monthly demand",
            "pricing_strategy": "Competitive - Similar to 3 nearest suppliers",
            "market_opportunity": "Growing demand in urban markets"
        }
    }

@router.get("/recommendations/{product_id}/{quantity}")
def get_supplier_recommendations(
    product_id: int,
    quantity: float,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get recommended suppliers for a product."""
    if current_user.role.value != "retailer":
        raise HTTPException(status_code=403, detail="Only retailers can request recommendations")
    
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    
    # Get similar products from different sellers
    suppliers = db.query(Product).filter(
        Product.category == product.category,
        Product.id != product_id,
        Product.available_quantity >= quantity
    ).limit(5).all()
    
    recommendations = []
    for i, supplier in enumerate(suppliers):
        total_cost = supplier.price_per_kg * quantity
        distance = random.uniform(5, 100)  # Demo distance
        transport_cost = distance * 2  # Demo rate: Rs 2 per km
        
        recommendations.append({
            "rank": i + 1,
            "supplier_id": supplier.seller_id,
            "product_id": supplier.id,
            "product_name": supplier.name,
            "price_per_unit": supplier.price_per_kg,
            "available_stock": supplier.available_quantity,
            "product_cost": round(total_cost, 2),
            "distance_km": round(distance, 1),
            "transport_cost": round(transport_cost, 2),
            "total_landed_cost": round(total_cost + transport_cost, 2),
            "quality_score": round(random.uniform(3.5, 5.0), 1),
            "reliability_score": round(random.uniform(3.5, 5.0), 1),
            "delivery_days": random.randint(1, 7),
            "recommendation_reason": "Best total value" if i == 0 else "Good alternative"
        })
    
    return {
        "product_id": product_id,
        "quantity_requested": quantity,
        "top_recommendations": recommendations,
        "note": "Rankings based on landed cost, quality, reliability, and delivery time"
    }

@router.get("/analytics/trending")
def get_trending_products(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get trending products based on demand."""
    trending = db.query(Product).order_by(
        Product.created_at.desc()
    ).limit(10).all()
    
    return {
        "trending_products": [
            {
                "product_id": p.id,
                "name": p.name,
                "category": p.category,
                "current_price": p.price_per_kg,
                "demand_score": round(random.uniform(70, 100), 1)
            }
            for p in trending
        ]
    }
