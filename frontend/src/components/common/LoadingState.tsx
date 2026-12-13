/**
 * LoadingState/Skeleton Component
 *
 * Displays skeleton placeholders while data is loading.
 * Supports multiple skeleton types to match different content layouts:
 * - 'card': Product card skeleton (image + title + price)
 * - 'profile': Farmer profile skeleton (avatar + details)
 * - 'table': Table row skeleton (multiple columns)
 * - 'list': List item skeleton (icon + text + metadata)
 *
 * Uses Tailwind's animate-pulse for smooth loading animation.
 *
 * @example
 * ```tsx
 * // Show 3 product card skeletons
 * <LoadingState type="card" count={3} />
 *
 * // Show 5 profile skeletons
 * <LoadingState type="profile" count={5} />
 *
 * // Show table row skeletons
 * <LoadingState type="table" count={4} />
 * ```
 */

export interface LoadingStateProps {
  type: 'card' | 'profile' | 'table' | 'list'
  count?: number // number of skeleton items to show, default: 3
}

/**
 * Card Skeleton Component - Mimics a product card layout
 * Shows: image placeholder, title, description, price
 */
function CardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
      {/* Image placeholder */}
      <div className="w-full h-48 bg-gray-200 animate-pulse" />

      <div className="p-4 space-y-3">
        {/* Title */}
        <div className="h-5 bg-gray-200 rounded animate-pulse w-3/4" />

        {/* Description */}
        <div className="space-y-2">
          <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
          <div className="h-4 bg-gray-200 rounded animate-pulse w-5/6" />
        </div>

        {/* Price and button row */}
        <div className="flex items-center justify-between pt-2">
          <div className="h-6 bg-gray-200 rounded animate-pulse w-24" />
          <div className="h-10 bg-gray-200 rounded animate-pulse w-24" />
        </div>
      </div>
    </div>
  )
}

/**
 * Profile Skeleton Component - Mimics a farmer profile layout
 * Shows: avatar, name, description, contact info
 */
function ProfileSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 space-y-4">
      {/* Avatar and header */}
      <div className="flex items-center gap-4">
        {/* Avatar circle */}
        <div className="w-16 h-16 bg-gray-200 rounded-full animate-pulse flex-shrink-0" />

        <div className="flex-1 space-y-2">
          {/* Name */}
          <div className="h-5 bg-gray-200 rounded animate-pulse w-3/4" />
          {/* Subtitle */}
          <div className="h-4 bg-gray-200 rounded animate-pulse w-1/2" />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-2 pt-2">
        <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />
        <div className="h-4 bg-gray-200 rounded animate-pulse w-5/6" />
      </div>

      {/* Contact info placeholders */}
      <div className="space-y-2 pt-2">
        <div className="h-10 bg-gray-100 rounded animate-pulse" />
        <div className="h-10 bg-gray-100 rounded animate-pulse" />
      </div>

      {/* Action button */}
      <div className="h-10 bg-gray-200 rounded animate-pulse w-full pt-2" />
    </div>
  )
}

/**
 * Table Row Skeleton Component - Mimics a table row with multiple columns
 * Shows: multiple column placeholders
 */
function TableRowSkeleton() {
  return (
    <div className="bg-white border-b border-gray-200 hover:bg-gray-50">
      <div className="flex items-center px-6 py-4 gap-4">
        {/* Checkbox placeholder */}
        <div className="w-4 h-4 bg-gray-200 rounded animate-pulse flex-shrink-0" />

        {/* Column 1 - ID/Name */}
        <div className="flex-1 h-4 bg-gray-200 rounded animate-pulse" />

        {/* Column 2 - Status/Value */}
        <div className="w-24 h-4 bg-gray-200 rounded animate-pulse" />

        {/* Column 3 - Date/Info */}
        <div className="w-32 h-4 bg-gray-200 rounded animate-pulse" />

        {/* Column 4 - Amount/Price */}
        <div className="w-28 h-4 bg-gray-200 rounded animate-pulse" />

        {/* Actions placeholder */}
        <div className="w-10 h-8 bg-gray-200 rounded animate-pulse flex-shrink-0" />
      </div>
    </div>
  )
}

/**
 * List Item Skeleton Component - Mimics a list item with icon, text, and metadata
 * Shows: icon, title, description, metadata
 */
function ListItemSkeleton() {
  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-md transition">
      <div className="flex items-start gap-4">
        {/* Icon placeholder */}
        <div className="w-12 h-12 bg-gray-200 rounded-lg animate-pulse flex-shrink-0" />

        <div className="flex-1 space-y-2">
          {/* Title */}
          <div className="h-5 bg-gray-200 rounded animate-pulse w-3/4" />

          {/* Description */}
          <div className="h-4 bg-gray-200 rounded animate-pulse w-full" />

          {/* Metadata row */}
          <div className="flex gap-3 pt-1">
            <div className="h-3 bg-gray-200 rounded animate-pulse w-16" />
            <div className="h-3 bg-gray-200 rounded animate-pulse w-20" />
            <div className="h-3 bg-gray-200 rounded animate-pulse w-24" />
          </div>
        </div>

        {/* Action placeholder */}
        <div className="w-8 h-8 bg-gray-200 rounded animate-pulse flex-shrink-0" />
      </div>
    </div>
  )
}

/**
 * LoadingState Component
 *
 * Main component that renders the specified skeleton type multiple times.
 * Provides consistent loading UI across the application.
 */
export default function LoadingState({ type, count = 3 }: LoadingStateProps) {
  const skeletonComponent = {
    card: CardSkeleton,
    profile: ProfileSkeleton,
    table: TableRowSkeleton,
    list: ListItemSkeleton,
  }[type]

  const SkeletonComponent = skeletonComponent

  // For table rows, wrap in a table structure
  if (type === 'table') {
    return (
      <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden">
        {/* Table header placeholder */}
        <div className="border-b border-gray-200 bg-gray-50 px-6 py-3">
          <div className="flex items-center gap-4">
            <div className="w-4 h-4 bg-gray-300 rounded animate-pulse flex-shrink-0" />
            <div className="flex-1 h-4 bg-gray-300 rounded animate-pulse" />
            <div className="w-24 h-4 bg-gray-300 rounded animate-pulse" />
            <div className="w-32 h-4 bg-gray-300 rounded animate-pulse" />
            <div className="w-28 h-4 bg-gray-300 rounded animate-pulse" />
            <div className="w-10 h-4 bg-gray-300 rounded animate-pulse" />
          </div>
        </div>

        {/* Table body rows */}
        <div>
          {Array.from({ length: count }).map((_, index) => (
            <SkeletonComponent key={index} />
          ))}
        </div>
      </div>
    )
  }

  // For card and profile, use grid layout
  if (type === 'card') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: count }).map((_, index) => (
          <SkeletonComponent key={index} />
        ))}
      </div>
    )
  }

  if (type === 'profile') {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {Array.from({ length: count }).map((_, index) => (
          <SkeletonComponent key={index} />
        ))}
      </div>
    )
  }

  // For list items, use vertical stack
  return (
    <div className="space-y-3">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonComponent key={index} />
      ))}
    </div>
  )
}
