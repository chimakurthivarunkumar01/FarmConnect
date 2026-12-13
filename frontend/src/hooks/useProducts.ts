import { useQuery, UseQueryResult } from '@tanstack/react-query';
import { Product } from '../types/product';
import { productsApi } from '../services/productsApi';

/**
 * Query configuration constants
 */
const QUERY_CONFIG = {
  staleTime: 5 * 60 * 1000, // 5 minutes
  gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  retry: 2, // 2 automatic retries
};

/**
 * Custom hook to fetch all products
 *
 * Fetches all products from the API with a limit of 200 items.
 *
 * @returns {UseQueryResult<Product[], Error>} Query result object containing:
 *   - data: Array of products
 *   - isLoading: Whether the query is loading
 *   - error: Error object if the query failed
 *   - refetch: Function to manually refetch the data
 *
 * @example
 * ```tsx
 * const { data: products, isLoading, error, refetch } = useAllProducts();
 *
 * if (isLoading) return <div>Loading...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 *
 * return (
 *   <div>
 *     {products?.map(product => (
 *       <div key={product.id}>{product.product_name}</div>
 *     ))}
 *     <button onClick={() => refetch()}>Refresh</button>
 *   </div>
 * );
 * ```
 */
export function useAllProducts(): UseQueryResult<Product[], Error> {
  return useQuery({
    queryKey: ['products', 'all'],
    queryFn: async () => {
      const data = await productsApi.getAllProducts(200);
      return data;
    },
    staleTime: QUERY_CONFIG.staleTime,
    gcTime: QUERY_CONFIG.gcTime,
    retry: QUERY_CONFIG.retry,
  });
}

/**
 * Custom hook to fetch products for a specific farmer
 *
 * Fetches all products belonging to a farmer from the API.
 * The query is conditionally enabled - it will not run if farmerId is empty.
 *
 * @param {string} farmerId - The unique identifier of the farmer
 *
 * @returns {UseQueryResult<Product[], Error>} Query result object containing:
 *   - data: Array of farmer's products
 *   - isLoading: Whether the query is loading
 *   - error: Error object if the query failed
 *   - refetch: Function to manually refetch the data
 *
 * @example
 * ```tsx
 * const farmerId = 'farmer-123';
 * const { data: products, isLoading, error, refetch } = useFarmerProducts(farmerId);
 *
 * if (!farmerId) return <div>No farmer selected</div>;
 * if (isLoading) return <div>Loading farmer products...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 *
 * return (
 *   <div>
 *     {products?.map(product => (
 *       <div key={product.id}>{product.product_name}</div>
 *     ))}
 *   </div>
 * );
 * ```
 */
export function useFarmerProducts(farmerId: string): UseQueryResult<Product[], Error> {
  return useQuery({
    queryKey: ['products', 'farmer', farmerId],
    queryFn: async () => {
      const data = await productsApi.getFarmerProducts(farmerId);
      return data;
    },
    enabled: !!farmerId, // Only fetch if farmerId is provided
    staleTime: QUERY_CONFIG.staleTime,
    gcTime: QUERY_CONFIG.gcTime,
    retry: QUERY_CONFIG.retry,
  });
}

/**
 * Custom hook to fetch a single product by its ID
 *
 * Fetches a specific product from the API by its unique identifier.
 * The query is conditionally enabled - it will not run if productId is empty.
 *
 * @param {string} productId - The unique identifier of the product
 *
 * @returns {UseQueryResult<Product, Error>} Query result object containing:
 *   - data: Product details
 *   - isLoading: Whether the query is loading
 *   - error: Error object if the query failed
 *   - refetch: Function to manually refetch the data
 *
 * @example
 * ```tsx
 * const productId = 'product-123';
 * const { data: product, isLoading, error, refetch } = useProductById(productId);
 *
 * if (!productId) return <div>No product selected</div>;
 * if (isLoading) return <div>Loading product details...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 *
 * return (
 *   <div>
 *     <h2>{product?.product_name}</h2>
 *     <p>Price: ${product?.price}</p>
 *     <p>Quantity: {product?.quantity}</p>
 *     <button onClick={() => refetch()}>Refresh</button>
 *   </div>
 * );
 * ```
 */
export function useProductById(productId: string): UseQueryResult<Product, Error> {
  return useQuery({
    queryKey: ['products', productId],
    queryFn: async () => {
      const data = await productsApi.getProductById(productId);
      return data;
    },
    enabled: !!productId, // Only fetch if productId is provided
    staleTime: QUERY_CONFIG.staleTime,
    gcTime: QUERY_CONFIG.gcTime,
    retry: QUERY_CONFIG.retry,
  });
}
