import { useState, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { RefreshCw, PackageSearch, ChevronLeft, ChevronRight } from 'lucide-react'
import ProductCard, { type RetailerProduct } from './ProductCard'
import ProductFilters, { type FilterState } from './ProductFilters'

// ── Constants ──────────────────────────────────────────────────────────────────

const API_URL = 'http://localhost:8000/api/products/?limit=200'
const PAGE_SIZE = 12

const DEFAULT_FILTERS: FilterState = {
  location: '',
  sortBy: 'relevance',
  category: '',
  search: '',
}

// ── Types ──────────────────────────────────────────────────────────────────────

/** Shape returned by GET /api/products/ */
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
  // Additional ORM-level fields serialised in the response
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

// ── Helpers ────────────────────────────────────────────────────────────────────

function resolveCategoryName(raw: ApiProduct['category']): string {
  if (!raw) return ''
  if (typeof raw === 'string') return raw
  return raw.name ?? ''
}

function resolvePrimaryImageUrl(images: ApiProductImage[]): string | undefined {
  const primary = images.find((img) => img.is_primary) ?? images[0]
  if (!primary) return undefined
  const path = primary.thumbnail_path || primary.file_path
  if (!path) return undefined
  if (path.startsWith('http')) return path
  return `http://localhost:8000/${path.replace(/^\//, '')}`
}

/** Map API response to the shape RetailerProduct (ProductCard) expects */
function toRetailerProduct(p: ApiProduct): RetailerProduct {
  const qty = p.available_quantity ?? p.stock_quantity ?? 0
  return {
    id: String(p.id),
    name: p.name ?? '',
    price_per_unit: p.price_per_unit ?? 0,
    unit: p.unit ?? 'unit',
    available_quantity: qty,
    is_in_stock: qty > 0,
    primary_image_url: resolvePrimaryImageUrl(p.images),
    seller_id: String(p.seller_id),
    seller_name: p.seller_name ?? 'Unknown Farmer',
    seller_location: p.origin_location ?? '',
    seller_rating: p.seller_rating ?? (p.average_rating ?? undefined),
    seller_photo_url: p.seller_photo_url,
  }
}

// ── Filter & sort logic ────────────────────────────────────────────────────────

function applyFilters(products: ApiProduct[], filters: FilterState): ApiProduct[] {
  let result = products

  // Search by name (case-insensitive; note: ProductFilters debounces the search
  // field, so the value arriving here is already settled)
  if (filters.search.trim()) {
    const q = filters.search.trim().toLowerCase()
    result = result.filter((p) => (p.name ?? '').toLowerCase().includes(q))
  }

  // Filter by category
  if (filters.category) {
    result = result.filter(
      (p) =>
        resolveCategoryName(p.category).toLowerCase() === filters.category.toLowerCase(),
    )
  }

  // Filter by location (origin_location contains the filter string)
  if (filters.location) {
    result = result.filter((p) =>
      (p.origin_location ?? '').toLowerCase().includes(filters.location.toLowerCase()),
    )
  }

  // Sort
  switch (filters.sortBy) {
    case 'price_asc':
      result = [...result].sort(
        (a, b) => (a.price_per_unit ?? 0) - (b.price_per_unit ?? 0),
      )
      break
    case 'price_desc':
      result = [...result].sort(
        (a, b) => (b.price_per_unit ?? 0) - (a.price_per_unit ?? 0),
      )
      break
    case 'newest':
      result = [...result].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      )
      break
    case 'rating':
      result = [...result].sort(
        (a, b) => (b.average_rating ?? 0) - (a.average_rating ?? 0),
      )
      break
    case 'relevance':
    default:
      // Keep API order unchanged
      break
  }

  return result
}

// ── Skeleton card ──────────────────────────────────────────────────────────────

function SkeletonCard() {
  return (
    <div
      className="bg-white rounded-xl border border-gray-100 overflow-hidden animate-pulse"
      aria-hidden="true"
    >
      <div className="h-48 bg-gray-200" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-5/6" />
        <div className="h-5 bg-gray-200 rounded w-1/3 mt-2" />
        <div className="h-9 bg-gray-200 rounded w-full mt-2" />
      </div>
    </div>
  )
}

// ── Pagination controls ────────────────────────────────────────────────────────

interface PaginationProps {
  page: number
  totalPages: number
  onPageChange: (page: number) => void
}

function Pagination({ page, totalPages, onPageChange }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <div className="flex items-center justify-center gap-3 mt-8">
      <button
        type="button"
        onClick={() => onPageChange(page - 1)}
        disabled={page === 1}
        className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium border border-gray-200
          enabled:hover:bg-gray-50 enabled:text-gray-700
          disabled:text-gray-300 disabled:cursor-not-allowed disabled:border-gray-100"
        aria-label="Previous page"
      >
        <ChevronLeft size={16} aria-hidden="true" />
        Prev
      </button>

      <span className="text-sm text-gray-600 font-medium" aria-live="polite">
        Page {page} of {totalPages}
      </span>

      <button
        type="button"
        onClick={() => onPageChange(page + 1)}
        disabled={page === totalPages}
        className="flex items-center gap-1 px-3 py-2 rounded-lg text-sm font-medium border border-gray-200
          enabled:hover:bg-gray-50 enabled:text-gray-700
          disabled:text-gray-300 disabled:cursor-not-allowed disabled:border-gray-100"
        aria-label="Next page"
      >
        Next
        <ChevronRight size={16} aria-hidden="true" />
      </button>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

/**
 * EnhancedProductList
 *
 * Retailer-facing product browsing page. Fetches all products from the API,
 * applies client-side filters (search / category / location / sort), paginates
 * at 12 items per page, and renders each product using ProductCard.
 *
 * Layout:
 *  - Mobile / tablet: filters stack above the product grid.
 *  - Desktop (lg+): sticky left sidebar with ProductFilters, product grid on the right.
 *
 * Responsive grid: 1 col (mobile) → 2 col (sm) → 3 col (lg) → 4 col (xl).
 */
export default function EnhancedProductList() {
  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS)
  const [page, setPage] = useState(1)

  // ── Data fetching ──────────────────────────────────────────────────────────

  const {
    data: allProducts = [],
    isLoading,
    isError,
    refetch,
    isFetching,
  } = useQuery<ApiProduct[]>({
    queryKey: ['retailer-products'],
    queryFn: async () => {
      const res = await fetch(API_URL)
      if (!res.ok) {
        throw new Error(`Failed to fetch products (HTTP ${res.status})`)
      }
      return res.json() as Promise<ApiProduct[]>
    },
    staleTime: 60_000, // keep fresh for 1 minute
  })

  // ── Derived data ───────────────────────────────────────────────────────────

  /** Unique origin_location values extracted from all products */
  const availableLocations = useMemo(
    () =>
      Array.from(
        new Set(
          allProducts
            .map((p) => p.origin_location ?? '')
            .filter((loc): loc is string => loc.length > 0),
        ),
      ).sort(),
    [allProducts],
  )

  /** Products matching current filters */
  const filteredProducts = useMemo(
    () => applyFilters(allProducts, filters),
    [allProducts, filters],
  )

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE))

  /** Current page slice */
  const pageProducts = useMemo(() => {
    const start = (page - 1) * PAGE_SIZE
    return filteredProducts.slice(start, start + PAGE_SIZE)
  }, [filteredProducts, page])

  // ── Event handlers ─────────────────────────────────────────────────────────

  function handleFiltersChange(next: FilterState) {
    setFilters(next)
    setPage(1) // always reset to page 1 when filters change
  }

  function handlePageChange(next: number) {
    setPage(next)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleClearFilters() {
    setFilters(DEFAULT_FILTERS)
    setPage(1)
  }

  const hasActiveFilters =
    filters.search !== '' ||
    filters.category !== '' ||
    filters.location !== '' ||
    filters.sortBy !== 'relevance'

  // ── Render ─────────────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-6">

        {/* Page heading */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-gray-900">Browse Products</h1>
          <p className="text-sm text-gray-500 mt-1">
            Fresh produce directly from verified farmers
          </p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6">

          {/* ── Sidebar: filters ──────────────────────────────────────────── */}
          <aside className="w-full lg:w-64 xl:w-72 shrink-0">
            <div className="bg-white rounded-xl border border-gray-100 p-5 lg:sticky lg:top-6">
              <ProductFilters
                filters={filters}
                onFiltersChange={handleFiltersChange}
                resultCount={filteredProducts.length}
                availableLocations={availableLocations}
              />
            </div>
          </aside>

          {/* ── Main area ─────────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">

            {/* Result count / refresh indicator */}
            {!isLoading && !isError && (
              <div className="flex items-center justify-between mb-4 min-h-[24px]">
                <p className="text-sm text-gray-600">
                  Showing{' '}
                  <span className="font-semibold text-gray-900">
                    {pageProducts.length}
                  </span>{' '}
                  of{' '}
                  <span className="font-semibold text-gray-900">
                    {filteredProducts.length}
                  </span>{' '}
                  product{filteredProducts.length !== 1 ? 's' : ''}
                  {hasActiveFilters && allProducts.length !== filteredProducts.length && (
                    <span className="text-gray-400">
                      {' '}(filtered from {allProducts.length})
                    </span>
                  )}
                </p>

                {isFetching && (
                  <span className="flex items-center gap-1 text-xs text-gray-400">
                    <RefreshCw size={12} className="animate-spin" aria-hidden="true" />
                    Refreshing…
                  </span>
                )}
              </div>
            )}

            {/* ── Loading: 12 animated skeleton cards ───────────────────── */}
            {isLoading && (
              <div
                className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                aria-label="Loading products"
                aria-busy="true"
              >
                {Array.from({ length: PAGE_SIZE }, (_, i) => (
                  <SkeletonCard key={i} />
                ))}
              </div>
            )}

            {/* ── Error state ───────────────────────────────────────────── */}
            {isError && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mb-4">
                  <PackageSearch
                    size={28}
                    className="text-red-400"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-base font-semibold text-gray-800 mb-1">
                  Failed to load products
                </h2>
                <p className="text-sm text-gray-500 mb-4 max-w-xs">
                  Something went wrong while fetching products. Check your
                  connection and try again.
                </p>
                <button
                  type="button"
                  onClick={() => void refetch()}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 active:bg-green-800 transition-colors"
                >
                  <RefreshCw size={15} aria-hidden="true" />
                  Retry
                </button>
              </div>
            )}

            {/* ── Empty state ───────────────────────────────────────────── */}
            {!isLoading && !isError && filteredProducts.length === 0 && (
              <div className="flex flex-col items-center justify-center py-20 text-center">
                <div className="w-16 h-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
                  <PackageSearch
                    size={28}
                    className="text-gray-400"
                    aria-hidden="true"
                  />
                </div>
                <h2 className="text-base font-semibold text-gray-800 mb-1">
                  No products found
                </h2>
                <p className="text-sm text-gray-500 mb-4 max-w-xs">
                  {hasActiveFilters
                    ? 'No products match your current filters. Try adjusting or clearing them.'
                    : 'There are no products available right now. Check back later.'}
                </p>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="px-4 py-2 rounded-lg border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                  >
                    Clear filters
                  </button>
                )}
              </div>
            )}

            {/* ── Product grid + pagination ──────────────────────────────── */}
            {!isLoading && !isError && filteredProducts.length > 0 && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                  {pageProducts.map((apiProduct) => (
                    <ProductCard
                      key={apiProduct.id}
                      product={toRetailerProduct(apiProduct)}
                    />
                  ))}
                </div>

                <Pagination
                  page={page}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                />
              </>
            )}

          </div>
        </div>
      </div>
    </div>
  )
}
