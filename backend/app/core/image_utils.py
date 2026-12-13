"""
Image validation and processing utilities for the FarmConnect application.

This module provides utilities for:
- Validating image files (format, size, dimensions)
- Processing images (resizing, thumbnails, optimization)
- Extracting image metadata
- Removing EXIF data for privacy
"""

import io
import logging
import mimetypes
from pathlib import Path
from typing import Dict, Optional, Tuple

from PIL import Image
from PIL.Image import Resampling

# Constants
ALLOWED_FORMATS = ['image/jpeg', 'image/png', 'image/webp']
MAX_FILE_SIZE = 5 * 1024 * 1024  # 5MB
THUMBNAIL_SIZE = (400, 300)
OPTIMIZED_SIZE = (1920, 1440)
MIN_IMAGE_DIMENSION = 400  # pixels (min width or height)
MAX_IMAGE_DIMENSION = 4000  # pixels (max width or height)

# Magic bytes for image format validation
MAGIC_BYTES = {
    b'\xff\xd8\xff': 'image/jpeg',      # JPEG
    b'\x89\x50\x4e': 'image/png',       # PNG
    b'\x52\x49\x46\x46': 'image/webp',  # WebP (needs further validation)
}

logger = logging.getLogger(__name__)


def validate_image_file(file_data: bytes, filename: str, max_size_mb: int = 5) -> Dict:
    """
    Validate an image file by checking magic bytes, format, and size.
    
    Args:
        file_data: Raw file bytes to validate
        filename: Original filename for MIME type inference
        max_size_mb: Maximum file size in MB (default 5)
    
    Returns:
        Dict with keys:
            - valid (bool): Whether file is valid
            - error (str): Error message if invalid (None if valid)
            - file_type (str): MIME type (e.g., 'image/jpeg')
            - size (int): File size in bytes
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
    
    # Check magic bytes for file format
    file_type = None
    for magic, mime_type in MAGIC_BYTES.items():
        if file_data.startswith(magic):
            file_type = mime_type
            break
    
    # For WebP, do additional validation
    if file_type == 'image/webp':
        # WebP files have RIFF header, verify it's actually WebP
        if b'WEBP' in file_data[:20]:
            file_type = 'image/webp'
        else:
            result['error'] = 'File appears to be corrupted or not a valid WebP image'
            return result
    
    # If magic bytes didn't match, try MIME type from filename
    if not file_type:
        guessed_type, _ = mimetypes.guess_type(filename)
        if guessed_type in ALLOWED_FORMATS:
            file_type = guessed_type
        else:
            result['error'] = 'File format not supported. Use JPEG, PNG, or WebP'
            return result
    
    # Verify format is allowed
    if file_type not in ALLOWED_FORMATS:
        result['error'] = f'File format {file_type} not allowed. Use JPEG, PNG, or WebP'
        return result
    
    # Try to open with PIL to verify it's a valid image
    try:
        img = Image.open(io.BytesIO(file_data))
        img.verify()
    except Exception as e:
        result['error'] = f'File is not a valid image: {str(e)}'
        return result
    
    result['valid'] = True
    result['file_type'] = file_type
    return result


def validate_image_dimensions(image_path: str) -> Dict:
    """
    Validate image dimensions are within acceptable range.
    
    Args:
        image_path: Path to the image file
    
    Returns:
        Dict with keys:
            - valid (bool): Whether dimensions are valid
            - error (str): Error message if invalid (None if valid)
            - width (int): Image width in pixels
            - height (int): Image height in pixels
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
        
        # Check minimum dimensions (both width and height must be at least 400)
        if width < MIN_IMAGE_DIMENSION or height < MIN_IMAGE_DIMENSION:
            result['error'] = f'Image dimensions ({width}x{height}) below minimum of {MIN_IMAGE_DIMENSION}x{MIN_IMAGE_DIMENSION}'
            return result
        
        # Check maximum dimensions (both width and height must be at most 4000)
        if width > MAX_IMAGE_DIMENSION or height > MAX_IMAGE_DIMENSION:
            result['error'] = f'Image dimensions ({width}x{height}) exceed maximum of {MAX_IMAGE_DIMENSION}x{MAX_IMAGE_DIMENSION}'
            return result
        
        result['valid'] = True
        return result
        
    except Exception as e:
        result['error'] = f'Error reading image dimensions: {str(e)}'
        return result


def get_image_metadata(image_path: str) -> Dict:
    """
    Extract metadata from an image file.
    
    Args:
        image_path: Path to the image file
    
    Returns:
        Dict with keys:
            - width (int): Image width in pixels
            - height (int): Image height in pixels
            - format (str): Image format (JPEG, PNG, WebP)
            - file_size (int): File size in bytes
            - created_date: Creation timestamp (from EXIF if available)
            - error (str): Error message if extraction fails (None if successful)
    """
    result = {
        'width': 0,
        'height': 0,
        'format': None,
        'file_size': 0,
        'created_date': None,
        'error': None
    }
    
    try:
        # Get file size
        file_path = Path(image_path)
        result['file_size'] = file_path.stat().st_size
        
        # Open image and extract metadata
        img = Image.open(image_path)
        width, height = img.size
        result['width'] = width
        result['height'] = height
        result['format'] = img.format or 'Unknown'
        
        # Try to extract EXIF date
        try:
            exif_data = img._getexif()
            if exif_data:
                # EXIF tag 306 is DateTime
                datetime_original = exif_data.get(306)
                if datetime_original:
                    result['created_date'] = datetime_original
        except Exception:
            # If EXIF extraction fails, just continue without it
            pass
        
        return result
        
    except Exception as e:
        result['error'] = f'Error extracting image metadata: {str(e)}'
        return result


def resize_image(input_path: str, output_path: str, width: int, height: int) -> bool:
    """
    Resize an image to exact dimensions.
    
    Args:
        input_path: Path to source image
        output_path: Path to save resized image
        width: Target width in pixels
        height: Target height in pixels
    
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        img = Image.open(input_path)
        
        # Resize to exact dimensions using LANCZOS resampling
        img_resized = img.resize((width, height), Resampling.LANCZOS)
        
        # Save with optimization
        img_resized.save(output_path, quality=85, optimize=True)
        logger.info(f'Image resized from {input_path} to {output_path}')
        return True
        
    except Exception as e:
        logger.error(f'Error resizing image: {str(e)}')
        return False


def create_thumbnail(input_path: str, output_path: str, 
                    thumb_size: Tuple[int, int] = THUMBNAIL_SIZE) -> bool:
    """
    Create a thumbnail from an image while maintaining aspect ratio.
    
    Args:
        input_path: Path to source image
        output_path: Path to save thumbnail
        thumb_size: Target thumbnail size (width, height)
    
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        img = Image.open(input_path)
        
        # Create thumbnail with aspect ratio preserved
        img.thumbnail(thumb_size, Resampling.LANCZOS)
        
        # Create a new image with the exact thumbnail size and paste the thumbnail
        thumbnail = Image.new('RGB', thumb_size, (255, 255, 255))
        offset = ((thumb_size[0] - img.size[0]) // 2, 
                 (thumb_size[1] - img.size[1]) // 2)
        thumbnail.paste(img, offset)
        
        # Save thumbnail
        thumbnail.save(output_path, quality=85, optimize=True)
        logger.info(f'Thumbnail created: {output_path}')
        return True
        
    except Exception as e:
        logger.error(f'Error creating thumbnail: {str(e)}')
        return False


def optimize_image(input_path: str, output_path: str, 
                  max_size: Tuple[int, int] = OPTIMIZED_SIZE) -> bool:
    """
    Optimize and compress an image for web delivery.
    
    Args:
        input_path: Path to source image
        output_path: Path to save optimized image
        max_size: Maximum dimensions to resize to if image is larger
    
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        img = Image.open(input_path)
        
        # Resize if larger than optimized size
        if img.size[0] > max_size[0] or img.size[1] > max_size[1]:
            img.thumbnail(max_size, Resampling.LANCZOS)
        
        # Convert RGBA to RGB if necessary (for JPEG compatibility)
        if img.mode in ('RGBA', 'LA', 'P'):
            # Create white background
            background = Image.new('RGB', img.size, (255, 255, 255))
            background.paste(img, mask=img.split()[-1] if img.mode == 'RGBA' else None)
            img = background
        
        # Save with compression
        img.save(output_path, format='JPEG', quality=80, optimize=True)
        logger.info(f'Image optimized: {output_path}')
        return True
        
    except Exception as e:
        logger.error(f'Error optimizing image: {str(e)}')
        return False


def strip_exif(image_path: str) -> bool:
    """
    Remove EXIF metadata from an image for privacy.
    
    Args:
        image_path: Path to the image file
    
    Returns:
        bool: True if successful, False otherwise
    """
    try:
        img = Image.open(image_path)
        
        # Create a new image without EXIF data
        data = list(img.getdata())
        image_without_exif = Image.new(img.mode, img.size)
        image_without_exif.putdata(data)
        
        # Save without EXIF
        image_without_exif.save(image_path, quality=85, optimize=True)
        logger.info(f'EXIF data stripped from: {image_path}')
        return True
        
    except Exception as e:
        logger.error(f'Error stripping EXIF data: {str(e)}')
        return False
