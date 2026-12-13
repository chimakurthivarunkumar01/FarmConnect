"""
Profile management services for farmers.
"""
from typing import Dict, List
from sqlalchemy.orm import Session
from app.models.profile import FarmerProfile
from app.models.product import Product


class ProfileCompletionService:
    """Service for calculating and tracking farmer profile completion."""
    
    # Completion weights for each section (percentages)
    COMPLETION_WEIGHTS = {
        "basic_info": 20,      # display_name, location
        "bio": 10,             # bio field
        "profile_photo": 20,   # profile_photo_id
        "products": 30,        # at least 2 products
        "verification": 20     # is_verified = true
    }
    
    # Minimum requirements for products section
    MINIMUM_PRODUCTS_REQUIRED = 2
    
    # Completion threshold for marking profile as complete
    COMPLETION_THRESHOLD = 80  # >= 80% complete
    
    @staticmethod
    def calculate_profile_completion(
        farmer_profile: FarmerProfile,
        db: Session = None
    ) -> Dict:
        """
        Analyze farmer profile completeness and return completion metrics.
        
        Args:
            farmer_profile: FarmerProfile model instance
            db: Database session (optional, used to count products)
        
        Returns:
            Dictionary with:
            - completion_percentage: float (0-100)
            - is_complete: bool (>= 80% complete)
            - missing_fields: List[str]
            - summary: str
        """
        completion_scores = {}
        missing_fields = []
        
        # 1. Check Basic Info (20%): display_name and location
        basic_info_complete = False
        if farmer_profile.display_name and farmer_profile.display_name.strip():
            # Check if location info exists (can be in bio or primary_crops field)
            # Since there's no explicit "location" field, we check primary_crops as a proxy
            if farmer_profile.primary_crops and farmer_profile.primary_crops.strip():
                basic_info_complete = True
            else:
                missing_fields.append("location")
        else:
            missing_fields.append("display_name")
            if not (farmer_profile.primary_crops and farmer_profile.primary_crops.strip()):
                missing_fields.append("location")
        
        completion_scores["basic_info"] = (
            ProfileCompletionService.COMPLETION_WEIGHTS["basic_info"] if basic_info_complete else 0
        )
        
        # 2. Check Bio (10%): bio field
        bio_complete = farmer_profile.bio and farmer_profile.bio.strip()
        if not bio_complete:
            missing_fields.append("bio")
        
        completion_scores["bio"] = (
            ProfileCompletionService.COMPLETION_WEIGHTS["bio"] if bio_complete else 0
        )
        
        # 3. Check Profile Photo (20%): profile_photo_id set
        photo_complete = farmer_profile.profile_photo_id is not None
        if not photo_complete:
            missing_fields.append("profile_photo")
        
        completion_scores["profile_photo"] = (
            ProfileCompletionService.COMPLETION_WEIGHTS["profile_photo"] if photo_complete else 0
        )
        
        # 4. Check Products (30%): at least 2 products
        products_count = farmer_profile.total_products if hasattr(farmer_profile, 'total_products') else 0
        
        # If db session is provided, query to get accurate count
        if db is not None:
            products_count = db.query(Product).filter(
                Product.seller_id == farmer_profile.user_id,
                Product.is_active == True
            ).count()
        
        products_complete = products_count >= ProfileCompletionService.MINIMUM_PRODUCTS_REQUIRED
        if not products_complete:
            missing_fields.append("products")
        
        completion_scores["products"] = (
            ProfileCompletionService.COMPLETION_WEIGHTS["products"] if products_complete else 0
        )
        
        # 5. Check Verification (20%): is_verified = true
        verification_complete = farmer_profile.is_verified
        if not verification_complete:
            missing_fields.append("verification")
        
        completion_scores["verification"] = (
            ProfileCompletionService.COMPLETION_WEIGHTS["verification"] if verification_complete else 0
        )
        
        # Calculate total completion percentage
        completion_percentage = sum(completion_scores.values())
        
        # Determine if profile is complete
        is_complete = completion_percentage >= ProfileCompletionService.COMPLETION_THRESHOLD
        
        # Generate summary
        summary = ProfileCompletionService._generate_summary(
            completion_percentage,
            is_complete,
            len(missing_fields)
        )
        
        return {
            "completion_percentage": completion_percentage,
            "is_complete": is_complete,
            "missing_fields": missing_fields,
            "summary": summary
        }
    
    @staticmethod
    def get_completion_checklist(
        farmer_profile: FarmerProfile,
        db: Session = None
    ) -> Dict:
        """
        Return detailed completion checklist for a farmer profile.
        
        Args:
            farmer_profile: FarmerProfile model instance
            db: Database session (optional, used to count products)
        
        Returns:
            Dictionary with detailed checklist for each section:
            - basic_info: {complete, fields}
            - profile_photo: {complete}
            - products: {complete, count, required}
            - verification: {complete, status}
        """
        # 1. Basic Info Checklist
        display_name_filled = bool(farmer_profile.display_name and farmer_profile.display_name.strip())
        location_filled = bool(farmer_profile.primary_crops and farmer_profile.primary_crops.strip())
        basic_info_complete = display_name_filled and location_filled
        
        basic_info = {
            "complete": basic_info_complete,
            "fields": {
                "display_name": display_name_filled,
                "location": location_filled
            }
        }
        
        # 2. Profile Photo Checklist
        profile_photo_complete = farmer_profile.profile_photo_id is not None
        profile_photo = {
            "complete": profile_photo_complete
        }
        
        # 3. Products Checklist
        products_count = farmer_profile.total_products if hasattr(farmer_profile, 'total_products') else 0
        
        # If db session is provided, query to get accurate count
        if db is not None:
            products_count = db.query(Product).filter(
                Product.seller_id == farmer_profile.user_id,
                Product.is_active == True
            ).count()
        
        products_complete = products_count >= ProfileCompletionService.MINIMUM_PRODUCTS_REQUIRED
        products = {
            "complete": products_complete,
            "count": products_count,
            "required": ProfileCompletionService.MINIMUM_PRODUCTS_REQUIRED
        }
        
        # 4. Verification Checklist
        verification_status = "verified" if farmer_profile.is_verified else "unverified"
        verification_complete = farmer_profile.is_verified
        verification = {
            "complete": verification_complete,
            "status": verification_status
        }
        
        return {
            "basic_info": basic_info,
            "profile_photo": profile_photo,
            "products": products,
            "verification": verification
        }
    
    @staticmethod
    def _generate_summary(completion_percentage: float, is_complete: bool, missing_count: int) -> str:
        """
        Generate a human-readable summary of profile completion status.
        
        Args:
            completion_percentage: Completion percentage (0-100)
            is_complete: Whether profile is complete
            missing_count: Number of missing fields
        
        Returns:
            Summary string
        """
        if is_complete:
            return "Profile is complete. Great job!"
        
        if completion_percentage >= 60:
            return f"Profile is {completion_percentage:.0f}% complete. {missing_count} items remaining."
        
        if completion_percentage >= 40:
            return f"Profile is {completion_percentage:.0f}% complete. Add more details to improve visibility."
        
        return f"Profile is {completion_percentage:.0f}% complete. Add basic information to get started."
