"""
Tests for ProfileCompletionService.
"""
import pytest
from datetime import datetime
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.core.database import Base
from app.models.profile import FarmerProfile, FarmerProfilePhoto
from app.models.product import Product, ProductCategory
from app.models.user import User, UserRole
from app.services.profile_service import ProfileCompletionService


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
        email="farmer@example.com",
        phone_number="9999999999",
        hashed_password="hashed_pwd",
        full_name="Test Farmer",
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
def farmer_profile_basic(db_session, sample_user):
    """Create a basic farmer profile with minimal info."""
    profile = FarmerProfile(
        user_id=sample_user.id,
        business_name="Test Farm",
        display_name=None,
        bio=None,
        profile_photo_id=None,
        is_verified=False,
        total_products=0
    )
    db_session.add(profile)
    db_session.commit()
    return profile


@pytest.fixture
def farmer_profile_complete(db_session, sample_user, sample_category):
    """Create a complete farmer profile."""
    # Create profile first (without photo reference)
    profile = FarmerProfile(
        user_id=sample_user.id,
        business_name="Complete Farm",
        display_name="Raj Kumar Farm",
        bio="We grow organic vegetables",
        primary_crops="Tomato, Potato, Onion",
        profile_photo_id=None,  # Will be set after creating photo
        is_verified=True,
        total_products=2
    )
    db_session.add(profile)
    db_session.flush()
    
    # Now create profile photo with correct farmer_id reference
    photo = FarmerProfilePhoto(
        farmer_id=profile.id,
        file_path="/uploads/farmers/1/profile.jpg",
        file_name="profile.jpg",
        file_size=50000,
        image_width=400,
        image_height=300
    )
    db_session.add(photo)
    db_session.flush()
    
    # Update profile with photo reference
    profile.profile_photo_id = photo.id
    
    # Add some products
    for i in range(2):
        product = Product(
            seller_id=sample_user.id,
            category_id=sample_category.id,
            name=f"Product {i+1}",
            price_per_unit=50.0,
            available_quantity=100,
            is_active=True
        )
        db_session.add(product)
    
    db_session.commit()
    return profile


class TestCalculateProfileCompletion:
    """Test calculate_profile_completion method."""
    
    def test_completion_zero_percent_empty_profile(self, db_session, farmer_profile_basic):
        """Test that completely empty profile returns 0% completion."""
        result = ProfileCompletionService.calculate_profile_completion(
            farmer_profile_basic,
            db_session
        )
        
        assert result["completion_percentage"] == 0
        assert result["is_complete"] is False
        assert len(result["missing_fields"]) >= 3
        assert "display_name" in result["missing_fields"]
    
    def test_completion_with_display_name_and_location(self, db_session, sample_user):
        """Test completion when display_name and location are filled."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% for basic info
        assert result["completion_percentage"] == 20
        assert "display_name" not in result["missing_fields"]
        assert "location" not in result["missing_fields"]
    
    def test_completion_with_bio(self, db_session, sample_user):
        """Test completion when bio is filled."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm producing quality vegetables",
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% (basic) + 10% (bio) = 30%
        assert result["completion_percentage"] == 30
        assert "bio" not in result["missing_fields"]
    
    def test_completion_with_profile_photo(self, db_session, sample_user):
        """Test completion when profile photo is set."""
        # Create profile first
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.flush()
        
        # Then create photo with correct farmer_id
        photo = FarmerProfilePhoto(
            farmer_id=profile.id,
            file_path="/uploads/farmers/1/profile.jpg",
            file_name="profile.jpg",
            file_size=50000
        )
        db_session.add(photo)
        db_session.flush()
        
        # Update profile with photo reference
        profile.profile_photo_id = photo.id
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% (basic) + 10% (bio) + 20% (photo) = 50%
        assert result["completion_percentage"] == 50
        assert "profile_photo" not in result["missing_fields"]
    
    def test_completion_with_products(self, db_session, sample_user, sample_category):
        """Test completion when products are present."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=False,
            total_products=2
        )
        db_session.add(profile)
        db_session.flush()
        
        # Add products
        for i in range(2):
            product = Product(
                seller_id=sample_user.id,
                category_id=sample_category.id,
                name=f"Product {i}",
                price_per_unit=50.0,
                available_quantity=100,
                is_active=True
            )
            db_session.add(product)
        
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% + 10% + 30% = 60%
        assert result["completion_percentage"] == 60
        assert "products" not in result["missing_fields"]
    
    def test_completion_with_verification(self, db_session, sample_user):
        """Test completion when profile is verified."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=True,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% + 10% + 20% = 50%
        assert result["completion_percentage"] == 50
        assert "verification" not in result["missing_fields"]
    
    def test_completion_fully_complete_profile(self, db_session, farmer_profile_complete):
        """Test that fully complete profile returns 100%."""
        result = ProfileCompletionService.calculate_profile_completion(
            farmer_profile_complete,
            db_session
        )
        
        assert result["completion_percentage"] == 100
        assert result["is_complete"] is True
        assert len(result["missing_fields"]) == 0
    
    def test_completion_threshold_at_80_percent(self, db_session, sample_user, sample_category):
        """Test that profile is marked complete at 80% threshold."""
        # Create profile first
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=True,
            total_products=0
        )
        db_session.add(profile)
        db_session.flush()
        
        # Then create photo with correct farmer_id
        photo = FarmerProfilePhoto(
            farmer_id=profile.id,
            file_path="/uploads/farmers/1/profile.jpg",
            file_name="profile.jpg",
            file_size=50000
        )
        db_session.add(photo)
        db_session.flush()
        
        # Update profile with photo reference
        profile.profile_photo_id = photo.id
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% + 10% + 20% + 20% = 70% (not complete)
        assert result["completion_percentage"] == 70
        assert result["is_complete"] is False
    
    def test_completion_threshold_at_80_percent_with_products(self, db_session, sample_user, sample_category):
        """Test that profile is marked complete at exactly 80% with 2+ products."""
        # Create profile first
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=False,
            total_products=2
        )
        db_session.add(profile)
        db_session.flush()
        
        # Then create photo with correct farmer_id
        photo = FarmerProfilePhoto(
            farmer_id=profile.id,
            file_path="/uploads/farmers/1/profile.jpg",
            file_name="profile.jpg",
            file_size=50000
        )
        db_session.add(photo)
        db_session.flush()
        
        # Update profile with photo reference
        profile.profile_photo_id = photo.id
        
        # Add products
        for i in range(2):
            product = Product(
                seller_id=sample_user.id,
                category_id=sample_category.id,
                name=f"Product {i}",
                price_per_unit=50.0,
                available_quantity=100,
                is_active=True
            )
            db_session.add(product)
        
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        # Should have 20% + 10% + 20% + 30% = 80% (complete)
        assert result["completion_percentage"] == 80
        assert result["is_complete"] is True
    
    def test_missing_fields_identification(self, db_session, sample_user):
        """Test that missing fields are correctly identified."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name=None,
            primary_crops=None,
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "display_name" in result["missing_fields"]
        assert "location" in result["missing_fields"]
        assert "bio" in result["missing_fields"]
        assert "profile_photo" in result["missing_fields"]
        assert "products" in result["missing_fields"]
        assert "verification" in result["missing_fields"]
    
    def test_summary_generation_complete(self, db_session, farmer_profile_complete):
        """Test summary generation for complete profile."""
        result = ProfileCompletionService.calculate_profile_completion(
            farmer_profile_complete,
            db_session
        )
        
        assert "Profile is complete" in result["summary"]
        assert "Great job" in result["summary"]
    
    def test_summary_generation_partial(self, db_session, sample_user):
        """Test summary generation for partial profile."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "20%" in result["summary"] or "20" in result["summary"]
        # Check summary includes status update
        assert "complete" in result["summary"].lower() or "information" in result["summary"].lower()


class TestGetCompletionChecklist:
    """Test get_completion_checklist method."""
    
    def test_checklist_empty_profile(self, db_session, farmer_profile_basic):
        """Test checklist for empty profile."""
        checklist = ProfileCompletionService.get_completion_checklist(
            farmer_profile_basic,
            db_session
        )
        
        assert "basic_info" in checklist
        assert "profile_photo" in checklist
        assert "products" in checklist
        assert "verification" in checklist
    
    def test_checklist_basic_info_incomplete(self, db_session, farmer_profile_basic):
        """Test basic_info section is incomplete when fields missing."""
        checklist = ProfileCompletionService.get_completion_checklist(
            farmer_profile_basic,
            db_session
        )
        
        assert checklist["basic_info"]["complete"] is False
        assert checklist["basic_info"]["fields"]["display_name"] is False
        assert checklist["basic_info"]["fields"]["location"] is False
    
    def test_checklist_basic_info_complete(self, db_session, sample_user):
        """Test basic_info section is complete when both fields filled."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        checklist = ProfileCompletionService.get_completion_checklist(
            profile,
            db_session
        )
        
        assert checklist["basic_info"]["complete"] is True
        assert checklist["basic_info"]["fields"]["display_name"] is True
        assert checklist["basic_info"]["fields"]["location"] is True
    
    def test_checklist_profile_photo_incomplete(self, db_session, farmer_profile_basic):
        """Test profile_photo section is incomplete when no photo."""
        checklist = ProfileCompletionService.get_completion_checklist(
            farmer_profile_basic,
            db_session
        )
        
        assert checklist["profile_photo"]["complete"] is False
    
    def test_checklist_profile_photo_complete(self, db_session, sample_user):
        """Test profile_photo section is complete when photo set."""
        # Create profile first
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.flush()
        
        # Then create photo with correct farmer_id
        photo = FarmerProfilePhoto(
            farmer_id=profile.id,
            file_path="/uploads/farmers/1/profile.jpg",
            file_name="profile.jpg",
            file_size=50000
        )
        db_session.add(photo)
        db_session.flush()
        
        # Update profile with photo reference
        profile.profile_photo_id = photo.id
        db_session.commit()
        
        checklist = ProfileCompletionService.get_completion_checklist(
            profile,
            db_session
        )
        
        assert checklist["profile_photo"]["complete"] is True
    
    def test_checklist_products_count(self, db_session, sample_user, sample_category):
        """Test products section shows correct count and requirement."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=1
        )
        db_session.add(profile)
        db_session.flush()
        
        # Add 1 product
        product = Product(
            seller_id=sample_user.id,
            category_id=sample_category.id,
            name="Product 1",
            price_per_unit=50.0,
            available_quantity=100,
            is_active=True
        )
        db_session.add(product)
        db_session.commit()
        
        checklist = ProfileCompletionService.get_completion_checklist(
            profile,
            db_session
        )
        
        assert checklist["products"]["complete"] is False
        assert checklist["products"]["count"] == 1
        assert checklist["products"]["required"] == 2
    
    def test_checklist_products_complete(self, db_session, sample_user, sample_category):
        """Test products section is complete with 2+ products."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=2
        )
        db_session.add(profile)
        db_session.flush()
        
        # Add 2 products
        for i in range(2):
            product = Product(
                seller_id=sample_user.id,
                category_id=sample_category.id,
                name=f"Product {i}",
                price_per_unit=50.0,
                available_quantity=100,
                is_active=True
            )
            db_session.add(product)
        
        db_session.commit()
        
        checklist = ProfileCompletionService.get_completion_checklist(
            profile,
            db_session
        )
        
        assert checklist["products"]["complete"] is True
        assert checklist["products"]["count"] == 2
        assert checklist["products"]["required"] == 2
    
    def test_checklist_verification_incomplete(self, db_session, farmer_profile_basic):
        """Test verification section is incomplete when not verified."""
        checklist = ProfileCompletionService.get_completion_checklist(
            farmer_profile_basic,
            db_session
        )
        
        assert checklist["verification"]["complete"] is False
        assert checklist["verification"]["status"] == "unverified"
    
    def test_checklist_verification_complete(self, db_session, sample_user):
        """Test verification section is complete when verified."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=True,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        checklist = ProfileCompletionService.get_completion_checklist(
            profile,
            db_session
        )
        
        assert checklist["verification"]["complete"] is True
        assert checklist["verification"]["status"] == "verified"
    
    def test_checklist_fully_complete(self, db_session, farmer_profile_complete):
        """Test checklist for fully complete profile."""
        checklist = ProfileCompletionService.get_completion_checklist(
            farmer_profile_complete,
            db_session
        )
        
        assert checklist["basic_info"]["complete"] is True
        assert checklist["profile_photo"]["complete"] is True
        assert checklist["products"]["complete"] is True
        assert checklist["verification"]["complete"] is True


class TestEdgeCases:
    """Test edge cases and boundary conditions."""
    
    def test_empty_string_display_name(self, db_session, sample_user):
        """Test that empty string display_name is treated as missing."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="",  # Empty string
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "display_name" in result["missing_fields"]
    
    def test_whitespace_only_display_name(self, db_session, sample_user):
        """Test that whitespace-only display_name is treated as missing."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="   ",  # Whitespace only
            primary_crops="Tomato",
            bio=None,
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "display_name" in result["missing_fields"]
    
    def test_zero_products_incomplete(self, db_session, sample_user):
        """Test that zero products counts as incomplete."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=False,
            total_products=0
        )
        db_session.add(profile)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "products" in result["missing_fields"]
    
    def test_one_product_incomplete(self, db_session, sample_user, sample_category):
        """Test that one product is incomplete (needs 2 minimum)."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=False,
            total_products=1
        )
        db_session.add(profile)
        db_session.flush()
        
        # Add 1 product
        product = Product(
            seller_id=sample_user.id,
            category_id=sample_category.id,
            name="Product",
            price_per_unit=50.0,
            available_quantity=100,
            is_active=True
        )
        db_session.add(product)
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "products" in result["missing_fields"]
    
    def test_multiple_products_complete(self, db_session, sample_user, sample_category):
        """Test that 5+ products counts as complete (not requiring exact count)."""
        profile = FarmerProfile(
            user_id=sample_user.id,
            business_name="Farm",
            display_name="My Farm",
            primary_crops="Tomato",
            bio="A great farm",
            profile_photo_id=None,
            is_verified=False,
            total_products=5
        )
        db_session.add(profile)
        db_session.flush()
        
        # Add 5 products
        for i in range(5):
            product = Product(
                seller_id=sample_user.id,
                category_id=sample_category.id,
                name=f"Product {i}",
                price_per_unit=50.0,
                available_quantity=100,
                is_active=True
            )
            db_session.add(product)
        
        db_session.commit()
        
        result = ProfileCompletionService.calculate_profile_completion(
            profile,
            db_session
        )
        
        assert "products" not in result["missing_fields"]


if __name__ == "__main__":
    pytest.main([__file__, "-v"])
