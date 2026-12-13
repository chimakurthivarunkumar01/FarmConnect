import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { X } from 'lucide-react';
import axios from 'axios';

// ─── Types ────────────────────────────────────────────────────────────────────

interface OrderItem {
  product_name: string;
  quantity: number;
  unit: string;
  price_per_unit: number;
  total: number;
}

interface RetailerInfo {
  name: string;
  location: string;
  phone: string;
  email: string;
}

interface OrderDetail {
  id: string;
  status: string;
  created_at: string;
  retailer: RetailerInfo;
  items: OrderItem[];
  total_amount: number;
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface OrderDetailsProps {
  orderId: string;
  farmerId: string;
  onClose: () => void;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const formatCurrency = (amount: number): string =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
  }).format(amount);

const formatDate = (dateString: string): string => {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(dateString));
  } catch {
    return dateString;
  }
};

const getStatusBadgeClass = (status: string): string => {
  switch (status.toLowerCase()) {
    case 'pending':
      return 'bg-yellow-100 text-yellow-800';
    case 'confirmed':
      return 'bg-blue-100 text-blue-800';
    case 'shipped':
      return 'bg-purple-100 text-purple-800';
    case 'delivered':
      return 'bg-green-100 text-green-800';
    case 'cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
};

// ─── API ──────────────────────────────────────────────────────────────────────

const fetchOrderDetail = async (farmerId: string, orderId: string): Promise<OrderDetail> => {
  const response = await axios.get(
    `http://localhost:8000/api/orders/farmer/${farmerId}/${orderId}`
  );
  return response.data;
};

// ─── Component ────────────────────────────────────────────────────────────────

const OrderDetails: React.FC<OrderDetailsProps> = ({ orderId, farmerId, onClose }) => {
  const { data: order, isLoading, error } = useQuery<OrderDetail>({
    queryKey: ['orderDetail', farmerId, orderId],
    queryFn: () => fetchOrderDetail(farmerId, orderId),
    staleTime: 2 * 60 * 1000,
    retry: 2,
  });

  const subtotal = order?.items.reduce((sum, item) => sum + item.total, 0) ?? 0;

  return (
    /* Backdrop */
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black bg-opacity-50"
      onClick={onClose}
    >
      {/* Modal card — stop propagation so clicks inside don't close */}
      <div
        className="bg-white rounded-lg shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* ── Modal header ── */}
        <div className="sticky top-0 bg-white z-10 flex items-center justify-between px-6 py-4 border-b border-gray-200">
          <h2 className="text-xl font-bold text-gray-900">Order Details</h2>
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition"
            aria-label="Close"
          >
            <X size={20} />
          </button>
        </div>

        {/* ── Loading state ── */}
        {isLoading && (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600" />
          </div>
        )}

        {/* ── Error state ── */}
        {error && !isLoading && (
          <div className="m-6 bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
            <p className="font-semibold">Failed to load order</p>
            <p className="text-sm mt-1">
              {error instanceof Error ? error.message : 'An unexpected error occurred.'}
            </p>
          </div>
        )}

        {/* ── Order content ── */}
        {order && !isLoading && (
          <div className="p-6 space-y-6">
            {/* Order header */}
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-500">Order ID</p>
                <p className="text-lg font-bold text-gray-900 truncate">{order.id}</p>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-500 mb-1">Status</p>
                <span
                  className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold capitalize ${getStatusBadgeClass(order.status)}`}
                >
                  {order.status}
                </span>
              </div>
              <div className="w-full sm:w-auto">
                <p className="text-sm text-gray-500">Order Date</p>
                <p className="text-sm font-medium text-gray-700">{formatDate(order.created_at)}</p>
              </div>
            </div>

            {/* Retailer info */}
            <div className="bg-gray-50 rounded-lg p-4 space-y-2">
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide">
                Retailer Information
              </h3>
              <p className="text-base font-semibold text-gray-900">{order.retailer.name}</p>
              <p className="text-sm text-gray-600">{order.retailer.location}</p>
              <div className="flex flex-wrap gap-4 pt-1">
                <a
                  href={`tel:${order.retailer.phone}`}
                  className="text-sm text-green-700 hover:underline"
                >
                  📞 {order.retailer.phone}
                </a>
                <a
                  href={`mailto:${order.retailer.email}`}
                  className="text-sm text-green-700 hover:underline"
                >
                  ✉️ {order.retailer.email}
                </a>
              </div>
            </div>

            {/* Order items table */}
            <div>
              <h3 className="text-sm font-semibold text-gray-700 uppercase tracking-wide mb-3">
                Order Items
              </h3>
              <div className="overflow-x-auto rounded-lg border border-gray-200">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="bg-gray-50 border-b border-gray-200">
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Product Name
                      </th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">Qty</th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">Unit</th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">
                        Price / Unit
                      </th>
                      <th className="px-4 py-3 text-right font-semibold text-gray-700">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {order.items.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 transition">
                        <td className="px-4 py-3 text-gray-900 font-medium">
                          {item.product_name}
                        </td>
                        <td className="px-4 py-3 text-right text-gray-700">{item.quantity}</td>
                        <td className="px-4 py-3 text-gray-600">{item.unit}</td>
                        <td className="px-4 py-3 text-right text-gray-700">
                          {formatCurrency(item.price_per_unit)}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold text-gray-900">
                          {formatCurrency(item.total)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Order summary */}
            <div className="border-t border-gray-200 pt-4 space-y-2 max-w-xs ml-auto">
              <div className="flex justify-between text-sm text-gray-600">
                <span>Subtotal</span>
                <span>{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-gray-900 pt-2 border-t border-gray-200">
                <span>Total Amount</span>
                <span>{formatCurrency(order.total_amount)}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default OrderDetails;
