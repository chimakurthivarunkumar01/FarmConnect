import React, { useState, useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronLeft, ChevronRight, Search, Eye } from 'lucide-react';
import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

/** Shape of an order returned by GET /api/orders/farmer/{farmerId} */
interface Order {
  id: string;
  order_id: string;
  retailer_name: string;
  retailer_id: string;
  order_date: string;
  status: 'Pending' | 'Confirmed' | 'Shipped' | 'Delivered' | 'Cancelled';
  total_amount: number;
  items_count: number;
}

interface FilterState {
  status: string;   // '' means All
  fromDate: string;
  toDate: string;
  searchTerm: string;
}

export interface OrderListProps {
  /** Farmer whose orders are shown */
  farmerId: string;
  /** Called with the order ID string when the user clicks "View" */
  onSelectOrder?: (orderId: string) => void;
}

const ITEMS_PER_PAGE = 10;
const STATUS_OPTIONS = ['All', 'Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'] as const;

/** Fetches all orders for a farmer from the backend. */
async function fetchOrders(farmerId: string): Promise<Order[]> {
  const { data } = await axios.get<Order[]>(
    `${API_BASE_URL}/api/orders/farmer/${farmerId}`,
    { timeout: 10_000 }
  );
  return data ?? [];
}

/** Formats a number as Indian-locale INR currency (₹). */
function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
}

/** Formats an ISO date string to a short human-readable date. */
function formatDate(dateString: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
}

/** Returns the Tailwind badge classes for a given order status. */
function statusBadgeClass(status: string): string {
  switch (status) {
    case 'Pending':   return 'bg-yellow-100 text-yellow-800';
    case 'Confirmed': return 'bg-blue-100 text-blue-800';
    case 'Shipped':   return 'bg-purple-100 text-purple-800';
    case 'Delivered': return 'bg-green-100 text-green-800';
    case 'Cancelled': return 'bg-red-100 text-red-800';
    default:          return 'bg-gray-100 text-gray-800';
  }
}

// ---------------------------------------------------------------------------
// Loading skeleton
// ---------------------------------------------------------------------------
function LoadingSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow p-6" aria-busy="true" aria-label="Loading orders">
      <div className="h-7 w-32 bg-gray-200 rounded animate-pulse mb-6" />
      <div className="h-10 bg-gray-100 rounded animate-pulse mb-4" />
      <div className="space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 bg-gray-100 rounded animate-pulse" />
        ))}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Main component
// ---------------------------------------------------------------------------

/**
 * OrderList
 *
 * Displays a farmer's orders in a table with:
 * - Status button-group filter (All | Pending | Confirmed | Shipped | Delivered | Cancelled)
 * - Date-range filter (From / To date inputs)
 * - Client-side search by Order ID or Retailer Name
 * - Pagination (10 rows per page)
 *
 * Data is fetched once via React Query from GET /api/orders/farmer/{farmerId}.
 */
export const OrderList: React.FC<OrderListProps> = ({ farmerId, onSelectOrder }) => {
  const [filters, setFilters] = useState<FilterState>({
    status: '',
    fromDate: '',
    toDate: '',
    searchTerm: '',
  });
  const [currentPage, setCurrentPage] = useState(1);

  // ── Data fetching ────────────────────────────────────────────────────────
  const { data: orders = [], isLoading, error } = useQuery({
    queryKey: ['orders', farmerId],
    queryFn: () => fetchOrders(farmerId),
    staleTime: 5 * 60 * 1000,
    retry: 2,
  });

  // ── Client-side filtering ────────────────────────────────────────────────
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      // Status
      if (filters.status && filters.status !== 'All' && order.status !== filters.status) {
        return false;
      }

      // From date
      if (filters.fromDate) {
        const orderDate = new Date(order.order_date);
        const fromDate = new Date(filters.fromDate);
        if (orderDate < fromDate) return false;
      }

      // To date (inclusive, end of day)
      if (filters.toDate) {
        const orderDate = new Date(order.order_date);
        const toDate = new Date(filters.toDate);
        toDate.setHours(23, 59, 59, 999);
        if (orderDate > toDate) return false;
      }

      // Search (Order ID or Retailer Name, case-insensitive)
      if (filters.searchTerm) {
        const q = filters.searchTerm.toLowerCase();
        if (
          !order.order_id.toLowerCase().includes(q) &&
          !order.retailer_name.toLowerCase().includes(q)
        ) {
          return false;
        }
      }

      return true;
    });
  }, [orders, filters]);

  // ── Pagination ───────────────────────────────────────────────────────────
  const totalPages   = Math.max(1, Math.ceil(filteredOrders.length / ITEMS_PER_PAGE));
  const startIndex   = (currentPage - 1) * ITEMS_PER_PAGE;
  const paginatedOrders = filteredOrders.slice(startIndex, startIndex + ITEMS_PER_PAGE);

  // Reset to page 1 whenever filters change
  const setFilter = <K extends keyof FilterState>(key: K, value: FilterState[K]) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setCurrentPage(1);
  };

  const clearFilters = () => {
    setFilters({ status: '', fromDate: '', toDate: '', searchTerm: '' });
    setCurrentPage(1);
  };

  const hasActiveFilters =
    (filters.status && filters.status !== 'All') ||
    filters.fromDate ||
    filters.toDate ||
    filters.searchTerm;

  // ── Render: loading ──────────────────────────────────────────────────────
  if (isLoading) return <LoadingSkeleton />;

  // ── Render: error ────────────────────────────────────────────────────────
  if (error) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-semibold">Error loading orders</p>
          <p className="text-sm mt-1">
            {error instanceof Error ? error.message : 'Failed to fetch orders. Please try again.'}
          </p>
        </div>
      </div>
    );
  }

  // ── Render: truly empty (no orders at all) ───────────────────────────────
  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <div className="text-center py-16">
          <p className="text-gray-500 text-lg font-medium">No orders found</p>
          <p className="text-gray-400 text-sm mt-2">
            Your orders will appear here once retailers place them.
          </p>
        </div>
      </div>
    );
  }

  // ── Render: main ─────────────────────────────────────────────────────────
  return (
    <div className="bg-white rounded-lg shadow">

      {/* ── Header ── */}
      <div className="p-6 border-b border-gray-200">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Orders</h2>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            type="text"
            placeholder="Search by Order ID or Retailer Name…"
            value={filters.searchTerm}
            onChange={(e) => setFilter('searchTerm', e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-600 text-sm"
          />
        </div>

        {/* Status button group */}
        <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter by status">
          {STATUS_OPTIONS.map((status) => {
            const isActive = status === 'All'
              ? !filters.status || filters.status === 'All'
              : filters.status === status;
            return (
              <button
                key={status}
                onClick={() => setFilter('status', status === 'All' ? '' : status)}
                className={`px-3 py-1.5 rounded-full text-sm font-medium border transition ${
                  isActive
                    ? 'bg-green-600 text-white border-green-600'
                    : 'bg-white text-gray-600 border-gray-300 hover:border-green-500 hover:text-green-700'
                }`}
              >
                {status}
              </button>
            );
          })}
        </div>

        {/* Date range */}
        <div className="flex flex-wrap items-center gap-3">
          <label className="text-sm font-medium text-gray-600 shrink-0">From</label>
          <input
            type="date"
            value={filters.fromDate}
            onChange={(e) => setFilter('fromDate', e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
          />
          <label className="text-sm font-medium text-gray-600 shrink-0">To</label>
          <input
            type="date"
            value={filters.toDate}
            onChange={(e) => setFilter('toDate', e.target.value)}
            className="px-3 py-1.5 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-green-600"
          />
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="ml-auto text-sm text-gray-500 hover:text-red-600 underline"
            >
              Clear filters
            </button>
          )}
        </div>
      </div>

      {/* ── Results info ── */}
      <div className="px-6 py-2 text-xs text-gray-500 border-b border-gray-100">
        Showing {filteredOrders.length} of {orders.length} order{orders.length !== 1 ? 's' : ''}
        {hasActiveFilters ? ' (filtered)' : ''}
      </div>

      {/* ── Empty filtered state ── */}
      {filteredOrders.length === 0 ? (
        <div className="p-10 text-center">
          <p className="text-gray-500 text-base font-medium">No orders match your filters</p>
          <button
            onClick={clearFilters}
            className="mt-3 text-green-600 hover:text-green-700 font-medium text-sm"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <>
          {/* ── Table ── */}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Order ID</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Retailer Name</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Date</th>
                  <th className="px-6 py-3 text-left font-semibold text-gray-700">Status</th>
                  <th className="px-6 py-3 text-right font-semibold text-gray-700">Total (₹)</th>
                  <th className="px-6 py-3 text-center font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {paginatedOrders.map((order, idx) => (
                  <tr
                    key={order.id ?? idx}
                    className="border-b border-gray-100 hover:bg-gray-50 transition-colors"
                  >
                    <td className="px-6 py-4 font-medium text-gray-900">{order.order_id}</td>
                    <td className="px-6 py-4 text-gray-700">{order.retailer_name}</td>
                    <td className="px-6 py-4 text-gray-600">{formatDate(order.order_date)}</td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${statusBadgeClass(order.status)}`}
                      >
                        {order.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-gray-900">
                      {formatCurrency(order.total_amount)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <button
                        onClick={() => onSelectOrder?.(order.order_id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-green-600 hover:text-green-700 hover:bg-green-50 rounded transition"
                        title="View order details"
                      >
                        <Eye size={15} />
                        <span className="hidden sm:inline font-medium">View</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* ── Pagination ── */}
          {totalPages > 1 && (
            <div className="px-6 py-4 border-t border-gray-200 flex items-center justify-between">
              <p className="text-sm text-gray-600">
                Page <span className="font-semibold">{currentPage}</span> of{' '}
                <span className="font-semibold">{totalPages}</span>
              </p>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  title="Previous page"
                  className="p-2 rounded text-gray-600 hover:bg-gray-100 disabled:text-gray-300 disabled:hover:bg-transparent transition"
                >
                  <ChevronLeft size={18} />
                </button>

                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .slice(
                    Math.max(0, currentPage - 2),
                    Math.min(totalPages, currentPage + 1)
                  )
                  .map((page) => (
                    <button
                      key={page}
                      onClick={() => setCurrentPage(page)}
                      className={`w-8 h-8 rounded text-sm font-medium transition ${
                        page === currentPage
                          ? 'bg-green-600 text-white'
                          : 'text-gray-700 hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  ))}

                <button
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  title="Next page"
                  className="p-2 rounded text-gray-600 hover:bg-gray-100 disabled:text-gray-300 disabled:hover:bg-transparent transition"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default OrderList;
