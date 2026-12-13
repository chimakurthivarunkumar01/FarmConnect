import { useQuery } from '@tanstack/react-query'
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import axios from 'axios'

// ─── Types ───────────────────────────────────────────────────────────────────

interface MonthlySale {
  month: string
  revenue: number
  orders: number
}

interface SalesSummaryResponse {
  monthly_sales: MonthlySale[]
  [key: string]: unknown
}

interface ChartDataPoint {
  month: string      // abbreviated month label shown on X-axis (e.g. "Jan")
  fullMonth: string  // full month name used in the tooltip (e.g. "January")
  revenue: number
}

interface SalesChartProps {
  farmerId: string
}

// ─── Helpers ─────────────────────────────────────────────────────────────────

/** Abbreviated month names indexed by full month name. */
const MONTH_ABBR: Record<string, string> = {
  January: 'Jan',
  February: 'Feb',
  March: 'Mar',
  April: 'Apr',
  May: 'May',
  June: 'Jun',
  July: 'Jul',
  August: 'Aug',
  September: 'Sep',
  October: 'Oct',
  November: 'Nov',
  December: 'Dec',
}

/**
 * Format a rupee value with K suffix for Y-axis ticks.
 * Values below 1 000 are shown as "₹N"; values ≥ 1 000 are shown as "₹NKK".
 */
function formatYAxis(value: number): string {
  if (value >= 1000) {
    return `₹${(value / 1000).toFixed(0)}K`
  }
  return `₹${value}`
}

/**
 * Transform the raw monthly_sales array into the shape the chart expects,
 * replacing full month names with their abbreviations.
 */
function toChartData(monthlySales: MonthlySale[]): ChartDataPoint[] {
  return monthlySales.map((item) => ({
    month: MONTH_ABBR[item.month] ?? item.month.slice(0, 3),
    fullMonth: item.month,
    revenue: item.revenue,
  }))
}

// ─── Custom Tooltip ───────────────────────────────────────────────────────────

interface TooltipPayloadEntry {
  value: number
}

interface CustomTooltipProps {
  active?: boolean
  payload?: TooltipPayloadEntry[]
  label?: string
  // The chart passes the full dataset via the `formatter` context, but we
  // need the full month name from the data point itself.  Recharts exposes
  // the raw data entry via payload[0].payload.
  // We capture it via a closure from the component that owns the data.
  chartData: ChartDataPoint[]
}

function CustomTooltip({ active, payload, label, chartData }: CustomTooltipProps) {
  if (!active || !payload || payload.length === 0) return null

  const revenue = payload[0].value
  // Look up the full month name from the chart data using the abbreviated label
  const dataPoint = chartData.find((d) => d.month === label)
  const displayMonth = dataPoint?.fullMonth ?? label ?? ''

  const formatted =
    revenue >= 1000
      ? `₹${(revenue / 1000).toFixed(1)}K`
      : `₹${revenue.toLocaleString('en-IN')}`

  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md px-4 py-3 text-sm">
      <p className="font-semibold text-gray-700 mb-1">{displayMonth}</p>
      <p className="text-green-700 font-bold">{formatted}</p>
    </div>
  )
}

// ─── Loading Skeleton ─────────────────────────────────────────────────────────

function ChartSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow p-6 animate-pulse">
      {/* Title skeleton */}
      <div className="h-5 bg-gray-200 rounded w-48 mb-6" />
      {/* Chart area skeleton */}
      <div className="h-64 bg-gray-100 rounded-lg flex flex-col justify-end px-4 pb-4 gap-2">
        {/* Fake bars to hint at a chart */}
        <div className="flex items-end justify-around h-full gap-1">
          {Array.from({ length: 12 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 bg-gray-200 rounded-t"
              style={{ height: `${30 + Math.random() * 50}%` }}
            />
          ))}
        </div>
      </div>
      {/* X-axis label row skeleton */}
      <div className="flex justify-around mt-3">
        {Array.from({ length: 12 }).map((_, i) => (
          <div key={i} className="h-3 bg-gray-200 rounded w-6" />
        ))}
      </div>
    </div>
  )
}

// ─── Error State ──────────────────────────────────────────────────────────────

function ChartError({ message }: { message: string }) {
  return (
    <div className="bg-white rounded-xl shadow p-6">
      <h2 className="text-base font-semibold text-gray-800 mb-4">
        Sales Trend (Last 12 Months)
      </h2>
      <div className="h-64 flex flex-col items-center justify-center gap-2 bg-red-50 rounded-lg border border-red-200">
        <p className="text-sm font-medium text-red-600">Unable to load chart data</p>
        <p className="text-xs text-red-400">{message}</p>
      </div>
    </div>
  )
}

// ─── Main Component ───────────────────────────────────────────────────────────

/**
 * SalesChart
 *
 * Renders a 12-month sales trend line chart for the farmer dashboard.
 *
 * - Fetches data from `GET /api/orders/farmer/{farmerId}/summary`
 * - Extracts the `monthly_sales` array from the response
 * - Displays an animate-pulse skeleton while loading
 * - Displays an error state on fetch failure
 * - Uses Recharts `LineChart` inside a `ResponsiveContainer`
 * - X-axis shows month abbreviations (Jan … Dec)
 * - Y-axis shows revenue formatted as ₹NK (e.g. ₹12K)
 * - Custom tooltip shows full month name + formatted rupee amount
 *
 * Implements Requirements 4.8, 4.9: 12-month sales trend visualization
 */
export default function SalesChart({ farmerId }: SalesChartProps) {
  const { data, isLoading, error } = useQuery<SalesSummaryResponse>({
    queryKey: ['sales-summary', farmerId],
    queryFn: async () => {
      const response = await axios.get(`/api/orders/farmer/${farmerId}/summary`)
      return response.data
    },
    staleTime: 5 * 60 * 1000,   // 5 minutes
    gcTime: 10 * 60 * 1000,     // 10 minutes
    refetchOnWindowFocus: false,
    retry: 1,
    enabled: !!farmerId,
  })

  if (isLoading) {
    return <ChartSkeleton />
  }

  if (error || !data) {
    const message =
      error instanceof Error ? error.message : 'An unexpected error occurred.'
    return <ChartError message={message} />
  }

  const chartData = toChartData(data.monthly_sales ?? [])

  return (
    <div className="bg-white rounded-xl shadow p-6">
      <h2 className="text-base font-semibold text-gray-800 mb-6">
        Sales Trend (Last 12 Months)
      </h2>

      <ResponsiveContainer width="100%" height={260}>
        <LineChart
          data={chartData}
          margin={{ top: 8, right: 16, left: 8, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />

          <XAxis
            dataKey="month"
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={false}
            tickLine={false}
          />

          <YAxis
            tickFormatter={formatYAxis}
            tick={{ fontSize: 12, fill: '#6b7280' }}
            axisLine={false}
            tickLine={false}
            width={56}
          />

          <Tooltip
            content={<CustomTooltip chartData={chartData} />}
            cursor={{ stroke: '#d1fae5', strokeWidth: 2 }}
          />

          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#16a34a"
            strokeWidth={2.5}
            dot={{ r: 4, fill: '#16a34a', strokeWidth: 0 }}
            activeDot={{ r: 6, fill: '#16a34a', stroke: '#fff', strokeWidth: 2 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
