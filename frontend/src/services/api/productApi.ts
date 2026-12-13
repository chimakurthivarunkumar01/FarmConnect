import axios, { AxiosInstance } from 'axios';
import { Product, PaginatedProducts, ProductImage } from '../../types/product';

/**
 * Product filter options for getAllProducts
 */
export interface ProductFilterOptions {
  limit?: number;
  offset?: number;
  search?: string;
  category?: string;
  status?: string;
  farmer_id?: string;
}

/**
 * Product creation request payload
 */
export interface CreateProductRequest {
  product_name: string;
  description?: string;
  category?: string;
  price: number;
  quantity: number;
  unit?: string;
  status?: string;
  photos?: File[];
}

/**
 * Product update request payload
 */
export interface UpdateProductRequest {
  product_name?: string;
  description?: string;
  category?: string;
  price?: number;
  quantity?: number;
  unit?: string;
  status?: string;
}

/**
 * Product photos update request
 */
export interface UpdateProductPhotosRequest {
  photo_ids: (number | string)[];
}

/**
 * API response wrapper for single product
 */
export interface ProductResponse {
  success: boolean;
  data: Product;
  message?: string;
}

/**
 * API response wrapper for product list
 */
export interface ProductsListResponse {
  success: boolean;
  data: Product[];
  total?: number;
  page?: number;
  limit?: number;
  message?: string;
}

/**
 * API response for creation/update
 */
export interface ProductActionResponse {
  success: boolean;
  message: string;
  data?: Product;
}

/**
 * Photo upload response
 */
export interface PhotoUploadResponse {
  success: boolean;
  photo_id: number;
  url: string;
  message?: string;
}

/**
 * Product API service class
 *
 * Handles all API calls related to product management, including
 * CRUD operations, filtering, and photo management.
 */
class ProductApi {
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
   * Fetch all products with optional filters and pagination
   *
   * GET /api/products/
   *
   * @param filters - Optional filter options (limit, offset, search, category, status, etc.)
   * @returns Promise containing array of products
   */
  async getAllProducts(filters?: ProductFilterOptions): Promise<Product[]> {
    try {
      const params = this.buildFilterParams(filters);
      const response = await this.api.get<ProductsListResponse>('/products/', { params });

      if (response.data.data) {
        return response.data.data;
      }

      return response.data as unknown as Product[];
    } catch (error) {
      this.handleError(error, 'Failed to fetch all products');
      throw error;
    }
  }

  /**
   * Fetch a specific product by ID
   *
   * GET /api/products/{id}
   *
   * @param id - The ID of the product
   * @returns Promise containing product details
   */
  async getProduct(id: string | number): Promise<Product> {
    try {
      const response = await this.api.get<ProductResponse | Product>(`/products/${id}`);

      // Handle both wrapped and direct responses
      if ('data' in response.data && typeof response.data.data === 'object') {
        return response.data.data as Product;
      }

      return response.data as Product;
    } catch (error) {
      this.handleError(error, `Failed to fetch product ${id}`);
      throw error;
    }
  }

  /**
   * Fetch all products for a specific farmer
   *
   * GET /api/products/farmer/{farmerId}
   *
   * @param farmerId - The ID of the farmer
   * @param filters - Optional filter options
   * @returns Promise containing array of farmer's products
   */
  async getFarmerProducts(
    farmerId: string | number,
    filters?: ProductFilterOptions
  ): Promise<Product[]> {
    try {
      const params = this.buildFilterParams(filters);
      const response = await this.api.get<ProductsListResponse | Product[]>(
        `/products/farmer/${farmerId}`,
        { params }
      );

      if (Array.isArray(response.data)) {
        return response.data;
      }

      return response.data.data || [];
    } catch (error) {
      this.handleError(error, `Failed to fetch products for farmer ${farmerId}`);
      throw error;
    }
  }

  /**
   * Create a new product with optional photos
   *
   * POST /api/products/
   *
   * @param data - Product creation data including name, description, price, quantity, and optional photos
   * @returns Promise containing the created product
   */
  async createProduct(data: CreateProductRequest): Promise<Product> {
    try {
      const formData = new FormData();

      // Add product fields
      formData.append('product_name', data.product_name);
      if (data.description) formData.append('description', data.description);
      if (data.category) formData.append('category', data.category);
      formData.append('price', data.price.toString());
      formData.append('quantity', data.quantity.toString());
      if (data.unit) formData.append('unit', data.unit);
      if (data.status) formData.append('status', data.status);

      // Add photos if provided
      if (data.photos && data.photos.length > 0) {
        data.photos.forEach((photo, index) => {
          formData.append(`photos`, photo);
        });
      }

      const response = await this.api.post<ProductResponse | Product>('/products/', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      // Handle both wrapped and direct responses
      if ('data' in response.data && typeof response.data.data === 'object') {
        return response.data.data as Product;
      }

      return response.data as Product;
    } catch (error) {
      this.handleError(error, 'Failed to create product');
      throw error;
    }
  }

  /**
   * Update an existing product
   *
   * PUT /api/products/{id}
   *
   * @param id - The ID of the product to update
   * @param data - Product update data
   * @returns Promise containing the updated product
   */
  async updateProduct(id: string | number, data: UpdateProductRequest): Promise<Product> {
    try {
      const response = await this.api.put<ProductResponse | Product>(`/products/${id}`, data);

      // Handle both wrapped and direct responses
      if ('data' in response.data && typeof response.data.data === 'object') {
        return response.data.data as Product;
      }

      return response.data as Product;
    } catch (error) {
      this.handleError(error, `Failed to update product ${id}`);
      throw error;
    }
  }

  /**
   * Delete a product
   *
   * DELETE /api/products/{id}
   *
   * @param id - The ID of the product to delete
   * @returns Promise with deletion result
   */
  async deleteProduct(id: string | number): Promise<{ success: boolean; message: string }> {
    try {
      const response = await this.api.delete<{ success: boolean; message: string }>(
        `/products/${id}`
      );
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to delete product ${id}`);
      throw error;
    }
  }

  /**
   * Update product photos and their order
   *
   * PUT /api/products/{productId}/photos
   *
   * @param productId - The ID of the product
   * @param photoIds - Array of photo IDs in desired order
   * @returns Promise with update result
   */
  async updateProductPhotos(
    productId: string | number,
    photoIds: (number | string)[]
  ): Promise<{ success: boolean; message: string; data?: Product }> {
    try {
      const payload: UpdateProductPhotosRequest = {
        photo_ids: photoIds,
      };

      const response = await this.api.put<ProductActionResponse | { success: boolean; message: string }>(
        `/products/${productId}/photos`,
        payload
      );

      return {
        success: response.data.success,
        message: response.data.message || 'Photos updated successfully',
        data: ('data' in response.data) ? (response.data as any).data : undefined,
      };
    } catch (error) {
      this.handleError(error, `Failed to update photos for product ${productId}`);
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

    if (filters.limit !== undefined) {
      params.limit = filters.limit;
    }

    if (filters.offset !== undefined) {
      params.offset = filters.offset;
    }

    if (filters.search) {
      params.search = filters.search;
    }

    if (filters.category) {
      params.category = filters.category;
    }

    if (filters.status) {
      params.status = filters.status;
    }

    if (filters.farmer_id) {
      params.farmer_id = filters.farmer_id;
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
export const productApi = new ProductApi();

export default productApi;


