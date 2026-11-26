"""
Payments and Invoices API endpoints.
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime
from app.core.database import get_db
from app.core.dependencies import get_current_user
from app.models.user import User
from app.models.payment import Payment, Invoice
from app.models.order import Order
import random
import string

router = APIRouter(prefix="/api/payments", tags=["payments"])

@router.post("/initialize")
def initialize_payment(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Initialize Razorpay payment."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Demo: Generate mock payment order
    razorpay_order_id = ''.join(random.choices(string.ascii_uppercase + string.digits, k=12))
    
    return {
        "razorpay_order_id": razorpay_order_id,
        "amount": int(order.total_amount * 100),  # In paise
        "currency": "INR",
        "receipt": f"order_{order_id}",
        "note": "FarmConnect Payment",
        "mode": "test",
        "key_id": "rzp_test_demo_key"
    }

@router.post("/verify")
def verify_payment(
    razorpay_payment_id: str,
    razorpay_order_id: str,
    razorpay_signature: str,
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Verify payment with Razorpay."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Demo: Create payment record
    payment = Payment(
        order_id=order_id,
        amount=order.total_amount,
        payment_method="razorpay",
        razorpay_payment_id=razorpay_payment_id,
        razorpay_order_id=razorpay_order_id,
        status="success",
        transaction_date=datetime.utcnow()
    )
    
    db.add(payment)
    db.commit()
    db.refresh(payment)
    
    return {
        "status": "success",
        "message": "Payment verified successfully",
        "payment_id": payment.id,
        "transaction_id": razorpay_payment_id,
        "amount": order.total_amount
    }

@router.get("", response_model=list[dict])
def list_payments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List user's payments."""
    payments = db.query(Payment).join(Order).filter(
        Order.buyer_id == current_user.id
    ).all()
    
    return [
        {
            "id": p.id,
            "order_id": p.order_id,
            "amount": p.amount,
            "status": p.status,
            "transaction_date": p.transaction_date,
            "payment_method": p.payment_method
        }
        for p in payments
    ]

@router.post("/invoices/{order_id}")
def generate_invoice(
    order_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Generate invoice for order."""
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Order not found")
    
    if order.buyer_id != current_user.id and current_user.role.value != "admin":
        raise HTTPException(status_code=403, detail="Not authorized")
    
    invoice_number = f"FC-{order_id:06d}"
    
    invoice = Invoice(
        order_id=order_id,
        invoice_number=invoice_number,
        amount=order.total_amount,
        gst=round(order.total_amount * 0.05, 2),  # 5% demo GST
        total_amount=round(order.total_amount * 1.05, 2),
        status="issued",
        issued_date=datetime.utcnow()
    )
    
    db.add(invoice)
    db.commit()
    db.refresh(invoice)
    
    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice_number,
        "order_id": order_id,
        "amount": order.total_amount,
        "gst": invoice.gst,
        "total_amount": invoice.total_amount,
        "issued_date": invoice.issued_date,
        "status": "issued",
        "download_url": f"/api/payments/invoices/{invoice.id}/download"
    }

@router.get("/invoices/{invoice_id}")
def get_invoice(
    invoice_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get invoice details."""
    invoice = db.query(Invoice).filter(Invoice.id == invoice_id).first()
    if not invoice:
        raise HTTPException(status_code=404, detail="Invoice not found")
    
    return {
        "invoice_id": invoice.id,
        "invoice_number": invoice.invoice_number,
        "order_id": invoice.order_id,
        "amount": invoice.amount,
        "gst": invoice.gst,
        "total_amount": invoice.total_amount,
        "issued_date": invoice.issued_date,
        "status": invoice.status
    }
