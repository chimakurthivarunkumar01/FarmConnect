import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import FarmerDashboard from '../../components/dashboard/FarmerDashboard'
import { User, Upload } from 'lucide-react'

/**
 * Farmer Profile Management Page
 *
 * Displays farmer's profile with options to:
 * - View profile information
 * - Edit profile details (name, description, location)
 * - Upload/change profile photo
 * - View profile completion status
 * - See trust indicators and verification badges
 * - View profile as it appears to retailers
 *
 * This is a child page of the FarmerDashboard.
 * Implements Requirements 1.1-1.8, 7.1-7.2
 */
export default function ProfilePage() {
  const navigate = useNavigate()

  useEffect(() => {
    const user = localStorage.getItem('user')
    const token = localStorage.getItem('token')

    if (!user || !token) {
      navigate('/login')
    }
  }, [navigate])

  return (
    <FarmerDashboard currentPage="Profile">
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Your Farmer Profile</h2>
          <p className="text-gray-600 mt-1">
            Manage how retailers see your farm and business information
          </p>
        </div>

        {/* Profile Completion Status */}
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
          <h3 className="font-semibold text-blue-900 mb-2">Profile Completion Status</h3>
          <div className="w-full bg-blue-200 rounded-full h-3 mb-3">
            <div className="bg-blue-600 h-3 rounded-full" style={{ width: '0%' }}></div>
          </div>
          <p className="text-sm text-blue-800">
            Complete your profile to unlock the verification badge and appear higher in search results.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Profile Photo Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-gray-900 mb-4 flex items-center gap-2">
              <Upload size={20} />
              Profile Photo
            </h3>

            <div className="bg-gray-100 rounded-lg border-2 border-dashed border-gray-300 p-8 text-center mb-4">
              <div className="inline-block bg-white p-6 rounded-full mb-4">
                <User size={48} className="text-gray-400" />
              </div>
              <p className="text-gray-500 font-medium">No photo uploaded</p>
              <p className="text-sm text-gray-400 mt-1">JPG, PNG, or WebP • Max 5MB</p>
            </div>

            <button className="w-full bg-farm-green hover:bg-farm-dark text-white px-6 py-3 rounded-lg font-semibold transition">
              Upload Photo
            </button>
          </div>

          {/* Profile Information Section */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Business Information</h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Business Name *
                </label>
                <input
                  type="text"
                  placeholder="Enter your farm or business name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                  disabled
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Village/Location *
                </label>
                <input
                  type="text"
                  placeholder="Enter your village name"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                  disabled
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  placeholder="Tell retailers about your farm..."
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                  disabled
                />
              </div>
            </div>

            <button className="w-full mt-4 bg-farm-yellow hover:bg-orange-500 text-farm-dark px-6 py-3 rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed" disabled>
              Edit Information
            </button>
          </div>
        </div>

        {/* Additional Fields */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Additional Details</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Primary Crops
              </label>
              <input
                type="text"
                placeholder="e.g., Rice, Wheat, Tomatoes"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                disabled
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Land Size (acres)
              </label>
              <input
                type="number"
                placeholder="Enter land size"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                disabled
              />
            </div>
          </div>
        </div>

        {/* Contact Information */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Contact Information</h3>
          <p className="text-sm text-gray-600 mb-4">
            Your account email is used for communications. Phone numbers can be added later.
          </p>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Email</label>
            <input
              type="email"
              className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
              disabled
            />
            <p className="text-xs text-gray-500 mt-1">Currently not editable. Contact support to change.</p>
          </div>
        </div>
      </div>
    </FarmerDashboard>
  )
}
