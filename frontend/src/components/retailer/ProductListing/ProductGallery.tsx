/**
 * ProductGallery
 *
 * Full-size product image viewer for the retailer product listing page.
 *
 * Features:
 * - Large main image (4:3 aspect ratio, object-cover)
 * - Horizontal thumbnail strip with lazy loading; clicking changes the main image
 * - Left / right arrow buttons on the main image for prev/next navigation
 * - Fullscreen button: opens the active image in an overlay modal
 *   – Close via backdrop click or Escape key
 * - Fallback placeholder when no images are provided
 * - Responsive: thumbnail strip is horizontal on all screen sizes but scrollable
 *   on small viewports
 */

import {
  useState,
  useEffect,
  useCallback,
  useRef,
  KeyboardEvent,
} from 'react'
import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  X,
  Image,
} from 'lucide-react'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ProductGalleryImage {
  id: string
  url: string
  thumbnail_url: string
  is_primary: boolean
  display_order: number
}

export interface ProductGalleryProps {
  images: ProductGalleryImage[]
  productName: string
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

/** Resolve relative URLs returned by the backend to absolute ones. */
function resolveUrl(url: string): string {
  if (!url) return ''
  return url.startsWith('http') ? url : `${API_BASE}${url}`
}

/**
 * Sort images by display_order, with the primary image always first.
 */
function sortImages(images: ProductGalleryImage[]): ProductGalleryImage[] {
  return [...images].sort((a, b) => {
    if (a.is_primary && !b.is_primary) return -1
    if (!a.is_primary && b.is_primary) return 1
    return a.display_order - b.display_order
  })
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function ProductGallery({
  images,
  productName,
}: ProductGalleryProps) {
  const sorted = sortImages(images)
  const hasImages = sorted.length > 0

  // Index of the currently displayed image
  const [activeIndex, setActiveIndex] = useState(0)
  // Whether the fullscreen overlay is open
  const [isFullscreen, setIsFullscreen] = useState(false)

  const thumbnailContainerRef = useRef<HTMLDivElement>(null)

  // ── Derived active image ──────────────────────────────────────────────────

  const activeImage = hasImages ? sorted[activeIndex] : null

  // ── Navigation helpers ────────────────────────────────────────────────────

  const goTo = useCallback(
    (index: number) => {
      if (!hasImages) return
      setActiveIndex((index + sorted.length) % sorted.length)
    },
    [hasImages, sorted.length],
  )

  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo])
  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo])

  // ── Scroll active thumbnail into view ────────────────────────────────────

  useEffect(() => {
    const container = thumbnailContainerRef.current
    if (!container) return
    const thumb = container.children[activeIndex] as HTMLElement | undefined
    if (thumb) {
      thumb.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' })
    }
  }, [activeIndex])

  // ── Keyboard navigation in fullscreen ────────────────────────────────────

  useEffect(() => {
    if (!isFullscreen) return

    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setIsFullscreen(false)
      if (e.key === 'ArrowLeft') goPrev()
      if (e.key === 'ArrowRight') goNext()
    }

    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [isFullscreen, goPrev, goNext])

  // Prevent body scroll while fullscreen overlay is open
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [isFullscreen])

  // ── Keyboard handler for thumbnail buttons ────────────────────────────────

  const handleThumbKey = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      setActiveIndex(index)
    }
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Render: no-image fallback
  // ─────────────────────────────────────────────────────────────────────────

  if (!hasImages) {
    return (
      <div className="w-full space-y-3">
        {/* Placeholder main area */}
        <div className="relative w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-100 aspect-[4/3] flex flex-col items-center justify-center gap-3 text-gray-400">
          <Image size={56} strokeWidth={1.2} aria-hidden="true" />
          <p className="text-sm font-medium">No images available</p>
        </div>
      </div>
    )
  }

  // ─────────────────────────────────────────────────────────────────────────
  // Render: gallery
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      <div className="w-full space-y-3">

        {/* ── Main image ──────────────────────────────────────────────────────── */}
        <div className="group relative w-full overflow-hidden rounded-xl border border-gray-200 bg-gray-50 aspect-[4/3]">
          {activeImage && (
            <img
              key={activeImage.id}
              src={resolveUrl(activeImage.url)}
              alt={`${productName} – image ${activeIndex + 1} of ${sorted.length}`}
              className="h-full w-full object-cover"
            />
          )}

          {/* Left arrow */}
          {sorted.length > 1 && (
            <button
              type="button"
              onClick={goPrev}
              aria-label="Previous image"
              className="
                absolute left-2 top-1/2 -translate-y-1/2
                flex h-9 w-9 items-center justify-center rounded-full
                bg-white/80 shadow-md backdrop-blur-sm
                text-gray-700 hover:bg-white hover:text-gray-900
                opacity-0 group-hover:opacity-100
                transition-opacity duration-200
                focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
              "
            >
              <ChevronLeft size={20} strokeWidth={2.5} />
            </button>
          )}

          {/* Right arrow */}
          {sorted.length > 1 && (
            <button
              type="button"
              onClick={goNext}
              aria-label="Next image"
              className="
                absolute right-2 top-1/2 -translate-y-1/2
                flex h-9 w-9 items-center justify-center rounded-full
                bg-white/80 shadow-md backdrop-blur-sm
                text-gray-700 hover:bg-white hover:text-gray-900
                opacity-0 group-hover:opacity-100
                transition-opacity duration-200
                focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
              "
            >
              <ChevronRight size={20} strokeWidth={2.5} />
            </button>
          )}

          {/* Fullscreen button */}
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            aria-label="View fullscreen"
            className="
              absolute right-2 top-2
              flex h-8 w-8 items-center justify-center rounded-full
              bg-white/80 shadow-md backdrop-blur-sm
              text-gray-700 hover:bg-white hover:text-gray-900
              opacity-0 group-hover:opacity-100
              transition-opacity duration-200
              focus-visible:opacity-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
            "
          >
            <Maximize2 size={16} />
          </button>

          {/* Image counter badge */}
          {sorted.length > 1 && (
            <span
              aria-live="polite"
              className="
                absolute bottom-2 left-1/2 -translate-x-1/2
                rounded-full bg-black/50 px-2.5 py-0.5
                text-xs font-medium text-white backdrop-blur-sm
                select-none pointer-events-none
              "
            >
              {activeIndex + 1} / {sorted.length}
            </span>
          )}
        </div>

        {/* ── Thumbnail strip ──────────────────────────────────────────────────── */}
        {sorted.length > 1 && (
          <div
            ref={thumbnailContainerRef}
            role="list"
            aria-label="Product image thumbnails"
            className="
              flex gap-2
              overflow-x-auto
              pb-1
              sm:flex-wrap sm:overflow-x-visible
              scrollbar-thin scrollbar-thumb-gray-300 scrollbar-track-transparent
            "
          >
            {sorted.map((img, index) => {
              const isActive = index === activeIndex
              return (
                <button
                  key={img.id}
                  type="button"
                  role="listitem"
                  onClick={() => setActiveIndex(index)}
                  onKeyDown={(e) => handleThumbKey(e, index)}
                  aria-label={`View image ${index + 1}${img.is_primary ? ' (primary)' : ''}`}
                  aria-pressed={isActive}
                  className={`
                    relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2
                    transition-all duration-150
                    focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
                    ${
                      isActive
                        ? 'border-green-500 ring-2 ring-green-300'
                        : 'border-gray-200 hover:border-green-400 opacity-70 hover:opacity-100'
                    }
                  `}
                >
                  <img
                    src={resolveUrl(img.thumbnail_url)}
                    alt={`${productName} thumbnail ${index + 1}`}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* ── Fullscreen overlay modal ─────────────────────────────────────────── */}
      {isFullscreen && activeImage && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} – fullscreen view`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 backdrop-blur-sm"
          onClick={() => setIsFullscreen(false)}
        >
          {/* Stop propagation on the image itself so it doesn't close */}
          <div
            className="relative flex max-h-[90vh] max-w-[90vw] items-center justify-center"
            onClick={(e) => e.stopPropagation()}
          >
            <img
              src={resolveUrl(activeImage.url)}
              alt={`${productName} – fullscreen image ${activeIndex + 1} of ${sorted.length}`}
              className="max-h-[90vh] max-w-[90vw] rounded-lg object-contain shadow-2xl"
            />

            {/* Close button */}
            <button
              type="button"
              onClick={() => setIsFullscreen(false)}
              aria-label="Close fullscreen"
              className="
                absolute -top-3 -right-3
                flex h-9 w-9 items-center justify-center rounded-full
                bg-white/90 shadow-lg
                text-gray-800 hover:bg-white hover:text-black
                transition-colors
                focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
              "
            >
              <X size={18} strokeWidth={2.5} />
            </button>

            {/* Prev arrow in fullscreen */}
            {sorted.length > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goPrev() }}
                aria-label="Previous image"
                className="
                  absolute left-0 top-1/2 -translate-x-12 -translate-y-1/2
                  flex h-10 w-10 items-center justify-center rounded-full
                  bg-white/80 shadow-lg
                  text-gray-700 hover:bg-white hover:text-gray-900
                  transition-colors
                  focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
                "
              >
                <ChevronLeft size={22} strokeWidth={2.5} />
              </button>
            )}

            {/* Next arrow in fullscreen */}
            {sorted.length > 1 && (
              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); goNext() }}
                aria-label="Next image"
                className="
                  absolute right-0 top-1/2 translate-x-12 -translate-y-1/2
                  flex h-10 w-10 items-center justify-center rounded-full
                  bg-white/80 shadow-lg
                  text-gray-700 hover:bg-white hover:text-gray-900
                  transition-colors
                  focus-visible:outline focus-visible:outline-2 focus-visible:outline-green-500
                "
              >
                <ChevronRight size={22} strokeWidth={2.5} />
              </button>
            )}

            {/* Counter in fullscreen */}
            {sorted.length > 1 && (
              <span
                aria-live="polite"
                className="
                  absolute bottom-3 left-1/2 -translate-x-1/2
                  rounded-full bg-black/60 px-3 py-1
                  text-xs font-medium text-white select-none
                "
              >
                {activeIndex + 1} / {sorted.length}
              </span>
            )}
          </div>

          {/* Click-outside hint */}
          <span className="sr-only">Click outside the image or press Escape to close</span>
        </div>
      )}
    </>
  )
}
