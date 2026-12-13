import {
  useMutation,
  useQuery,
  UseMutationResult,
  UseQueryResult,
  useQueryClient,
} from '@tanstack/react-query';
import axios, { AxiosInstance } from 'axios';

/**
 * Inventory status response type
 */
export interface InventoryStatus {
  product_id: string;
  current_stock: number;
  min_level: number;
  is_low: boolean;
  warning_message: string;
}

/**
 * Inventory update payload type
 */
export interface InventoryUpdatePayload {
  quantity?: number;
  price?: number;
  notes?: string;
}

/**
 * Inventory update response type
 */
export interface InventoryUpdateResponse {
  success: boolean;
  new_quantity: number;
  updated_at: string;
  error?: string;
}

/**
 * Inventory API service class
 *
 * Handles all API calls related to inventory management.
 */
class InventoryApi {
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
   * Get inventory status for a product
   *
   * @param productId - The ID of the product
   * @returns Promise containing inventory status
   */
  async getInventoryStatus(productId: string): Promise<InventoryStatus> {
    try {
      const response = await this.api.get<InventoryStatus>(`/inventory/${productId}`);
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to fetch inventory status for product ${productId}`);
      throw error;
    }
  }

  /**
   * Update product inventory (quantity and/or price)
   *
   * @param productId - The ID of the product
   * @param payload - Update payload containing quantity, price, and/or notes
   * @returns Promise containing update response
   */
  async updateInventory(
    productId: string,
    payload: InventoryUpdatePayload
  ): Promise<InventoryUpdateResponse> {
    try {
      const response = await this.api.put<InventoryUpdateResponse>(
        `/products/${productId}`,
        payload
      );
      return response.data;
    } catch (error) {
      this.handleError(error, `Failed to update inventory for product ${productId}`);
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

/**
 * Query configuration constants
 */
const QUERY_CONFIG = {
  staleTime: 2 * 60 * 1000, // 2 minutes (shorter for inventory data)
  gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
  retry: 2, // 2 automatic retries
};

/**
 * Custom hook for updating product inventory and price
 *
 * Provides mutation for updating product quantity and/or price with:
 * - Optimistic updates (UI updates before server confirms)
 * - Automatic cache invalidation after success
 * - Automatic retry on failure (up to 2 times)
 * - Loading, error, and success states
 *
 * @returns {UseMutationResult} Mutation object containing:
 *   - mutate: Function to trigger the update
 *   - mutateAsync: Async version of mutate
 *   - isPending: Whether the mutation is in progress
 *   - isError: Whether the mutation has errored
 *   - isSuccess: Whether the mutation succeeded
 *   - error: Error object if mutation failed
 *   - data: Response data from the update
 *
 * @example
 * ```tsx
 * const { mutate, isPending, error, data } = useUpdateInventory();
 *
 * const handleUpdateStock = () => {
 *   mutate({
 *     productId: 'prod-123',
 *     payload: { quantity: 50, notes: 'Restocked' }
 *   });
 * };
 *
 * return (
 *   <div>
 *     <button onClick={handleUpdateStock} disabled={isPending}>
 *       {isPending ? 'Updating...' : 'Update Stock'}
 *     </button>
 *     {error && <div>Error: {error.message}</div>}
 *     {data && <div>Updated: {data.new_quantity} units</div>}
 *   </div>
 * );
 * ```
 */
export function useUpdateInventory(): UseMutationResult<
  InventoryUpdateResponse,
  Error,
  { productId: string; payload: InventoryUpdatePayload }
> {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ productId, payload }) => {
      return inventoryApi.updateInventory(productId, payload);
    },
    // Optimistic update: update cache before server confirms
    onMutate: async ({ productId, payload }) => {
      // Cancel any outgoing queries for this inventory
      await queryClient.cancelQueries({
        queryKey: ['inventory', productId],
      });

      // Snapshot the previous data
      const previousData = queryClient.getQueryData<InventoryStatus>([
        'inventory',
        productId,
      ]);

      // Optimistically update the cache
      if (previousData && payload.quantity !== undefined) {
        queryClient.setQueryData<InventoryStatus>(['inventory', productId], {
          ...previousData,
          current_stock: payload.quantity,
          is_low: payload.quantity < previousData.min_level,
        });
      }

      return { previousData };
    },
    // On success: invalidate cache to sync with server
    onSuccess: (data, variables) => {
      // Invalidate the inventory query for this product
      queryClient.invalidateQueries({
        queryKey: ['inventory', variables.productId],
      });

      // Also invalidate the products query to keep product lists in sync
      queryClient.invalidateQueries({
        queryKey: ['products'],
      });
    },
    // On error: rollback the optimistic update
    onError: (error, variables, context) => {
      if (context?.previousData) {
        queryClient.setQueryData(
          ['inventory', variables.productId],
          context.previousData
        );
      }
    },
    retry: QUERY_CONFIG.retry,
  });
}

/**
 * Custom hook to fetch inventory status for a product
 *
 * Fetches current stock level, minimum stock level, and low stock warnings.
 * The query is conditionally enabled - it will not run if productId is empty.
 *
 * @param {string} productId - The unique identifier of the product
 *
 * @returns {UseQueryResult<InventoryStatus, Error>} Query result object containing:
 *   - data: Current inventory status including stock levels and warnings
 *   - isLoading: Whether the query is loading
 *   - isError: Whether the query has errored
 *   - error: Error object if the query failed
 *   - refetch: Function to manually refetch the data
 *
 * @example
 * ```tsx
 * const productId = 'prod-123';
 * const { data: inventory, isLoading, error, refetch } = useGetInventoryStatus(productId);
 *
 * if (!productId) return <div>No product selected</div>;
 * if (isLoading) return <div>Loading inventory...</div>;
 * if (error) return <div>Error: {error.message}</div>;
 *
 * return (
 *   <div>
 *     <p>Current Stock: {inventory?.current_stock} units</p>
 *     <p>Minimum Level: {inventory?.min_level} units</p>
 *     {inventory?.is_low && (
 *       <div className="alert">{inventory?.warning_message}</div>
 *     )}
 *     <button onClick={() => refetch()}>Refresh</button>
 *   </div>
 * );
 * ```
 */
export function useGetInventoryStatus(productId: string): UseQueryResult<InventoryStatus, Error> {
  return useQuery({
    queryKey: ['inventory', productId],
    queryFn: async () => {
      const data = await inventoryApi.getInventoryStatus(productId);
      return data;
    },
    enabled: !!productId, // Only fetch if productId is provided
    staleTime: QUERY_CONFIG.staleTime,
    gcTime: QUERY_CONFIG.gcTime,
    retry: QUERY_CONFIG.retry,
  });
}
