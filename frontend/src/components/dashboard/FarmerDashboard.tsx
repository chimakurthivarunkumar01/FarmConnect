import { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  Leaf,
  Menu,
  X,
  Home,
  Package,
  ShoppingCart,
  Settings,
  User,
  LogOut,
  ChevronRight,
} from 'lucide-react'

interface NavItem {
  label: string
  icon: React.ReactNode
  href: string
  id: string
}

interface FarmerDashboardProps {
  children?: React.ReactNode
  currentPage?: string
}

/**
 * FarmerDashboard Component
 *
 * Main container component for the farmer dashboard feature. Provides a responsive layout with:
 * - Header with branding, page title, and logout button
 * - Left sidebar navigation with responsive mobile menu
 * - Breadcrumb navigation showing the current section
 * - Main content area for sub-pages (Overview, Products, Orders, Profile, Settings)
 *
 * When no children are passed the component renders the Overview section,
 * which contains placeholder blocks for SalesSummary, SalesChart, and OrderList.
 *
 * Implements Requirement 1.1: Farmer dashboard with layout sections
 */
export default function FarmerDashboard({
  children,
  currentPage = 'Overview',
}: FarmerDashboardProps) {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [user, setUser] = useState<any>(null)
  const [farmerId, setFarmerId] = useState<string | null>(null)
  const location = useLocation()
  const navigate = useNavigate()

  // Navigation items for farmer dashboard
  const navItems: NavItem[] = [
    {
      label: 'Overview',
      icon: <Home size={20} />,
      href: '/dashboard',
      id: 'overview',
    },
    {
      label: 'Products',
      icon: <Package size={20} />,
      href: '/dashboard/products',
      id: 'products',
    },
    {
      label: 'Orders',
      icon: <ShoppingCart size={20} />,
      href: '/dashboard/orders',
      id: 'orders',
    },
    {
      label: 'Profile',
      icon: <User size={20} />,
      href: '/dashboard/profile',
      id: 'profile',
    },
    {
      label: 'Settings',
      icon: <Settings size={20} />,
      href: '/dashboard/settings',
      id: 'settings',
    },
  ]

  // Load user data and farmer ID from localStorage
  useEffect(() => {
    const userData = localStorage.getItem('user')
    if (userData) {
      setUser(JSON.parse(userData))
    }
    setFarmerId(localStorage.getItem('user_id'))
  }, [])

  // Close sidebar when navigating
  useEffect(() => {
    setSidebarOpen(false)
  }, [location])

  /** Determine which nav item is currently active */
  const getActiveNavItem = (): string => {
    // Exact match first, then prefix match — iterate in reverse to prefer longer paths
    const reversed = [...navItems].reverse()
    for (const item of reversed) {
      if (location.pathname === item.href) return item.id
    }
    for (const item of reversed) {
      if (location.pathname.startsWith(item.href) && item.href !== '/dashboard') {
        return item.id
      }
    }
    return 'overview'
  }

  /** Generate breadcrumb items based on current path */
  const getBreadcrumbs = (): Array<{ label: string; path: string }> => {
    const activeItem = navItems.find((item) => getActiveNavItem() === item.id)
    return [
      { label: 'Dashboard', path: '/dashboard' },
      { label: activeItem?.label || currentPage, path: location.pathname },
    ]
  }

  /** Clear all stored data and redirect to login */
  const handleLogout = () => {
    localStorage.clear()
    navigate('/login')
  }

  const breadcrumbs = getBreadcrumbs()
  const activeNavId = getActiveNavItem()

  return (
    <div className="flex h-screen bg-gray-100">
      {/* Sidebar */}
      <aside
        className={`${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        } fixed inset-y-0 left-0 z-50 w-64 bg-farm-dark text-white transition-transform duration-300 ease-in-out md:translate-x-0 md:static md:w-64 flex flex-col`}
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between p-6 border-b border-farm-green">
          <div className="flex items-center gap-2">
            <Leaf size={28} className="text-farm-yellow" />
            <span className="text-xl font-bold">FarmConnect</span>
          </div>
          {/* Close button for mobile */}
          <button
            onClick={() => setSidebarOpen(false)}
            className="md:hidden hover:text-farm-yellow transition"
            aria-label="Close sidebar"
          >
            <X size={24} />
          </button>
        </div>

        {/* Navigation Items */}
        <nav className="mt-8 space-y-2 px-4 flex-1">
          {navItems.map((item) => (
            <Link
              key={item.id}
              to={item.href}
              className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                activeNavId === item.id
                  ? 'bg-farm-green text-white font-semibold'
                  : 'text-gray-300 hover:bg-farm-green hover:text-white'
              }`}
            >
              {item.icon}
              <span>{item.label}</span>
            </Link>
          ))}
        </nav>

        {/* Sidebar Footer – User Info */}
        <div className="border-t border-farm-green p-4">
          <div className="mb-4">
            <p className="text-sm text-gray-400">Logged in as</p>
            <p className="text-white font-semibold truncate">
              {user?.name || user?.email || 'Farmer'}
            </p>
            {farmerId && (
              <p className="text-xs text-gray-500 truncate">ID: {farmerId}</p>
            )}
          </div>
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white transition-colors"
          >
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Top Header */}
        <header className="bg-white shadow-sm border-b border-gray-200">
          <div className="flex items-center justify-between px-4 py-4 md:px-6">
            {/* Mobile Menu Button */}
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="md:hidden hover:bg-gray-100 p-2 rounded-lg transition"
              aria-label="Open sidebar"
            >
              <Menu size={24} className="text-gray-700" />
            </button>

            {/* Page Title */}
            <div className="hidden md:flex items-center gap-2">
              <h1 className="text-2xl font-bold text-gray-900">{currentPage}</h1>
            </div>

            {/* Header Actions */}
            <div className="flex items-center gap-4 ml-auto md:ml-0">
              {/* Mobile Title */}
              <div className="md:hidden text-sm font-semibold text-gray-700">
                {currentPage}
              </div>

              {/* Logout button (header, desktop) */}
              <button
                onClick={handleLogout}
                className="hidden md:flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50 transition"
              >
                <LogOut size={16} />
                <span>Logout</span>
              </button>

              {/* User Avatar */}
              <div className="w-8 h-8 rounded-full bg-farm-green text-white flex items-center justify-center font-semibold select-none">
                {user?.name?.[0]?.toUpperCase() || 'F'}
              </div>
            </div>
          </div>

          {/* Breadcrumb Navigation */}
          <div className="flex items-center gap-2 px-4 py-3 md:px-6 bg-gray-50 border-t border-gray-200">
            {breadcrumbs.map((crumb, index) => (
              <div key={index} className="flex items-center gap-2">
                {index > 0 && <ChevronRight size={16} className="text-gray-400" />}
                <Link
                  to={crumb.path}
                  className={`text-sm transition ${
                    index === breadcrumbs.length - 1
                      ? 'text-gray-700 font-medium'
                      : 'text-farm-green hover:text-farm-dark'
                  }`}
                >
                  {crumb.label}
                </Link>
              </div>
            ))}
          </div>
        </header>

        {/* Main Content Area */}
        <main className="flex-1 overflow-auto">
          <div className="p-4 md:p-6">
            {children !== undefined ? (
              children
            ) : (
              <OverviewSection farmerId={farmerId} />
            )}
          </div>
        </main>
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 z-40 md:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  )
}

/**
 * OverviewSection
 *
 * Default content shown when no children are provided (i.e. the /dashboard route).
 * Renders placeholder blocks for SalesSummary, SalesChart, and OrderList — these will
 * be replaced with the real components in subsequent tasks (8.2, 8.3, 8.4).
 */
function OverviewSection({ farmerId }: { farmerId: string | null }) {
  return (
    <div className="space-y-6">
      {/* SalesSummary placeholder */}
      <div
        data-component="SalesSummary"
        className="bg-white rounded-lg shadow p-6 border border-dashed border-gray-300"
      >
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Sales Summary
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-sm">
            Total Orders
          </div>
          <div className="h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-sm">
            Total Revenue
          </div>
          <div className="h-20 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-sm">
            Avg Order Value
          </div>
        </div>
        {farmerId && (
          <p className="text-xs text-gray-400 mt-3">Farmer ID: {farmerId}</p>
        )}
      </div>

      {/* SalesChart placeholder */}
      <div
        data-component="SalesChart"
        className="bg-white rounded-lg shadow p-6 border border-dashed border-gray-300"
      >
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Sales Chart (12-Month Trend)
        </p>
        <div className="h-48 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-sm">
          Chart will render here
        </div>
      </div>

      {/* OrderList placeholder */}
      <div
        data-component="OrderList"
        className="bg-white rounded-lg shadow p-6 border border-dashed border-gray-300"
      >
        <p className="text-sm font-semibold text-gray-500 uppercase tracking-wide mb-4">
          Recent Orders
        </p>
        <div className="h-32 bg-gray-100 rounded-lg flex items-center justify-center text-gray-400 text-sm">
          Order list will render here
        </div>
      </div>
    </div>
  )
}
