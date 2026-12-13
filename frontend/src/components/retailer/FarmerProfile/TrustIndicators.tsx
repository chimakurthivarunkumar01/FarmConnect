import { CheckCircle, BadgeCheck, Award, Star } from 'lucide-react'

// ── Types ──────────────────────────────────────────────────────────────────────

export interface TrustIndicatorsProps {
  isVerified: boolean
  isProfileComplete: boolean
  averageRating: number
  totalReviews: number
  size?: 'sm' | 'md'
}

// ── Helpers ────────────────────────────────────────────────────────────────────

const sizeMap = {
  sm: {
    pill: 'px-2 py-0.5 text-xs gap-1',
    icon: 14,
    star: 12,
    rating: 'text-xs',
  },
  md: {
    pill: 'px-3 py-1 text-sm gap-1.5',
    icon: 16,
    star: 14,
    rating: 'text-sm',
  },
}

// ── Component ──────────────────────────────────────────────────────────────────

/**
 * Displays trust/verification badges for a farmer profile, plus a rating line.
 * Returns null when no badges are applicable.
 */
export function TrustIndicators({
  isVerified,
  isProfileComplete,
  averageRating,
  totalReviews,
  size = 'md',
}: TrustIndicatorsProps) {
  const showProfileComplete = isProfileComplete
  const showHighlyRated = totalReviews >= 10 && averageRating >= 4.0
  const showVerified = isVerified

  // Render nothing when no badge applies
  if (!showProfileComplete && !showHighlyRated && !showVerified) {
    return null
  }

  const s = sizeMap[size]

  return (
    <div className="flex flex-col gap-2">
      {/* Badge row */}
      <div className="flex flex-wrap gap-2">
        {showProfileComplete && (
          <span
            className={`inline-flex items-center rounded-full bg-blue-100 text-blue-700 font-medium ${s.pill}`}
          >
            <BadgeCheck size={s.icon} className="shrink-0" />
            Profile Complete
          </span>
        )}

        {showHighlyRated && (
          <span
            className={`inline-flex items-center rounded-full bg-amber-100 text-amber-700 font-medium ${s.pill}`}
          >
            <Award size={s.icon} className="shrink-0" />
            Highly Rated
          </span>
        )}

        {showVerified && (
          <span
            className={`inline-flex items-center rounded-full bg-green-100 text-green-700 font-medium ${s.pill}`}
          >
            <CheckCircle size={s.icon} className="shrink-0" />
            Verified Farmer
          </span>
        )}
      </div>

      {/* Rating line */}
      {totalReviews === 0 ? (
        <p className={`text-gray-400 ${s.rating}`}>No reviews yet</p>
      ) : (
        <p className={`flex items-center gap-1 text-gray-600 ${s.rating}`}>
          <Star size={s.star} className="fill-amber-400 text-amber-400 shrink-0" />
          <span className="font-medium">{averageRating.toFixed(1)}</span>
          <span className="text-gray-400">({totalReviews} reviews)</span>
        </p>
      )}
    </div>
  )
}

export default TrustIndicators
