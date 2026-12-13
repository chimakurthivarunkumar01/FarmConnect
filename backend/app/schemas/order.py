"""
Pydantic schemas for order operations.
"""
from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
from app.models.order import OrderStatus


class OrderItemCreate(BaseModel):
    """Create order item schema."""
    product_id: int
    quantity: float = Field(gt=0)
    unit_price: float = Field(gt=0)


class OrderItemResponse(OrderItemCreate):
    """Order item response schema."""
    id: int
    order_id: int
    total_price: float
    batch_number: Optional[str] = None
    
    class Config:
        from_attributes = True


class FarmerBuyerInfo(BaseModel):
    """Farmer/Buyer info for order response."""
    id: int
    full_name: str
    email: str
    phone_number: Optional[str] = None
    
    class Config:
        from_attributes = True


class OrderCreate(BaseModel):
    """Create order schema."""
    seller_id: int
    items: List[OrderItemCreate]
    delivery_address_id: int
    notes: Optional[str] = None


class OrderUpdate(BaseModel):
    """Update order schema."""
    status: Optional[OrderStatus] = None
    notes: Optional[str] = None


class OrderResponse(BaseModel):
    """Order response schema."""
    id: int
    order_number: str
    seller_id: int
    buyer_id: int
    status: OrderStatus
    total_amount: float
    tax_amount: float
    transportation_cost: float
    packaging_charges: float
    landed_cost: Optional[float] = None
    payment_status: str
    delivery_date: Optional[datetime] = None
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime
    items: List[OrderItemResponse] = []
    seller: Optional[FarmerBuyerInfo] = None
    buyer: Optional[FarmerBuyerInfo] = None
    
    class Config:
        from_attributes = True


class QuotationItemCreate(BaseModel):
    """Create quotation item schema."""
    product_id: int
    quantity: float = Field(gt=0)
    quoted_price: Optional[float] = None


class QuotationCreate(BaseModel):
    """Create quotation schema."""
    buyer_id: int
    items: List[QuotationItemCreate]
    expiry_date: Optional[datetime] = None
    notes: Optional[str] = None


class QuotationResponse(BaseModel):
    """Quotation response schema."""
    id: int
    quotation_number: str
    seller_id: int
    buyer_id: int
    status: str
    expiry_date: Optional[datetime] = None
    created_at: datetime
    
    class Config:
        from_attributes = True
