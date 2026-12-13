import axios, { AxiosInstance } from 'axios';
import { Product, PaginatedProducts } from '../types/product';

/**
 * Product filter options
 */
export interface ProductFilterOptions {
  page?: number;
  limit?: number;
  category?: string;
  status?: string;
  search?: string;
}

/**
 * Products API service class
 *
 * Handles all API calls related to product management and retrieval.
 */
class ProductsApi {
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
   * Fetch all products with pagination
   *
   * @param limit - Maximum number of products to fetch (default: 200)
   * @returns Promise containing array of products
   */
  async getAllProducts(limit: number = 200): Promise<Product[]> {
    try {
      const response = await this.api.get<Product[]>('/products/', {
        params: { limit },
      });
      return response.data || [];
    } catch (error) {
      this.handleError(error, 'Failed to fetch all products');
      throw error;
    }
  }

  /**
   * Fetch products for a specific farmer
   *
   * @param farmerId - The ID of the farmer
   * @param filters - Optional filter options
   * @returns Promise containing array of farmer's products
   */
  async getFarmerProducts(farmerId: string, filters?: ProductFilterOptions): Promise<Product[]> {
    try {
      const params = this.buildFilterParams(filters);
      const response = await this.api.get<Product[]>(`/products/farmer/${farmerId}`, {
        params,
      });
      return response.data || [];
    } catch (error) {
      this.handleError(error, `Failed to fetch products for farmer ${farmerId}`);
      throw error;
    }
  }

  /**
   * Fetch a specific product by ID
   *
   * @param productId - The ID of the product
   * @returns Promise containing product details
   */
  async getProductById(productId: string): Promise<Product> {
    try {
      const response = await this.api.get<Product>(`/products/${productId}`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch product ${productId}`);
      throw error;
    }
  }

  /**
   * Build filter parameters for API query
   *
   * @param filters - Filter options
   * @returns Object containing query parameters
   */
  private buildFilterParams(filters?: ProductFilterOptions): Record<string, any> {
    if (!filters) return {};

    const params: Record<string, any> = {};

    if (filters.page) {
      params.page = filters.page;
    }

    if (filters.limit) {
      params.limit = filters.limit;
    }

    if (filters.category) {
      params.category = filters.category;
    }

    if (filters.status) {
      params.status = filters.status;
    }

    if (filters.search) {
      params.search = filters.search;
    }

    return params;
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
export const productsApi = new ProductsApi();

export default productsApi;
