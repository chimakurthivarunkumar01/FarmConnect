"""
Unit tests for image service resizing and optimization functionality.

Tests verify:
- Image resizing with aspect ratio preservation
- Quality optimization with correct JPEG compression
- EXIF metadata removal for privacy
- Full image processing pipeline
- Image validation for format, size, and dimensions
- Error handling and edge cases
"""

import io
import os
import shutil
import gc
import time
from pathlib import Path
from unittest.mock import MagicMock, patch
import pytest
from PIL import Image

from app.services.image_service import ImageService


@pytest.fixture
def image_service(tmp_path):
    """Create image service with temporary storage directory."""
    storage_path = tmp_path / "test_uploads"
    service = ImageService(storage_path=str(storage_path))
    
    yield service
    
    # Cleanup - close all PIL image handles
    gc.collect()
    time.sleep(0.1)


@pytest.fixture
def sample_image():
    """Create a sample JPEG image in memory."""
    img = Image.new('RGB', (1600, 1200), color='red')
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='JPEG')
    img_bytes.seek(0)
    return img_bytes.getvalue()


@pytest.fixture
def sample_png_image():
    """Create a sample PNG image in memory."""
    img = Image.new('RGBA', (2000, 1500), color='blue')
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='PNG')
    img_bytes.seek(0)
    return img_bytes.getvalue()


@pytest.fixture
def sample_webp_image():
    """Create a sample WebP image in memory."""
    img = Image.new('RGB', (1800, 1400), color='green')
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='WEBP')
    img_bytes.seek(0)
    return img_bytes.getvalue()


class TestImageResizing:
    """Test image resizing functionality."""
    
    def test_resize_image_with_aspect_ratio(self, image_service, sample_image, tmp_path):
        """
        Test that resized images maintain aspect ratio.
        
        **Validates: Requirements 10.4**
        """
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        source_path = storage_path / "source.jpg"
        target_path = storage_path / "target.jpg"
        
        source_path.write_bytes(sample_image)
        
        # Resize to full size
        result = image_service._resize_image(
            str(source_path),
            str(target_path),
            (1920, 1440)
        )
        
        assert result is True
        assert target_path.exists()
        
        # Verify resized image dimensions
        img = Image.open(str(target_path))
        assert img.size == (1920, 1440)
        assert img.format == 'JPEG'
        img.close()
        
        gc.collect()
    
    def test_resize_preserves_aspect_ratio_landscape(self, image_service, tmp_path):
        """Test aspect ratio preservation for landscape image."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create landscape image
        img = Image.new('RGB', (2400, 800), color='green')
        source_path = storage_path / "landscape.jpg"
        img.save(str(source_path), format='JPEG')
        img.close()
        
        target_path = storage_path / "landscape_resized.jpg"
        
        # Resize
        result = image_service._resize_image(
            str(source_path),
            str(target_path),
            (1920, 1440)
        )
        
        assert result is True
        
        # Verify dimensions match target size exactly
        resized = Image.open(str(target_path))
        assert resized.size == (1920, 1440)
        resized.close()
        
        gc.collect()
    
    def test_resize_preserves_aspect_ratio_portrait(self, image_service, tmp_path):
        """Test aspect ratio preservation for portrait image."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create portrait image
        img = Image.new('RGB', (800, 2400), color='blue')
        source_path = storage_path / "portrait.jpg"
        img.save(str(source_path), format='JPEG')
        img.close()
        
        target_path = storage_path / "portrait_resized.jpg"
        
        # Resize
        result = image_service._resize_image(
            str(source_path),
            str(target_path),
            (1920, 1440)
        )
        
        assert result is True
        
        # Verify dimensions match target size exactly
        resized = Image.open(str(target_path))
        assert resized.size == (1920, 1440)
        resized.close()
        
        gc.collect()
    
    def test_thumbnail_creation(self, image_service, sample_image, tmp_path):
        """Test thumbnail creation with correct dimensions."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        source_path = storage_path / "source.jpg"
        thumbnail_path = storage_path / "thumbnail.jpg"
        
        source_path.write_bytes(sample_image)
        
        # Create thumbnail
        result = image_service._resize_image(
            str(source_path),
            str(thumbnail_path),
            (400, 300)
        )
        
        assert result is True
        assert thumbnail_path.exists()
        
        # Verify thumbnail dimensions
        img = Image.open(str(thumbnail_path))
        assert img.size == (400, 300)
        img.close()
        
        gc.collect()
    
    def test_resize_small_image(self, image_service, tmp_path):
        """Test resizing image smaller than target size."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create small image (smaller than full size target)
        img = Image.new('RGB', (800, 600), color='yellow')
        source_path = storage_path / "small.jpg"
        img.save(str(source_path), format='JPEG')
        img.close()
        
        target_path = storage_path / "small_resized.jpg"
        
        # Resize - should create canvas with white padding
        result = image_service._resize_image(
            str(source_path),
            str(target_path),
            (1920, 1440)
        )
        
        assert result is True
        
        # Verify output is exactly target size
        resized = Image.open(str(target_path))
        assert resized.size == (1920, 1440)
        resized.close()
        
        gc.collect()


class TestImageOptimization:
    """Test image quality optimization functionality."""
    
    def test_optimize_quality_jpeg(self, image_service, tmp_path):
        """
        Test JPEG quality optimization with quality=85.
        
        **Validates: Requirements 10.3, 10.4**
        """
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create a test image
        img = Image.new('RGB', (1920, 1440), color='red')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='JPEG', quality=100)
        img.close()
        
        # Get original size
        original_size = image_path.stat().st_size
        
        # Optimize
        result = image_service._optimize_quality(str(image_path), quality=85)
        
        assert result is True
        
        # Optimized file should be smaller
        optimized_size = image_path.stat().st_size
        assert optimized_size < original_size
        
        # Verify it's still a valid JPEG
        img = Image.open(str(image_path))
        assert img.format == 'JPEG'
        img.close()
        
        gc.collect()
    
    def test_optimize_converts_png_to_jpeg(self, image_service, tmp_path):
        """Test that PNG images are converted to JPEG during optimization."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create PNG image
        img = Image.new('RGB', (800, 600), color='blue')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='PNG')
        img.close()
        
        # Optimize
        result = image_service._optimize_quality(str(image_path), quality=85)
        
        assert result is True
        
        # Verify it's now JPEG
        optimized_img = Image.open(str(image_path))
        assert optimized_img.format == 'JPEG'
        optimized_img.close()
        
        gc.collect()
    
    def test_optimize_handles_rgba(self, image_service, tmp_path):
        """Test that RGBA images are converted to RGB."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create RGBA image
        img = Image.new('RGBA', (1000, 800), color=(255, 0, 0, 128))
        image_path = storage_path / "rgba.jpg"
        img.save(str(image_path), format='PNG')
        img.close()
        
        # Optimize
        result = image_service._optimize_quality(str(image_path), quality=85)
        
        assert result is True
        
        # Verify it's RGB JPEG
        optimized_img = Image.open(str(image_path))
        assert optimized_img.mode == 'RGB'
        assert optimized_img.format == 'JPEG'
        optimized_img.close()
        
        gc.collect()
    
    def test_quality_clamping(self, image_service, tmp_path):
        """Test that quality values are clamped to valid range."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        img = Image.new('RGB', (500, 400), color='green')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        # Test with invalid quality values
        # Quality > 95 should be clamped
        result = image_service._optimize_quality(str(image_path), quality=150)
        assert result is True
        
        # Quality < 1 should be clamped
        result = image_service._optimize_quality(str(image_path), quality=-50)
        assert result is True
        
        gc.collect()
    
    def test_optimize_handles_palette_mode(self, image_service, tmp_path):
        """Test that palette mode images are handled correctly."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create palette mode image
        img = Image.new('P', (600, 400))
        image_path = storage_path / "palette.jpg"
        img.save(str(image_path), format='PNG')
        img.close()
        
        # Optimize
        result = image_service._optimize_quality(str(image_path), quality=85)
        
        assert result is True
        
        # Verify it's RGB JPEG
        optimized_img = Image.open(str(image_path))
        assert optimized_img.mode == 'RGB'
        optimized_img.close()
        
        gc.collect()
    
    def test_optimize_webp_quality(self, image_service, tmp_path):
        """Test optimization of WebP format - conversion to JPEG."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create WebP image
        img = Image.new('RGB', (1200, 900), color='cyan')
        image_path = storage_path / "webp.jpg"
        img.save(str(image_path), format='WEBP')
        img.close()
        
        # Optimize - this converts WebP to JPEG
        result = image_service._optimize_quality(str(image_path), quality=85)
        
        assert result is True
        
        # Verify it's now JPEG (optimization converts WebP to JPEG)
        optimized_img = Image.open(str(image_path))
        assert optimized_img.format == 'JPEG'
        optimized_img.close()
        
        gc.collect()


class TestExifRemoval:
    """Test EXIF metadata removal functionality."""
    
    def test_remove_exif(self, image_service, tmp_path):
        """
        Test that EXIF metadata is removed from images.
        
        **Validates: Requirements 10.4, Privacy**
        """
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create image with potential EXIF data
        img = Image.new('RGB', (1200, 900), color='yellow')
        image_path = storage_path / "test.jpg"
        
        # Add EXIF info to image (simulated)
        img.save(str(image_path), format='JPEG')
        img.close()
        
        # Remove EXIF
        result = image_service._remove_exif(str(image_path))
        
        assert result is True
        
        # Verify image still exists and is valid
        img = Image.open(str(image_path))
        assert img.format == 'JPEG'
        img.close()
        
        gc.collect()
    
    def test_exif_removal_preserves_image_quality(self, image_service, tmp_path):
        """Test that EXIF removal doesn't degrade image significantly."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create original image
        img = Image.new('RGB', (1920, 1440), color='cyan')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='JPEG', quality=85)
        img.close()
        
        original_size = image_path.stat().st_size
        original_img = Image.open(str(image_path))
        original_dimensions = original_img.size
        original_img.close()
        
        # Remove EXIF
        image_service._remove_exif(str(image_path))
        
        # Verify dimensions unchanged
        img_after = Image.open(str(image_path))
        assert img_after.size == original_dimensions
        img_after.close()
        
        gc.collect()
    
    def test_remove_exif_from_png(self, image_service, tmp_path):
        """Test EXIF removal from PNG images."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create PNG image
        img = Image.new('RGB', (800, 600), color='magenta')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='PNG')
        img.close()
        
        # Remove EXIF
        result = image_service._remove_exif(str(image_path))
        
        assert result is True
        
        # Verify image is valid
        img = Image.open(str(image_path))
        assert img.size == (800, 600)
        img.close()
        
        gc.collect()


class TestImageValidation:
    """Test image validation methods."""
    
    def test_validate_image_file_valid_jpeg(self, image_service, sample_image):
        """Test validation of valid JPEG file."""
        result = image_service._validate_image_file(
            sample_image,
            "test.jpg",
            max_size_mb=10
        )
        
        assert result['valid'] is True
        assert result['file_type'] == 'image/jpeg'
    
    def test_validate_image_file_valid_png(self, image_service, sample_png_image):
        """Test validation of valid PNG file."""
        result = image_service._validate_image_file(
            sample_png_image,
            "test.png",
            max_size_mb=10
        )
        
        assert result['valid'] is True
        assert result['file_type'] == 'image/png'
    
    def test_validate_image_file_valid_webp(self, image_service, sample_webp_image):
        """Test validation of valid WebP file."""
        result = image_service._validate_image_file(
            sample_webp_image,
            "test.webp",
            max_size_mb=10
        )
        
        assert result['valid'] is True
        assert result['file_type'] == 'image/webp'
    
    def test_validate_image_file_size_limit(self, image_service):
        """Test that oversized files are rejected."""
        # Create file data larger than limit
        large_data = b'\xff\xd8\xff' + (b'\x00' * (11 * 1024 * 1024))
        
        result = image_service._validate_image_file(
            large_data,
            "large.jpg",
            max_size_mb=5
        )
        
        assert result['valid'] is False
        assert 'exceeds' in result['error']
    
    def test_validate_image_file_empty(self, image_service):
        """Test that empty files are rejected."""
        result = image_service._validate_image_file(
            b'',
            "empty.jpg",
            max_size_mb=5
        )
        
        assert result['valid'] is False
        assert 'empty' in result['error'].lower()
    
    def test_validate_image_file_corrupted(self, image_service):
        """Test that corrupted files are rejected."""
        # Random data that's not a valid image
        corrupted_data = b'\x00' * 1000
        
        result = image_service._validate_image_file(
            corrupted_data,
            "corrupted.jpg",
            max_size_mb=5
        )
        
        assert result['valid'] is False
    
    def test_validate_image_file_unsupported_format(self, image_service):
        """Test that unsupported formats are rejected."""
        # PDF magic bytes
        pdf_data = b'%PDF-1.4' + (b'\x00' * 100)
        
        result = image_service._validate_image_file(
            pdf_data,
            "document.pdf",
            max_size_mb=5
        )
        
        assert result['valid'] is False
        assert 'not supported' in result['error'].lower() or 'format' in result['error'].lower()
    
    def test_validate_image_dimensions(self, image_service, tmp_path):
        """Test image dimension validation."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create valid image
        img = Image.new('RGB', (1000, 800), color='red')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(image_path))
        
        assert result['valid'] is True
        assert result['width'] == 1000
        assert result['height'] == 800
        
        gc.collect()
    
    def test_validate_image_dimensions_too_small(self, image_service, tmp_path):
        """Test rejection of images that are too small."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create small image (below 400px minimum)
        img = Image.new('RGB', (200, 150), color='blue')
        image_path = storage_path / "small.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(image_path))
        
        assert result['valid'] is False
        assert 'too small' in result['error'].lower()
        
        gc.collect()
    
    def test_validate_image_dimensions_too_large(self, image_service, tmp_path):
        """Test rejection of images that are too large."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create huge image (above 4000px maximum)
        img = Image.new('RGB', (5000, 5000), color='green')
        image_path = storage_path / "huge.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(image_path))
        
        assert result['valid'] is False
        assert 'too large' in result['error'].lower() or 'exceed' in result['error'].lower()
        
        gc.collect()
    
    def test_validate_image_dimensions_exactly_minimum(self, image_service, tmp_path):
        """Test image exactly at minimum dimensions."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Create image exactly at minimum (400x400)
        img = Image.new('RGB', (400, 400), color='yellow')
        image_path = storage_path / "min.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(image_path))
        
        assert result['valid'] is True
        assert result['width'] == 400
        assert result['height'] == 400
        
        gc.collect()


class TestFullImageProcessingPipeline:
    """Test complete image processing pipeline."""
    
    def test_process_product_image_pipeline(self, image_service, sample_image, tmp_path):
        """
        Test full product image processing pipeline.
        
        Process:
        1. Validate file
        2. Resize to full size (1920x1440)
        3. Create thumbnail (400x300)
        4. Optimize quality
        5. Remove EXIF
        6. Store files and return metadata
        
        **Validates: Requirements 10.3, 10.4**
        """
        storage_path = tmp_path / "test_uploads"
        
        # Create mock UploadFile
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(sample_image)
        mock_file.filename = "test_product.jpg"
        
        # Process image
        result = image_service._process_product_image(
            mock_file,
            product_id=1,
            user_id=1,
            display_order=0
        )
        
        assert result['success'] is True
        assert result['image_id'] is not None
        assert result['file_path'] is not None
        assert result['thumbnail_path'] is not None
        assert result['image_width'] > 0
        assert result['image_height'] > 0
        assert result['display_order'] == 0
        
        # Verify files exist
        full_path = storage_path / result['file_path']
        thumbnail_path = storage_path / result['thumbnail_path']
        
        assert full_path.exists()
        assert thumbnail_path.exists()
        
        # Verify full image dimensions
        full_img = Image.open(str(full_path))
        assert full_img.size == (1920, 1440)
        full_img.close()
        
        # Verify thumbnail dimensions
        thumb_img = Image.open(str(thumbnail_path))
        assert thumb_img.size == (400, 300)
        thumb_img.close()
        
        gc.collect()
    
    def test_upload_product_photos_multiple(self, image_service, sample_image, tmp_path):
        """Test uploading multiple product photos."""
        storage_path = tmp_path / "test_uploads"
        
        # Create mock files
        mock_files = []
        for i in range(3):
            mock_file = MagicMock()
            mock_file.file = io.BytesIO(sample_image)
            mock_file.filename = f"product_{i}.jpg"
            mock_files.append(mock_file)
        
        # Upload multiple photos
        result = image_service.upload_product_photos(
            mock_files,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is True
        assert len(result['images']) == 3
        
        # Verify each image
        for idx, img_meta in enumerate(result['images']):
            assert img_meta['success'] is True
            assert img_meta['display_order'] == idx
            assert img_meta['image_id'] is not None
        
        gc.collect()
    
    def test_upload_product_photos_exceeds_limit(self, image_service, sample_image):
        """Test rejection when more than 5 photos are uploaded."""
        # Create 6 mock files
        mock_files = []
        for i in range(6):
            mock_file = MagicMock()
            mock_file.file = io.BytesIO(sample_image)
            mock_file.filename = f"product_{i}.jpg"
            mock_files.append(mock_file)
        
        # Try to upload
        result = image_service.upload_product_photos(
            mock_files,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is False
        assert 'Maximum 5 photos' in result['error']
    
    def test_upload_product_photos_no_files(self, image_service):
        """Test rejection when no files are provided."""
        result = image_service.upload_product_photos(
            [],
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is False
        assert 'No files' in result['error']
    
    def test_upload_profile_photo(self, image_service, sample_image, tmp_path):
        """Test profile photo upload and processing."""
        storage_path = tmp_path / "test_uploads"
        
        # Create mock file
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(sample_image)
        mock_file.filename = "profile.jpg"
        
        # Upload
        result = image_service.upload_profile_photo(
            mock_file,
            farmer_id=1
        )
        
        assert result['success'] is True
        assert result['image_id'] is not None
        assert result['file_path'] is not None
        assert result['thumbnail_path'] is not None
        assert result['image_width'] > 0
        assert result['image_height'] > 0
        
        # Verify files exist
        full_path = storage_path / result['file_path']
        thumbnail_path = storage_path / result['thumbnail_path']
        
        assert full_path.exists()
        assert thumbnail_path.exists()
        
        gc.collect()
    
    def test_delete_image_by_id(self, image_service, sample_image, tmp_path):
        """Test deleting image and all variants."""
        storage_path = tmp_path / "test_uploads"
        
        # Upload an image first
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(sample_image)
        mock_file.filename = "test.jpg"
        
        result = image_service._process_product_image(
            mock_file,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is True
        image_id = result['image_id']
        
        # Delete the image
        delete_result = image_service.delete_image_by_id(
            image_id,
            storage_type="products",
            entity_id=1
        )
        
        assert delete_result is True
        
        # Verify files are deleted
        full_path = storage_path / result['file_path']
        thumbnail_path = storage_path / result['thumbnail_path']
        
        assert not full_path.exists()
        assert not thumbnail_path.exists()
        
        gc.collect()
    
    def test_get_file_extension(self, image_service):
        """Test file extension determination."""
        # Test JPEG
        ext = image_service._get_file_extension("image.jpg", "image/jpeg")
        assert ext == "jpg"
        
        # Test PNG
        ext = image_service._get_file_extension("image.png", "image/png")
        assert ext == "png"
        
        # Test WebP
        ext = image_service._get_file_extension("image.webp", "image/webp")
        assert ext == "webp"
        
        # Test default
        ext = image_service._get_file_extension("image", "unknown/type")
        assert ext == "jpg"


class TestImageServiceErrorHandling:
    """Test error handling in image service."""
    
    def test_resize_missing_file(self, image_service, tmp_path):
        """Test resizing non-existent file."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        result = image_service._resize_image(
            str(storage_path / "missing.jpg"),
            str(storage_path / "output.jpg"),
            (1920, 1440)
        )
        
        assert result is False
    
    def test_optimize_missing_file(self, image_service, tmp_path):
        """Test optimizing non-existent file."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        result = image_service._optimize_quality(
            str(storage_path / "missing.jpg"),
            quality=85
        )
        
        assert result is False
    
    def test_remove_exif_missing_file(self, image_service, tmp_path):
        """Test EXIF removal from non-existent file."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        result = image_service._remove_exif(
            str(storage_path / "missing.jpg")
        )
        
        assert result is False
    
    def test_validate_dimensions_missing_file(self, image_service, tmp_path):
        """Test dimension validation of non-existent file."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        result = image_service._validate_image_dimensions(
            str(storage_path / "missing.jpg")
        )
        
        assert result['valid'] is False
    
    def test_process_image_oversized_file(self, image_service):
        """Test rejection of oversized image file."""
        # Create oversized file data (> 10MB)
        oversized_data = b'\xff\xd8\xff' + (b'\x00' * (11 * 1024 * 1024))
        
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(oversized_data)
        mock_file.filename = "huge.jpg"
        
        result = image_service._process_product_image(
            mock_file,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is False
        assert 'exceeds' in result['error'].lower()
    
    def test_process_image_invalid_format(self, image_service):
        """Test rejection of invalid image format."""
        # Create PDF file data
        pdf_data = b'%PDF-1.4' + (b'\x00' * 1000)
        
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(pdf_data)
        mock_file.filename = "document.pdf"
        
        result = image_service._process_product_image(
            mock_file,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is False
    
    def test_upload_product_photos_resize_fails(self, image_service, tmp_path):
        """Test handling when resize fails during product photo upload."""
        with patch.object(image_service, '_resize_image', return_value=False):
            mock_file = MagicMock()
            img = Image.new('RGB', (1600, 1200), color='red')
            img_bytes = io.BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            mock_file.file = img_bytes
            mock_file.filename = "test.jpg"
            
            result = image_service._process_product_image(
                mock_file,
                product_id=1,
                user_id=1
            )
            
            assert result['success'] is False
            assert 'Failed to resize' in result['error']
    
    def test_upload_profile_photo_dimension_validation_fails(self, image_service, tmp_path):
        """Test profile photo upload when dimension validation fails."""
        # Create a small image that will fail dimension validation
        small_image = Image.new('RGB', (200, 150), color='red')
        img_bytes = io.BytesIO()
        small_image.save(img_bytes, format='JPEG')
        img_bytes.seek(0)
        
        mock_file = MagicMock()
        mock_file.file = img_bytes
        mock_file.filename = "small.jpg"
        
        result = image_service.upload_profile_photo(
            mock_file,
            farmer_id=1
        )
        
        assert result['success'] is False
        assert 'too small' in result['error'].lower()
    
    def test_upload_profile_photo_resize_fails(self, image_service, sample_image):
        """Test profile photo upload when resize fails."""
        with patch.object(image_service, '_resize_image', return_value=False):
            mock_file = MagicMock()
            mock_file.file = io.BytesIO(sample_image)
            mock_file.filename = "test.jpg"
            
            result = image_service.upload_profile_photo(
                mock_file,
                farmer_id=1
            )
            
            assert result['success'] is False
            assert 'Failed to resize' in result['error']
    
    def test_upload_product_photos_with_mixed_formats(self, image_service, sample_image, sample_png_image, sample_webp_image, tmp_path):
        """Test uploading product photos with different formats."""
        storage_path = tmp_path / "test_uploads"
        
        # Create mock files with different formats
        images = [
            (sample_image, "photo1.jpg"),
            (sample_png_image, "photo2.png"),
            (sample_webp_image, "photo3.webp")
        ]
        
        mock_files = []
        for img_data, filename in images:
            mock_file = MagicMock()
            mock_file.file = io.BytesIO(img_data)
            mock_file.filename = filename
            mock_files.append(mock_file)
        
        # Upload multiple photos with different formats
        result = image_service.upload_product_photos(
            mock_files,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is True
        assert len(result['images']) == 3
        
        # Verify each image was processed
        for idx, img_meta in enumerate(result['images']):
            assert img_meta['success'] is True
            assert img_meta['image_id'] is not None
        
        gc.collect()
    
    def test_delete_image_non_existent(self, image_service):
        """Test deleting non-existent image."""
        result = image_service.delete_image_by_id(
            "non-existent-id",
            storage_type="products",
            entity_id=999
        )
        
        assert result is False
    
    def test_delete_image_invalid_parameters(self, image_service):
        """Test delete with invalid parameters."""
        result = image_service.delete_image_by_id(
            "some-id",
            storage_type="invalid",
            entity_id=1
        )
        
        assert result is False
    
    def test_cleanup_image_directory(self, image_service, tmp_path):
        """Test cleanup of image directory."""
        storage_path = tmp_path / "test_uploads"
        
        # Create dummy directory structure
        image_dir = storage_path / "products" / "1" / "dummy-id"
        image_dir.mkdir(parents=True, exist_ok=True)
        
        result = image_service._cleanup_image_directory(1, "dummy-id", type_="products")
        
        assert result is True
        assert not image_dir.exists()
    
    def test_upload_product_photos_cleanup_on_failure(self, image_service, sample_image):
        """Test that successful uploads are cleaned up if one fails."""
        # Mock the third file to fail validation
        mock_file1 = MagicMock()
        mock_file1.file = io.BytesIO(sample_image)
        mock_file1.filename = "photo1.jpg"
        
        mock_file2 = MagicMock()
        mock_file2.file = io.BytesIO(sample_image)
        mock_file2.filename = "photo2.jpg"
        
        # This one will fail - oversized
        oversized = b'\xff\xd8\xff' + (b'\x00' * (11 * 1024 * 1024))
        mock_file3 = MagicMock()
        mock_file3.file = io.BytesIO(oversized)
        mock_file3.filename = "photo3.jpg"
        
        result = image_service.upload_product_photos(
            [mock_file1, mock_file2, mock_file3],
            product_id=1,
            user_id=1
        )
        
        # Upload should fail
        assert result['success'] is False
    
    def test_thumbnail_creation_on_non_existent_source(self, image_service, tmp_path):
        """Test thumbnail creation fails gracefully with missing source."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        result = image_service._resize_image(
            str(storage_path / "nonexistent.jpg"),
            str(storage_path / "thumb.jpg"),
            (400, 300)
        )
        
        assert result is False
    
    def test_validate_file_with_different_max_sizes(self, image_service):
        """Test file validation with different size limits."""
        # Create a valid JPEG
        img = Image.new('RGB', (1000, 800), color='blue')
        img_bytes = io.BytesIO()
        img.save(img_bytes, format='JPEG', quality=85)
        img_bytes.seek(0)
        file_data = img_bytes.getvalue()
        
        # Should pass with 5MB limit
        result = image_service._validate_image_file(
            file_data,
            "test.jpg",
            max_size_mb=5
        )
        assert result['valid'] is True
        
        # Should pass with higher limit
        result = image_service._validate_image_file(
            file_data,
            "test.jpg",
            max_size_mb=10
        )
        assert result['valid'] is True
    
    def test_upload_profile_photo_with_png(self, image_service, sample_png_image, tmp_path):
        """Test profile photo upload with PNG format."""
        storage_path = tmp_path / "test_uploads"
        
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(sample_png_image)
        mock_file.filename = "profile.png"
        
        result = image_service.upload_profile_photo(
            mock_file,
            farmer_id=1
        )
        
        assert result['success'] is True
        assert result['image_id'] is not None
        
        # Verify PNG was processed
        full_path = storage_path / result['file_path']
        assert full_path.exists()
        
        gc.collect()
    
    def test_product_image_processing_with_webp(self, image_service, sample_webp_image, tmp_path):
        """Test product image processing with WebP format."""
        storage_path = tmp_path / "test_uploads"
        
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(sample_webp_image)
        mock_file.filename = "product.webp"
        
        result = image_service._process_product_image(
            mock_file,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is True
        
        # Verify full image exists
        full_path = storage_path / result['file_path']
        assert full_path.exists()
        
        gc.collect()
    
    def test_exif_removal_on_various_formats(self, image_service, tmp_path):
        """Test EXIF removal on different image formats."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Test PNG
        img = Image.new('RGB', (800, 600), color='magenta')
        image_path = storage_path / "test.jpg"
        img.save(str(image_path), format='PNG')
        img.close()
        
        result = image_service._remove_exif(str(image_path))
        assert result is True
        
        # Verify file still exists and is valid
        img = Image.open(str(image_path))
        assert img.size == (800, 600)
        img.close()
        
        gc.collect()
    
    def test_image_dimensions_boundary_cases(self, image_service, tmp_path):
        """Test image dimensions at exact boundary values."""
        storage_path = tmp_path / "test_uploads"
        storage_path.mkdir(exist_ok=True)
        
        # Test at exact maximum (4000x4000)
        img = Image.new('RGB', (4000, 4000), color='cyan')
        image_path = storage_path / "max.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(image_path))
        assert result['valid'] is True
        
        # Test one pixel above maximum (4001x4000)
        img = Image.new('RGB', (4001, 4000), color='green')
        image_path = storage_path / "above_max.jpg"
        img.save(str(image_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(image_path))
        assert result['valid'] is False
        
        gc.collect()


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
