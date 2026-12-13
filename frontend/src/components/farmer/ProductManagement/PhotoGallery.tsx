/**
 * PhotoGallery
 *
 * Multi-photo management for a single product.
 *
 * Features:
 * - Large preview of the currently selected/active photo above a thumbnail grid
 * - Each thumbnail has an ✕ remove button — DELETE /api/products/{id}/photos/{photoId}
 * - "Upload new photos" button opens a hidden file input (multi-select, JPG/PNG/WebP, ≤ 10 MB each)
 * - After file selection, uploads via POST /api/products/{id}/photos (multipart/form-data)
 * - Enforces 1–5 photo limit — shows an error when the user would exceed 5 total
 * - Shows a star badge on the primary photo (is_primary === true)
 * - Loading spinner during upload and delete operations
 * - "No photos yet" empty state when photos array is empty
 *
 * Props:
 *   productId     – string ID of the product being managed
 *   photos        – current array of product photos (passed in from parent)
 *   onPhotosChange – callback to trigger a refetch in the parent after mutations
 *
 * Implements Requirements: 2.1, 2.2, 2.3, 2.4, 2.5
 */

import {
  useRef,
  useState,
  useCallback,
  ChangeEvent,
} from 'react'
import axios from 'axios'
import { Upload, X, Star, Image as ImageIcon } from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

/** Allowed MIME types for product photos */
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

/** Human-readable label for allowed types */
const ALLOWED_EXTENSIONS = 'JPG, PNG, WebP'

/** Maximum file size per photo: 10 MB */
const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024

/** Maximum photos per product */
const MAX_PHOTOS = 5

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ProductPhoto {
  id: string
  thumbnail_url: string
  url: string
  is_primary: boolean
  display_order: number
}

interface PhotoGalleryProps {
  productId: string
  photos: ProductPhoto[]
  onPhotosChange: () => void
}

// ─── Utility helpers ──────────────────────────────────────────────────────────

/**
 * Validate a File against allowed MIME types and maximum size.
 * Returns an error string on failure, or null when valid.
 */
function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return `"${file.name}" has an unsupported format. Only ${ALLOWED_EXTENSIONS} files are allowed.`
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1)
    return `"${file.name}" is ${sizeMB} MB. The maximum allowed size is 10 MB.`
  }
  return null
}

/** Resolve a photo URL to an absolute URL, prepending API_BASE when needed. */
function resolveUrl(url: string): string {
  return url.startsWith('http') ? url : `${API_BASE}${url}`
}

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner({
  size = 16,
  className = '',
}: {
  size?: number
  className?: string
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`animate-spin ${className}`}
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function PhotoGallery({
  productId,
  photos,
  onPhotosChange,
}: PhotoGalleryProps) {
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Local state ──────────────────────────────────────────────────────────────
  const [activePhotoId, setActivePhotoId] = useState<string | null>(
    () => photos.find((p) => p.is_primary)?.id ?? photos[0]?.id ?? null,
  )
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)

  const isBusy = isUploading || deletingId !== null

  // ── Derived: currently active photo ──────────────────────────────────────────
  const activePhoto =
    photos.find((p) => p.id === activePhotoId) ??
    photos.find((p) => p.is_primary) ??
    photos[0] ??
    null

  // ── File picker ───────────────────────────────────────────────────────────────
  const openFilePicker = useCallback(() => {
    if (!isBusy) fileInputRef.current?.click()
  }, [isBusy])

  // ── Handle file selection ─────────────────────────────────────────────────────
  const handleFileChange = useCallback(
    async (e: ChangeEvent<HTMLInputElement>) => {
      const rawFiles = Array.from(e.target.files ?? [])
      // Reset input so selecting the same file again still triggers onChange
      if (fileInputRef.current) fileInputRef.current.value = ''

      if (rawFiles.length === 0) return

      setErrorMessage(null)

      // ── Validate count constraint ────────────────────────────────────────────
      const totalAfterUpload = photos.length + rawFiles.length
      if (totalAfterUpload > MAX_PHOTOS) {
        const remaining = MAX_PHOTOS - photos.length
        if (remaining <= 0) {
          setErrorMessage(
            `You already have ${photos.length} photo${photos.length !== 1 ? 's' : ''}. The maximum is ${MAX_PHOTOS}.`,
          )
          return
        }
        setErrorMessage(
          `You can only upload ${remaining} more photo${remaining !== 1 ? 's' : ''} (maximum ${MAX_PHOTOS} per product). ` +
            `Please select fewer files.`,
        )
        return
      }

      // ── Validate each file ───────────────────────────────────────────────────
      for (const file of rawFiles) {
        const err = validateFile(file)
        if (err) {
          setErrorMessage(err)
          return
        }
      }

      // ── Upload sequentially to preserve order ────────────────────────────────
      setIsUploading(true)
      let firstNewId: string | null = null

      try {
        for (const file of rawFiles) {
          const formData = new FormData()
          formData.append('file', file)

          const response = await axios.post<{ id: string; url: string; thumbnail_url: string; is_primary: boolean; display_order: number }>(
            `${API_BASE}/api/products/${productId}/photos`,
            formData,
            { headers: { 'Content-Type': 'multipart/form-data' } },
          )

          if (!firstNewId && response.data?.id) {
            firstNewId = response.data.id
          }
        }

        // Switch the active preview to the first newly uploaded photo
        if (firstNewId) setActivePhotoId(firstNewId)

        onPhotosChange()
      } catch (err: any) {
        const detail =
          err?.response?.data?.detail ??
          'Upload failed. Please try again.'
        setErrorMessage(detail)
      } finally {
        setIsUploading(false)
      }
    },
    [photos, productId, onPhotosChange],
  )

  // ── Delete a photo ────────────────────────────────────────────────────────────
  const handleDelete = useCallback(
    async (photoId: string) => {
      if (isBusy) return

      setErrorMessage(null)
      setDeletingId(photoId)

      try {
        await axios.delete(
          `${API_BASE}/api/products/${productId}/photos/${photoId}`,
        )

        // If the deleted photo was active, fall back to primary or first remaining
        if (activePhotoId === photoId) {
          const remaining = photos.filter((p) => p.id !== photoId)
          setActivePhotoId(
            remaining.find((p) => p.is_primary)?.id ?? remaining[0]?.id ?? null,
          )
        }

        onPhotosChange()
      } catch (err: any) {
        const detail =
          err?.response?.data?.detail ??
          'Failed to remove photo. Please try again.'
        setErrorMessage(detail)
      } finally {
        setDeletingId(null)
      }
    },
    [isBusy, activePhotoId, photos, productId, onPhotosChange],
  )

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full space-y-4">

      {/* ── Error banner ──────────────────────────────────────────────────────── */}
      {errorMessage && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          <span className="mt-0.5 shrink-0">⚠</span>
          <span>{errorMessage}</span>
          <button
            type="button"
            onClick={() => setErrorMessage(null)}
            className="ml-auto shrink-0 text-red-500 hover:text-red-700 transition-colors"
            aria-label="Dismiss error"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* ── Main preview ──────────────────────────────────────────────────────── */}
      {activePhoto ? (
        <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-50 aspect-[4/3]">
          <img
            src={resolveUrl(activePhoto.url)}
            alt="Product photo preview"
            className="h-full w-full object-contain"
          />

          {/* Primary badge on main preview */}
          {activePhoto.is_primary && (
            <span className="absolute top-2 left-2 inline-flex items-center gap-1 rounded-full bg-yellow-400 px-2 py-0.5 text-xs font-semibold text-yellow-900 shadow">
              <Star size={11} fill="currentColor" />
              Primary
            </span>
          )}

          {/* Upload overlay spinner */}
          {isUploading && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-white/70 backdrop-blur-sm">
              <Spinner size={32} className="text-green-600" />
              <span className="text-sm font-medium text-green-700">Uploading…</span>
            </div>
          )}
        </div>
      ) : (
        /* ── Empty state ──────────────────────────────────────────────────────── */
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 py-16 text-gray-400">
          {isUploading ? (
            <>
              <Spinner size={36} className="text-green-500" />
              <span className="text-sm font-medium text-green-600">Uploading…</span>
            </>
          ) : (
            <>
              <ImageIcon size={48} strokeWidth={1.5} />
              <p className="text-sm font-medium">No photos yet</p>
              <p className="text-xs text-gray-400">
                Upload up to {MAX_PHOTOS} photos ({ALLOWED_EXTENSIONS}, max 10 MB each)
              </p>
            </>
          )}
        </div>
      )}

      {/* ── Thumbnail strip ───────────────────────────────────────────────────── */}
      {photos.length > 0 && (
        <div className="flex gap-2 flex-wrap">
          {photos
            .slice()
            .sort((a, b) => a.display_order - b.display_order)
            .map((photo) => {
              const isActive = photo.id === activePhoto?.id
              const isDeleting = deletingId === photo.id

              return (
                <div
                  key={photo.id}
                  className={`
                    group relative h-20 w-20 shrink-0 overflow-hidden rounded-lg border-2
                    cursor-pointer transition-all
                    ${isActive
                      ? 'border-green-500 ring-2 ring-green-300'
                      : 'border-gray-200 hover:border-green-400'
                    }
                  `}
                  onClick={() => !isBusy && setActivePhotoId(photo.id)}
                  role="button"
                  tabIndex={isBusy ? -1 : 0}
                  aria-label={`View photo ${photo.display_order + 1}${photo.is_primary ? ' (primary)' : ''}`}
                  onKeyDown={(e) => {
                    if ((e.key === 'Enter' || e.key === ' ') && !isBusy) {
                      setActivePhotoId(photo.id)
                    }
                  }}
                >
                  {/* Thumbnail image */}
                  <img
                    src={resolveUrl(photo.thumbnail_url)}
                    alt={`Product thumbnail ${photo.display_order + 1}`}
                    className="h-full w-full object-cover"
                  />

                  {/* Primary star badge */}
                  {photo.is_primary && (
                    <span
                      className="absolute bottom-0.5 left-0.5 rounded-full bg-yellow-400 p-0.5 shadow"
                      title="Primary photo"
                    >
                      <Star size={10} fill="currentColor" className="text-yellow-900" />
                    </span>
                  )}

                  {/* Delete button */}
                  {isDeleting ? (
                    <div className="absolute inset-0 flex items-center justify-center bg-white/70">
                      <Spinner size={16} className="text-red-500" />
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation()
                        handleDelete(photo.id)
                      }}
                      disabled={isBusy}
                      aria-label={`Remove photo ${photo.display_order + 1}`}
                      className="
                        absolute top-0.5 right-0.5
                        flex h-5 w-5 items-center justify-center rounded-full
                        bg-red-500 text-white shadow
                        opacity-0 group-hover:opacity-100
                        disabled:cursor-not-allowed
                        transition-opacity
                      "
                    >
                      <X size={11} strokeWidth={3} />
                    </button>
                  )}
                </div>
              )
            })}
        </div>
      )}

      {/* ── Upload button ─────────────────────────────────────────────────────── */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={openFilePicker}
          disabled={isBusy || photos.length >= MAX_PHOTOS}
          className="
            inline-flex items-center gap-2
            rounded-lg border border-green-600 bg-white
            px-4 py-2 text-sm font-semibold text-green-700
            hover:bg-green-50 active:bg-green-100
            disabled:cursor-not-allowed disabled:opacity-50
            transition-colors
          "
        >
          {isUploading ? (
            <>
              <Spinner size={15} />
              Uploading…
            </>
          ) : (
            <>
              <Upload size={15} />
              Upload new photos
            </>
          )}
        </button>

        {/* Photo count indicator */}
        <span className="text-xs text-gray-500">
          {photos.length} / {MAX_PHOTOS} photos
          {photos.length >= MAX_PHOTOS && (
            <span className="ml-1 text-amber-600 font-medium">(limit reached)</span>
          )}
        </span>

        {/* Hidden file input */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          className="sr-only"
          aria-hidden="true"
          tabIndex={-1}
          onChange={handleFileChange}
          disabled={isBusy}
        />
      </div>
    </div>
  )
}
