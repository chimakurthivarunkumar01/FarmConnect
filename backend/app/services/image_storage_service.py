"""
Image storage service for handling image uploads, processing, and management.

This module provides comprehensive image storage operations including:
- Uploading and validating images
- Processing images (resizing, thumbnails, optimization)
- Organizing files in a structured directory hierarchy
- Cleaning up failed uploads
- Managing image URLs for web display
"""

import logging
import os
import shutil
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, Optional

from fastapi import UploadFile
from app.core.image_utils import (
    validate_image_file,
    validate_image_dimensions,
    get_image_metadata,
    create_thumbnail,
    optimize_image,
    strip_exif,
)

logger = logging.getLogger(__name__)


class ImageStorageService:
    """
    Service for managing image storage operations.
    
    Handles uploading, processing, organizing, and cleanup of images
    with support for concurrent uploads and comprehensive error handling.
    
    Storage structure:
        uploads/
        ├── products/{product_id}/{image_id}/
        │   ├── full.jpg
        │   ├── thumbnail.jpg
        │   └── optimized.jpg
        └── farmers/{farmer_id}/{image_id}/
            ├── full.jpg
            └── thumbnail.jpg
    """
    
    # Image size limits (in MB)
    PRODUCT_IMAGE_MAX_SIZE = 10
    PROFILE_PHOTO_MAX_SIZE = 5
    
    # Image dimensions
    THUMBNAIL_SIZE = (400, 300)
    OPTIMIZED_SIZE = (1920, 1440)
    
    # Supported formats
    SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp']
    
    def __init__(self, storage_path: str = "uploads"):
        """
        Initialize the image storage service.
        
        Args:
            storage_path: Base path for image storage. Defaults to "uploads".
                         Will be created if it doesn't exist.
        """
        self.storage_path = Path(storage_path)
        self.base_path = Path.cwd() / self.storage_path
        
        # Create base directories if they don't exist
        self._ensure_directories_exist()
        
        logger.info(f"ImageStorageService initialized with base path: {self.base_path}")
    
    def _ensure_directories_exist(self) -> None:
        """Create all necessary directories if they don't exist."""
        try:
            # Create main storage directory
            self.base_path.mkdir(parents=True, exist_ok=True)
            
            # Create subdirectories for products and farmers
            (self.base_path / "products").mkdir(exist_ok=True)
            (self.base_path / "farmers").mkdir(exist_ok=True)
            
            logger.info("Storage directories ensured")
        except Exception as e:
            logger.error(f"Error creating directories: {str(e)}")
            raise
    
    def save_product_image(
        self,
        file: UploadFile,
        product_id: int,
        user_id: int
    ) -> Dict:
        """
        Save product image with full processing.
        
        Performs the following operations:
        1. Validate image file (format, size, dimensions)
        2. Generate unique image_id using UUID
        3. Create directory structure: uploads/products/{product_id}/{image_id}/
        4. Save full-size image
        5. Create and save thumbnail (400x300)
        6. Create and save optimized version (1920x1440)
        7. Remove EXIF metadata for privacy
        8. Return metadata and file paths
        
        Args:
            file: UploadFile object from FastAPI
            product_id: ID of the product
            user_id: ID of the user uploading the image
        
        Returns:
            Dict with keys:
                - success (bool): Whether upload was successful
                - image_id (str): Unique image identifier (UUID)
                - file_path (str): Relative path to full-size image
                - thumbnail_path (str): Relative path to thumbnail
                - optimized_path (str): Relative path to optimized image
                - file_name (str): Original filename
                - file_size (int): File size in bytes
                - image_width (int): Image width in pixels
                - image_height (int): Image height in pixels
                - url (str): Web URL for full image
                - thumbnail_url (str): Web URL for thumbnail
                - optimized_url (str): Web URL for optimized image
                - error (str): Error message if unsuccessful (None if successful)
                - metadata (dict): Additional image metadata
        
        Raises:
            Exception: If file reading or processing fails
        """
        result = {
            'success': False,
            'image_id': None,
            'file_path': None,
            'thumbnail_path': None,
            'optimized_path': None,
            'file_name': None,
            'file_size': 0,
            'image_width': 0,
            'image_height': 0,
            'url': None,
            'thumbnail_url': None,
            'optimized_url': None,
            'error': None,
            'metadata': {}
        }
        
        try:
            # Read file content
            file_content = file.file.read()
            file.file.seek(0)  # Reset file pointer
            
            # Validate image file
            validation = validate_image_file(
                file_content,
                file.filename or "image",
                max_size_mb=self.PRODUCT_IMAGE_MAX_SIZE
            )
            
            if not validation['valid']:
                result['error'] = validation['error']
                logger.warning(f"Product image validation failed: {validation['error']}")
                return result
            
            # Generate unique image ID
            image_id = str(uuid.uuid4())
            
            # Create directory structure
            product_dir = self.base_path / "products" / str(product_id) / image_id
            product_dir.mkdir(parents=True, exist_ok=True)
            
            # Determine file extension
            file_ext = self._get_file_extension(file.filename or "image.jpg", validation['file_type'])
            
            # Save full-size image
            full_image_path = product_dir / f"full.{file_ext}"
            full_image_path.write_bytes(file_content)
            
            # Validate image dimensions
            dims_validation = validate_image_dimensions(str(full_image_path))
            if not dims_validation['valid']:
                result['error'] = dims_validation['error']
                self.cleanup_failed_upload(image_id)
                logger.warning(f"Image dimensions invalid: {dims_validation['error']}")
                return result
            
            result['image_width'] = dims_validation['width']
            result['image_height'] = dims_validation['height']
            
            # Strip EXIF data for privacy
            strip_exif(str(full_image_path))
            
            # Create thumbnail
            thumbnail_path = product_dir / "thumbnail.jpg"
            if not create_thumbnail(str(full_image_path), str(thumbnail_path), self.THUMBNAIL_SIZE):
                result['error'] = "Failed to create thumbnail"
                self.cleanup_failed_upload(image_id)
                return result
            
            # Create optimized image
            optimized_path = product_dir / "optimized.jpg"
            if not optimize_image(str(full_image_path), str(optimized_path), self.OPTIMIZED_SIZE):
                result['error'] = "Failed to create optimized image"
                self.cleanup_failed_upload(image_id)
                return result
            
            # Get file size
            result['file_size'] = full_image_path.stat().st_size
            result['file_name'] = file.filename or "image"
            
            # Build relative paths
            relative_product_dir = f"products/{product_id}/{image_id}"
            result['file_path'] = f"{relative_product_dir}/full.{file_ext}"
            result['thumbnail_path'] = f"{relative_product_dir}/thumbnail.jpg"
            result['optimized_path'] = f"{relative_product_dir}/optimized.jpg"
            
            # Build URLs for web display
            result['url'] = f"/api/images/products/{product_id}/{image_id}/full"
            result['thumbnail_url'] = f"/api/images/products/{product_id}/{image_id}/thumbnail"
            result['optimized_url'] = f"/api/images/products/{product_id}/{image_id}/optimized"
            
            # Prepare metadata
            result['metadata'] = {
                'uploaded_by': user_id,
                'upload_timestamp': datetime.utcnow().isoformat(),
                'file_type': validation['file_type'],
                'storage_type': 'local_filesystem'
            }
            
            result['image_id'] = image_id
            result['success'] = True
            
            logger.info(
                f"Product image uploaded successfully: product_id={product_id}, "
                f"image_id={image_id}, size={result['file_size']} bytes"
            )
            
            return result
            
        except Exception as e:
            result['error'] = f"Unexpected error during upload: {str(e)}"
            logger.error(f"Error saving product image: {str(e)}", exc_info=True)
            return result
    
    def save_farmer_profile_photo(
        self,
        file: UploadFile,
        farmer_id: int
    ) -> Dict:
        """
        Save farmer profile photo.
        
        Similar to product image but for farmer profile photos.
        Single photo per farmer with size limit of 5MB.
        
        Args:
            file: UploadFile object from FastAPI
            farmer_id: ID of the farmer
        
        Returns:
            Dict with keys:
                - success (bool): Whether upload was successful
                - image_id (str): Unique image identifier (UUID)
                - file_path (str): Relative path to full-size image
                - thumbnail_path (str): Relative path to thumbnail
                - file_name (str): Original filename
                - file_size (int): File size in bytes
                - image_width (int): Image width in pixels
                - image_height (int): Image height in pixels
                - url (str): Web URL for full image
                - thumbnail_url (str): Web URL for thumbnail
                - error (str): Error message if unsuccessful (None if successful)
                - metadata (dict): Additional image metadata
        """
        result = {
            'success': False,
            'image_id': None,
            'file_path': None,
            'thumbnail_path': None,
            'file_name': None,
            'file_size': 0,
            'image_width': 0,
            'image_height': 0,
            'url': None,
            'thumbnail_url': None,
            'error': None,
            'metadata': {}
        }
        
        try:
            # Read file content
            file_content = file.file.read()
            file.file.seek(0)  # Reset file pointer
            
            # Validate image file
            validation = validate_image_file(
                file_content,
                file.filename or "photo",
                max_size_mb=self.PROFILE_PHOTO_MAX_SIZE
            )
            
            if not validation['valid']:
                result['error'] = validation['error']
                logger.warning(f"Farmer profile photo validation failed: {validation['error']}")
                return result
            
            # Generate unique image ID
            image_id = str(uuid.uuid4())
            
            # Create directory structure
            farmer_dir = self.base_path / "farmers" / str(farmer_id) / image_id
            farmer_dir.mkdir(parents=True, exist_ok=True)
            
            # Determine file extension
            file_ext = self._get_file_extension(file.filename or "photo.jpg", validation['file_type'])
            
            # Save full-size image
            full_image_path = farmer_dir / f"full.{file_ext}"
            full_image_path.write_bytes(file_content)
            
            # Validate image dimensions
            dims_validation = validate_image_dimensions(str(full_image_path))
            if not dims_validation['valid']:
                result['error'] = dims_validation['error']
                self.cleanup_failed_upload(image_id, type_='farmers')
                logger.warning(f"Profile photo dimensions invalid: {dims_validation['error']}")
                return result
            
            result['image_width'] = dims_validation['width']
            result['image_height'] = dims_validation['height']
            
            # Strip EXIF data for privacy
            strip_exif(str(full_image_path))
            
            # Create thumbnail
            thumbnail_path = farmer_dir / "thumbnail.jpg"
            if not create_thumbnail(str(full_image_path), str(thumbnail_path), self.THUMBNAIL_SIZE):
                result['error'] = "Failed to create thumbnail"
                self.cleanup_failed_upload(image_id, type_='farmers')
                return result
            
            # Get file size
            result['file_size'] = full_image_path.stat().st_size
            result['file_name'] = file.filename or "photo"
            
            # Build relative paths
            relative_farmer_dir = f"farmers/{farmer_id}/{image_id}"
            result['file_path'] = f"{relative_farmer_dir}/full.{file_ext}"
            result['thumbnail_path'] = f"{relative_farmer_dir}/thumbnail.jpg"
            
            # Build URLs for web display
            result['url'] = f"/api/images/farmers/{farmer_id}/{image_id}/full"
            result['thumbnail_url'] = f"/api/images/farmers/{farmer_id}/{image_id}/thumbnail"
            
            # Prepare metadata
            result['metadata'] = {
                'upload_timestamp': datetime.utcnow().isoformat(),
                'file_type': validation['file_type'],
                'storage_type': 'local_filesystem'
            }
            
            result['image_id'] = image_id
            result['success'] = True
            
            logger.info(
                f"Farmer profile photo uploaded successfully: farmer_id={farmer_id}, "
                f"image_id={image_id}, size={result['file_size']} bytes"
            )
            
            return result
            
        except Exception as e:
            result['error'] = f"Unexpected error during upload: {str(e)}"
            logger.error(f"Error saving farmer profile photo: {str(e)}", exc_info=True)
            return result
    
    def delete_image(self, image_path: str) -> bool:
        """
        Delete image files safely.
        
        Removes the image file at the given path and cleans up empty directories
        in the directory hierarchy.
        
        Args:
            image_path: Relative path to the image (e.g., "products/1/uuid/full.jpg")
        
        Returns:
            bool: True if deletion was successful, False otherwise
        """
        try:
            full_path = self.base_path / image_path
            
            if not full_path.exists():
                logger.warning(f"Image file not found: {image_path}")
                return False
            
            # Delete the file
            full_path.unlink()
            logger.info(f"Image file deleted: {image_path}")
            
            # Clean up empty parent directories
            self._cleanup_empty_directories(full_path.parent)
            
            return True
            
        except Exception as e:
            logger.error(f"Error deleting image: {str(e)}")
            return False
    
    def delete_image_by_id(self, image_id: str, storage_type: str = "products", 
                           entity_id: int = None) -> bool:
        """
        Delete image and all its variants by image ID.
        
        Removes full, thumbnail, and optimized versions of an image.
        
        Args:
            image_id: UUID of the image
            storage_type: "products" or "farmers"
            entity_id: ID of the product or farmer
        
        Returns:
            bool: True if deletion was successful, False otherwise
        """
        try:
            if storage_type == "products" and entity_id:
                image_dir = self.base_path / "products" / str(entity_id) / image_id
            elif storage_type == "farmers" and entity_id:
                image_dir = self.base_path / "farmers" / str(entity_id) / image_id
            else:
                logger.error("Invalid parameters for delete_image_by_id")
                return False
            
            if not image_dir.exists():
                logger.warning(f"Image directory not found: {image_dir}")
                return False
            
            # Remove entire directory
            shutil.rmtree(image_dir)
            logger.info(f"Image directory deleted: {image_dir}")
            
            # Clean up empty parent directories
            self._cleanup_empty_directories(image_dir.parent)
            
            return True
            
        except Exception as e:
            logger.error(f"Error deleting image by ID: {str(e)}")
            return False
    
    def get_image_url(self, image_path: str, variant: str = "full") -> str:
        """
        Convert file path to web URL.
        
        Used by the frontend to display images. Generates appropriate URLs
        for full, thumbnail, or optimized variants.
        
        Args:
            image_path: Relative path to the image
            variant: "full", "thumbnail", or "optimized"
        
        Returns:
            str: Web URL for the image (e.g., "/api/images/products/1/uuid/full")
        """
        try:
            # Parse the image path to extract components
            parts = image_path.split('/')
            
            if len(parts) < 3:
                logger.error(f"Invalid image path format: {image_path}")
                return None
            
            storage_type = parts[0]  # "products" or "farmers"
            entity_id = parts[1]
            image_id = parts[2]
            
            url = f"/api/images/{storage_type}/{entity_id}/{image_id}/{variant}"
            return url
            
        except Exception as e:
            logger.error(f"Error generating image URL: {str(e)}")
            return None
    
    def cleanup_failed_upload(self, image_id: str, type_: str = "products") -> bool:
        """
        Clean up partial uploads if processing fails.
        
        Removes all files and directories associated with a failed upload.
        
        Args:
            image_id: UUID of the failed upload
            type_: "products" or "farmers" - type of image storage
        
        Returns:
            bool: True if cleanup was successful, False otherwise
        """
        try:
            # Find the image directory
            type_dir = self.base_path / type_
            
            if not type_dir.exists():
                logger.warning(f"Storage type directory not found: {type_dir}")
                return False
            
            # Search for the image directory recursively
            for entity_dir in type_dir.iterdir():
                if entity_dir.is_dir():
                    image_dir = entity_dir / image_id
                    if image_dir.exists():
                        shutil.rmtree(image_dir)
                        logger.info(f"Failed upload cleaned up: {image_dir}")
                        
                        # Clean up empty parent directories
                        self._cleanup_empty_directories(entity_dir)
                        return True
            
            logger.warning(f"Upload directory not found for cleanup: {image_id}")
            return False
            
        except Exception as e:
            logger.error(f"Error cleaning up failed upload: {str(e)}")
            return False
    
    def _cleanup_empty_directories(self, directory: Path, max_depth: int = 3) -> None:
        """
        Recursively remove empty directories up to max_depth levels.
        
        Args:
            directory: Directory to start cleanup from
            max_depth: Maximum depth to traverse upward
        """
        try:
            current_depth = 0
            current_dir = directory
            
            while current_depth < max_depth and current_dir > self.base_path:
                if not current_dir.exists():
                    current_dir = current_dir.parent
                    current_depth += 1
                    continue
                
                # Check if directory is empty
                if not any(current_dir.iterdir()):
                    current_dir.rmdir()
                    logger.debug(f"Empty directory removed: {current_dir}")
                    current_dir = current_dir.parent
                    current_depth += 1
                else:
                    # Directory is not empty, stop cleanup
                    break
        except Exception as e:
            logger.debug(f"Error during directory cleanup: {str(e)}")
    
    def _get_file_extension(self, filename: str, file_type: str) -> str:
        """
        Get appropriate file extension based on file type.
        
        Args:
            filename: Original filename
            file_type: MIME type of the file
        
        Returns:
            str: File extension without dot (e.g., "jpg", "png", "webp")
        """
        # Map MIME types to extensions
        mime_to_ext = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp'
        }
        
        # Try to get extension from MIME type
        if file_type in mime_to_ext:
            return mime_to_ext[file_type]
        
        # Fallback to filename extension
        _, file_ext = os.path.splitext(filename)
        if file_ext:
            return file_ext.lstrip('.')
        
        # Default to jpg
        return 'jpg'
    
    def get_storage_info(self) -> Dict:
        """
        Get information about current storage usage.
        
        Returns:
            Dict with keys:
                - total_size (int): Total size of all stored images in bytes
                - file_count (int): Total number of image files
                - product_images_count (int): Number of product image directories
                - farmer_photos_count (int): Number of farmer photo directories
        """
        try:
            total_size = 0
            file_count = 0
            product_images_count = 0
            farmer_photos_count = 0
            
            if self.base_path.exists():
                for file_path in self.base_path.rglob('*'):
                    if file_path.is_file():
                        total_size += file_path.stat().st_size
                        file_count += 1
                
                # Count image directories
                products_dir = self.base_path / "products"
                if products_dir.exists():
                    product_images_count = sum(1 for _ in products_dir.rglob('{uuid}'))
                
                farmers_dir = self.base_path / "farmers"
                if farmers_dir.exists():
                    farmer_photos_count = sum(1 for _ in farmers_dir.rglob('{uuid}'))
            
            return {
                'total_size': total_size,
                'file_count': file_count,
                'product_images_count': product_images_count,
                'farmer_photos_count': farmer_photos_count,
                'storage_path': str(self.base_path)
            }
        except Exception as e:
            logger.error(f"Error getting storage info: {str(e)}")
            return {
                'total_size': 0,
                'file_count': 0,
                'product_images_count': 0,
                'farmer_photos_count': 0,
                'error': str(e)
            }
