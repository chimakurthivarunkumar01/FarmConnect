/**
 * Order Status enum
 */
export enum OrderStatus {
  Pending = 'Pending',
  Confirmed = 'Confirmed',
  Shipped = 'Shipped',
  Delivered = 'Delivered',
  Cancelled = 'Cancelled',
}

/**
 * Order interface representing the structure of an order
 */
export interface Order {
  id: string;
  order_id: string;
  retailer_name: string;
  retailer_id: string;
  order_date: string;
  status: OrderStatus | string;
  total_amount: number;
  items_count: number;
  items?: OrderItem[];
  retailer_location?: string;
  retailer_contact?: string;
}

/**
 * OrderItem interface representing a single item in an order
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
 * Filter state for OrderList
 */
export interface OrderFilterState {
  status: string[];
  fromDate: string;
  toDate: string;
  searchTerm: string;
}

/**
 * Order filter options for API calls
 */
export interface OrderFilterOptions {
  status?: string[];
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

/**
 * Sales metrics for dashboard
 */
export interface SalesMetrics {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
  pending_orders: number;
}

/**
 * Monthly sales data
 */
export interface MonthlySales {
  month: string;
  amount: number;
  orders: number;
}

/**
 * Sales trend data point
 */
export interface SalesTrend {
  date: string;
  revenue: number;
}

/**
 * Complete sales summary for dashboard
 */
export interface SalesSummary {
  total_orders: number;
  total_revenue: number;
  average_order_value: number;
  pending_orders: number;
  monthly_sales: MonthlySales[];
  sales_trends: SalesTrend[];
}

/**
 * Paginated orders response
 */
export interface PaginatedOrders {
  data: Order[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
