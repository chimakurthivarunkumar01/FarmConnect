import { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import FarmerDashboard from '../components/dashboard/FarmerDashboard'

/**
 * FarmerDashboard Page
 *
 * Page-level container for the farmer dashboard.  Performs auth checks on mount
 * and renders the FarmerDashboard layout component with the Overview section
 * (placeholder blocks for SalesSummary, SalesChart, and OrderList).
 *
 * Farmer ID is read from localStorage.getItem('user_id') and forwarded to child
 * components inside the layout.  Logout clears all localStorage data and redirects
 * to /login via react-router-dom's useNavigate hook.
 *
 * Implements Requirement 1.1
 */
export default function FarmerDashboardPage() {
  const navigate = useNavigate()

  // Guard: redirect unauthenticated users or non-farmers to /login
  useEffect(() => {
    const token = localStorage.getItem('token')
    const userRaw = localStorage.getItem('user')

    if (!token || !userRaw) {
      navigate('/login')
      return
    }

    try {
      const userData = JSON.parse(userRaw)
      if (userData.user_type && userData.user_type !== 'farmer') {
        navigate('/')
      }
    } catch {
      navigate('/login')
    }
  }, [navigate])

  // Render the layout component; it handles its own Overview content when no
  // children are provided, reads user_id from localStorage internally.
  return <FarmerDashboard currentPage="Overview" />
}
