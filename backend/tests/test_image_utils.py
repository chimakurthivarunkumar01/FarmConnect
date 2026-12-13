"""
Tests for image validation and processing utilities.

Tests cover:
- Image file validation (format, size, magic bytes)
- Image dimension validation
- Metadata extraction
- Image processing (resize, thumbnail, optimization)
- EXIF stripping
"""

import io
import os
import tempfile
from pathlib import Path

import pytest
from PIL import Image

from app.core.image_utils import (
    ALLOWED_FORMATS,
    MAX_FILE_SIZE,
    OPTIMIZED_SIZE,
    THUMBNAIL_SIZE,
    create_thumbnail,
    get_image_metadata,
    optimize_image,
    resize_image,
    strip_exif,
    validate_image_dimensions,
    validate_image_file,
)


class TestImageFileValidation:
    """Test validate_image_file function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def create_test_image(self, format: str = 'JPEG', size: tuple = (800, 600)) -> bytes:
        """Create a test image in memory and return bytes."""
        img = Image.new('RGB', size, color=(73, 109, 137))
        img_bytes = io.BytesIO()
        img.save(img_bytes, format=format)
        return img_bytes.getvalue()
    
    def test_valid_jpeg_file(self):
        """Test validation of a valid JPEG file."""
        image_bytes = self.create_test_image(format='JPEG')
        result = validate_image_file(image_bytes, 'test.jpg', max_size_mb=5)
        
        assert result['valid'] is True
        assert result['error'] is None
        assert result['file_type'] == 'image/jpeg'
        assert result['size'] > 0
    
    def test_valid_png_file(self):
        """Test validation of a valid PNG file."""
        image_bytes = self.create_test_image(format='PNG')
        result = validate_image_file(image_bytes, 'test.png', max_size_mb=5)
        
        assert result['valid'] is True
        assert result['error'] is None
        assert result['file_type'] == 'image/png'
        assert result['size'] > 0
    
    def test_valid_webp_file(self):
        """Test validation of a valid WebP file."""
        image_bytes = self.create_test_image(format='WEBP')
        result = validate_image_file(image_bytes, 'test.webp', max_size_mb=5)
        
        assert result['valid'] is True
        assert result['error'] is None
        assert result['file_type'] == 'image/webp'
        assert result['size'] > 0
    
    def test_empty_file(self):
        """Test validation of an empty file."""
        result = validate_image_file(b'', 'test.jpg', max_size_mb=5)
        
        assert result['valid'] is False
        assert 'empty' in result['error'].lower()
    
    def test_file_exceeds_size_limit(self):
        """Test validation of file exceeding size limit."""
        large_image = self.create_test_image(size=(10000, 10000))
        result = validate_image_file(large_image, 'test.jpg', max_size_mb=1)
        
        assert result['valid'] is False
        assert 'exceeds' in result['error'].lower()
    
    def test_unsupported_format(self):
        """Test validation of unsupported file format."""
        # Create a GIF image (not supported)
        img = Image.new('RGB', (100, 100), color=(255, 0, 0))
        img_bytes = io.BytesIO()
        img.save(img_bytes, format='GIF')
        gif_data = img_bytes.getvalue()
        
        result = validate_image_file(gif_data, 'test.gif', max_size_mb=5)
        
        assert result['valid'] is False
        assert 'not supported' in result['error'].lower() or 'not allowed' in result['error'].lower()
    
    def test_corrupted_image_data(self):
        """Test validation of corrupted image data."""
        corrupted_data = b'\xff\xd8\xff\xe0' + b'corrupted_data_here'
        result = validate_image_file(corrupted_data, 'test.jpg', max_size_mb=5)
        
        assert result['valid'] is False
        assert 'invalid' in result['error'].lower() or 'corrupted' in result['error'].lower() or 'truncated' in result['error'].lower()
    
    def test_non_image_file_with_image_extension(self):
        """Test validation of non-image file with image extension."""
        fake_data = b'This is not an image file'
        result = validate_image_file(fake_data, 'test.jpg', max_size_mb=5)
        
        assert result['valid'] is False
        assert 'not a valid image' in result['error'].lower()


class TestImageDimensionValidation:
    """Test validate_image_dimensions function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_valid_dimensions(self, temp_dir):
        """Test validation of image with valid dimensions."""
        img = Image.new('RGB', (800, 600), color=(73, 109, 137))
        img_path = os.path.join(temp_dir, 'test.jpg')
        img.save(img_path)
        
        result = validate_image_dimensions(img_path)
        
        assert result['valid'] is True
        assert result['error'] is None
        assert result['width'] == 800
        assert result['height'] == 600
    
    def test_dimensions_too_small(self, temp_dir):
        """Test validation of image with dimensions below minimum."""
        img = Image.new('RGB', (200, 200), color=(73, 109, 137))
        img_path = os.path.join(temp_dir, 'test.jpg')
        img.save(img_path)
        
        result = validate_image_dimensions(img_path)
        
        assert result['valid'] is False
        assert 'below minimum' in result['error'].lower()
    
    def test_dimensions_too_large(self, temp_dir):
        """Test validation of image with dimensions above maximum."""
        img = Image.new('RGB', (5000, 5000), color=(73, 109, 137))
        img_path = os.path.join(temp_dir, 'test.jpg')
        img.save(img_path)
        
        result = validate_image_dimensions(img_path)
        
        assert result['valid'] is False
        assert 'exceed maximum' in result['error'].lower()
    
    def test_nonexistent_file(self):
        """Test validation of non-existent file."""
        result = validate_image_dimensions('/nonexistent/path/image.jpg')
        
        assert result['valid'] is False
        assert result['error'] is not None


class TestImageMetadata:
    """Test get_image_metadata function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_extract_metadata(self, temp_dir):
        """Test metadata extraction from a valid image."""
        img = Image.new('RGB', (1024, 768), color=(100, 150, 200))
        img_path = os.path.join(temp_dir, 'test.jpg')
        img.save(img_path)
        
        result = get_image_metadata(img_path)
        
        assert result['error'] is None
        assert result['width'] == 1024
        assert result['height'] == 768
        assert result['format'] == 'JPEG'
        assert result['file_size'] > 0
    
    def test_metadata_with_different_formats(self, temp_dir):
        """Test metadata extraction from different image formats."""
        for format_name in ['JPEG', 'PNG', 'WEBP']:
            img = Image.new('RGB', (512, 384), color=(50, 100, 150))
            ext = format_name.lower()
            if ext == 'jpeg':
                ext = 'jpg'
            img_path = os.path.join(temp_dir, f'test.{ext}')
            img.save(img_path)
            
            result = get_image_metadata(img_path)
            
            assert result['error'] is None
            assert result['width'] == 512
            assert result['height'] == 384
            assert result['file_size'] > 0
    
    def test_metadata_nonexistent_file(self):
        """Test metadata extraction from non-existent file."""
        result = get_image_metadata('/nonexistent/path/image.jpg')
        
        assert result['error'] is not None


class TestImageResizing:
    """Test resize_image function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_resize_image(self, temp_dir):
        """Test successful image resizing."""
        # Create original image
        original = Image.new('RGB', (1600, 1200), color=(100, 150, 200))
        input_path = os.path.join(temp_dir, 'original.jpg')
        original.save(input_path)
        
        # Resize
        output_path = os.path.join(temp_dir, 'resized.jpg')
        success = resize_image(input_path, output_path, 800, 600)
        
        assert success is True
        assert os.path.exists(output_path)
        
        # Verify resized dimensions
        resized = Image.open(output_path)
        assert resized.size == (800, 600)
    
    def test_resize_to_thumbnail_size(self, temp_dir):
        """Test resizing to thumbnail dimensions."""
        original = Image.new('RGB', (2000, 1500), color=(200, 100, 50))
        input_path = os.path.join(temp_dir, 'original.jpg')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'thumbnail.jpg')
        success = resize_image(input_path, output_path, THUMBNAIL_SIZE[0], THUMBNAIL_SIZE[1])
        
        assert success is True
        resized = Image.open(output_path)
        assert resized.size == THUMBNAIL_SIZE
    
    def test_resize_nonexistent_file(self, temp_dir):
        """Test resizing non-existent file."""
        output_path = os.path.join(temp_dir, 'output.jpg')
        success = resize_image('/nonexistent/input.jpg', output_path, 800, 600)
        
        assert success is False


class TestThumbnailCreation:
    """Test create_thumbnail function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_create_thumbnail_maintains_aspect_ratio(self, temp_dir):
        """Test thumbnail creation maintains aspect ratio."""
        # Wide image
        original = Image.new('RGB', (1600, 400), color=(100, 150, 200))
        input_path = os.path.join(temp_dir, 'wide.jpg')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'thumbnail.jpg')
        success = create_thumbnail(input_path, output_path)
        
        assert success is True
        thumbnail = Image.open(output_path)
        assert thumbnail.size == THUMBNAIL_SIZE
    
    def test_create_thumbnail_tall_image(self, temp_dir):
        """Test thumbnail creation with tall image."""
        # Tall image
        original = Image.new('RGB', (400, 1600), color=(50, 100, 150))
        input_path = os.path.join(temp_dir, 'tall.jpg')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'thumbnail.jpg')
        success = create_thumbnail(input_path, output_path)
        
        assert success is True
        thumbnail = Image.open(output_path)
        assert thumbnail.size == THUMBNAIL_SIZE
    
    def test_create_thumbnail_exact_size(self, temp_dir):
        """Test thumbnail creation when image is already thumbnail size."""
        original = Image.new('RGB', THUMBNAIL_SIZE, color=(100, 100, 100))
        input_path = os.path.join(temp_dir, 'exact.jpg')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'thumbnail.jpg')
        success = create_thumbnail(input_path, output_path)
        
        assert success is True
        thumbnail = Image.open(output_path)
        assert thumbnail.size == THUMBNAIL_SIZE
    
    def test_create_thumbnail_nonexistent_file(self, temp_dir):
        """Test thumbnail creation with non-existent file."""
        output_path = os.path.join(temp_dir, 'output.jpg')
        success = create_thumbnail('/nonexistent/input.jpg', output_path)
        
        assert success is False


class TestImageOptimization:
    """Test optimize_image function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_optimize_image_resizes_oversized(self, temp_dir):
        """Test optimization resizes images larger than optimal size."""
        # Create very large image
        original = Image.new('RGB', (5000, 5000), color=(100, 150, 200))
        input_path = os.path.join(temp_dir, 'large.jpg')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'optimized.jpg')
        success = optimize_image(input_path, output_path)
        
        assert success is True
        optimized = Image.open(output_path)
        # Should not exceed optimized size
        assert optimized.size[0] <= OPTIMIZED_SIZE[0]
        assert optimized.size[1] <= OPTIMIZED_SIZE[1]
    
    def test_optimize_image_preserves_smaller_image(self, temp_dir):
        """Test optimization preserves smaller images."""
        original = Image.new('RGB', (1000, 800), color=(100, 150, 200))
        input_path = os.path.join(temp_dir, 'small.jpg')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'optimized.jpg')
        success = optimize_image(input_path, output_path)
        
        assert success is True
        optimized = Image.open(output_path)
        # Size should be preserved or slightly adjusted
        assert optimized.size[0] <= 1000
        assert optimized.size[1] <= 800
    
    def test_optimize_converts_rgba_to_rgb(self, temp_dir):
        """Test optimization converts RGBA images to RGB."""
        original = Image.new('RGBA', (1000, 800), color=(100, 150, 200, 255))
        input_path = os.path.join(temp_dir, 'rgba.png')
        original.save(input_path)
        
        output_path = os.path.join(temp_dir, 'optimized.jpg')
        success = optimize_image(input_path, output_path)
        
        assert success is True
        # Verify it was saved as JPEG (RGB)
        assert os.path.exists(output_path)
    
    def test_optimize_nonexistent_file(self, temp_dir):
        """Test optimization with non-existent file."""
        output_path = os.path.join(temp_dir, 'output.jpg')
        success = optimize_image('/nonexistent/input.jpg', output_path)
        
        assert success is False


class TestExifStripping:
    """Test strip_exif function."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_strip_exif_from_image(self, temp_dir):
        """Test EXIF data removal from image."""
        # Create image with potential EXIF
        original = Image.new('RGB', (800, 600), color=(100, 150, 200))
        img_path = os.path.join(temp_dir, 'with_exif.jpg')
        original.save(img_path, 'JPEG')
        
        # Strip EXIF
        success = strip_exif(img_path)
        
        assert success is True
        assert os.path.exists(img_path)
        
        # Verify file still loads as valid image
        result = Image.open(img_path)
        assert result.size == (800, 600)
    
    def test_strip_exif_nonexistent_file(self):
        """Test EXIF stripping on non-existent file."""
        success = strip_exif('/nonexistent/image.jpg')
        
        assert success is False


class TestIntegration:
    """Integration tests for image processing pipeline."""
    
    @pytest.fixture
    def temp_dir(self):
        """Create a temporary directory for test files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            yield tmpdir
    
    def test_full_image_processing_pipeline(self, temp_dir):
        """Test complete image upload and processing pipeline."""
        # 1. Create test image
        original = Image.new('RGB', (2400, 1800), color=(100, 150, 200))
        input_path = os.path.join(temp_dir, 'original.jpg')
        original.save(input_path)
        
        # 2. Validate file
        with open(input_path, 'rb') as f:
            file_data = f.read()
        
        validation = validate_image_file(file_data, 'test.jpg')
        assert validation['valid'] is True
        
        # 3. Validate dimensions
        dim_validation = validate_image_dimensions(input_path)
        assert dim_validation['valid'] is True
        
        # 4. Extract metadata
        metadata = get_image_metadata(input_path)
        assert metadata['error'] is None
        assert metadata['width'] == 2400
        assert metadata['height'] == 1800
        
        # 5. Create thumbnail
        thumbnail_path = os.path.join(temp_dir, 'thumbnail.jpg')
        thumbnail_success = create_thumbnail(input_path, thumbnail_path)
        assert thumbnail_success is True
        
        # 6. Optimize for web
        optimized_path = os.path.join(temp_dir, 'optimized.jpg')
        optimize_success = optimize_image(input_path, optimized_path)
        assert optimize_success is True
        
        # 7. Strip EXIF
        exif_success = strip_exif(optimized_path)
        assert exif_success is True
        
        # Verify all files exist and are valid
        for path in [input_path, thumbnail_path, optimized_path]:
            assert os.path.exists(path)
            img = Image.open(path)
            assert img.size[0] > 0
            assert img.size[1] > 0
