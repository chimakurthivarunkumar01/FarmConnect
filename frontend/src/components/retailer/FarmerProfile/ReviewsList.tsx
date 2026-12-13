import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Star, MessageSquare } from 'lucide-react'
import axios from 'axios'

const API_BASE = 'http://localhost:8000'
const REVIEWS_PER_PAGE = 5

// ── Types ──────────────────────────────────────────────────────────────────────

export interface ReviewsListProps {
  /**
   * The farmer's ID, used to fetch their reviews.
   */
  farmerId: string
}

interface Review {
  id: string
  reviewer_name: string
  rating: number
  comment: string
  created_at: string
}

// ── API helpers ────────────────────────────────────────────────────────────────

/**
 * Fetch farmer reviews by farmer ID
 */
async function fetchFarmerReviews(farmerId: string): Promise<Review[]> {
  try {
    const response = await axios.get<Review[]>(
      `${API_BASE}/api/farmers/${farmerId}/reviews`
    )
    return response.data || []
  } catch (error) {
    // Handle 404 gracefully
    if (axios.isAxiosError(error) && error.response?.status === 404) {
      return []
    }
    throw error
  }
}

// ── Utilities ──────────────────────────────────────────────────────────────────

/**
 * Format date to readable string (e.g., "Jan 15, 2024")
 */
function formatDate(dateStr: string): string {
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return 'Unknown date'
  }
}

/**
 * Render a star rating (1-5 filled/empty stars)
 */
function StarRating({ rating }: { rating: number }) {
  const filled = Math.round(Math.max(0, Math.min(5, rating)))
  const empty = 5 - filled

  return (
    <div className="flex items-center gap-1">
      {Array.from({ length: filled }).map((_, i) => (
        <Star
          key={`filled-${i}`}
          size={16}
          className="fill-amber-400 text-amber-400"
          aria-hidden="true"
        />
      ))}
      {Array.from({ length: empty }).map((_, i) => (
        <Star
          key={`empty-${i}`}
          size={16}
          className="text-gray-300"
          aria-hidden="true"
        />
      ))}
      <span className="ml-2 text-sm font-medium text-gray-700">
        {rating.toFixed(1)} / 5
      </span>
    </div>
  )
}

// ── Skeletons ──────────────────────────────────────────────────────────────────

/**
 * Loading skeleton for a single review card
 */
function ReviewSkeleton() {
  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white animate-pulse">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="h-4 w-32 bg-gray-200 rounded mb-2" />
          <div className="h-3 w-24 bg-gray-200 rounded" />
        </div>
      </div>
      <div className="mb-3 space-y-2">
        <div className="h-3 bg-gray-200 rounded w-full" />
        <div className="h-3 bg-gray-200 rounded w-5/6" />
      </div>
      <div className="flex gap-1">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-4 w-4 bg-gray-200 rounded-full" />
        ))}
      </div>
    </div>
  )
}

/**
 * Loading skeleton container showing 3 placeholder reviews
 */
function LoadingSkeleton() {
  return (
    <div className="space-y-4">
      {Array.from({ length: 3 }).map((_, i) => (
        <ReviewSkeleton key={i} />
      ))}
    </div>
  )
}

// ── Empty State ────────────────────────────────────────────────────────────────

/**
 * Empty state displayed when no reviews exist
 */
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-12 px-4">
      <MessageSquare size={48} className="text-gray-300 mb-3" aria-hidden="true" />
      <h3 className="text-lg font-semibold text-gray-700 mb-1">No reviews yet</h3>
      <p className="text-sm text-gray-600 text-center">
        This farmer hasn't received any reviews yet. Be the first to leave a review!
      </p>
    </div>
  )
}

// ── Review Card ────────────────────────────────────────────────────────────────

/**
 * Individual review card
 */
function ReviewCard({ review }: { review: Review }) {
  return (
    <div className="border border-gray-200 rounded-lg p-4 bg-white hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-2">
        <div>
          <h4 className="font-semibold text-gray-900">{review.reviewer_name}</h4>
          <p className="text-sm text-gray-500">{formatDate(review.created_at)}</p>
        </div>
      </div>
      <div className="mb-3">
        <StarRating rating={review.rating} />
      </div>
      <p className="text-gray-700 text-sm leading-relaxed">{review.comment}</p>
    </div>
  )
}

// ── Main Component ─────────────────────────────────────────────────────────────

/**
 * ReviewsList
 *
 * Displays farmer reviews with pagination (5 per page).
 * Features:
 * - Fetches reviews via React Query
 * - Sorts by most recent first
 * - Shows loading skeleton while fetching
 * - Handles 404 and other errors gracefully
 * - Displays empty state when no reviews exist
 * - Paginated navigation with Prev/Next buttons
 */
export default function ReviewsList({ farmerId }: ReviewsListProps) {
  const [currentPage, setCurrentPage] = useState(0)

  const { data: reviews = [], isLoading, error } = useQuery({
    queryKey: ['farmerReviews', farmerId],
    queryFn: () => fetchFarmerReviews(farmerId),
    enabled: !!farmerId,
  })

  // Sort reviews by most recent first
  const sortedReviews = [...reviews].sort((a, b) => {
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  })

  // Calculate pagination
  const totalPages = Math.ceil(sortedReviews.length / REVIEWS_PER_PAGE)
  const startIdx = currentPage * REVIEWS_PER_PAGE
  const endIdx = startIdx + REVIEWS_PER_PAGE
  const paginatedReviews = sortedReviews.slice(startIdx, endIdx)

  // Reset to first page if current page exceeds total pages
  if (currentPage >= totalPages && totalPages > 0) {
    setCurrentPage(0)
  }

  // Show loading skeleton
  if (isLoading) {
    return <LoadingSkeleton />
  }

  // Show error state (but graceful 404 returns empty)
  if (error && !(axios.isAxiosError(error) && error.response?.status === 404)) {
    return (
      <div className="flex items-center justify-center py-8 px-4">
        <div className="text-center">
          <p className="text-red-600 font-medium">Failed to load reviews</p>
          <p className="text-sm text-gray-600">Please try again later</p>
        </div>
      </div>
    )
  }

  // Show empty state
  if (sortedReviews.length === 0) {
    return <EmptyState />
  }

  return (
    <div className="space-y-6">
      {/* Reviews Grid */}
      <div className="space-y-4">
        {paginatedReviews.map((review) => (
          <ReviewCard key={review.id} review={review} />
        ))}
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-4 border-t border-gray-200">
          <button
            onClick={() => setCurrentPage((p) => Math.max(0, p - 1))}
            disabled={currentPage === 0}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            aria-label="Previous page"
          >
            ← Previous
          </button>

          <span className="text-sm text-gray-600">
            Page {currentPage + 1} of {totalPages}
          </span>

          <button
            onClick={() => setCurrentPage((p) => Math.min(totalPages - 1, p + 1))}
            disabled={currentPage >= totalPages - 1}
            className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            aria-label="Next page"
          >
            Next →
          </button>
        </div>
      )}
    </div>
  )
}
