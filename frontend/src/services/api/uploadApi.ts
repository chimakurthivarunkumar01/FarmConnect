import axios, { AxiosInstance, AxiosProgressEvent } from 'axios';

/**
 * Upload type enum
 */
export enum UploadType {
  Profile = 'profile',
  Product = 'product',
}

/**
 * Upload progress callback type
 */
export type UploadProgressCallback = (progressEvent: AxiosProgressEvent) => void;

/**
 * Image upload response from backend
 */
export interface ImageUploadResponse {
  success: boolean;
  image_id: number | string;
  image_url: string;
  thumbnail_url?: string;
  message?: string;
}

/**
 * Bulk upload response
 */
export interface BulkUploadResponse {
  success: boolean;
  images: ImageUploadResponse[];
  message?: string;
}

/**
 * Image data response
 */
export interface ImageData {
  id: string | number;
  url: string;
  thumbnail_url?: string;
  created_at?: string;
}

/**
 * Upload API service class
 *
 * Handles all file upload operations including profile pictures and product images.
 * Supports progress tracking and proper multipart/form-data handling.
 */
class UploadApi {
  private api: AxiosInstance;

  constructor(baseURL: string = 'http://localhost:8000/api') {
    this.api = axios.create({
      baseURL,
      timeout: 60000, // Longer timeout for file uploads
    });

    // Add request interceptor for auth tokens
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => Promise.reject(error)
    );
  }

  /**
   * Upload one or multiple image files
   *
   * POST /api/uploads/upload
   *
   * @param files - Single file or array of files to upload
   * @param type - Upload type: 'profile' or 'product'
   * @param onUploadProgress - Optional callback to track upload progress
   * @returns Promise containing upload response(s)
   */
  async uploadImages(
    files: File | File[],
    type: UploadType | 'profile' | 'product',
    onUploadProgress?: UploadProgressCallback
  ): Promise<ImageUploadResponse | BulkUploadResponse> {
    try {
      const formData = new FormData();

      // Handle single file or multiple files
      const fileArray = Array.isArray(files) ? files : [files];

      fileArray.forEach((file) => {
        formData.append('files', file);
      });

      formData.append('type', type);

      const response = await this.api.post<ImageUploadResponse | BulkUploadResponse>(
        '/uploads/upload',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
          onUploadProgress,
        }
      );

      this.logSuccess(`Successfully uploaded ${fileArray.length} file(s) as ${type}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'Failed to upload images');
      throw error;
    }
  }

  /**
   * Fetch full image by ID
   *
   * GET /api/uploads/image/{id}
   *
   * @param imageId - The ID of the image
   * @returns Promise containing image data
   */
  async getImage(imageId: string | number): Promise<ImageData> {
    try {
      const response = await this.api.get<ImageData>(`/uploads/image/${imageId}`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch image ${imageId}`);
      throw error;
    }
  }

  /**
   * Fetch thumbnail for an image by ID
   *
   * GET /api/uploads/thumbnail/{id}
   *
   * @param imageId - The ID of the image
   * @returns Promise containing thumbnail URL and metadata
   */
  async getThumbnail(imageId: string | number): Promise<ImageData> {
    try {
      const response = await this.api.get<ImageData>(`/uploads/thumbnail/${imageId}`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch thumbnail ${imageId}`);
      throw error;
    }
  }

  /**
   * Delete an image by ID
   *
   * DELETE /api/uploads/image/{id}
   *
   * @param imageId - The ID of the image to delete
   * @returns Promise with deletion result
   */
  async deleteImage(imageId: string | number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.api.delete<{ success: boolean; message: string }>(
        `/uploads/image/${imageId}`
      );
      this.logSuccess(`Image ${imageId} deleted successfully`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to delete image ${imageId}`);
      throw error;
    }
  }

  /**
   * Log successful operations
   *
   * @param message - Success message to log
   */
  private logSuccess(message: string): void {
    console.log('[UploadApi]', message);
  }

  /**
   * Handle API errors with logging
   *
   * @param error - The error object
   * @param message - Error message to log
   */
  private handleError(error: any, message: string): void {
    console.error('[UploadApi Error]', message, error);

    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', error.response.data);
    } else if (error.request) {
      console.error('Request made but no response received:', error.request);
    } else {
      console.error('Error setting up request:', error.message);
    }
  }
}

// Export singleton instance
export const uploadApi = new UploadApi();

export default uploadApi;
