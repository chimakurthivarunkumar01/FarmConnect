import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  MapPin,
  Phone,
  Mail,
  Star,
  Package,
  Users,
  Calendar,
  AlertCircle,
} from 'lucide-react'
import axios from 'axios'
import { Link } from 'react-router-dom'
import TrustIndicators from './TrustIndicators'
import ProductCard, { type RetailerProduct } from '../ProductListing/ProductCard'

const API_BASE = 'http://localhost:8000'

// â”€â”€ Types â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

export interface FarmerDetailsProps {
  /**
   * The farmer's profile ID, used to fetch farmer details and their products.
   */
  farmerId: string
}

interface FarmerProfile {
  id: string | number
  user_id: string | number
  business_name: string
  description?: string | null
  primary_crops?: string | null
  land_size_acres?: number | null
  is_profile_complete?: boolean
  is_verified?: boolean
  average_rating?: number
  total_reviews?: number
  total_products?: number
  profile_photo_url?: string | null
  phone?: string | null
  email?: string | null
  location?: string
  member_since?: string
  user?: {
    email?: string
    phone?: string
  }
}

interface ApiProduct {
  id: string | number
  name: string
  price_per_unit?: number
  unit?: string
  available_quantity?: number
  stock_quantity?: number
  is_in_stock?: boolean
  primary_image_url?: string | null
  seller_id?: string | number
  seller_name?: string
  seller_location?: string
}

// â”€â”€ API helpers â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Fetch farmer details by ID
 */
async function fetchFarmerProfile(farmerId: string): Promise<FarmerProfile> {
  const response = await axios.get<FarmerProfile>(
    `${API_BASE}/api/farmers/${farmerId}`
  )
  return response.data
}

/**
 * Fetch farmer's products
 */
async function fetchFarmerProducts(farmerId: string): Promise<ApiProduct[]> {
  const response = await axios.get<ApiProduct[]>(
    `${API_BASE}/api/products/farmer/${farmerId}`
  )
  return response.data || []
}

/**
 * Map ApiProduct to RetailerProduct shape for ProductCard
 */
function toRetailerProduct(
  product: ApiProduct,
  farmer: FarmerProfile
): RetailerProduct {
  return {
    id: String(product.id),
    name: product.name,
    price_per_unit: product.price_per_unit ?? 0,
    unit: product.unit ?? 'kg',
    available_quantity: product.available_quantity ?? product.stock_quantity ?? 0,
    is_in_stock: product.is_in_stock ?? true,
    primary_image_url: product.primary_image_url ?? undefined,
    seller_id: String(farmer.id),
    seller_name: farmer.business_name,
    seller_location: farmer.location ?? '',
    seller_rating: farmer.average_rating,
    seller_photo_url: farmer.profile_photo_url ?? undefined,
  }
}

// â”€â”€ Loading Skeleton â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

function HeroSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm animate-pulse">
      <div className="flex flex-col sm:flex-row gap-6">
        <div className="shrink-0 w-32 h-32 rounded-lg bg-gray-200" />
        <div className="flex-1">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-3" />
          <div className="h-4 bg-gray-200 rounded w-1/4 mb-4" />
          <div className="h-20 bg-gray-200 rounded w-full" />
        </div>
      </div>
    </div>
  )
}

function StatsSkeleton() {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm animate-pulse"
        >
          <div className="h-4 bg-gray-200 rounded w-2/3 mb-3" />
          <div className="h-6 bg-gray-200 rounded w-1/2" />
        </div>
      ))}
    </div>
  )
}

function ProductGridSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {[1, 2, 3, 4].map((i) => (
        <div
          key={i}
          className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm animate-pulse"
        >
          <div className="w-full h-40 bg-gray-200 rounded mb-3" />
          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2" />
          <div className="h-4 bg-gray-200 rounded w-1/2 mb-3" />
          <div className="h-8 bg-gray-200 rounded w-full" />
        </div>
      ))}
    </div>
  )
}

// â”€â”€ Helper functions â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * Extract initials from a name
 */
function getInitials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('')
}

/**
 * Format date to readable format, e.g., "Member since Jan 2024"
 */
function formatMemberSince(dateStr?: string): string {
  if (!dateStr) return ''
  try {
    const date = new Date(dateStr)
    return date.toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'short',
    })
  } catch {
    return ''
  }
}

// â”€â”€ Main Component â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

/**
 * FarmerDetails: Full farmer profile page (retailer view)
 *
 * Displays comprehensive farmer information including:
 * - Hero section with profile photo, name, location, description
 * - Verification and profile completion badges
 * - Contact information (phone, email)
 * - Key statistics (product count, rating, reviews, member since)
 * - Grid of farmer's products
 * - Placeholder for reviews section
 *
 * Requirements:
 * - Fetch farmer: GET /api/farmers/{farmerId}
 * - Fetch farmer's products: GET /api/products/farmer/{farmerId}
 * - Display sections: hero, badges, contact, stats, products, reviews
 * - Loading skeletons, 404 error handling
 *
 * Props:
 * - farmerId: The farmer's ID (from URL params)
 */
export default function FarmerDetails({ farmerId }: FarmerDetailsProps) {
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null)

  // â”€â”€ Queries â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const {
    data: farmer,
    isLoading: farmerLoading,
    isError: farmerError,
    error: farmerErrorObj,
  } = useQuery<FarmerProfile>({
    queryKey: ['farmer-profile', farmerId],
    queryFn: () => fetchFarmerProfile(farmerId),
    enabled: !!farmerId,
    staleTime: 5 * 60 * 1000,
  })

  const {
    data: products = [],
    isLoading: productsLoading,
  } = useQuery<ApiProduct[]>({
    queryKey: ['farmer-products', farmerId],
    queryFn: () => fetchFarmerProducts(farmerId),
    enabled: !!farmerId && !!farmer,
    staleTime: 5 * 60 * 1000,
  })

  // â”€â”€ Error handling â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  if (farmerError) {
    const statusCode =
      farmerErrorObj && 'response' in farmerErrorObj
        ? (farmerErrorObj.response as any)?.status
        : null

    if (statusCode === 404) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg border border-gray-200 p-8 max-w-md w-full text-center">
            <AlertCircle
              size={48}
              className="mx-auto mb-4 text-red-500"
            />
            <h2 className="text-xl font-semibold text-gray-900 mb-2">
              Farmer Not Found
            </h2>
            <p className="text-gray-600 mb-6">
              The farmer profile you're looking for doesn't exist or has been removed.
            </p>
            <Link
              to="/farmers"
              className="inline-flex items-center justify-center px-4 py-2 bg-green-600 text-white font-medium rounded-lg hover:bg-green-700 transition-colors"
            >
              Back to Farmers
            </Link>
          </div>
        </div>
      )
    }

    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg border border-gray-200 p-8 max-w-md w-full text-center">
          <AlertCircle
            size={48}
            className="mx-auto mb-4 text-red-500"
          />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            Error Loading Profile
          </h2>
          <p className="text-gray-600 mb-6">
            {farmerErrorObj && 'message' in farmerErrorObj
              ? farmerErrorObj.message
              : 'Unable to load farmer profile. Please try again.'}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  // â”€â”€ Loading state â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  if (farmerLoading) {
    return (
      <div className="bg-gray-50 min-h-screen py-8 px-4">
        <div className="max-w-7xl mx-auto space-y-8">
          <HeroSkeleton />
          <StatsSkeleton />
          <div>
            <div className="h-6 bg-gray-200 rounded w-1/4 mb-4 animate-pulse" />
            <ProductGridSkeleton />
          </div>
        </div>
      </div>
    )
  }

  if (!farmer) {
    return null
  }

  // â”€â”€ Data preparation â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  const memberSince = formatMemberSince(farmer.member_since)
  const email = farmer.email || farmer.user?.email
  const phone = farmer.phone || farmer.user?.phone
  const initials = getInitials(farmer.business_name)
  const isVerified = farmer.is_verified ?? false
  const isProfileComplete = farmer.is_profile_complete ?? false
  const totalProducts = farmer.total_products ?? products.length
  const averageRating = farmer.average_rating ?? 0
  const totalReviews = farmer.total_reviews ?? 0
  const location = farmer.location ?? 'Location not specified'

  // â”€â”€ Render â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€

  return (
    <div className="bg-gray-50 min-h-screen py-8 px-4">
      <div className="max-w-7xl mx-auto space-y-8">
        {/* â”€ HERO SECTION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <div className="flex flex-col sm:flex-row gap-6">
            {/* Profile Photo */}
            <div className="shrink-0">
              {farmer.profile_photo_url ? (
                <img
                  src={farmer.profile_photo_url}
                  alt={farmer.business_name}
                  className="w-32 h-32 rounded-lg object-cover border border-gray-200 shadow-sm"
                />
              ) : (
                <div className="w-32 h-32 rounded-lg bg-gradient-to-br from-green-400 to-green-600 flex items-center justify-center text-white font-bold text-3xl shadow-sm">
                  {initials}
                </div>
              )}
            </div>

            {/* Bio Section */}
            <div className="flex-1">
              {/* Name + Verification Badge */}
              <div className="mb-3">
                <h1 className="text-3xl font-bold text-gray-900 mb-1">
                  {farmer.business_name}
                </h1>
                {isVerified && (
                  <span className="inline-flex items-center gap-1 text-sm font-medium text-green-700 bg-green-50 px-2.5 py-0.5 rounded-full">
                    <span className="w-2 h-2 rounded-full bg-green-600" />
                    Verified Farmer
                  </span>
                )}
              </div>

              {/* Location */}
              <div className="flex items-center gap-2 text-gray-600 mb-4">
                <MapPin size={18} className="text-gray-400 shrink-0" />
                <span className="text-base">{location}</span>
              </div>

              {/* Description */}
              {farmer.description && (
                <p className="text-gray-700 leading-relaxed max-w-lg">
                  {farmer.description}
                </p>
              )}

              {/* Primary Crops */}
              {farmer.primary_crops && (
                <div className="mt-4">
                  <p className="text-sm font-medium text-gray-600 mb-1">
                    Primary Crops
                  </p>
                  <p className="text-gray-900 font-medium">{farmer.primary_crops}</p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* â”€ BADGES & TRUST INDICATORS â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <TrustIndicators
            isVerified={isVerified}
            isProfileComplete={isProfileComplete}
            averageRating={averageRating}
            totalReviews={totalReviews}
            size="md"
          />
        </div>

        {/* â”€ CONTACT SECTION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="bg-white rounded-lg border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">
            Contact Information
          </h2>
          <div className="space-y-3">
            {phone && (
              <a
                href={`tel:${phone}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <Phone
                  size={20}
                  className="text-gray-400 group-hover:text-blue-600 transition-colors"
                />
                <span className="text-gray-900 font-medium group-hover:text-blue-600 transition-colors">
                  {phone}
                </span>
              </a>
            )}
            {email && (
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors group"
              >
                <Mail
                  size={20}
                  className="text-gray-400 group-hover:text-blue-600 transition-colors"
                />
                <span className="text-gray-900 font-medium group-hover:text-blue-600 transition-colors break-all">
                  {email}
                </span>
              </a>
            )}
            {!phone && !email && (
              <p className="text-gray-500 italic">
                Contact information not available
              </p>
            )}
          </div>
        </div>

        {/* â”€ STATS SECTION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* Products Count */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Package size={18} className="text-blue-600" />
              <span className="text-sm font-medium text-gray-600">Products</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{totalProducts}</p>
          </div>

          {/* Average Rating */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Star size={18} className="text-amber-500 fill-amber-500" />
              <span className="text-sm font-medium text-gray-600">Rating</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {averageRating.toFixed(1)}
            </p>
          </div>

          {/* Total Reviews */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Users size={18} className="text-purple-600" />
              <span className="text-sm font-medium text-gray-600">Reviews</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{totalReviews}</p>
          </div>

          {/* Member Since */}
          <div className="bg-white rounded-lg border border-gray-200 p-4 shadow-sm">
            <div className="flex items-center gap-2 mb-2">
              <Calendar size={18} className="text-green-600" />
              <span className="text-sm font-medium text-gray-600">Member</span>
            </div>
            <p className="text-lg font-bold text-gray-900">
              {memberSince || 'N/A'}
            </p>
          </div>
        </div>

        {/* â”€ PRODUCTS SECTION â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Products ({totalProducts})
            </h2>
          </div>

          {productsLoading ? (
            <ProductGridSkeleton />
          ) : products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {products.map((product) => (
                <div
                  key={product.id}
                  onClick={() => setSelectedProductId(String(product.id))}
                  className="cursor-pointer"
                >
                  <ProductCard
                    product={toRetailerProduct(product, farmer)}
                    onViewDetails={(productId) => setSelectedProductId(productId)}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
              <Package size={48} className="mx-auto mb-3 text-gray-400" />
              <p className="text-gray-600">No products available yet</p>
            </div>
          )}
        </div>

        {/* â”€ REVIEWS SECTION (PLACEHOLDER) â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€â”€ */}
        <div>
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Reviews</h2>
          <div className="bg-white rounded-lg border border-gray-200 p-12 text-center">
            <p className="text-gray-600 text-lg">Reviews coming soon</p>
          </div>
        </div>
      </div>
    </div>
  )
}


