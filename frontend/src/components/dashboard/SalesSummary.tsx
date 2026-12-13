import { useQuery } from '@tanstack/react-query'
import { ShoppingBag, IndianRupee, TrendingUp } from 'lucide-react'
import axios from 'axios'
import { formatCurrency } from '../../utils/formatters'

interface SalesSummaryData {
  total_orders: number
  total_revenue: number
  avg_order_value: number
  monthly_sales: unknown[]
  trends: unknown[]
}

interface SalesSummaryProps {
  farmerId: string
}

const API_BASE = 'http://localhost:8000'

/**
 * SalesSummary
 *
 * Displays three metric cards for the farmer dashboard:
 *   - Total Orders
 *   - Total Revenue
 *   - Average Order Value
 *
 * Data is fetched via React Query from GET /api/orders/farmer/{farmerId}/summary.
 * Shows an animate-pulse skeleton while loading and a friendly error message on failure.
 */
export default function SalesSummary({ farmerId }: SalesSummaryProps) {
  const { data, isLoading, isError } = useQuery<SalesSummaryData>({
    queryKey: ['sales-summary', farmerId],
    queryFn: async () => {
      const response = await axios.get(
        `${API_BASE}/api/orders/farmer/${farmerId}/summary`
      )
      return response.data
    },
    retry: 1,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    refetchOnWindowFocus: false,
    enabled: !!farmerId,
  })

  // ── Loading skeleton ────────────────────────────────────────────────────────
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="bg-white rounded-lg shadow p-6 animate-pulse"
          >
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="h-4 bg-gray-200 rounded w-28 mb-3" />
                <div className="h-8 bg-gray-300 rounded w-32 mb-2" />
                <div className="h-3 bg-gray-100 rounded w-40" />
              </div>
              <div className="w-12 h-12 bg-gray-200 rounded-lg flex-shrink-0" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  // ── Error state ─────────────────────────────────────────────────────────────
  if (isError || !data) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-sm text-red-600">
          Unable to load sales summary. Please try again later.
        </p>
      </div>
    )
  }

  // ── Metric card definitions ─────────────────────────────────────────────────
  const metrics = [
    {
      label: 'Total Orders',
      value: String(data.total_orders),
      subtitle: 'Orders received',
      icon: <ShoppingBag size={24} className="text-green-600" />,
      iconBg: 'bg-green-100',
      accent: 'border-green-500',
      valueColor: 'text-green-700',
    },
    {
      label: 'Total Revenue',
      value: formatCurrency(data.total_revenue),
      subtitle: 'Total sales',
      icon: <IndianRupee size={24} className="text-yellow-600" />,
      iconBg: 'bg-yellow-100',
      accent: 'border-yellow-500',
      valueColor: 'text-yellow-700',
    },
    {
      label: 'Average Order Value',
      value: formatCurrency(data.avg_order_value),
      subtitle: 'Per order',
      icon: <TrendingUp size={24} className="text-orange-600" />,
      iconBg: 'bg-orange-100',
      accent: 'border-orange-500',
      valueColor: 'text-orange-600',
    },
  ]

  // ── Success state ────────────────────────────────────────────────────────────
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className={`bg-white rounded-lg shadow p-6 border-l-4 ${metric.accent} hover:shadow-lg transition-shadow`}
        >
          <div className="flex items-start justify-between">
            <div>
              <p className="text-sm font-semibold text-gray-600 mb-2">
                {metric.label}
              </p>
              <p className={`text-3xl font-bold mb-1 ${metric.valueColor}`}>
                {metric.value}
              </p>
              <p className="text-xs text-gray-500">{metric.subtitle}</p>
            </div>
            <div
              className={`w-12 h-12 ${metric.iconBg} rounded-lg flex items-center justify-center flex-shrink-0`}
            >
              {metric.icon}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
