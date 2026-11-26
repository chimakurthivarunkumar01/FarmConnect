"""
Database seeding script with sample data.
"""
import sys
sys.path.insert(0, "/app")

from sqlalchemy.orm import Session
from app.core.database import SessionLocal, engine, Base
from app.core.security import hash_password
from app.models.user import User, UserRole, Address
from datetime import datetime

def seed_database():
    """Seed database with sample data."""
    
    # Create tables
    Base.metadata.create_all(bind=engine)
    
    db = SessionLocal()
    
    try:
        # Clear existing data (optional - remove in production)
        # db.query(User).delete()
        
        # Admin user
        admin = User(
            email="admin@farmconnect.in",
            phone_number="+919876543210",
            full_name="Admin User",
            hashed_password=hash_password("admin123456"),
            role=UserRole.ADMIN,
            is_active=True,
            is_verified=True
        )
        db.add(admin)
        
        # Farmer demo accounts
        farmers = []
        for i in range(1, 11):
            farmer = User(
                email=f"farmer{i}@demo.farmconnect.in",
                phone_number=f"+9199999000{i:02d}",
                full_name=f"Demo Farmer {i}",
                hashed_password=hash_password("demo123456"),
                role=UserRole.FARMER,
                is_active=True,
                is_verified=False
            )
            db.add(farmer)
            farmers.append(farmer)
        
        # Manufacturer demo accounts
        manufacturers = []
        for i in range(1, 6):
            mfg = User(
                email=f"manufacturer{i}@demo.farmconnect.in",
                phone_number=f"+9188888000{i:02d}",
                full_name=f"Demo Manufacturer {i}",
                hashed_password=hash_password("demo123456"),
                role=UserRole.MANUFACTURER,
                is_active=True,
                is_verified=False
            )
            db.add(mfg)
            manufacturers.append(mfg)
        
        # Retailer demo accounts
        retailers = []
        for i in range(1, 16):
            retailer = User(
                email=f"retailer{i}@demo.farmconnect.in",
                phone_number=f"+9177777000{i:02d}",
                full_name=f"Demo Retailer {i}",
                hashed_password=hash_password("demo123456"),
                role=UserRole.RETAILER,
                is_active=True,
                is_verified=False
            )
            db.add(retailer)
            retailers.append(retailer)
        
        # Delivery partners
        delivery_partners = []
        for i in range(1, 4):
            dp = User(
                email=f"delivery{i}@demo.farmconnect.in",
                phone_number=f"+9166666000{i:02d}",
                full_name=f"Demo Delivery Partner {i}",
                hashed_password=hash_password("demo123456"),
                role=UserRole.DELIVERY_PARTNER,
                is_active=True,
                is_verified=False
            )
            db.add(dp)
            delivery_partners.append(dp)
        
        # Commit all users
        db.commit()
        
        # Add addresses for farmers
        for i, farmer in enumerate(farmers, 1):
            addr = Address(
                user_id=farmer.id,
                address_line_1=f"{100 + i} Farmer Lane",
                city="Hyderabad",
                state="Andhra Pradesh",
                postal_code=f"5000{i:02d}",
                country="India",
                is_primary=True
            )
            db.add(addr)
        
        # Add addresses for retailers
        for i, retailer in enumerate(retailers, 1):
            addr = Address(
                user_id=retailer.id,
                address_line_1=f"{200 + i} Retail Street",
                city="Bangalore",
                state="Karnataka",
                postal_code=f"5600{i:02d}",
                country="India",
                is_primary=True
            )
            db.add(addr)
        
        db.commit()
        
        print("✓ Database seeded successfully!")
        print(f"  - 1 Admin")
        print(f"  - 10 Farmers")
        print(f"  - 5 Manufacturers")
        print(f"  - 15 Retailers")
        print(f"  - 3 Delivery Partners")
        print("\nDemo Credentials:")
        print("  Admin: admin@farmconnect.in / admin123456")
        print("  Farmer: farmer1@demo.farmconnect.in / demo123456")
        print("  Retailer: retailer1@demo.farmconnect.in / demo123456")
        
    except Exception as e:
        print(f"Error seeding database: {e}")
        db.rollback()
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
