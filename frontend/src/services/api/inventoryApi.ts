import axios, { AxiosInstance } from 'axios';

/**
 * Inventory status response from backend
 */
export interface InventoryStatus {
  product_id: number;
  current_quantity: number;
  reserved_quantity: number;
  available_quantity: number;
  status: 'in_stock' | 'low_stock' | 'out_of_stock';
  updated_at?: string;
  unit?: string;
}

/**
 * Inventory update request payload
 */
export interface UpdateInventoryRequest {
  quantity: number;
  reason?: string;
}

/**
 * Stock availability check response
 */
export interface StockAvailabilityResponse {
  product_id: number;
  requested_quantity: number;
  available_quantity: number;
  is_available: boolean;
  message: string;
}

/**
 * API response wrapper for inventory status
 */
export interface InventoryResponse {
  success: boolean;
  data: InventoryStatus;
  message?: string;
}

/**
 * API response wrapper for stock check
 */
export interface StockCheckResponse {
  success: boolean;
  data: StockAvailabilityResponse;
  message?: string;
}

/**
 * API response for inventory update
 */
export interface InventoryActionResponse {
  success: boolean;
  message: string;
  data?: InventoryStatus;
}

/**
 * Inventory API service class
 *
 * Handles all API calls related to inventory management, including
 * fetching inventory status, updating inventory quantities, and
 * checking stock availability.
 */
class InventoryApi {
  private api: AxiosInstance;

  constructor(baseURL: string = 'http://localhost:8000/api') {
    this.api = axios.create({
      baseURL,
      timeout: 15000,
      headers: {
        'Content-Type': 'application/json',
      },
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
   * Get inventory status for a specific product
   *
   * GET /api/inventory/{productId}
   *
   * @param productId - The ID of the product
   * @returns Promise containing inventory status details
   */
  async getInventoryStatus(productId: string | number): Promise<InventoryStatus> {
    try {
      const response = await this.api.get<InventoryResponse | InventoryStatus>(
        `/inventory/${productId}`
      );

      // Handle both wrapped and direct responses
      if ('data' in response.data && typeof response.data.data === 'object') {
        return response.data.data as InventoryStatus;
      }

      return response.data as InventoryStatus;
    } catch (error) {
      this.handleError(error, `Failed to fetch inventory status for product ${productId}`);
      throw error;
    }
  }

  /**
   * Update inventory quantity for a product
   *
   * PUT /api/inventory/{productId}
   *
   * @param productId - The ID of the product
   * @param quantity - The new quantity to set
   * @param reason - Optional reason for the update (e.g., 'manual_adjustment', 'stock_received')
   * @returns Promise containing updated inventory status
   */
  async updateInventory(
    productId: string | number,
    quantity: number,
    reason?: string
  ): Promise<InventoryStatus> {
    try {
      const payload: UpdateInventoryRequest = {
        quantity,
        ...(reason && { reason }),
      };

      const response = await this.api.put<InventoryActionResponse | InventoryStatus>(
        `/inventory/${productId}`,
        payload
      );

      // Handle both wrapped and direct responses
      if ('data' in response.data && typeof response.data.data === 'object') {
        return response.data.data as InventoryStatus;
      }

      return response.data as InventoryStatus;
    } catch (error) {
      this.handleError(error, `Failed to update inventory for product ${productId}`);
      throw error;
    }
  }

  /**
   * Check if a specific quantity of a product is available in stock
   *
   * GET /api/inventory/{productId}/check?qty={quantity}
   *
   * @param productId - The ID of the product
   * @param quantity - The quantity to check availability for
   * @returns Promise containing stock availability information
   */
  async checkStockAvailable(productId: string | number, quantity: number): Promise<StockAvailabilityResponse> {
    try {
      const response = await this.api.get<StockCheckResponse | StockAvailabilityResponse>(
        `/inventory/${productId}/check`,
        {
          params: {
            qty: quantity,
          },
        }
      );

      // Handle both wrapped and direct responses
      if ('data' in response.data && typeof response.data.data === 'object') {
        return response.data.data as StockAvailabilityResponse;
      }

      return response.data as StockAvailabilityResponse;
    } catch (error) {
      this.handleError(error, `Failed to check stock availability for product ${productId}`);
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
export const inventoryApi = new InventoryApi();

export default inventoryApi;
