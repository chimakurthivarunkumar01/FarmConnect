/**
 * Product Status enum
 */
export enum ProductStatus {
  Active = 'active',
  Inactive = 'inactive',
  OutOfStock = 'out_of_stock',
}

/**
 * Product interface representing the structure of a product
 */
export interface Product {
  id: string;
  product_id: string;
  farmer_id: string;
  product_name: string;
  description?: string;
  category?: string;
  price: number;
  quantity: number;
  unit?: string;
  status: ProductStatus | string;
  created_at?: string;
  updated_at?: string;
  image_url?: string;
  images?: ProductImage[];
}

/**
 * ProductImage interface for product images
 */
export interface ProductImage {
  id: string;
  product_id: string;
  image_url: string;
  is_primary?: boolean;
}

/**
 * Paginated products response
 */
export interface PaginatedProducts {
  data: Product[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}
