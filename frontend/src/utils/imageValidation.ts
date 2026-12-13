/**
 * Image validation utility for client-side file checks
 */

export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

const DEFAULT_MAX_SIZE_MB = 10;
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

/**
 * Check if a file is an image by MIME type
 * @param file - The file to check
 * @returns true if file is a valid image type, false otherwise
 */
export function isImageFile(file: File): boolean {
  return ALLOWED_MIME_TYPES.includes(file.type);
}

/**
 * Convert bytes to human-readable file size format
 * @param bytes - File size in bytes
 * @returns Formatted file size string (e.g., "2.5 MB")
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';

  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Validate an image file for format and size
 * @param file - The file to validate
 * @param maxSizeMB - Maximum file size in MB (default: 10MB)
 * @param allowedFormats - Array of allowed MIME types (default: jpeg, png, webp)
 * @returns ValidationResult object with isValid flag and optional error message
 */
export function validateImageFile(
  file: File,
  maxSizeMB: number = DEFAULT_MAX_SIZE_MB,
  allowedFormats: string[] = ALLOWED_MIME_TYPES
): ValidationResult {
  // Check if file exists
  if (!file) {
    return {
      isValid: false,
      error: 'No file provided',
    };
  }

  // Check file format
  if (!allowedFormats.includes(file.type)) {
    const supportedFormats = allowedFormats.join(', ');
    return {
      isValid: false,
      error: `Invalid file format. Supported formats: ${supportedFormats}`,
    };
  }

  // Check file size
  const maxSizeBytes = maxSizeMB * 1024 * 1024;
  if (file.size > maxSizeBytes) {
    return {
      isValid: false,
      error: `File size exceeds ${maxSizeMB}MB limit. File size: ${formatFileSize(file.size)}`,
    };
  }

  return {
    isValid: true,
  };
}
