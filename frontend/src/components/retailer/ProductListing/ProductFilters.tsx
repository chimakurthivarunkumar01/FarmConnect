import { useEffect, useRef, useState } from 'react'
import { Search, SlidersHorizontal, X } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface FilterState {
  location: string
  sortBy: 'relevance' | 'price_asc' | 'price_desc' | 'newest' | 'rating'
  category: string
  search: string
}

interface ProductFiltersProps {
  filters: FilterState
  onFiltersChange: (filters: FilterState) => void
  resultCount: number
  availableLocations?: string[]
}

// ── Constants ──────────────────────────────────────────────────────────────────

const SESSION_KEY = 'productFilters'

const DEFAULT_FILTERS: FilterState = {
  location: '',
  sortBy: 'relevance',
  category: '',
  search: '',
}

const CATEGORIES = ['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Spices', 'Other']

const SORT_OPTIONS: { value: FilterState['sortBy']; label: string }[] = [
  { value: 'relevance', label: 'Relevance' },
  { value: 'price_asc', label: 'Price: Low to High' },
  { value: 'price_desc', label: 'Price: High to Low' },
  { value: 'newest', label: 'Newest' },
  { value: 'rating', label: 'Farmer Rating' },
]

// ── Helpers ────────────────────────────────────────────────────────────────────

function readSession(): Partial<FilterState> {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY)
    return raw ? (JSON.parse(raw) as Partial<FilterState>) : {}
  } catch {
    return {}
  }
}

function writeSession(filters: FilterState): void {
  try {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(filters))
  } catch {
    // sessionStorage unavailable — silently skip
  }
}

function isDefaultFilters(filters: FilterState): boolean {
  return (
    filters.search === DEFAULT_FILTERS.search &&
    filters.category === DEFAULT_FILTERS.category &&
    filters.location === DEFAULT_FILTERS.location &&
    filters.sortBy === DEFAULT_FILTERS.sortBy
  )
}

// ── Hook: initialise filters from sessionStorage on mount ─────────────────────

/**
 * Merges any persisted filter values from sessionStorage into the
 * parent-provided filters on first render, then keeps sessionStorage
 * in sync whenever filters change.
 */
function usePersistedFilters(
  filters: FilterState,
  onFiltersChange: (f: FilterState) => void,
) {
  const restored = useRef(false)

  // Restore once on mount
  useEffect(() => {
    if (restored.current) return
    restored.current = true

    const saved = readSession()
    if (Object.keys(saved).length === 0) return

    const merged: FilterState = { ...DEFAULT_FILTERS, ...saved }
    // Only notify if the restored state differs from what the parent sent
    if (JSON.stringify(merged) !== JSON.stringify(filters)) {
      onFiltersChange(merged)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Persist on every change
  useEffect(() => {
    writeSession(filters)
  }, [filters])
}

// ── Hook: debounced search ─────────────────────────────────────────────────────

function useDebouncedSearch(
  filters: FilterState,
  onFiltersChange: (f: FilterState) => void,
  delayMs = 300,
) {
  // Local input value shown while the user is typing
  const [localSearch, setLocalSearch] = useState(filters.search)
  // Keep local in sync when parent resets filters externally
  const prevSearch = useRef(filters.search)

  useEffect(() => {
    if (filters.search !== prevSearch.current) {
      prevSearch.current = filters.search
      setLocalSearch(filters.search)
    }
  }, [filters.search])

  // Debounce: fire onFiltersChange after the user stops typing
  useEffect(() => {
    if (localSearch === filters.search) return
    const id = setTimeout(() => {
      onFiltersChange({ ...filters, search: localSearch })
    }, delayMs)
    return () => clearTimeout(id)
    // We deliberately omit `filters` to avoid restarting the timer on every
    // unrelated filter change — only localSearch triggers the debounce.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localSearch, delayMs])

  return { localSearch, setLocalSearch }
}

// ── Main component ─────────────────────────────────────────────────────────────

/**
 * ProductFilters
 *
 * Renders filter controls for the retailer product listing:
 * search (debounced 300 ms), location dropdown, category dropdown,
 * and sort order. Shows a result count and a "Clear filters" button
 * when any filter differs from its default.
 *
 * Filter selections are persisted to sessionStorage and restored on mount.
 */
export default function ProductFilters({
  filters,
  onFiltersChange,
  resultCount,
  availableLocations = [],
}: ProductFiltersProps) {
  // Persist to / restore from sessionStorage
  usePersistedFilters(filters, onFiltersChange)

  // Debounced search input
  const { localSearch, setLocalSearch } = useDebouncedSearch(filters, onFiltersChange)

  function update<K extends keyof FilterState>(key: K, value: FilterState[K]) {
    onFiltersChange({ ...filters, [key]: value })
  }

  function clearFilters() {
    setLocalSearch('')
    onFiltersChange({ ...DEFAULT_FILTERS })
  }

  const hasActiveFilters = !isDefaultFilters({ ...filters, search: localSearch })

  return (
    <aside className="w-full space-y-5" aria-label="Product filters">

      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-gray-800 font-semibold text-sm">
          <SlidersHorizontal size={16} aria-hidden="true" />
          Filters
        </div>

        {hasActiveFilters && (
          <button
            type="button"
            onClick={clearFilters}
            className="flex items-center gap-1 text-xs text-green-600 hover:text-green-700 font-medium transition-colors"
            aria-label="Clear all filters"
          >
            <X size={12} aria-hidden="true" />
            Clear filters
          </button>
        )}
      </div>

      {/* ── Result count ────────────────────────────────────────────────── */}
      <p className="text-xs text-gray-500" aria-live="polite">
        {resultCount === 0
          ? 'No products found'
          : `${resultCount} product${resultCount === 1 ? '' : 's'} found`}
      </p>

      {/* ── Search ──────────────────────────────────────────────────────── */}
      <div>
        <label
          htmlFor="filter-search"
          className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5"
        >
          Search
        </label>
        <div className="relative">
          <Search
            size={15}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="filter-search"
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Search products…"
            className="w-full pl-9 pr-8 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
          />
          {localSearch && (
            <button
              type="button"
              onClick={() => {
                setLocalSearch('')
                onFiltersChange({ ...filters, search: '' })
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
              aria-label="Clear search"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      {/* ── Location ────────────────────────────────────────────────────── */}
      <div>
        <label
          htmlFor="filter-location"
          className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5"
        >
          Location
        </label>
        <select
          id="filter-location"
          value={filters.location}
          onChange={(e) => update('location', e.target.value)}
          className="w-full py-2 px-3 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent cursor-pointer"
        >
          <option value="">All Locations</option>
          {availableLocations.map((loc) => (
            <option key={loc} value={loc}>
              {loc}
            </option>
          ))}
        </select>
      </div>

      {/* ── Category ────────────────────────────────────────────────────── */}
      <div>
        <label
          htmlFor="filter-category"
          className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5"
        >
          Category
        </label>
        <select
          id="filter-category"
          value={filters.category}
          onChange={(e) => update('category', e.target.value)}
          className="w-full py-2 px-3 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent cursor-pointer"
        >
          <option value="">All Categories</option>
          {CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>

      {/* ── Sort ────────────────────────────────────────────────────────── */}
      <div>
        <label
          htmlFor="filter-sort"
          className="block text-xs font-semibold text-gray-600 uppercase tracking-wide mb-1.5"
        >
          Sort by
        </label>
        <select
          id="filter-sort"
          value={filters.sortBy}
          onChange={(e) => update('sortBy', e.target.value as FilterState['sortBy'])}
          className="w-full py-2 px-3 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent cursor-pointer"
        >
          {SORT_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

    </aside>
  )
}
