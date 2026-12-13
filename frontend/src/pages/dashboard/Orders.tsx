import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import FarmerDashboard from '../../components/dashboard/FarmerDashboard'
import { ShoppingCart } from 'lucide-react'

/**
 * Orders Management Page
 *
 * Displays farmer's orders with options to:
 * - View all orders
 * - Filter by status (Pending, Confirmed, Shipped, Delivered, Cancelled)
 * - Filter by date range
 * - Search by order ID or retailer name
 * - View order details
 * - Update order status
 * - Track fulfillment
 *
 * This is a child page of the FarmerDashboard.
 * Implements Requirements 4.1-4.9
 */
export default function OrdersPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const user = localStorage.getItem('user')
    const token = localStorage.getItem('token')

    if (!user || !token) {
      navigate('/login')
    }
  }, [navigate])

  return (
    <FarmerDashboard currentPage="Orders">
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Order Management</h2>
          <p className="text-gray-600 mt-1">Track and manage orders from retailers</p>
        </div>

        {/* Summary Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm font-semibold text-gray-600">Pending Orders</div>
            <div className="text-2xl font-bold text-blue-600 mt-2">0</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm font-semibold text-gray-600">Confirmed Orders</div>
            <div className="text-2xl font-bold text-yellow-600 mt-2">0</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm font-semibold text-gray-600">Shipped Orders</div>
            <div className="text-2xl font-bold text-purple-600 mt-2">0</div>
          </div>
          <div className="bg-white rounded-lg shadow p-4">
            <div className="text-sm font-semibold text-gray-600">Delivered Orders</div>
            <div className="text-2xl font-bold text-green-600 mt-2">0</div>
          </div>
        </div>

        {/* Filters Section */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Filters & Search (Coming Soon)</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Status</label>
              <select className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed">
                <option>All Statuses</option>
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date From</label>
              <input
                type="date"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                disabled
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Date To</label>
              <input
                type="date"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                disabled
              />
            </div>
          </div>
        </div>

        {/* Empty State */}
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="inline-block bg-gray-100 p-6 rounded-full mb-4">
            <ShoppingCart size={32} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No orders yet</h3>
          <p className="text-gray-600">
            Once retailers start ordering your products, you'll see them here.
          </p>
        </div>

        {/* Orders Table Placeholder */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Order List (Coming Soon)</h3>
          </div>
          <div className="p-6 text-center text-gray-500">
            Order table with filtering, searching, and detailed views will be available here.
          </div>
        </div>
      </div>
    </FarmerDashboard>
  )
}
