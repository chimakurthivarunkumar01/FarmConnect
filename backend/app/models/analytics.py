"""
Analytics and forecasting models.
"""
from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, JSON
from app.core.database import Base


class DemandForecast(Base):
    """Demand forecast model."""
    __tablename__ = "demand_forecasts"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    month = Column(Integer)  # 1-12
    year = Column(Integer)
    forecasted_demand = Column(Float)
    historical_average = Column(Float)
    forecast_confidence = Column(Float)  # 0-1
    generated_date = Column(DateTime, default=datetime.utcnow)


class PricePrediction(Base):
    """AI price prediction model."""
    __tablename__ = "price_predictions"
    
    id = Column(Integer, primary_key=True, index=True)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=False)
    month = Column(Integer)
    year = Column(Integer)
    predicted_price = Column(Float)
    prediction_confidence = Column(Float)  # 0-1
    trend = Column(String(50))  # up, down, stable
    min_price = Column(Float)
    max_price = Column(Float)
    generated_date = Column(DateTime, default=datetime.utcnow)
