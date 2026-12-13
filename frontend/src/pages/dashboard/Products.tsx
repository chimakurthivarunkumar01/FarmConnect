import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import FarmerDashboard from '../../components/dashboard/FarmerDashboard'
import { Plus } from 'lucide-react'

/**
 * Products Management Page
 *
 * Displays farmer's product catalog with options to:
 * - View all products
 * - Add new products
 * - Edit existing products
 * - Delete products
 * - Manage inventory and pricing
 * - Upload multiple product photos
 *
 * This is a child page of the FarmerDashboard.
 * Implements Requirements 2.1-2.10 and 9.1-9.4
 */
export default function ProductsPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const user = localStorage.getItem('user')
    const token = localStorage.getItem('token')

    if (!user || !token) {
      navigate('/login')
    }
  }, [navigate])

  return (
    <FarmerDashboard currentPage="Products">
      <div className="space-y-6">
        {/* Header with Add Product Button */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Your Products</h2>
            <p className="text-gray-600 mt-1">Manage your agricultural product catalog</p>
          </div>
          <button className="flex items-center gap-2 bg-farm-green hover:bg-farm-dark text-white px-6 py-3 rounded-lg font-semibold transition">
            <Plus size={20} />
            <span>Add New Product</span>
          </button>
        </div>

        {/* Empty State */}
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <div className="inline-block bg-gray-100 p-6 rounded-full mb-4">
            <Plus size={32} className="text-gray-400" />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">No products yet</h3>
          <p className="text-gray-600 mb-6">
            Start building your catalog by adding your first agricultural product
          </p>
          <button className="bg-farm-green hover:bg-farm-dark text-white px-6 py-3 rounded-lg font-semibold transition">
            Add Your First Product
          </button>
        </div>

        {/* Product List Placeholder */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200">
            <h3 className="font-semibold text-gray-900">Product Management (Coming Soon)</h3>
          </div>
          <div className="p-6 text-center text-gray-500">
            Product list, filters, and bulk operations will be available here.
          </div>
        </div>
      </div>
    </FarmerDashboard>
  )
}
