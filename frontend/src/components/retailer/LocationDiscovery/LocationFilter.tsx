import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MapPin, Search, X } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

interface LocationWithCount {
  location: string
  count: number
}

interface LocationFilterProps {
  selectedLocations: string[]
  onLocationChange: (locations: string[]) => void
}

// ── API Response Types ─────────────────────────────────────────────────────────

interface ApiProductImage {
  id: number
  product_id: number
  file_path: string
  file_name: string
  display_order: number
  is_primary: boolean
  thumbnail_path: string
  uploaded_at: string
}

interface ApiProduct {
  id: number
  seller_id: number
  stock_quantity: number
  is_verified: boolean
  verification_status: string
  images: ApiProductImage[]
  created_at: string
  updated_at: string
  name?: string
  description?: string
  price_per_unit?: number
  unit?: string
  origin_location?: string | null
  available_quantity?: number
  average_rating?: number | null
  total_reviews?: number
  category?: string | { name: string } | null
  seller_name?: string
  seller_rating?: number
  seller_photo_url?: string
}

interface ApiResponse {
  items?: ApiProduct[]
  data?: ApiProduct[]
  results?: ApiProduct[]
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Fetch unique villages from the API and count products per location
 */
async function fetchLocationsWithCounts(): Promise<LocationWithCount[]> {
  try {
    const response = await fetch('http://localhost:8000/api/products/?limit=200')
    if (!response.ok) {
      throw new Error(`API error: ${response.status}`)
    }

    const data: ApiResponse = await response.json()
    
    // Extract products from various possible response formats
    const products: ApiProduct[] = data.items || data.data || data.results || []

    // Build a map of location -> count
    const locationMap = new Map<string, number>()

    products.forEach((product) => {
      const location = product.origin_location?.trim()
      if (location && location !== '') {
        locationMap.set(location, (locationMap.get(location) || 0) + 1)
      }
    })

    // Convert to sorted array (alphabetical)
    return Array.from(locationMap.entries())
      .map(([location, count]) => ({ location, count }))
      .sort((a, b) => a.location.localeCompare(b.location))
  } catch (error) {
    console.error('Failed to fetch locations:', error)
    throw error
  }
}

// ── Loading skeleton ───────────────────────────────────────────────────────────

function LocationSkeleton() {
  return (
    <div className="space-y-2">
      {[...Array(4)].map((_, i) => (
        <div key={i} className="h-8 bg-gray-200 rounded animate-pulse" />
      ))}
    </div>
  )
}

// ── Main component ────────────────────────────────────────────────────────────

/**
 * LocationFilter
 *
 * A compact, sidebar-friendly filter component that:
 * - Fetches unique villages from the product API
 * - Shows a searchable list of locations with product counts
 * - Supports multi-select via checkboxes
 * - Emits onLocationChange callback when selections change
 * - Displays a "Clear all" link when selections are active
 */
export default function LocationFilter({
  selectedLocations,
  onLocationChange,
}: LocationFilterProps) {
  // ── State ──────────────────────────────────────────────────────────────

  const [searchTerm, setSearchTerm] = useState('')

  // ── Query: fetch locations with product counts ─────────────────────────

  const {
    data: allLocations = [],
    isLoading,
    error,
  } = useQuery({
    queryKey: ['locations'],
    queryFn: fetchLocationsWithCounts,
    staleTime: 5 * 60 * 1000, // 5 minutes
    retry: 2,
  })

  // ── Computed: filter locations by search term ──────────────────────────

  const filteredLocations = allLocations.filter((loc) =>
    loc.location.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  // ── Handlers ───────────────────────────────────────────────────────────

  function handleToggleLocation(location: string) {
    if (selectedLocations.includes(location)) {
      // Remove
      onLocationChange(selectedLocations.filter((l) => l !== location))
    } else {
      // Add
      onLocationChange([...selectedLocations, location])
    }
  }

  function handleClearAll() {
    onLocationChange([])
    setSearchTerm('')
  }

  // ── Render ─────────────────────────────────────────────────────────────

  return (
    <aside
      className="w-full space-y-4 bg-white rounded-lg border border-gray-200 p-4"
      aria-label="Location filter"
    >
      {/* ── Header ────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-gray-800 font-semibold text-sm">
          <MapPin size={16} className="text-green-600" aria-hidden="true" />
          Locations
        </div>

        {selectedLocations.length > 0 && (
          <button
            type="button"
            onClick={handleClearAll}
            className="text-xs text-green-600 hover:text-green-700 font-medium transition-colors"
            aria-label="Clear all locations"
          >
            Clear all
          </button>
        )}
      </div>

      {/* ── Search input ──────────────────────────────────────────────── */}
      <div className="relative">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search villages…"
          className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
          aria-label="Search locations"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
            aria-label="Clear search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {/* ── Loading skeleton ──────────────────────────────────────────── */}
      {isLoading && <LocationSkeleton />}

      {/* ── Error state ───────────────────────────────────────────────── */}
      {error && !isLoading && (
        <div className="p-3 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-xs text-red-700 font-medium">
            Failed to load locations. Please try again.
          </p>
        </div>
      )}

      {/* ── Empty state ───────────────────────────────────────────────── */}
      {!isLoading && !error && allLocations.length === 0 && (
        <div className="p-3 bg-gray-50 rounded-lg">
          <p className="text-xs text-gray-600 text-center">No locations available</p>
        </div>
      )}

      {/* ── Filtered locations list ───────────────────────────────────── */}
      {!isLoading && !error && filteredLocations.length > 0 && (
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {filteredLocations.map((loc) => {
            const isSelected = selectedLocations.includes(loc.location)
            return (
              <label
                key={loc.location}
                className="flex items-center gap-3 p-2 hover:bg-gray-50 rounded cursor-pointer transition-colors group"
              >
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => handleToggleLocation(loc.location)}
                  className="h-4 w-4 text-green-600 border-gray-300 rounded focus:ring-green-400 cursor-pointer accent-green-600"
                  aria-label={`Select ${loc.location}`}
                />
                <div className="flex-1 min-w-0">
                  <span className="text-sm text-gray-700 group-hover:text-gray-900 truncate block">
                    {loc.location}
                  </span>
                </div>
                <span className="text-xs text-gray-500 font-medium flex-shrink-0 group-hover:text-gray-600">
                  {loc.count}
                </span>
              </label>
            )
          })}
        </div>
      )}

      {/* ── No results for search ─────────────────────────────────────── */}
      {!isLoading &&
        !error &&
        allLocations.length > 0 &&
        filteredLocations.length === 0 && (
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-xs text-gray-600 text-center">
              No villages match "{searchTerm}"
            </p>
          </div>
        )}

      {/* ── Selection summary ─────────────────────────────────────────── */}
      {selectedLocations.length > 0 && (
        <div className="pt-2 border-t border-gray-200">
          <p className="text-xs text-gray-600 font-medium">
            {selectedLocations.length} location{selectedLocations.length === 1 ? '' : 's'} selected
          </p>
        </div>
      )}
    </aside>
  )
}
