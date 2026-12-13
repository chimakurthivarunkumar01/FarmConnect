import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Search, Plus, Edit2, Trash2, Package } from 'lucide-react'

// ── Constants ──────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

// ── Types ──────────────────────────────────────────────────────────────────────

interface Product {
  id: string
  name: string
  price: number
  quantity_available: number
  status: 'Active' | 'Out of Stock' | string
  thumbnail_url?: string | null
  image_id?: number | null
}

interface ProductListProps {
  farmerId: string
  onEditProduct: (productId: string) => void
  onAddProduct: () => void
}

// ── API helpers ────────────────────────────────────────────────────────────────

async function fetchFarmerProducts(farmerId: string): Promise<Product[]> {
  const response = await axios.get<Product[]>(
    `${API_BASE}/api/products/farmer/${farmerId}`
  )
  return response.data ?? []
}

async function deleteProduct(productId: string): Promise<void> {
  await axios.delete(`${API_BASE}/api/products/${productId}`)
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Derive an image URL from a product's thumbnail_url or image_id.
 * Returns null when neither is present.
 */
function resolveImageUrl(product: Product): string | null {
  if (product.thumbnail_url) return product.thumbnail_url
  if (product.image_id) return `${API_BASE}/api/images/products/${product.image_id}`
  return null
}

/**
 * Format a number as Indian Rupee currency.
 */
function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

// ── Sub-components ─────────────────────────────────────────────────────────────

/**
 * Animated placeholder cards shown while products are loading.
 */
function SkeletonCard() {
  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden animate-pulse">
      {/* Image placeholder */}
      <div className="h-40 bg-gray-200" />
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-3/4" />
        <div className="h-4 bg-gray-100 rounded w-1/2" />
        <div className="flex items-center justify-between mt-4">
          <div className="h-6 bg-gray-200 rounded w-20" />
          <div className="flex gap-2">
            <div className="h-8 w-8 bg-gray-200 rounded-lg" />
            <div className="h-8 w-8 bg-gray-200 rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  )
}

interface StatusBadgeProps {
  status: string
}

/**
 * Coloured pill badge for product status.
 * Green for Active, red for Out of Stock (or any other value).
 */
function StatusBadge({ status }: StatusBadgeProps) {
  const isActive = status === 'Active'
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold ${
        isActive
          ? 'bg-green-100 text-green-700 border border-green-200'
          : 'bg-red-100 text-red-700 border border-red-200'
      }`}
      aria-label={`Status: ${status}`}
    >
      {status}
    </span>
  )
}

interface ProductCardProps {
  product: Product
  onEdit: () => void
  onDelete: () => void
  isDeleting: boolean
}

/**
 * Individual product card in the catalog grid.
 */
function ProductCard({ product, onEdit, onDelete, isDeleting }: ProductCardProps) {
  const imageUrl = resolveImageUrl(product)

  return (
    <article className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden flex flex-col transition-shadow hover:shadow-md">
      {/* Thumbnail */}
      {imageUrl ? (
        <img
          src={imageUrl}
          alt={product.name}
          className="h-40 w-full object-cover"
          onError={(e) => {
            // Fall back to placeholder on broken image
            const target = e.currentTarget as HTMLImageElement
            target.style.display = 'none'
            const placeholder = target.nextElementSibling as HTMLElement | null
            if (placeholder) placeholder.style.display = 'flex'
          }}
        />
      ) : null}

      {/* Placeholder icon — always rendered; hidden when a real image loads */}
      <div
        className="h-40 w-full bg-gray-50 flex items-center justify-center"
        style={{ display: imageUrl ? 'none' : 'flex' }}
        aria-hidden="true"
      >
        <Package size={48} className="text-gray-300" />
      </div>

      {/* Card body */}
      <div className="p-4 flex flex-col flex-1 gap-2">
        {/* Name */}
        <h3
          className="text-sm font-semibold text-gray-800 leading-tight line-clamp-2"
          title={product.name}
        >
          {product.name}
        </h3>

        {/* Price */}
        <p className="text-base font-bold text-green-700">
          {formatPrice(product.price)}
        </p>

        {/* Quantity */}
        <p className="text-xs text-gray-500">
          Available:{' '}
          <span className="font-medium text-gray-700">
            {product.quantity_available} units
          </span>
        </p>

        {/* Footer row: status badge + action buttons */}
        <div className="flex items-center justify-between mt-auto pt-2">
          <StatusBadge status={product.status} />

          <div className="flex items-center gap-2">
            {/* Edit */}
            <button
              onClick={onEdit}
              className="p-1.5 rounded-lg text-blue-600 hover:bg-blue-50 active:bg-blue-100 transition-colors"
              aria-label={`Edit ${product.name}`}
              title="Edit product"
            >
              <Edit2 size={16} />
            </button>

            {/* Delete */}
            <button
              onClick={onDelete}
              disabled={isDeleting}
              className="p-1.5 rounded-lg text-red-500 hover:bg-red-50 active:bg-red-100 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              aria-label={`Delete ${product.name}`}
              title="Delete product"
            >
              <Trash2 size={16} />
            </button>
          </div>
        </div>
      </div>
    </article>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

/**
 * ProductList
 *
 * Displays a farmer's product catalog in a responsive grid with search,
 * add, edit, and delete functionality.
 *
 * Props:
 *   - farmerId: string         — used to scope API calls
 *   - onEditProduct: fn        — called when the pencil icon is clicked
 *   - onAddProduct: fn         — called when "Add Product" is clicked
 *
 * Data is fetched via React Query from GET /api/products/farmer/{farmerId}.
 * Delete calls DELETE /api/products/{productId} and invalidates the cache.
 * Search is client-side, filtered by product name.
 */
export default function ProductList({
  farmerId,
  onEditProduct,
  onAddProduct,
}: ProductListProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const queryClient = useQueryClient()

  // ── Data fetching ────────────────────────────────────────────────────────────

  const {
    data: products,
    isLoading,
    isError,
    error,
  } = useQuery<Product[]>({
    queryKey: ['farmer-products', farmerId],
    queryFn: () => fetchFarmerProducts(farmerId),
    enabled: !!farmerId,
    staleTime: 2 * 60 * 1000,
    gcTime: 5 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  // ── Delete mutation ──────────────────────────────────────────────────────────

  const deleteMutation = useMutation({
    mutationFn: (productId: string) => deleteProduct(productId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farmer-products', farmerId] })
    },
  })

  // ── Handlers ─────────────────────────────────────────────────────────────────

  function handleDelete(product: Product) {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    )
    if (!confirmed) return
    deleteMutation.mutate(product.id)
  }

  // ── Derived state ─────────────────────────────────────────────────────────────

  const filteredProducts = (products ?? []).filter((p) =>
    p.name.toLowerCase().includes(searchTerm.toLowerCase())
  )

  // ── Render ────────────────────────────────────────────────────────────────────

  return (
    <section className="space-y-5">
      {/* ── Toolbar ─────────────────────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        {/* Search */}
        <div className="relative flex-1 max-w-xs">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search products…"
            className="w-full pl-9 pr-3 py-2 text-sm border border-gray-200 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-green-400 focus:border-transparent"
            aria-label="Search products"
          />
        </div>

        {/* Add Product */}
        <button
          onClick={onAddProduct}
          className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 active:bg-green-800 transition-colors whitespace-nowrap"
        >
          <Plus size={16} aria-hidden="true" />
          Add Product
        </button>
      </div>

      {/* ── Delete error banner ──────────────────────────────────────────── */}
      {deleteMutation.isError && (
        <div
          role="alert"
          className="flex items-center gap-2 px-4 py-3 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700"
        >
          Failed to delete product. Please try again.
        </div>
      )}

      {/* ── Loading skeletons ────────────────────────────────────────────── */}
      {isLoading && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <SkeletonCard key={i} />
          ))}
        </div>
      )}

      {/* ── Fetch error ──────────────────────────────────────────────────── */}
      {isError && !isLoading && (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-2 py-16 text-center"
        >
          <Package size={40} className="text-gray-300" aria-hidden="true" />
          <p className="text-sm text-red-600 font-medium">
            {axios.isAxiosError(error) && error.response?.status === 404
              ? 'Product catalog not found.'
              : 'Unable to load products. Please try again later.'}
          </p>
        </div>
      )}

      {/* ── Empty state ──────────────────────────────────────────────────── */}
      {!isLoading && !isError && filteredProducts.length === 0 && (
        <div className="flex flex-col items-center justify-center gap-3 py-16 text-center">
          <Package size={48} className="text-gray-200" aria-hidden="true" />
          <p className="text-sm text-gray-500">
            {searchTerm
              ? `No products match "${searchTerm}".`
              : 'No products yet. Add your first product!'}
          </p>
          {!searchTerm && (
            <button
              onClick={onAddProduct}
              className="inline-flex items-center gap-2 px-4 py-2 bg-green-600 text-white text-sm font-semibold rounded-lg hover:bg-green-700 transition-colors"
            >
              <Plus size={16} aria-hidden="true" />
              Add Product
            </button>
          )}
        </div>
      )}

      {/* ── Product grid ─────────────────────────────────────────────────── */}
      {!isLoading && !isError && filteredProducts.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredProducts.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              onEdit={() => onEditProduct(product.id)}
              onDelete={() => handleDelete(product)}
              isDeleting={
                deleteMutation.isPending &&
                deleteMutation.variables === product.id
              }
            />
          ))}
        </div>
      )}
    </section>
  )
}
