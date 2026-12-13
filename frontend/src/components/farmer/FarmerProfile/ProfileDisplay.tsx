import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { MapPin, Star, CheckCircle, ShoppingBasket, BadgeCheck } from 'lucide-react'
import axios from 'axios'

// ── Types ──────────────────────────────────────────────────────────────────────

interface FarmerProfile {
  id: number
  user_id: number
  display_name: string
  business_name: string
  location: string
  bio?: string
  phone_number?: string
  is_verified: boolean
  is_profile_complete: boolean
  average_rating: number   // returned as `rating` in schema alias, but axios sees the JSON key
  rating?: number          // schema alias field
  total_reviews: number
  total_products: number
  profile_photo_id?: number | null
}

interface ProfileDisplayProps {
  farmerId: string
}

// ── Constants ──────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Build the profile photo URL from an optional photo ID.
 * Returns null when no photo ID is present.
 */
function profilePhotoUrl(photoId: number | null | undefined): string | null {
  if (!photoId) return null
  return `${API_BASE}/api/images/farmers/${photoId}`
}

/**
 * Derive initials from a display or business name for the avatar fallback.
 * Takes the first letter of the first two words, upper-cased.
 */
function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase()
  return (parts[0].charAt(0) + parts[1].charAt(0)).toUpperCase()
}

// ── Sub-components ─────────────────────────────────────────────────────────────

interface StarRatingProps {
  rating: number   // 0–5, may be fractional
  size?: number
}

/**
 * Renders up to 5 star icons, filled (yellow) or empty (gray) based on rating.
 * Uses integer rounding for simplicity.
 */
function StarRating({ rating, size = 16 }: StarRatingProps) {
  const filled = Math.round(rating)
  return (
    <span className="flex items-center gap-0.5" aria-label={`Rating: ${rating.toFixed(1)} out of 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          size={size}
          className={i < filled ? 'text-yellow-400 fill-yellow-400' : 'text-gray-300 fill-gray-300'}
        />
      ))}
    </span>
  )
}

// ── Loading skeleton ───────────────────────────────────────────────────────────

function ProfileSkeleton() {
  return (
    <div className="bg-white rounded-xl shadow-md p-6 animate-pulse">
      {/* Avatar + name row */}
      <div className="flex items-start gap-4 mb-4">
        <div className="w-20 h-20 rounded-full bg-gray-200 flex-shrink-0" />
        <div className="flex-1 pt-1">
          <div className="h-5 bg-gray-200 rounded w-40 mb-2" />
          <div className="h-4 bg-gray-100 rounded w-32 mb-2" />
          <div className="h-4 bg-gray-100 rounded w-24" />
        </div>
      </div>
      {/* Rating row */}
      <div className="h-4 bg-gray-200 rounded w-36 mb-4" />
      {/* Badges */}
      <div className="flex gap-2 mb-4">
        <div className="h-6 bg-gray-100 rounded-full w-28" />
        <div className="h-6 bg-gray-100 rounded-full w-28" />
      </div>
      {/* Button */}
      <div className="h-9 bg-gray-200 rounded-lg w-full" />
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

/**
 * ProfileDisplay
 *
 * Retailer-facing farmer profile card.
 *
 * Displays:
 *   - Circular avatar with photo or initials fallback
 *   - Business name and display name
 *   - Location (village / district) with MapPin icon
 *   - Star rating (out of 5) + review count
 *   - Verification badge (green CheckCircle) when is_verified = true
 *   - "Profile Complete" badge when is_profile_complete = true
 *   - "View all products" link to /products?farmer={farmerId}
 *
 * Data is fetched via React Query from GET /api/farmers/{farmerId}.
 */
export default function ProfileDisplay({ farmerId }: ProfileDisplayProps) {
  const {
    data: farmer,
    isLoading,
    isError,
    error,
  } = useQuery<FarmerProfile>({
    queryKey: ['farmer-profile', farmerId],
    queryFn: async () => {
      const response = await axios.get<FarmerProfile>(
        `${API_BASE}/api/farmers/${farmerId}`
      )
      return response.data
    },
    enabled: !!farmerId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  // ── Loading state ────────────────────────────────────────────────────────────
  if (isLoading) {
    return <ProfileSkeleton />
  }

  // ── Error state ──────────────────────────────────────────────────────────────
  if (isError || !farmer) {
    const message =
      axios.isAxiosError(error) && error.response?.status === 404
        ? 'Farmer profile not found.'
        : 'Unable to load farmer profile. Please try again later.'

    return (
      <div className="bg-white rounded-xl shadow-md p-6">
        <p className="text-sm text-red-600">{message}</p>
      </div>
    )
  }

  // Normalise rating field — schema alias can expose it as `rating` or `average_rating`
  const rating = farmer.average_rating ?? farmer.rating ?? 0
  const reviewCount = farmer.total_reviews ?? 0
  const displayName = farmer.display_name || farmer.business_name
  const photoUrl = profilePhotoUrl(farmer.profile_photo_id)

  // ── Success state ────────────────────────────────────────────────────────────
  return (
    <article className="bg-white rounded-xl shadow-md p-6 flex flex-col gap-4">

      {/* ── Avatar + identity ─────────────────────────────────────────────── */}
      <div className="flex items-start gap-4">

        {/* Avatar */}
        {photoUrl ? (
          <img
            src={photoUrl}
            alt={`${displayName} profile photo`}
            className="w-20 h-20 rounded-full object-cover flex-shrink-0 ring-2 ring-green-100"
            onError={(e) => {
              // Hide broken image; the sibling initials div is already hidden via conditional render
              ;(e.currentTarget as HTMLImageElement).style.display = 'none'
            }}
          />
        ) : (
          <div
            className="w-20 h-20 rounded-full flex-shrink-0 bg-green-100 flex items-center justify-center ring-2 ring-green-200"
            aria-label={`Avatar for ${displayName}`}
          >
            <span className="text-2xl font-bold text-green-700 select-none">
              {getInitials(displayName)}
            </span>
          </div>
        )}

        {/* Name + location */}
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-gray-900 leading-tight truncate">
            {farmer.business_name}
          </h2>

          {/* Display name (may differ from business name) */}
          {farmer.display_name && farmer.display_name !== farmer.business_name && (
            <p className="text-sm text-gray-500 truncate">{farmer.display_name}</p>
          )}

          {/* Location */}
          {farmer.location && (
            <p className="flex items-center gap-1 text-sm text-gray-600 mt-1">
              <MapPin size={14} className="text-green-600 flex-shrink-0" aria-hidden="true" />
              <span className="truncate">{farmer.location}</span>
            </p>
          )}
        </div>
      </div>

      {/* ── Rating ───────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-2">
        <StarRating rating={rating} />
        <span className="text-sm font-semibold text-gray-700">
          {rating > 0 ? rating.toFixed(1) : '—'}
        </span>
        {reviewCount > 0 ? (
          <span className="text-sm text-gray-500">
            ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
          </span>
        ) : (
          <span className="text-sm text-gray-400 italic">No reviews yet</span>
        )}
      </div>

      {/* ── Trust badges ─────────────────────────────────────────────────── */}
      {(farmer.is_verified || farmer.is_profile_complete) && (
        <div className="flex flex-wrap gap-2">
          {farmer.is_verified && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-green-50 border border-green-200 text-xs font-semibold text-green-700">
              <CheckCircle size={13} className="text-green-500" aria-hidden="true" />
              Verified Farmer
            </span>
          )}
          {farmer.is_profile_complete && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700">
              <BadgeCheck size={13} className="text-blue-500" aria-hidden="true" />
              Profile Complete
            </span>
          )}
        </div>
      )}

      {/* ── View products link ────────────────────────────────────────────── */}
      <Link
        to={`/products?farmer=${farmerId}`}
        className="flex items-center justify-center gap-2 w-full py-2 px-4 rounded-lg bg-green-600 text-white text-sm font-semibold hover:bg-green-700 active:bg-green-800 transition-colors"
        aria-label={`View all products from ${displayName}`}
      >
        <ShoppingBasket size={16} aria-hidden="true" />
        View all products
      </Link>
    </article>
  )
}
