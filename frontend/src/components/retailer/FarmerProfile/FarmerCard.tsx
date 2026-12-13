import { Link } from 'react-router-dom'
import { MapPin, Star, CheckCircle, Package } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface FarmerCardProps {
  farmer: {
    id: string
    name: string
    location: string
    average_rating: number
    total_reviews: number
    is_verified: boolean
    is_profile_complete: boolean
    profile_photo_url?: string
  }
}

// ── Component ──────────────────────────────────────────────────────────────────

/**
 * FarmerCard: Compact card suitable for sidebar or grid listing
 * Displays farmer summary with profile photo, name, location, rating, and action buttons
 */
export function FarmerCard({ farmer }: FarmerCardProps) {
  // Extract initials from farmer name for fallback
  const getInitials = (name: string): string => {
    return name
      .split(' ')
      .map((word) => word.charAt(0))
      .join('')
      .toUpperCase()
      .slice(0, 2)
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm hover:shadow-lg transition-shadow duration-200">
      {/* Header: Profile Photo + Name + Verification */}
      <div className="flex gap-3 mb-3">
        {/* Profile Photo or Initials Fallback */}
        <div className="shrink-0">
          {farmer.profile_photo_url ? (
            <img
              src={farmer.profile_photo_url}
              alt={farmer.name}
              className="w-12 h-12 rounded-full object-cover border border-gray-200"
            />
          ) : (
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white font-semibold text-sm">
              {getInitials(farmer.name)}
            </div>
          )}
        </div>

        {/* Name + Verification Badge */}
        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-1">
            <h3 className="font-semibold text-sm text-gray-900 truncate">
              {farmer.name}
            </h3>
            {farmer.is_verified && (
              <CheckCircle
                size={16}
                className="shrink-0 text-green-600 fill-green-600"
              />
            )}
          </div>
        </div>
      </div>

      {/* Location */}
      <div className="flex items-start gap-2 mb-2 text-xs text-gray-600">
        <MapPin size={14} className="shrink-0 mt-0.5 text-gray-400" />
        <span className="truncate">{farmer.location}</span>
      </div>

      {/* Rating */}
      <div className="mb-4">
        {farmer.total_reviews > 0 ? (
          <div className="flex items-center gap-1.5">
            <div className="flex items-center gap-0.5">
              <Star
                size={14}
                className="fill-amber-400 text-amber-400 shrink-0"
              />
              <span className="font-semibold text-sm text-gray-900">
                {farmer.average_rating.toFixed(1)}
              </span>
            </div>
            <span className="text-xs text-gray-500">
              ({farmer.total_reviews} {farmer.total_reviews === 1 ? 'review' : 'reviews'})
            </span>
          </div>
        ) : (
          <span className="text-xs text-gray-400">No reviews yet</span>
        )}
      </div>

      {/* Action Buttons */}
      <div className="flex gap-2">
        <Link
          to={`/farmers/${farmer.id}`}
          className="flex-1 px-3 py-2 bg-green-50 text-green-700 text-xs font-medium rounded-md border border-green-200 hover:bg-green-100 transition-colors text-center"
        >
          View Profile
        </Link>
        <Link
          to={`/products?farmer=${farmer.id}`}
          className="flex-1 px-3 py-2 bg-blue-50 text-blue-700 text-xs font-medium rounded-md border border-blue-200 hover:bg-blue-100 transition-colors flex items-center justify-center gap-1"
        >
          <Package size={14} />
          <span>Products</span>
        </Link>
      </div>
    </div>
  )
}

export default FarmerCard
