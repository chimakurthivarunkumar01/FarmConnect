import axios, { AxiosInstance } from 'axios';

/**
 * Order interface representing the structure of an order
 */
export interface Order {
  id: string;
  order_id: string;
  retailer_name: string;
  retailer_id: string;
  order_date: string;
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
  total_amount: number;
  items_count: number;
  items?: OrderItem[];
  retailer_location?: string;
  retailer_contact?: string;
}

/**
 * OrderItem interface
 */
export interface OrderItem {
  id: string;
  product_id: string;
  product_name: string;
  quantity: number;
  unit_price: number;
  line_total: number;
}

/**
 * Order filter options
 */
export interface OrderFilterOptions {
  status?: string[];
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

/**
 * Sales analytics summary
 */
export interface SalesSummary {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
  pending_orders: number;
  monthly_sales: Array<{
    month: string;
    amount: number;
    orders: number;
  }>;
  sales_trends: Array<{
    date: string;
    revenue: number;
  }>;
}

/**
 * Orders API service class
 *
 * Handles all API calls related to order management, retrieval, and analytics.
 */
class OrdersApi {
  private api: AxiosInstance;

  constructor(baseURL: string = '/api') {
    this.api = axios.create({
      baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Fetch all orders for a farmer
   *
   * @param farmerId - The ID of the farmer
   * @param filters - Optional filter options
   * @returns Promise containing array of orders
   *
   * Requirement: 4.2, 4.3
   */
  async getFarmerOrders(farmerId: string | number, filters?: OrderFilterOptions): Promise<Order[]> {
    try {
      const params = this.buildFilterParams(filters);
      const response = await this.api.get(`/orders/farmer/${farmerId}`, { params });
      return response.data || [];
    } catch (error) {
      this.handleError(error, 'Failed to fetch farmer orders');
      throw error;
    }
  }

  /**
   * Fetch a specific order detail
   *
   * @param farmerId - The ID of the farmer
   * @param orderId - The ID of the order
   * @returns Promise containing order details
   *
   * Requirement: 4.3
   */
  async getOrderDetail(farmerId: string | number, orderId: string): Promise<Order> {
    try {
      const response = await this.api.get(`/orders/farmer/${farmerId}/${orderId}`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'Failed to fetch order details');
      throw error;
    }
  }

  /**
   * Fetch sales analytics summary for a farmer
   *
   * @param farmerId - The ID of the farmer
   * @returns Promise containing sales summary
   *
   * Requirement: 4.1, 4.8, 4.9
   */
  async getSalesSummary(farmerId: string | number): Promise<SalesSummary> {
    try {
      const response = await this.api.get(`/orders/farmer/${farmerId}/summary`);
      return response.data;
    } catch (error) {
      this.handleError(error, 'Failed to fetch sales summary');
      throw error;
    }
  }

  /**
   * Filter orders by status
   *
   * @param farmerId - The ID of the farmer
   * @param statuses - Array of statuses to filter by
   * @returns Promise containing filtered orders
   *
   * Requirement: 4.4
   */
  async filterOrdersByStatus(
    farmerId: string | number,
    statuses: string[]
  ): Promise<Order[]> {
    return this.getFarmerOrders(farmerId, { status: statuses });
  }

  /**
   * Filter orders by date range
   *
   * @param farmerId - The ID of the farmer
   * @param fromDate - Start date in YYYY-MM-DD format
   * @param toDate - End date in YYYY-MM-DD format
   * @returns Promise containing filtered orders
   *
   * Requirement: 4.5
   */
  async filterOrdersByDateRange(
    farmerId: string | number,
    fromDate: string,
    toDate: string
  ): Promise<Order[]> {
    return this.getFarmerOrders(farmerId, { fromDate, toDate });
  }

  /**
   * Search orders by order ID or retailer name (server-side search)
   *
   * Note: The OrderList component implements client-side search for better UX
   * This method is available for server-side search if needed
   *
   * @param farmerId - The ID of the farmer
   * @param searchTerm - Search term (order ID or retailer name)
   * @returns Promise containing matching orders
   *
   * Requirement: 4.6
   */
  async searchOrders(farmerId: string | number, searchTerm: string): Promise<Order[]> {
    try {
      const response = await this.api.get(`/orders/farmer/${farmerId}/search`, {
        params: { q: searchTerm },
      });
      return response.data || [];
    } catch (error) {
      this.handleError(error, 'Failed to search orders');
      throw error;
    }
  }

  /**
   * Get pending orders (orders awaiting confirmation)
   *
   * @param farmerId - The ID of the farmer
   * @returns Promise containing pending orders
   *
   * Requirement: 4.4
   */
  async getPendingOrders(farmerId: string | number): Promise<Order[]> {
    return this.filterOrdersByStatus(farmerId, ['Pending']);
  }

  /**
   * Get confirmed orders (orders that have been confirmed)
   *
   * @param farmerId - The ID of the farmer
   * @returns Promise containing confirmed orders
   */
  async getConfirmedOrders(farmerId: string | number): Promise<Order[]> {
    return this.filterOrdersByStatus(farmerId, ['Confirmed', 'Shipped', 'Delivered']);
  }

  /**
   * Build filter parameters for API query
   *
   * @param filters - Filter options
   * @returns Object containing query parameters
   */
  private buildFilterParams(filters?: OrderFilterOptions): Record<string, any> {
    if (!filters) return {};

    const params: Record<string, any> = {};

    if (filters.status && filters.status.length > 0) {
      params.status = filters.status.join(',');
    }

    if (filters.fromDate) {
      params.from_date = filters.fromDate;
    }

    if (filters.toDate) {
      params.to_date = filters.toDate;
    }

    if (filters.page) {
      params.page = filters.page;
    }

    if (filters.limit) {
      params.limit = filters.limit;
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
export const ordersApi = new OrdersApi();

export default ordersApi;
