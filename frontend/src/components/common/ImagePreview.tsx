import { useState, useRef, useEffect } from 'react'
import { Image, AlertCircle } from 'lucide-react'

/**
 * ImagePreview Component
 *
 * A lightweight image display component with lazy loading, error handling, and loading skeleton.
 * Features:
 * - Lazy loads images using Intersection Observer API
 * - Shows skeleton loader during image load
 * - Displays error placeholder with icon if image fails to load
 * - Accepts custom fallback content
 * - Fully responsive with Tailwind CSS
 *
 * @example
 * ```tsx
 * <ImagePreview
 *   src="https://example.com/image.jpg"
 *   alt="Product thumbnail"
 *   width={150}
 *   height={150}
 *   className="rounded-lg"
 * />
 * ```
 */

export interface ImagePreviewProps {
  src: string
  alt: string
  width?: number
  height?: number
  className?: string
  fallback?: React.ReactNode
}

type LoadingState = 'idle' | 'loading' | 'loaded' | 'error'

export default function ImagePreview({
  src,
  alt,
  width = 150,
  height = 150,
  className = '',
  fallback,
}: ImagePreviewProps) {
  const [loadingState, setLoadingState] = useState<LoadingState>('idle')
  const [shouldLoad, setShouldLoad] = useState(false)
  const imgRef = useRef<HTMLImageElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)

  // Setup Intersection Observer for lazy loading
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setShouldLoad(true)
            observer.unobserve(entry.target)
          }
        })
      },
      {
        rootMargin: '50px', // Start loading 50px before the image enters viewport
        threshold: 0,
      }
    )

    if (containerRef.current) {
      observer.observe(containerRef.current)
    }

    return () => {
      observer.disconnect()
    }
  }, [])

  // Handle image load
  const handleLoad = () => {
    setLoadingState('loaded')
  }

  // Handle image error
  const handleError = () => {
    setLoadingState('error')
  }

  // Set loading state when shouldLoad changes
  useEffect(() => {
    if (shouldLoad && loadingState === 'idle') {
      setLoadingState('loading')
    }
  }, [shouldLoad, loadingState])

  const containerStyle = {
    width: `${width}px`,
    height: `${height}px`,
  }

  return (
    <div
      ref={containerRef}
      className={`relative overflow-hidden bg-gray-100 rounded-lg flex items-center justify-center ${className}`}
      style={containerStyle}
    >
      {/* Loading Skeleton */}
      {loadingState === 'loading' && (
        <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-pulse" />
      )}

      {/* Loaded Image */}
      {shouldLoad && (
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          onLoad={handleLoad}
          onError={handleError}
          className={`w-full h-full object-cover transition-opacity duration-300 ${
            loadingState === 'loaded' ? 'opacity-100' : 'opacity-0'
          }`}
        />
      )}

      {/* Error State */}
      {loadingState === 'error' && (
        <div className="absolute inset-0 bg-gray-100 flex flex-col items-center justify-center gap-2 p-4">
          {fallback ? (
            fallback
          ) : (
            <>
              <AlertCircle size={32} className="text-gray-400" />
              <p className="text-xs text-gray-500 text-center">Failed to load</p>
            </>
          )}
        </div>
      )}

      {/* Idle State - Show placeholder icon */}
      {loadingState === 'idle' && (
        <div className="flex items-center justify-center text-gray-300">
          <Image size={32} />
        </div>
      )}
    </div>
  )
}
