"""
Comprehensive tests for ImageStorageService.

Tests cover:
- Service initialization and directory creation
- Product image upload with full processing
- Farmer profile photo upload
- Image deletion and cleanup
- URL generation
- Error handling
- Storage information
"""

import pytest
import os
import shutil
import tempfile
from pathlib import Path
from io import BytesIO
from unittest.mock import Mock, MagicMock

from app.services.image_storage_service import ImageStorageService


class TestImageStorageServiceInitialization:
    """Test ImageStorageService initialization."""
    
    def test_service_initializes_with_default_path(self):
        """Test that service initializes with default 'uploads' path."""
        service = ImageStorageService()
        assert service.storage_path == Path("uploads")
        assert "uploads" in str(service.base_path)
    
    def test_service_initializes_with_custom_path(self):
        """Test that service initializes with custom storage path."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            assert service.storage_path == Path(tmpdir)
    
    def test_directories_created_on_initialization(self):
        """Test that required directories are created on initialization."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Check that subdirectories were created
            assert (Path(tmpdir) / "products").exists()
            assert (Path(tmpdir) / "farmers").exists()
    
    def test_service_constants_defined(self):
        """Test that service has all required constants."""
        service = ImageStorageService()
        
        assert service.PRODUCT_IMAGE_MAX_SIZE == 10
        assert service.PROFILE_PHOTO_MAX_SIZE == 5
        assert service.THUMBNAIL_SIZE == (400, 300)
        assert service.OPTIMIZED_SIZE == (1920, 1440)
        assert 'image/jpeg' in service.SUPPORTED_FORMATS
        assert 'image/png' in service.SUPPORTED_FORMATS
        assert 'image/webp' in service.SUPPORTED_FORMATS


class TestProductImageUpload:
    """Test product image upload functionality."""
    
    def test_product_image_upload_returns_dict_with_all_fields(self):
        """Test that product image upload returns all required fields."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a valid test image file
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='red')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Create mock UploadFile
            mock_file = Mock()
            mock_file.filename = "test_product.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            # Check all required fields
            assert 'success' in result
            assert 'image_id' in result
            assert 'file_path' in result
            assert 'thumbnail_path' in result
            assert 'optimized_path' in result
            assert 'file_name' in result
            assert 'file_size' in result
            assert 'image_width' in result
            assert 'image_height' in result
            assert 'url' in result
            assert 'thumbnail_url' in result
            assert 'optimized_url' in result
            assert 'error' in result
            assert 'metadata' in result
    
    def test_product_image_upload_success_creates_all_variants(self):
        """Test that successful product image upload creates all image variants."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a valid test image
            from PIL import Image
            img = Image.new('RGB', (1920, 1440), color='blue')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Create mock UploadFile
            mock_file = Mock()
            mock_file.filename = "test_product.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            # Verify success
            assert result['success'] is True
            assert result['error'] is None
            
            # Verify files were created
            full_path = Path(tmpdir) / result['file_path']
            thumbnail_path = Path(tmpdir) / result['thumbnail_path']
            optimized_path = Path(tmpdir) / result['optimized_path']
            
            assert full_path.exists()
            assert thumbnail_path.exists()
            assert optimized_path.exists()
    
    def test_product_image_upload_generates_unique_image_ids(self):
        """Test that multiple uploads generate unique image IDs."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create valid test images
            from PIL import Image
            image_ids = set()
            
            for i in range(3):
                img = Image.new('RGB', (800, 600), color='green')
                img_bytes = BytesIO()
                img.save(img_bytes, format='JPEG')
                img_bytes.seek(0)
                
                mock_file = Mock()
                mock_file.filename = f"test_product_{i}.jpg"
                mock_file.file = img_bytes
                
                result = service.save_product_image(mock_file, product_id=1, user_id=10)
                
                assert result['success'] is True
                image_ids.add(result['image_id'])
            
            # All image IDs should be unique
            assert len(image_ids) == 3
    
    def test_product_image_upload_validates_file_size(self):
        """Test that product image upload rejects oversized files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create oversized mock file
            mock_file = Mock()
            mock_file.filename = "oversized.jpg"
            mock_file.file = BytesIO(b"x" * (11 * 1024 * 1024))  # 11MB
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            assert result['success'] is False
            assert 'exceeds' in result['error'].lower() or 'size' in result['error'].lower()
    
    def test_product_image_upload_validates_image_format(self):
        """Test that product image upload validates image format."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create invalid file (text file)
            mock_file = Mock()
            mock_file.filename = "not_an_image.txt"
            mock_file.file = BytesIO(b"This is not an image")
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            assert result['success'] is False
            assert result['error'] is not None


class TestFarmerProfilePhotoUpload:
    """Test farmer profile photo upload functionality."""
    
    def test_farmer_profile_photo_upload_returns_dict_with_all_fields(self):
        """Test that farmer profile photo upload returns all required fields."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a valid test image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='yellow')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Create mock UploadFile
            mock_file = Mock()
            mock_file.filename = "farmer_photo.jpg"
            mock_file.file = img_bytes
            
            result = service.save_farmer_profile_photo(mock_file, farmer_id=5)
            
            # Check all required fields
            assert 'success' in result
            assert 'image_id' in result
            assert 'file_path' in result
            assert 'thumbnail_path' in result
            assert 'file_name' in result
            assert 'file_size' in result
            assert 'image_width' in result
            assert 'image_height' in result
            assert 'url' in result
            assert 'thumbnail_url' in result
            assert 'error' in result
            assert 'metadata' in result
    
    def test_farmer_profile_photo_upload_success(self):
        """Test successful farmer profile photo upload."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a valid test image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='purple')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Create mock UploadFile
            mock_file = Mock()
            mock_file.filename = "farmer_photo.jpg"
            mock_file.file = img_bytes
            
            result = service.save_farmer_profile_photo(mock_file, farmer_id=5)
            
            # Verify success
            assert result['success'] is True
            assert result['error'] is None
            
            # Verify files were created in farmers directory
            full_path = Path(tmpdir) / result['file_path']
            thumbnail_path = Path(tmpdir) / result['thumbnail_path']
            
            assert full_path.exists()
            assert thumbnail_path.exists()
            assert 'farmers' in result['file_path']
    
    def test_farmer_profile_photo_upload_validates_file_size(self):
        """Test that farmer profile photo upload rejects oversized files."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create oversized mock file (6MB, exceeds 5MB limit)
            mock_file = Mock()
            mock_file.filename = "oversized_photo.jpg"
            mock_file.file = BytesIO(b"x" * (6 * 1024 * 1024))
            
            result = service.save_farmer_profile_photo(mock_file, farmer_id=5)
            
            assert result['success'] is False
            assert 'exceeds' in result['error'].lower() or 'size' in result['error'].lower()


class TestImageDeletion:
    """Test image deletion functionality."""
    
    def test_delete_image_by_path_removes_file(self):
        """Test that delete_image removes the specified file."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a test image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='orange')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Upload image
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            assert result['success'] is True
            
            # Delete image
            delete_result = service.delete_image(result['file_path'])
            assert delete_result is True
            
            # Verify file is deleted
            full_path = Path(tmpdir) / result['file_path']
            assert not full_path.exists()
    
    def test_delete_image_by_id_removes_all_variants(self):
        """Test that delete_image_by_id removes all image variants."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a test image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='cyan')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Upload image
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            assert result['success'] is True
            image_id = result['image_id']
            
            # Delete by ID
            delete_result = service.delete_image_by_id(
                image_id, 
                storage_type="products", 
                entity_id=1
            )
            assert delete_result is True
            
            # Verify all variants are deleted
            full_path = Path(tmpdir) / result['file_path']
            thumbnail_path = Path(tmpdir) / result['thumbnail_path']
            optimized_path = Path(tmpdir) / result['optimized_path']
            
            assert not full_path.exists()
            assert not thumbnail_path.exists()
            assert not optimized_path.exists()
    
    def test_delete_nonexistent_image_returns_false(self):
        """Test that deleting nonexistent image returns False."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            result = service.delete_image("products/1/nonexistent/full.jpg")
            assert result is False
    
    def test_cleanup_failed_upload_removes_partial_files(self):
        """Test that cleanup_failed_upload removes partial uploads."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create a test image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='magenta')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            # Upload image
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            assert result['success'] is True
            image_id = result['image_id']
            
            # Cleanup failed upload
            cleanup_result = service.cleanup_failed_upload(image_id, type_="products")
            assert cleanup_result is True
            
            # Verify directory is cleaned up
            image_dir = Path(tmpdir) / "products" / "1" / image_id
            assert not image_dir.exists()


class TestImageURLGeneration:
    """Test image URL generation functionality."""
    
    def test_get_image_url_generates_correct_url_for_full_variant(self):
        """Test that get_image_url generates correct URL for full image."""
        service = ImageStorageService()
        
        url = service.get_image_url("products/1/uuid-123/full.jpg", variant="full")
        assert url == "/api/images/products/1/uuid-123/full"
    
    def test_get_image_url_generates_correct_url_for_thumbnail_variant(self):
        """Test that get_image_url generates correct URL for thumbnail."""
        service = ImageStorageService()
        
        url = service.get_image_url("products/1/uuid-123/thumbnail.jpg", variant="thumbnail")
        assert url == "/api/images/products/1/uuid-123/thumbnail"
    
    def test_get_image_url_generates_correct_url_for_optimized_variant(self):
        """Test that get_image_url generates correct URL for optimized image."""
        service = ImageStorageService()
        
        url = service.get_image_url("products/1/uuid-123/optimized.jpg", variant="optimized")
        assert url == "/api/images/products/1/uuid-123/optimized"
    
    def test_get_image_url_handles_farmer_paths(self):
        """Test that get_image_url handles farmer image paths."""
        service = ImageStorageService()
        
        url = service.get_image_url("farmers/5/uuid-456/full.jpg", variant="full")
        assert url == "/api/images/farmers/5/uuid-456/full"
    
    def test_get_image_url_handles_invalid_path_format(self):
        """Test that get_image_url handles invalid path format gracefully."""
        service = ImageStorageService()
        
        url = service.get_image_url("invalid/path", variant="full")
        assert url is None


class TestFileExtensionHandling:
    """Test file extension handling."""
    
    def test_get_file_extension_handles_jpeg(self):
        """Test that _get_file_extension returns jpg for JPEG."""
        service = ImageStorageService()
        
        ext = service._get_file_extension("image.jpg", "image/jpeg")
        assert ext == "jpg"
    
    def test_get_file_extension_handles_png(self):
        """Test that _get_file_extension returns png for PNG."""
        service = ImageStorageService()
        
        ext = service._get_file_extension("image.png", "image/png")
        assert ext == "png"
    
    def test_get_file_extension_handles_webp(self):
        """Test that _get_file_extension returns webp for WebP."""
        service = ImageStorageService()
        
        ext = service._get_file_extension("image.webp", "image/webp")
        assert ext == "webp"
    
    def test_get_file_extension_defaults_to_jpg_on_unknown(self):
        """Test that _get_file_extension defaults to jpg for unknown format."""
        service = ImageStorageService()
        
        ext = service._get_file_extension("image", "image/unknown")
        assert ext == "jpg"


class TestStorageInfo:
    """Test storage information retrieval."""
    
    def test_get_storage_info_returns_dict_with_all_fields(self):
        """Test that get_storage_info returns all required fields."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            info = service.get_storage_info()
            
            assert 'total_size' in info
            assert 'file_count' in info
            assert 'product_images_count' in info
            assert 'farmer_photos_count' in info
            assert 'storage_path' in info
    
    def test_get_storage_info_reflects_uploaded_images(self):
        """Test that get_storage_info reflects uploaded images."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Upload an image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='red')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            assert result['success'] is True
            
            # Get storage info
            info = service.get_storage_info()
            
            # Should have files
            assert info['file_count'] > 0
            assert info['total_size'] > 0


class TestErrorHandling:
    """Test error handling in various scenarios."""
    
    def test_product_image_upload_handles_empty_file(self):
        """Test that product image upload handles empty file gracefully."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create empty file
            mock_file = Mock()
            mock_file.filename = "empty.jpg"
            mock_file.file = BytesIO(b"")
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            assert result['success'] is False
            assert result['error'] is not None
    
    def test_product_image_upload_handles_corrupted_file(self):
        """Test that product image upload handles corrupted image gracefully."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create corrupted JPEG
            mock_file = Mock()
            mock_file.filename = "corrupted.jpg"
            # This is a JPEG magic byte but not a valid image
            mock_file.file = BytesIO(b'\xff\xd8\xff\xe0' + b'corrupted data')
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            # Should fail validation
            assert result['success'] is False


class TestDirectoryStructure:
    """Test that images are stored in correct directory structure."""
    
    def test_product_images_stored_in_products_directory(self):
        """Test that product images are stored under products directory."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create and upload image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='red')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            assert result['success'] is True
            
            # Verify file is in products directory
            full_path = Path(tmpdir) / result['file_path']
            assert 'products' in str(full_path)
            assert '1' in str(full_path)  # product_id
            assert full_path.exists()
    
    def test_farmer_images_stored_in_farmers_directory(self):
        """Test that farmer images are stored under farmers directory."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create and upload image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='blue')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            mock_file = Mock()
            mock_file.filename = "photo.jpg"
            mock_file.file = img_bytes
            
            result = service.save_farmer_profile_photo(mock_file, farmer_id=5)
            assert result['success'] is True
            
            # Verify file is in farmers directory
            full_path = Path(tmpdir) / result['file_path']
            assert 'farmers' in str(full_path)
            assert '5' in str(full_path)  # farmer_id
            assert full_path.exists()


class TestMetadataPreservation:
    """Test that metadata is preserved correctly."""
    
    def test_product_image_upload_includes_metadata(self):
        """Test that product image upload includes proper metadata."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create and upload image
            from PIL import Image
            img = Image.new('RGB', (800, 600), color='red')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            # Verify metadata
            assert result['metadata']['uploaded_by'] == 10
            assert 'upload_timestamp' in result['metadata']
            assert result['metadata']['file_type'] == 'image/jpeg'
            assert result['metadata']['storage_type'] == 'local_filesystem'
    
    def test_product_image_upload_includes_dimensions(self):
        """Test that product image upload includes image dimensions."""
        with tempfile.TemporaryDirectory() as tmpdir:
            service = ImageStorageService(storage_path=tmpdir)
            
            # Create image with specific dimensions
            from PIL import Image
            img = Image.new('RGB', (1024, 768), color='green')
            img_bytes = BytesIO()
            img.save(img_bytes, format='JPEG')
            img_bytes.seek(0)
            
            mock_file = Mock()
            mock_file.filename = "test.jpg"
            mock_file.file = img_bytes
            
            result = service.save_product_image(mock_file, product_id=1, user_id=10)
            
            # Verify dimensions are captured
            assert result['image_width'] == 1024
            assert result['image_height'] == 768
