"""
Image resizing and optimization service for the FarmConnect application.

This module provides image processing capabilities including:
- Automatic image resizing to standard dimensions
- Quality optimization for JPG/WebP formats
- Format optimization with WebP conversion support
- EXIF metadata removal for privacy
- Integration with image storage operations

Implements the following processing pipeline:
1. Receive uploaded image file
2. Validate file (format, size, dimensions)
3. Resize to full size (1920x1440) with aspect ratio preservation
4. Create thumbnail (400x300) with aspect ratio preservation
5. Optimize quality (85 for JPG, 75 for WebP)
6. Remove EXIF metadata for privacy
7. Store files and return metadata
"""

import io
import logging
import os
import shutil
import uuid
from datetime import datetime
from pathlib import Path
from typing import Dict, Optional, Tuple

from fastapi import UploadFile
from PIL import Image
from PIL.Image import Resampling

logger = logging.getLogger(__name__)


class ImageService:
    """
    Service for image processing, resizing, and optimization.
    
    Handles the complete image processing pipeline from upload to storage,
    including automatic resizing, quality optimization, and EXIF removal.
    """
    
    # Image size limits (in MB)
    PRODUCT_IMAGE_MAX_SIZE = 10
    PROFILE_PHOTO_MAX_SIZE = 5
    
    # Image dimensions for different variants
    THUMBNAIL_SIZE = (400, 300)
    FULL_SIZE = (1920, 1440)
    
    # Quality settings for compression
    JPG_QUALITY = 85
    WEBP_QUALITY = 75
    THUMBNAIL_QUALITY = 85
    
    # Supported formats
    SUPPORTED_FORMATS = ['image/jpeg', 'image/png', 'image/webp']
    
    # Magic bytes for image format validation
    MAGIC_BYTES = {
        b'\xff\xd8\xff': 'image/jpeg',      # JPEG
        b'\x89\x50\x4e': 'image/png',       # PNG
        b'\x52\x49\x46\x46': 'image/webp',  # WebP
    }
    
    # Min/Max image dimensions
    MIN_IMAGE_DIMENSION = 400
    MAX_IMAGE_DIMENSION = 4000
    
    def __init__(self, storage_path: str = "uploads"):
        """
        Initialize the image service.
        
        Args:
            storage_path: Base path for image storage. Defaults to "uploads".
        """
        self.storage_path = Path(storage_path)
        self.base_path = Path.cwd() / self.storage_path
        
        # Ensure directories exist
        self._ensure_directories_exist()
        
        logger.info(f"ImageService initialized with base path: {self.base_path}")
    
    def _ensure_directories_exist(self) -> None:
        """Create all necessary directories if they don't exist."""
        try:
            self.base_path.mkdir(parents=True, exist_ok=True)
            (self.base_path / "products").mkdir(exist_ok=True)
            (self.base_path / "farmers").mkdir(exist_ok=True)
            logger.info("Storage directories ensured")
        except Exception as e:
            logger.error(f"Error creating directories: {str(e)}")
            raise
    
    # ========================
    # Main Upload Methods
    # ========================
    
    def upload_product_photos(
        self,
        files: list,
        product_id: int,
        user_id: int
    ) -> Dict:
        """
        Upload and process multiple product photos.
        
        Process:
        1. Validate each file
        2. For each file: resize, optimize, generate thumbnail, remove EXIF
        3. Store all variants
        4. Return metadata for all uploaded images
        
        Args:
            files: List of UploadFile objects
            product_id: ID of the product
            user_id: ID of the user uploading
        
        Returns:
            Dict with:
                - success (bool): Overall success
                - images (list): List of image dicts with paths and URLs
                - error (str): Error message if unsuccessful
        """
        result = {
            'success': False,
            'images': [],
            'error': None
        }
        
        try:
            if not files:
                result['error'] = 'No files provided'
                return result
            
            # Validate file count
            if len(files) > 5:
                result['error'] = 'Maximum 5 photos allowed per product'
                return result
            
            if len(files) < 1:
                result['error'] = 'At least 1 photo is required'
                return result
            
            # Process each file
            for idx, file in enumerate(files):
                image_result = self._process_product_image(
                    file, 
                    product_id, 
                    user_id,
                    display_order=idx
                )
                
                if not image_result['success']:
                    # Cleanup successful uploads if any fail
                    for img in result['images']:
                        self._cleanup_image_directory(
                            product_id, 
                            img['image_id'],
                            type_='products'
                        )
                    result['error'] = f"Failed to process image {file.filename}: {image_result['error']}"
                    return result
                
                result['images'].append(image_result)
            
            result['success'] = True
            logger.info(f"Product photos uploaded: product_id={product_id}, count={len(files)}")
            return result
            
        except Exception as e:
            result['error'] = f"Unexpected error during upload: {str(e)}"
            logger.error(f"Error uploading product photos: {str(e)}", exc_info=True)
            return result
    
    def upload_profile_photo(
        self,
        file: UploadFile,
        farmer_id: int
    ) -> Dict:
        """
        Upload and process farmer profile photo.
        
        Process:
        1. Validate file
        2. Resize to full size with aspect ratio
        3. Generate thumbnail
        4. Optimize quality
        5. Remove EXIF metadata
        6. Store file
        7. Return metadata
        
        Args:
            file: UploadFile object from FastAPI
            farmer_id: ID of the farmer
        
        Returns:
            Dict with:
                - success (bool): Whether upload was successful
                - image_id (str): Unique image identifier
                - file_path (str): Relative path to full-size image
                - thumbnail_path (str): Relative path to thumbnail
                - url (str): Web URL for full image
                - thumbnail_url (str): Web URL for thumbnail
                - file_size (int): File size in bytes
                - image_width (int): Image width in pixels
                - image_height (int): Image height in pixels
                - error (str): Error message if unsuccessful
        """
        result = {
            'success': False,
            'image_id': None,
            'file_path': None,
            'thumbnail_path': None,
            'url': None,
            'thumbnail_url': None,
            'file_size': 0,
            'image_width': 0,
            'image_height': 0,
            'error': None
        }
        
        try:
            # Read and validate file
            file_content = file.file.read()
            file.file.seek(0)
            
            validation = self._validate_image_file(
                file_content,
                file.filename or "photo",
                self.PROFILE_PHOTO_MAX_SIZE
            )
            
            if not validation['valid']:
                result['error'] = validation['error']
                logger.warning(f"Profile photo validation failed: {validation['error']}")
                return result
            
            # Generate unique image ID
            image_id = str(uuid.uuid4())
            
            # Create directory structure
            farmer_dir = self.base_path / "farmers" / str(farmer_id) / image_id
            farmer_dir.mkdir(parents=True, exist_ok=True)
            
            # Determine file extension
            file_ext = self._get_file_extension(file.filename or "photo.jpg", validation['file_type'])
            
            # Save original to temporary path
            temp_path = farmer_dir / f"temp.{file_ext}"
            temp_path.write_bytes(file_content)
            
            # Validate dimensions
            dims_validation = self._validate_image_dimensions(str(temp_path))
            if not dims_validation['valid']:
                result['error'] = dims_validation['error']
                self._cleanup_image_directory(farmer_id, image_id, type_='farmers')
                return result
            
            result['image_width'] = dims_validation['width']
            result['image_height'] = dims_validation['height']
            
            # Remove EXIF metadata
            self._remove_exif(str(temp_path))
            
            # Resize to full size
            full_path = farmer_dir / f"full.{file_ext}"
            if not self._resize_image(str(temp_path), str(full_path), self.FULL_SIZE):
                result['error'] = "Failed to resize image"
                self._cleanup_image_directory(farmer_id, image_id, type_='farmers')
                return result
            
            # Create thumbnail
            thumbnail_path = farmer_dir / "thumbnail.jpg"
            if not self._resize_image(str(full_path), str(thumbnail_path), self.THUMBNAIL_SIZE):
                result['error'] = "Failed to create thumbnail"
                self._cleanup_image_directory(farmer_id, image_id, type_='farmers')
                return result
            
            # Optimize quality
            self._optimize_quality(str(full_path), quality=self.JPG_QUALITY)
            self._optimize_quality(str(thumbnail_path), quality=self.THUMBNAIL_QUALITY)
            
            # Clean up temp file
            temp_path.unlink()
            
            # Build paths and URLs
            relative_farmer_dir = f"farmers/{farmer_id}/{image_id}"
            result['file_path'] = f"{relative_farmer_dir}/full.{file_ext}"
            result['thumbnail_path'] = f"{relative_farmer_dir}/thumbnail.jpg"
            result['url'] = f"/api/images/farmers/{farmer_id}/{image_id}/full"
            result['thumbnail_url'] = f"/api/images/farmers/{farmer_id}/{image_id}/thumbnail"
            result['file_size'] = full_path.stat().st_size
            result['image_id'] = image_id
            result['success'] = True
            
            logger.info(f"Profile photo uploaded: farmer_id={farmer_id}, image_id={image_id}")
            return result
            
        except Exception as e:
            result['error'] = f"Unexpected error: {str(e)}"
            logger.error(f"Error uploading profile photo: {str(e)}", exc_info=True)
            return result
    
    # ========================
    # Image Processing Methods
    # ========================
    
    def _resize_image(
        self,
        source_path: str,
        target_path: str,
        target_size: Tuple[int, int]
    ) -> bool:
        """
        Resize image to target dimensions with aspect ratio preservation.
        
        Uses thumbnail method which preserves aspect ratio, then centers
        the image in a canvas of exact target size.
        
        Args:
            source_path: Path to source image
            target_path: Path to save resized image
            target_size: Target dimensions (width, height)
        
        Returns:
            bool: True if successful, False otherwise
        
        **Validates: Requirements 10.4**
        """
        try:
            img = Image.open(source_path)
            
            # Thumbnail preserves aspect ratio
            img.thumbnail(target_size, Resampling.LANCZOS)
            
            # Center image in canvas of exact target size
            # This creates a consistent size without distortion
            canvas = Image.new('RGB', target_size, (255, 255, 255))
            offset = (
                (target_size[0] - img.size[0]) // 2,
                (target_size[1] - img.size[1]) // 2
            )
            canvas.paste(img, offset)
            
            # Save resized image
            canvas.save(target_path, format='JPEG', quality=self.JPG_QUALITY, optimize=True)
            logger.info(f"Image resized: {target_size[0]}x{target_size[1]} -> {target_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error resizing image: {str(e)}")
            return False
    
    def _optimize_quality(
        self,
        image_path: str,
        quality: int = 85
    ) -> bool:
        """
        Compress and optimize image quality using Pillow.
        
        Uses JPG compression with specified quality level and optimization.
        Converts other formats to JPG for consistency and smaller file size.
        
        Args:
            image_path: Path to the image file
            quality: JPEG quality setting (1-95, default 85)
        
        Returns:
            bool: True if successful, False otherwise
        
        **Validates: Requirements 10.3, 10.4**
        """
        try:
            img = Image.open(image_path)
            
            # Convert RGBA/LA/P modes to RGB for JPEG compatibility
            if img.mode in ('RGBA', 'LA', 'P'):
                background = Image.new('RGB', img.size, (255, 255, 255))
                if img.mode == 'RGBA':
                    background.paste(img, mask=img.split()[-1])
                else:
                    background.paste(img)
                img = background
            
            # Clamp quality to valid range
            quality = max(1, min(95, quality))
            
            # Save with optimization
            img.save(image_path, format='JPEG', quality=quality, optimize=True)
            logger.info(f"Image optimized with quality={quality}: {image_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error optimizing image quality: {str(e)}")
            return False
    
    def _remove_exif(self, image_path: str) -> bool:
        """
        Strip EXIF metadata from image for privacy protection.
        
        Removes all EXIF data including GPS coordinates, camera info,
        timestamps, and other metadata that could expose sensitive information.
        
        Args:
            image_path: Path to the image file
        
        Returns:
            bool: True if successful, False otherwise
        
        **Validates: Requirements 10.4, Privacy Requirement**
        """
        try:
            img = Image.open(image_path)
            
            # Create a new image without EXIF data
            data = list(img.getdata())
            image_without_exif = Image.new(img.mode, img.size)
            image_without_exif.putdata(data)
            
            # Save without EXIF metadata
            image_without_exif.save(image_path, quality=self.JPG_QUALITY, optimize=True)
            logger.info(f"EXIF data removed from: {image_path}")
            return True
            
        except Exception as e:
            logger.error(f"Error removing EXIF data: {str(e)}")
            return False
    
    # ========================
    # Validation Methods
    # ========================
    
    def _validate_image_file(
        self,
        file_data: bytes,
        filename: str,
        max_size_mb: int
    ) -> Dict:
        """
        Validate image file by checking magic bytes, format, and size.
        
        Args:
            file_data: Raw file bytes
            filename: Original filename
            max_size_mb: Maximum file size in MB
        
        Returns:
            Dict with validation result
        """
        max_size_bytes = max_size_mb * 1024 * 1024
        
        result = {
            'valid': False,
            'error': None,
            'file_type': None,
            'size': len(file_data)
        }
        
        # Check file size
        if len(file_data) == 0:
            result['error'] = 'File is empty'
            return result
        
        if len(file_data) > max_size_bytes:
            result['error'] = f'File size exceeds {max_size_mb}MB limit'
            return result
        
        # Check magic bytes
        file_type = None
        for magic, mime_type in self.MAGIC_BYTES.items():
            if file_data.startswith(magic):
                file_type = mime_type
                break
        
        if not file_type:
            result['error'] = 'File format not supported. Use JPEG, PNG, or WebP'
            return result
        
        # Verify with PIL
        try:
            img = Image.open(io.BytesIO(file_data))
            img.verify()
        except Exception as e:
            result['error'] = f'File is not a valid image: {str(e)}'
            return result
        
        result['valid'] = True
        result['file_type'] = file_type
        return result
    
    def _validate_image_dimensions(self, image_path: str) -> Dict:
        """
        Validate image dimensions are within acceptable range.
        
        Args:
            image_path: Path to the image file
        
        Returns:
            Dict with validation result
        """
        result = {
            'valid': False,
            'error': None,
            'width': 0,
            'height': 0
        }
        
        try:
            img = Image.open(image_path)
            width, height = img.size
            result['width'] = width
            result['height'] = height
            
            if width < self.MIN_IMAGE_DIMENSION or height < self.MIN_IMAGE_DIMENSION:
                result['error'] = f'Image too small: {width}x{height}px (min: {self.MIN_IMAGE_DIMENSION}x{self.MIN_IMAGE_DIMENSION}px)'
                return result
            
            if width > self.MAX_IMAGE_DIMENSION or height > self.MAX_IMAGE_DIMENSION:
                result['error'] = f'Image too large: {width}x{height}px (max: {self.MAX_IMAGE_DIMENSION}x{self.MAX_IMAGE_DIMENSION}px)'
                return result
            
            result['valid'] = True
            return result
            
        except Exception as e:
            result['error'] = f'Error validating dimensions: {str(e)}'
            return result
    
    # ========================
    # Helper Methods
    # ========================
    
    def _process_product_image(
        self,
        file: UploadFile,
        product_id: int,
        user_id: int,
        display_order: int = 0
    ) -> Dict:
        """
        Process a single product image with full pipeline.
        
        Args:
            file: UploadFile object
            product_id: ID of the product
            user_id: ID of the user
            display_order: Order of image in gallery
        
        Returns:
            Dict with image metadata
        """
        result = {
            'success': False,
            'image_id': None,
            'file_path': None,
            'thumbnail_path': None,
            'url': None,
            'thumbnail_url': None,
            'file_size': 0,
            'image_width': 0,
            'image_height': 0,
            'display_order': display_order,
            'error': None
        }
        
        try:
            # Read and validate
            file_content = file.file.read()
            file.file.seek(0)
            
            validation = self._validate_image_file(
                file_content,
                file.filename or "image",
                self.PRODUCT_IMAGE_MAX_SIZE
            )
            
            if not validation['valid']:
                result['error'] = validation['error']
                return result
            
            # Generate image ID
            image_id = str(uuid.uuid4())
            
            # Create directory
            product_dir = self.base_path / "products" / str(product_id) / image_id
            product_dir.mkdir(parents=True, exist_ok=True)
            
            # Get extension
            file_ext = self._get_file_extension(file.filename or "image.jpg", validation['file_type'])
            
            # Save original to temp
            temp_path = product_dir / f"temp.{file_ext}"
            temp_path.write_bytes(file_content)
            
            # Validate dimensions
            dims_validation = self._validate_image_dimensions(str(temp_path))
            if not dims_validation['valid']:
                result['error'] = dims_validation['error']
                self._cleanup_image_directory(product_id, image_id, type_='products')
                return result
            
            result['image_width'] = dims_validation['width']
            result['image_height'] = dims_validation['height']
            
            # Remove EXIF
            self._remove_exif(str(temp_path))
            
            # Resize full
            full_path = product_dir / f"full.{file_ext}"
            if not self._resize_image(str(temp_path), str(full_path), self.FULL_SIZE):
                result['error'] = "Failed to resize full image"
                self._cleanup_image_directory(product_id, image_id, type_='products')
                return result
            
            # Create thumbnail
            thumbnail_path = product_dir / "thumbnail.jpg"
            if not self._resize_image(str(full_path), str(thumbnail_path), self.THUMBNAIL_SIZE):
                result['error'] = "Failed to create thumbnail"
                self._cleanup_image_directory(product_id, image_id, type_='products')
                return result
            
            # Optimize quality
            self._optimize_quality(str(full_path), quality=self.JPG_QUALITY)
            self._optimize_quality(str(thumbnail_path), quality=self.THUMBNAIL_QUALITY)
            
            # Clean temp
            temp_path.unlink()
            
            # Build paths and URLs
            relative_product_dir = f"products/{product_id}/{image_id}"
            result['file_path'] = f"{relative_product_dir}/full.{file_ext}"
            result['thumbnail_path'] = f"{relative_product_dir}/thumbnail.jpg"
            result['url'] = f"/api/images/products/{product_id}/{image_id}/full"
            result['thumbnail_url'] = f"/api/images/products/{product_id}/{image_id}/thumbnail"
            result['file_size'] = full_path.stat().st_size
            result['image_id'] = image_id
            result['success'] = True
            
            return result
            
        except Exception as e:
            result['error'] = f"Error processing image: {str(e)}"
            logger.error(f"Error processing product image: {str(e)}", exc_info=True)
            return result
    
    def _cleanup_image_directory(
        self,
        entity_id: int,
        image_id: str,
        type_: str = "products"
    ) -> bool:
        """
        Clean up image directory after failed processing.
        
        Args:
            entity_id: ID of product or farmer
            image_id: UUID of the image
            type_: "products" or "farmers"
        
        Returns:
            bool: Success status
        """
        try:
            image_dir = self.base_path / type_ / str(entity_id) / image_id
            if image_dir.exists():
                shutil.rmtree(image_dir)
                logger.info(f"Cleaned up image directory: {image_dir}")
                return True
            return False
        except Exception as e:
            logger.error(f"Error cleaning up directory: {str(e)}")
            return False
    
    def _get_file_extension(self, filename: str, file_type: str) -> str:
        """
        Get appropriate file extension based on file type.
        
        Args:
            filename: Original filename
            file_type: MIME type
        
        Returns:
            str: File extension without dot
        """
        mime_to_ext = {
            'image/jpeg': 'jpg',
            'image/png': 'png',
            'image/webp': 'webp'
        }
        
        if file_type in mime_to_ext:
            return mime_to_ext[file_type]
        
        _, file_ext = os.path.splitext(filename)
        if file_ext:
            return file_ext.lstrip('.')
        
        return 'jpg'
    
    def delete_image_by_id(
        self,
        image_id: str,
        storage_type: str = "products",
        entity_id: int = None
    ) -> bool:
        """
        Delete image and all its variants.
        
        Args:
            image_id: UUID of the image
            storage_type: "products" or "farmers"
            entity_id: ID of product or farmer
        
        Returns:
            bool: Success status
        """
        try:
            if storage_type == "products" and entity_id:
                image_dir = self.base_path / "products" / str(entity_id) / image_id
            elif storage_type == "farmers" and entity_id:
                image_dir = self.base_path / "farmers" / str(entity_id) / image_id
            else:
                logger.error("Invalid parameters for delete")
                return False
            
            if not image_dir.exists():
                logger.warning(f"Image directory not found: {image_dir}")
                return False
            
            shutil.rmtree(image_dir)
            logger.info(f"Image deleted: {image_dir}")
            return True
            
        except Exception as e:
            logger.error(f"Error deleting image: {str(e)}")
            return False
