"""
Core unit tests for image service resizing and optimization.

Tests verify:
- Image resizing with aspect ratio preservation (1920x1440 full, 400x300 thumbnail)
- Quality optimization with JPEG compression (quality=85)
- EXIF metadata removal for privacy
- Full image processing pipeline with product and profile photos

**Validates: Requirements 10.3, 10.4**
"""

import io
import gc
import time
from pathlib import Path
from unittest.mock import MagicMock
import pytest
from PIL import Image
import shutil

from app.services.image_service import ImageService


@pytest.fixture
def temp_dir():
    """Create and cleanup temporary directory."""
    test_dir = Path("test_uploads_temp")
    test_dir.mkdir(exist_ok=True)
    yield test_dir
    # Cleanup
    gc.collect()
    time.sleep(0.1)
    if test_dir.exists():
        try:
            shutil.rmtree(test_dir)
        except Exception:
            pass


@pytest.fixture
def image_service(temp_dir):
    """Create image service instance."""
    return ImageService(storage_path=str(temp_dir))


def create_test_image(width: int, height: int, color: str = 'RGB') -> bytes:
    """Create a test image in memory."""
    if color == 'RGBA':
        img = Image.new('RGBA', (width, height), (255, 0, 0, 128))
    else:
        img = Image.new('RGB', (width, height), (255, 0, 0))
    
    img_bytes = io.BytesIO()
    img.save(img_bytes, format='JPEG')
    img_bytes.seek(0)
    return img_bytes.getvalue()


class TestImageResizing:
    """Test image resizing with aspect ratio preservation."""
    
    def test_resize_to_full_size_1920x1440(self, image_service, temp_dir):
        """
        Test that images are resized to 1920x1440 full size.
        
        **Validates: Requirements 10.4**
        """
        # Create source image
        source_path = temp_dir / "source.jpg"
        target_path = temp_dir / "target.jpg"
        
        source_path.write_bytes(create_test_image(1600, 1200))
        
        # Resize
        result = image_service._resize_image(
            str(source_path),
            str(target_path),
            (1920, 1440)
        )
        
        assert result is True
        assert target_path.exists()
        
        # Verify dimensions
        img = Image.open(str(target_path))
        assert img.size == (1920, 1440), f"Expected (1920, 1440), got {img.size}"
        img.close()
    
    def test_resize_to_thumbnail_400x300(self, image_service, temp_dir):
        """
        Test that thumbnails are created at 400x300.
        
        **Validates: Requirements 10.4**
        """
        source_path = temp_dir / "source.jpg"
        thumb_path = temp_dir / "thumb.jpg"
        
        source_path.write_bytes(create_test_image(2000, 1500))
        
        # Create thumbnail
        result = image_service._resize_image(
            str(source_path),
            str(thumb_path),
            (400, 300)
        )
        
        assert result is True
        
        # Verify dimensions
        img = Image.open(str(thumb_path))
        assert img.size == (400, 300), f"Expected (400, 300), got {img.size}"
        img.close()


class TestImageOptimization:
    """Test image quality optimization."""
    
    def test_optimize_with_quality_85(self, image_service, temp_dir):
        """
        Test JPEG quality optimization with quality=85.
        
        **Validates: Requirements 10.3, 10.4**
        """
        # Create original image at high quality
        img_path = temp_dir / "test.jpg"
        img = Image.new('RGB', (1920, 1440), (100, 150, 200))
        img.save(str(img_path), format='JPEG', quality=100)
        img.close()
        
        original_size = img_path.stat().st_size
        
        # Optimize
        result = image_service._optimize_quality(str(img_path), quality=85)
        
        assert result is True
        
        # Optimized should be smaller
        optimized_size = img_path.stat().st_size
        assert optimized_size < original_size, "Optimized image should be smaller"
        
        # Verify it's still valid JPEG
        img = Image.open(str(img_path))
        assert img.format == 'JPEG'
        img.close()
    
    def test_optimize_converts_rgba_to_rgb(self, image_service, temp_dir):
        """Test that RGBA images are converted to RGB during optimization."""
        img_path = temp_dir / "rgba.jpg"
        
        # Create RGBA image
        img = Image.new('RGBA', (1000, 800), (255, 0, 0, 128))
        img.save(str(img_path), format='PNG')
        img.close()
        
        # Optimize
        result = image_service._optimize_quality(str(img_path), quality=85)
        
        assert result is True
        
        # Verify it's RGB JPEG
        img = Image.open(str(img_path))
        assert img.mode == 'RGB'
        assert img.format == 'JPEG'
        img.close()


class TestExifRemoval:
    """Test EXIF metadata removal."""
    
    def test_remove_exif_maintains_image(self, image_service, temp_dir):
        """
        Test that EXIF removal preserves image integrity.
        
        **Validates: Requirements 10.4**
        """
        img_path = temp_dir / "test.jpg"
        
        # Create image
        img = Image.new('RGB', (1920, 1440), (50, 100, 150))
        img.save(str(img_path), format='JPEG')
        img.close()
        
        # Remove EXIF
        result = image_service._remove_exif(str(img_path))
        
        assert result is True
        
        # Verify image still exists and is valid
        img = Image.open(str(img_path))
        assert img.format == 'JPEG'
        assert img.size == (1920, 1440)
        img.close()


class TestImageValidation:
    """Test image validation methods."""
    
    def test_validate_valid_jpeg(self, image_service):
        """Test validation of valid JPEG file."""
        image_data = create_test_image(1000, 800)
        
        result = image_service._validate_image_file(
            image_data,
            "test.jpg",
            max_size_mb=10
        )
        
        assert result['valid'] is True
        assert result['file_type'] == 'image/jpeg'
    
    def test_validate_file_exceeds_size_limit(self, image_service):
        """Test rejection of oversized files."""
        # Create data that exceeds 5MB limit
        large_data = b'\xff\xd8\xff' + (b'\x00' * (6 * 1024 * 1024))
        
        result = image_service._validate_image_file(
            large_data,
            "large.jpg",
            max_size_mb=5
        )
        
        assert result['valid'] is False
        assert 'exceeds' in result['error']
    
    def test_validate_dimensions_valid(self, image_service, temp_dir):
        """Test validation of valid image dimensions."""
        img_path = temp_dir / "test.jpg"
        img = Image.new('RGB', (1000, 800), (255, 0, 0))
        img.save(str(img_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(img_path))
        
        assert result['valid'] is True
        assert result['width'] == 1000
        assert result['height'] == 800
    
    def test_validate_dimensions_too_small(self, image_service, temp_dir):
        """Test rejection of images smaller than 400x400."""
        img_path = temp_dir / "small.jpg"
        img = Image.new('RGB', (200, 150), (0, 0, 255))
        img.save(str(img_path), format='JPEG')
        img.close()
        
        result = image_service._validate_image_dimensions(str(img_path))
        
        assert result['valid'] is False
        assert 'too small' in result['error']


class TestFullProcessingPipeline:
    """Test complete image processing pipeline."""
    
    def test_upload_product_photos_success(self, image_service):
        """
        Test uploading product photos with full pipeline.
        
        Pipeline:
        1. Validate files
        2. Resize to 1920x1440 full size
        3. Create 400x300 thumbnail
        4. Optimize quality
        5. Remove EXIF
        6. Store files
        """
        # Create mock files
        mock_files = []
        for i in range(2):
            mock_file = MagicMock()
            mock_file.file = io.BytesIO(create_test_image(1600, 1200))
            mock_file.filename = f"product_{i}.jpg"
            mock_files.append(mock_file)
        
        # Upload
        result = image_service.upload_product_photos(
            mock_files,
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is True
        assert len(result['images']) == 2
        
        # Verify each image
        for idx, img_meta in enumerate(result['images']):
            assert img_meta['success'] is True
            assert img_meta['image_id'] is not None
            assert img_meta['display_order'] == idx
            assert img_meta['image_width'] > 0
            assert img_meta['image_height'] > 0
    
    def test_upload_product_photos_exceeds_maximum(self, image_service):
        """Test rejection when more than 5 photos are uploaded."""
        # Create 6 mock files
        mock_files = []
        for i in range(6):
            mock_file = MagicMock()
            mock_file.file = io.BytesIO(create_test_image(1000, 800))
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
    
    def test_upload_product_photos_no_photos(self, image_service):
        """Test rejection when no photos are provided."""
        result = image_service.upload_product_photos(
            [],
            product_id=1,
            user_id=1
        )
        
        assert result['success'] is False
        assert result['error'] is not None  # Error message should be present
    
    def test_upload_profile_photo_success(self, image_service, temp_dir):
        """
        Test uploading profile photo with full pipeline.
        
        **Validates: Requirements 10.4**
        """
        mock_file = MagicMock()
        mock_file.file = io.BytesIO(create_test_image(1600, 1200))
        mock_file.filename = "profile.jpg"
        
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


if __name__ == '__main__':
    pytest.main([__file__, '-v'])
