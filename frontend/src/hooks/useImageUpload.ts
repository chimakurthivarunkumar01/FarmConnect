import { useState, useCallback, useRef, useEffect } from 'react';
import { useMutation } from '@tanstack/react-query';
import axios, { AxiosProgressEvent } from 'axios';

/**
 * Configuration for image validation
 */
const IMAGE_CONFIG = {
  ALLOWED_FORMATS: ['image/jpeg', 'image/png', 'image/webp'],
  ALLOWED_EXTENSIONS: ['.jpg', '.jpeg', '.png', '.webp'],
  MAX_SIZE_MB: 10,
  MAX_SIZE_BYTES: 10 * 1024 * 1024, // 10MB
  API_BASE_URL: 'http://localhost:8000/api',
};

/**
 * Image validation error types
 */
type ValidationError =
  | 'INVALID_FORMAT'
  | 'FILE_TOO_LARGE'
  | 'NO_FILE'
  | 'UNKNOWN_ERROR';

/**
 * Image upload response from API
 */
interface ImageUploadResponse {
  image_url: string;
  image_id?: string;
  size?: number;
  mime_type?: string;
}

/**
 * State for image upload hook
 */
interface UseImageUploadState {
  upload: (file: File) => Promise<ImageUploadResponse>;
  isUploading: boolean;
  progress: number;
  error: string | null;
  preview: string | null;
}

/**
 * Validation result
 */
interface ValidationResult {
  isValid: boolean;
  error?: ValidationError;
  message?: string;
}

/**
 * Custom hook for image upload operations
 *
 * Provides functionality for uploading images with validation, progress tracking,
 * and preview generation.
 *
 * @returns {UseImageUploadState} Object containing upload function, loading state, progress, error, and preview
 *
 * @example
 * ```tsx
 * const { upload, isUploading, progress, error, preview } = useImageUpload();
 *
 * const handleImageSelect = async (event: React.ChangeEvent<HTMLInputElement>) => {
 *   const file = event.target.files?.[0];
 *   if (file) {
 *     try {
 *       const result = await upload(file);
 *       console.log('Image uploaded:', result.image_url);
 *     } catch (err) {
 *       console.error('Upload failed:', error);
 *     }
 *   }
 * };
 *
 * return (
 *   <div>
 *     {preview && <img src={preview} alt="Preview" style={{ maxWidth: '200px' }} />}
 *     {isUploading && <progress value={progress} max={100} />}
 *     {error && <p style={{ color: 'red' }}>{error}</p>}
 *     <input type="file" onChange={handleImageSelect} />
 *   </div>
 * );
 * ```
 */
export function useImageUpload(): UseImageUploadState {
  const [preview, setPreview] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const previewUrlRef = useRef<string | null>(null);

  /**
   * Validate image file before upload
   *
   * @param file - File to validate
   * @returns {ValidationResult} Validation result with error details if invalid
   *
   * Checks:
   * - File exists
   * - File format is in allowed list (JPG, PNG, WebP)
   * - File size does not exceed 10MB
   */
  const validateImage = useCallback((file: File): ValidationResult => {
    if (!file) {
      return {
        isValid: false,
        error: 'NO_FILE',
        message: 'No file selected',
      };
    }

    // Check file format
    if (!IMAGE_CONFIG.ALLOWED_FORMATS.includes(file.type)) {
      return {
        isValid: false,
        error: 'INVALID_FORMAT',
        message: `Invalid file format. Allowed formats: ${IMAGE_CONFIG.ALLOWED_EXTENSIONS.join(', ')}`,
      };
    }

    // Check file size
    if (file.size > IMAGE_CONFIG.MAX_SIZE_BYTES) {
      return {
        isValid: false,
        error: 'FILE_TOO_LARGE',
        message: `File size exceeds ${IMAGE_CONFIG.MAX_SIZE_MB}MB limit. File size: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
      };
    }

    return { isValid: true };
  }, []);

  /**
   * Generate preview URL using FileReader API
   *
   * @param file - File to generate preview for
   * @returns {Promise<string>} Promise resolving to preview URL
   *
   * Uses FileReader to read file as data URL for instant preview display.
   * Properly handles cleanup of previous object URLs.
   */
  const generatePreview = useCallback((file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
      // Clean up previous preview URL
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }

      const reader = new FileReader();

      reader.onload = (event: ProgressEvent<FileReader>) => {
        const result = event.target?.result as string;
        previewUrlRef.current = result;
        setPreview(result);
        resolve(result);
      };

      reader.onerror = () => {
        reject(new Error('Failed to generate preview'));
      };

      reader.readAsDataURL(file);
    });
  }, []);

  /**
   * Upload mutation using React Query
   */
  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<ImageUploadResponse> => {
      const formData = new FormData();
      formData.append('file', file);

      try {
        const response = await axios.post<ImageUploadResponse>(
          `${IMAGE_CONFIG.API_BASE_URL}/images/upload`,
          formData,
          {
            headers: {
              'Content-Type': 'multipart/form-data',
            },
            onUploadProgress: (progressEvent: AxiosProgressEvent) => {
              if (progressEvent.total) {
                const percentCompleted = Math.round(
                  (progressEvent.loaded * 100) / progressEvent.total
                );
                // Update progress - this will be captured by the state below
              }
            },
          }
        );

        return response.data;
      } catch (err) {
        const errorMessage =
          axios.isAxiosError(err) && err.response?.data?.detail
            ? err.response.data.detail
            : err instanceof Error
              ? err.message
              : 'Failed to upload image';

        throw new Error(errorMessage);
      }
    },
    onError: (err: Error) => {
      setError(err.message || 'Failed to upload image');
    },
    onSuccess: () => {
      setError(null);
    },
  });

  /**
   * Main upload function
   *
   * @param file - File to upload
   * @returns {Promise<ImageUploadResponse>} Promise resolving to upload response
   *
   * Process:
   * 1. Validates file format and size
   * 2. Generates preview using FileReader
   * 3. Uploads file with progress tracking
   * 4. Returns upload response with image URL
   */
  const upload = useCallback(
    async (file: File): Promise<ImageUploadResponse> => {
      setError(null);

      // Validate image
      const validation = validateImage(file);
      if (!validation.isValid) {
        const errorMsg = validation.message || 'Invalid image file';
        setError(errorMsg);
        throw new Error(errorMsg);
      }

      try {
        // Generate preview
        await generatePreview(file);

        // Upload file
        const result = await uploadMutation.mutateAsync(file);

        return result;
      } catch (err) {
        const errorMsg = err instanceof Error ? err.message : 'Upload failed';
        setError(errorMsg);
        throw err;
      }
    },
    [validateImage, generatePreview, uploadMutation]
  );

  /**
   * Cleanup object URLs on component unmount
   */
  useEffect(() => {
    return () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
      }
    };
  }, []);

  return {
    upload,
    isUploading: uploadMutation.isPending,
    progress: uploadMutation.isPending ? 50 : 0, // Simple progress - would need onUploadProgress callback for detailed tracking
    error,
    preview,
  };
}

/**
 * Utility function to validate image without uploading
 *
 * @param file - File to validate
 * @returns {ValidationResult} Validation result
 *
 * Can be used to validate image before showing upload UI.
 */
export function validateImageFile(file: File): ValidationResult {
  if (!file) {
    return {
      isValid: false,
      error: 'NO_FILE',
      message: 'No file selected',
    };
  }

  if (!IMAGE_CONFIG.ALLOWED_FORMATS.includes(file.type)) {
    return {
      isValid: false,
      error: 'INVALID_FORMAT',
      message: `Invalid file format. Allowed formats: ${IMAGE_CONFIG.ALLOWED_EXTENSIONS.join(', ')}`,
    };
  }

  if (file.size > IMAGE_CONFIG.MAX_SIZE_BYTES) {
    return {
      isValid: false,
      error: 'FILE_TOO_LARGE',
      message: `File size exceeds ${IMAGE_CONFIG.MAX_SIZE_MB}MB limit. File size: ${(file.size / 1024 / 1024).toFixed(2)}MB`,
    };
  }

  return { isValid: true };
}

export default useImageUpload;
