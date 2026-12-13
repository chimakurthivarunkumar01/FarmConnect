import { useQuery, UseQueryResult } from '@tanstack/react-query';
import axios, { AxiosInstance } from 'axios';

/**
 * Farmer profile response type based on backend schema
 */
export interface FarmerProfile {
  id: number;
  user_id: number;
  display_name: string;
  bio?: string;
  phone_number: string;
  location: string;
  social_media?: Record<string, string>;
  profile_photo_id?: number;
  is_verified: boolean;
  verification_status: string;
  verified_at?: string;
  is_profile_complete: boolean;
  rating: number;
  total_reviews: number;
  total_products: number;
  total_orders: number;
  created_at: string;
}

/**
 * Farmer statistics response type
 */
export interface FarmerStats {
  farmer_id: number;
  total_products: number;
  total_orders: number;
  average_rating: number;
  total_reviews: number;
  total_revenue: number;
}

/**
 * Farmers API service class
 *
 * Handles all API calls related to farmer profile and statistics.
 */
class FarmersApi {
  private api: AxiosInstance;

  constructor(baseURL: string = 'http://localhost:8000/api') {
    this.api = axios.create({
      baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Fetch farmer profile by farmer ID
   *
   * @param farmerId - The ID of the farmer
   * @returns Promise containing farmer profile details
   */
  async getFarmerProfile(farmerId: string): Promise<FarmerProfile> {
    try {
      const response = await this.api.get<FarmerProfile>(`/farmers/${farmerId}`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch farmer profile for farmer ${farmerId}`);
      throw error;
    }
  }

  /**
   * Fetch farmer statistics by farmer ID
   *
   * @param farmerId - The ID of the farmer
   * @returns Promise containing farmer statistics
   */
  async getFarmerStats(farmerId: string): Promise<FarmerStats> {
    try {
      const response = await this.api.get<FarmerStats>(`/farmers/${farmerId}/stats`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch farmer statistics for farmer ${farmerId}`);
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
export const farmersApi = new FarmersApi();

/**
 * Query configuration constants
 */
const QUERY_CONFIG = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  retry: 2, // 2 automatic retries
};

/**
 * Custom hook to fetch farmer profile
 *
 * Fetches a specific farmer's profile from the API by their unique identifier.
 * The query is conditionally enabled - it will not run if farmerId is empty.
 *
 * @param {string} farmerId - The unique identifier of the farmer
 *
 * @returns {UseQueryResult<FarmerProfile, Error>} Query result object containing:
 *   - data: Farmer profile details
 *   - isLoading: Whether the query is loading
 *   - error: Error object if the query failed
 *   - refetch: Function to manually refetch the data
 *
 * @example
 * ```tsx
 * const farmerId = 'farmer-123';
 * const { data: farmer, isLoading, error, refetch } = useFarmerProfile(farmerId);
 *
 * if (!farmerId) return <div>No farmer selected</div>;
 * if (isLoading) return <div>Loading farmer profile...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 *
 * return (
 *   <div>
 *     <h2>{farmer?.display_name}</h2>
 *     <p>Location: {farmer?.location}</p>
 *     <p>Rating: {farmer?.rating}/5</p>
 *     <button onClick={() => refetch()}>Refresh</button>
 *   </div>
 * );
 * ```
 */
export function useFarmerProfile(farmerId: string): UseQueryResult<FarmerProfile, Error> {
  return useQuery({
    queryKey: ['farmers', 'profile', farmerId],
    queryFn: async () => {
      const data = await farmersApi.getFarmerProfile(farmerId);
      return data;
    },
    enabled: !!farmerId, // Only fetch if farmerId is provided
    staleTime: QUERY_CONFIG.staleTime,
    gcTime: QUERY_CONFIG.gcTime,
    retry: QUERY_CONFIG.retry,
  });
}

/**
 * Custom hook to fetch farmer statistics
 *
 * Fetches farmer statistics including rating, reviews, products, orders, and revenue.
 * The query is conditionally enabled - it will not run if farmerId is empty.
 *
 * @param {string} farmerId - The unique identifier of the farmer
 *
 * @returns {UseQueryResult<FarmerStats, Error>} Query result object containing:
 *   - data: Farmer statistics (rating, reviews, products, orders, revenue)
 *   - isLoading: Whether the query is loading
 *   - error: Error object if the query failed
 *   - refetch: Function to manually refetch the data
 *
 * @example
 * ```tsx
 * const farmerId = 'farmer-123';
 * const { data: stats, isLoading, error, refetch } = useFarmerStats(farmerId);
 *
 * if (!farmerId) return <div>No farmer selected</div>;
 * if (isLoading) return <div>Loading farmer statistics...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 *
 * return (
 *   <div>
 *     <p>Products: {stats?.total_products}</p>
 *     <p>Orders: {stats?.total_orders}</p>
 *     <p>Rating: {stats?.average_rating}/5 ({stats?.total_reviews} reviews)</p>
 *     <p>Revenue: ${stats?.total_revenue}</p>
 *     <button onClick={() => refetch()}>Refresh</button>
 *   </div>
 * );
 * ```
 */
export function useFarmerStats(farmerId: string): UseQueryResult<FarmerStats, Error> {
  return useQuery({
    queryKey: ['farmers', 'stats', farmerId],
    queryFn: async () => {
      const data = await farmersApi.getFarmerStats(farmerId);
      return data;
    },
    enabled: !!farmerId, // Only fetch if farmerId is provided
    staleTime: QUERY_CONFIG.staleTime,
    gcTime: QUERY_CONFIG.gcTime,
    retry: QUERY_CONFIG.retry,
  });
}
