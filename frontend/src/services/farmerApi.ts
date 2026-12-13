import axios, { AxiosInstance } from 'axios';

/**
 * Farmer profile response from API
 */
export interface FarmerProfile {
  id: number;
  user_id: number;
  business_name: string;
  display_name?: string;
  bio?: string;
  phone_number?: string;
  location?: string;
  social_media?: Record<string, string>;
  profile_photo_id?: number;
  is_verified: boolean;
  verification_status: string;
  verified_at?: string;
  is_profile_complete: boolean;
  average_rating: number;
  total_reviews: number;
  total_products: number;
  total_orders: number;
  created_at: string;
  updated_at?: string;
}

/**
 * Farmer profile update request
 */
export interface FarmerProfileUpdateRequest {
  display_name?: string;
  bio?: string;
  phone_number?: string;
  location?: string;
  social_media?: Record<string, string>;
  business_name?: string;
  description?: string;
}

/**
 * Profile photo upload response
 */
export interface ProfilePhotoResponse {
  success: boolean;
  photo_id: number;
  file_name: string;
  file_size: number;
  image_width: number;
  image_height: number;
  url: string;
  thumbnail_url: string;
  message: string;
}

/**
 * Profile status response
 */
export interface ProfileStatus {
  id: number;
  farmer_id: number;
  is_verified: boolean;
  verification_status: string;
  is_profile_complete: boolean;
  verified_at?: string;
}

/**
 * Farmer API service class
 *
 * Handles all API calls related to farmer profile management.
 */
class FarmerApi {
  private api: AxiosInstance;

  constructor(baseURL: string = 'http://localhost:8000/api') {
    this.api = axios.create({
      baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // Add response interceptor for auth tokens if available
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
   * Fetch farmer profile by ID
   *
   * @param id - The ID of the farmer
   * @returns Promise containing farmer profile details
   */
  async getFarmerProfile(id: string | number): Promise<FarmerProfile> {
    try {
      const response = await this.api.get<FarmerProfile>(`/farmers/${id}`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch farmer profile for ID ${id}`);
      throw error;
    }
  }

  /**
   * Update farmer profile
   *
   * @param id - The ID of the farmer
   * @param data - Profile update data
   * @returns Promise containing updated farmer profile
   */
  async updateFarmerProfile(
    id: string | number,
    data: FarmerProfileUpdateRequest
  ): Promise<FarmerProfile> {
    try {
      const response = await this.api.put<FarmerProfile>(`/farmers/${id}`, data);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to update farmer profile for ID ${id}`);
      throw error;
    }
  }

  /**
   * Upload farmer profile photo
   *
   * @param id - The ID of the farmer
   * @param file - The image file to upload
   * @returns Promise containing photo upload response
   */
  async uploadProfilePhoto(
    id: string | number,
    file: File
  ): Promise<ProfilePhotoResponse> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await this.api.post<ProfilePhotoResponse>(
        `/farmers/${id}/profile-photo`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to upload profile photo for farmer ${id}`);
      throw error;
    }
  }

  /**
   * Delete farmer profile photo
   *
   * @param id - The ID of the farmer
   * @returns Promise with deletion result
   */
  async deleteProfilePhoto(id: string | number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.api.delete<{ success: boolean; message: string }>(
        `/farmers/${id}/profile-photo`
      );
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to delete profile photo for farmer ${id}`);
      throw error;
    }
  }

  /**
   * Get farmer profile status
   *
   * @param id - The ID of the farmer
   * @returns Promise containing profile status
   */
  async getProfileStatus(id: string | number): Promise<ProfileStatus> {
    try {
      const response = await this.api.get<ProfileStatus>(`/farmers/${id}/profile-status`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch profile status for farmer ${id}`);
      throw error;
    }
  }

  /**
   * Get current user's farmer profile (requires authentication)
   *
   * @returns Promise containing current user's farmer profile
   */
  async getCurrentFarmerProfile(): Promise<FarmerProfile> {
    try {
      const response = await this.api.get<FarmerProfile>('/farmers/me');
      return response.data;
    } catch (error) {
      this.handleError(error, 'Failed to fetch current farmer profile');
      throw error;
    }
  }

  /**
   * Update current user's farmer profile (requires authentication)
   *
   * @param data - Profile update data
   * @returns Promise containing updated farmer profile
   */
  async updateCurrentFarmerProfile(data: FarmerProfileUpdateRequest): Promise<FarmerProfile> {
    try {
      const response = await this.api.put<FarmerProfile>('/farmers/me', data);
      return response.data;
    } catch (error) {
      this.handleError(error, 'Failed to update current farmer profile');
      throw error;
    }
  }

  /**
   * Upload profile photo for current farmer (requires authentication)
   *
   * @param file - The image file to upload
   * @returns Promise containing photo upload response
   */
  async uploadCurrentFarmerProfilePhoto(file: File): Promise<ProfilePhotoResponse> {
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await this.api.post<ProfilePhotoResponse>(
        '/farmers/me/photo',
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      return response.data;
    } catch (error) {
      this.handleError(error, 'Failed to upload profile photo');
      throw error;
    }
  }

  /**
   * Handle API errors with logging
   *
   * @param error - The error object
   * @param message - Error message to log
   */
  private handleError(error: any, message: string): void {
    console.error(message, error);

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
export const farmerApi = new FarmerApi();

export default farmerApi;
