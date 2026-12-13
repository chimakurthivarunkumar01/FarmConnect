import { ShoppingCart, MapPin, Star, Eye, Package } from 'lucide-react'
import { Link } from 'react-router-dom'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface RetailerProduct {
  id: string
  name: string
  price_per_unit: number
  unit: string
  available_quantity: number
  is_in_stock: boolean
  primary_image_url?: string
  seller_id: string
  seller_name: string
  seller_location: string
  seller_rating?: number
  seller_photo_url?: string
}

/**
 * Legacy type alias kept for backward-compatibility with EnhancedProductList.
 * New consumers should use RetailerProduct instead.
 * @deprecated Use RetailerProduct
 */
export interface Product {
  id: string | number
  name: string
  price: number
  category?: string
  description?: string
  quantity_available?: number
  available_quantity?: number
  is_in_stock?: boolean
  status?: string
  average_rating?: number | null
  total_reviews?: number
  thumbnail_url?: string | null
  image_id?: number | null
  seller_id?: string | number
  seller_name?: string
  location?: string
  created_at?: string
}

export interface ProductCardProps {
  product: RetailerProduct
  onAddToCart?: (product: RetailerProduct) => void
  onViewDetails?: (productId: string) => void
}

// ── Helpers ────────────────────────────────────────────────────────────────────

/** Format price using Indian locale, e.g. ₹1,500.00 */
function formatPrice(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Derive 1–2 uppercase initials from a name string.
 * "Ravi Kumar" → "RK", "Priya" → "P"
 */
function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

// ── Sub-components ─────────────────────────────────────────────────────────────

/** Circular avatar: photo if available, otherwise initials on a coloured background */
function SellerAvatar({
  name,
  photoUrl,
}: {
  name: string
  photoUrl?: string
}) {
  if (photoUrl) {
    return (
      <img
        src={photoUrl}
        alt={name}
        loading="lazy"
        className="h-7 w-7 rounded-full object-cover shrink-0 ring-1 ring-gray-200"
        onError={(e) => {
          // Fall back to initials div on image load failure
          const img = e.currentTarget
          img.style.display = 'none'
          const sibling = img.nextElementSibling as HTMLElement | null
          if (sibling) sibling.style.display = 'flex'
        }}
      />
    )
  }

  return (
    <span
      aria-hidden="true"
      className="h-7 w-7 rounded-full bg-green-100 text-green-700 text-[10px] font-bold flex items-center justify-center shrink-0 ring-1 ring-green-200 select-none"
    >
      {getInitials(name)}
    </span>
  )
}

/** Row of filled / unfilled stars for a 0–5 rating */
function StarBadge({ rating }: { rating: number }) {
  const filled = Math.round(Math.max(0, Math.min(5, rating)))
  return (
    <span
      className="inline-flex items-center gap-0.5 bg-amber-50 border border-amber-200 text-amber-600 text-[10px] font-semibold px-1.5 py-0.5 rounded-full"
      aria-label={`Rated ${rating.toFixed(1)} out of 5`}
    >
      <Star size={10} className="fill-amber-400 text-amber-400" aria-hidden="true" />
      {rating.toFixed(1)}
      <span className="sr-only">({filled} of 5 stars)</span>
    </span>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────────

/**
 * ProductCard
 *
 * Displays a single product in the retailer product grid.
 * Includes thumbnail, name, price, available quantity, seller info
 * with avatar/initials + location + rating, Add to Cart and View Details actions,
 * and an Out of Stock overlay when quantity is zero.
 */
export default function ProductCard({
  product,
  onAddToCart,
  onViewDetails,
}: ProductCardProps) {
  const outOfStock = product.available_quantity === 0 || !product.is_in_stock

  const handleAddToCart = () => {
    if (!outOfStock && onAddToCart) {
      onAddToCart(product)
    }
  }

  const handleViewDetails = () => {
    if (onViewDetails) {
      onViewDetails(product.id)
    }
  }

  return (
    <article
      className="
        bg-white rounded-xl border border-gray-100 shadow-sm overflow-hidden
        flex flex-col
        transition-shadow duration-200 hover:shadow-lg
      "
    >
      {/* ── Thumbnail ───────────────────────────────────────────────────────── */}
      <div className="relative h-48 bg-gray-50 overflow-hidden">
        {product.primary_image_url ? (
          <img
            src={product.primary_image_url}
            alt={product.name}
            loading="lazy"
            className="w-full h-full object-cover"
            onError={(e) => {
              const img = e.currentTarget
              img.style.display = 'none'
              const placeholder = img.nextElementSibling as HTMLElement | null
              if (placeholder) placeholder.style.display = 'flex'
            }}
          />
        ) : null}

        {/* Placeholder shown when no URL is provided or image fails to load */}
        <div
          className="absolute inset-0 items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100"
          style={{ display: product.primary_image_url ? 'none' : 'flex' }}
          aria-hidden="true"
        >
          <Package size={48} className="text-green-300" strokeWidth={1.2} />
        </div>

        {/* Out-of-stock semi-transparent overlay */}
        {outOfStock && (
          <div className="absolute inset-0 bg-gray-900/50 flex items-center justify-center">
            <span className="bg-white/90 text-gray-700 text-xs font-bold tracking-wide px-3 py-1.5 rounded-full shadow-sm">
              Out of Stock
            </span>
          </div>
        )}
      </div>

      {/* ── Card body ───────────────────────────────────────────────────────── */}
      <div className="p-4 flex flex-col flex-1 gap-3">

        {/* Product name — truncated to 2 lines */}
        <h3
          className="text-sm font-semibold text-gray-900 leading-snug line-clamp-2"
          title={product.name}
        >
          {product.name}
        </h3>

        {/* Price */}
        <p className="text-base font-bold text-green-700">
          {formatPrice(product.price_per_unit)}
          <span className="text-xs font-normal text-gray-500 ml-1">
            / {product.unit}
          </span>
        </p>

        {/* Available quantity */}
        <p className="text-xs text-gray-500">
          {outOfStock ? (
            <span className="text-red-500 font-medium">Not available</span>
          ) : (
            <>
              <span
                className={`font-semibold ${
                  product.available_quantity < 10
                    ? 'text-amber-600'
                    : 'text-gray-700'
                }`}
              >
                {product.available_quantity} {product.unit}
              </span>{' '}
              available
              {product.available_quantity < 10 && (
                <span className="ml-1 text-amber-600 font-semibold">· Low stock</span>
              )}
            </>
          )}
        </p>

        {/* Spacer pushes farmer section + buttons to the bottom */}
        <div className="flex-1" />

        {/* ── Farmer section ──────────────────────────────────────────────── */}
        <div className="flex items-center gap-2">
          {/* Avatar (photo or initials) */}
          <SellerAvatar
            name={product.seller_name}
            photoUrl={product.seller_photo_url}
          />

          <div className="min-w-0 flex-1">
            {/* Seller name */}
            <p className="text-xs font-semibold text-gray-800 truncate leading-tight">
              {product.seller_name}
            </p>

            {/* Location */}
            <p className="flex items-center gap-0.5 text-[11px] text-gray-500 truncate leading-tight mt-0.5">
              <MapPin
                size={10}
                className="shrink-0 text-gray-400"
                aria-hidden="true"
              />
              <span className="truncate">{product.seller_location}</span>
            </p>
          </div>

          {/* Star rating badge */}
          {typeof product.seller_rating === 'number' &&
            product.seller_rating > 0 && (
              <StarBadge rating={product.seller_rating} />
            )}
        </div>

        {/* ── Action buttons ──────────────────────────────────────────────── */}
        <div className="flex gap-2 mt-1">
          {/* Add to Cart */}
          <button
            type="button"
            onClick={handleAddToCart}
            disabled={outOfStock}
            aria-label={
              outOfStock
                ? `${product.name} is out of stock`
                : `Add ${product.name} to cart`
            }
            className="
              flex-1 flex items-center justify-center gap-1.5
              py-2 px-3 rounded-lg text-xs font-semibold
              transition-colors duration-150
              enabled:bg-green-600 enabled:text-white
              enabled:hover:bg-green-700 enabled:active:bg-green-800
              disabled:bg-gray-100 disabled:text-gray-400 disabled:cursor-not-allowed
            "
          >
            <ShoppingCart size={14} aria-hidden="true" />
            Add to Cart
          </button>

          {/* View Details — Link when no callback provided, button otherwise */}
          {onViewDetails ? (
            <button
              type="button"
              onClick={handleViewDetails}
              aria-label={`View details for ${product.name}`}
              className="
                flex items-center justify-center gap-1.5
                py-2 px-3 rounded-lg text-xs font-semibold
                border border-gray-200 text-gray-600
                hover:border-green-400 hover:text-green-700 hover:bg-green-50
                transition-colors duration-150
              "
            >
              <Eye size={14} aria-hidden="true" />
              View
            </button>
          ) : (
            <Link
              to={`/products/${product.id}`}
              aria-label={`View details for ${product.name}`}
              className="
                flex items-center justify-center gap-1.5
                py-2 px-3 rounded-lg text-xs font-semibold
                border border-gray-200 text-gray-600
                hover:border-green-400 hover:text-green-700 hover:bg-green-50
                transition-colors duration-150
              "
            >
              <Eye size={14} aria-hidden="true" />
              View
            </Link>
          )}
        </div>
      </div>
    </article>
  )
}
