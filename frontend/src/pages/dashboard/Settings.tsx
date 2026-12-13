import { useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import FarmerDashboard from '../../components/dashboard/FarmerDashboard'
import { Settings as SettingsIcon, Bell, Lock, Shield } from 'lucide-react'

/**
 * Settings Page
 *
 * Displays farmer account settings with options to:
 * - Notification preferences
 * - Privacy settings
 * - Security settings
 * - Account preferences
 * - Connected apps (future)
 * - Billing settings (future)
 *
 * This is a child page of the FarmerDashboard.
 * Foundation for Requirement 1.1 (Settings section)
 */
export default function SettingsPage() {
  const navigate = useNavigate()

  useEffect(() => {
    const user = localStorage.getItem('user')
    const token = localStorage.getItem('token')

    if (!user || !token) {
      navigate('/login')
    }
  }, [navigate])

  return (
    <FarmerDashboard currentPage="Settings">
      <div className="space-y-6">
        {/* Page Header */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Settings</h2>
          <p className="text-gray-600 mt-1">Manage your account preferences and settings</p>
        </div>

        {/* Settings Sections */}
        <div className="space-y-6">
          {/* Notification Settings */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-3 mb-4">
              <Bell size={24} className="text-farm-green" />
              <h3 className="text-lg font-semibold text-gray-900">Notifications</h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Order Notifications</p>
                  <p className="text-sm text-gray-600">Get notified when retailers place orders</p>
                </div>
                <input type="checkbox" className="w-5 h-5" defaultChecked disabled />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Low Stock Alerts</p>
                    <p className="text-sm text-gray-600">Alerts when inventory falls below threshold</p>
                  </div>
                  <input type="checkbox" className="w-5 h-5" defaultChecked disabled />
                </div>
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Review Notifications</p>
                    <p className="text-sm text-gray-600">Get notified when retailers leave reviews</p>
                  </div>
                  <input type="checkbox" className="w-5 h-5" defaultChecked disabled />
                </div>
              </div>
            </div>
          </div>

          {/* Privacy Settings */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-3 mb-4">
              <Shield size={24} className="text-farm-green" />
              <h3 className="text-lg font-semibold text-gray-900">Privacy</h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-gray-900">Public Profile</p>
                  <p className="text-sm text-gray-600">Allow retailers to view your profile</p>
                </div>
                <input type="checkbox" className="w-5 h-5" defaultChecked disabled />
              </div>

              <div className="border-t border-gray-200 pt-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-gray-900">Show Contact Information</p>
                    <p className="text-sm text-gray-600">Display phone number to retailers</p>
                  </div>
                  <input type="checkbox" className="w-5 h-5" disabled />
                </div>
              </div>
            </div>
          </div>

          {/* Security Settings */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-3 mb-4">
              <Lock size={24} className="text-farm-green" />
              <h3 className="text-lg font-semibold text-gray-900">Security</h3>
            </div>

            <div className="space-y-4">
              <button className="w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-left">
                <p className="font-medium text-gray-900">Change Password</p>
                <p className="text-sm text-gray-600">Update your account password</p>
              </button>

              <button className="w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-left">
                <p className="font-medium text-gray-900">Two-Factor Authentication</p>
                <p className="text-sm text-gray-600">Add extra security to your account</p>
              </button>

              <button className="w-full px-4 py-3 border border-gray-300 rounded-lg hover:bg-gray-50 transition text-left">
                <p className="font-medium text-gray-900">Connected Devices</p>
                <p className="text-sm text-gray-600">View and manage active sessions</p>
              </button>
            </div>
          </div>

          {/* Account Preferences */}
          <div className="bg-white rounded-lg shadow p-6">
            <div className="flex items-center gap-3 mb-4">
              <SettingsIcon size={24} className="text-farm-green" />
              <h3 className="text-lg font-semibold text-gray-900">Preferences</h3>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Language
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed" disabled>
                  <option>English</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Currency
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed" disabled>
                  <option>Indian Rupee (₹)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Timezone
                </label>
                <select className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed" disabled>
                  <option>Asia/Kolkata (IST)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Danger Zone */}
          <div className="bg-red-50 border border-red-200 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-red-900 mb-4">Danger Zone</h3>
            <button className="w-full px-6 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed" disabled>
              Delete Account
            </button>
            <p className="text-sm text-red-800 mt-2">
              Permanently delete your account and all associated data. This action cannot be undone.
            </p>
          </div>
        </div>
      </div>
    </FarmerDashboard>
  )
}
