/**
 * PhotoUpload
 *
 * Single profile photo management for a farmer.
 *
 * Features:
 * - Drag-and-drop zone (also supports click-to-browse)
 * - Accepts JPG, PNG, WebP only — shows inline error for wrong formats
 * - Rejects files > 5 MB with an inline error
 * - Previews the selected image via URL.createObjectURL before upload
 * - Displays the current profile photo when one already exists
 * - "Upload" button appears after a valid file is selected
 * - Calls POST /api/farmers/{farmerId}/profile-photo (multipart/form-data)
 * - "Remove photo" calls DELETE /api/farmers/{farmerId}/profile-photo
 * - Loading spinner during upload / removal operations
 * - Success / error toast notification after each operation
 *
 * Props:
 *   farmerId – string identifier of the farmer whose photo is being managed
 *
 * Implements Requirements: 1.3, 1.4, 1.5
 */

import {
  useRef,
  useState,
  useCallback,
  DragEvent,
  ChangeEvent,
} from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { Upload, Trash2, Image as ImageIcon } from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

/** Allowed MIME types for profile photos (Requirement 1.3) */
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

/** Allowed file extensions shown to the user */
const ALLOWED_EXTENSIONS = 'JPG, PNG, WebP'

/** Maximum file size in bytes (5 MB, Requirement 1.4) */
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024

// ─── Types ────────────────────────────────────────────────────────────────────

interface FarmerProfileResponse {
  id: number
  profile_photo_url?: string | null
  [key: string]: unknown
}

interface PhotoUploadResponse {
  success: boolean
  url?: string
  thumbnail_url?: string
  message?: string
}

interface PhotoUploadProps {
  farmerId: string
}

// ─── Utility helpers ──────────────────────────────────────────────────────────

/**
 * Validate a File against allowed MIME types and maximum size.
 * Returns an error string on failure, or null when the file is valid.
 */
function validateFile(file: File): string | null {
  if (!ALLOWED_MIME_TYPES.has(file.type)) {
    return `Unsupported format "${file.type || 'unknown'}". Please upload a ${ALLOWED_EXTENSIONS} file.`
  }
  if (file.size > MAX_FILE_SIZE_BYTES) {
    const sizeMB = (file.size / (1024 * 1024)).toFixed(1)
    return `File is ${sizeMB} MB. The maximum allowed size is 5 MB.`
  }
  return null
}

// ─── Toast notification ───────────────────────────────────────────────────────

type ToastVariant = 'success' | 'error'

interface ToastState {
  message: string
  variant: ToastVariant
}

function Toast({ toast, onDismiss }: { toast: ToastState; onDismiss: () => void }) {
  const base =
    'fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg px-4 py-3 shadow-lg text-sm font-medium transition-all'
  const colours =
    toast.variant === 'success'
      ? 'bg-green-600 text-white'
      : 'bg-red-600 text-white'

  return (
    <div className={`${base} ${colours}`} role="alert">
      <span>{toast.message}</span>
      <button
        onClick={onDismiss}
        className="ml-2 opacity-70 hover:opacity-100 transition-opacity text-lg leading-none"
        aria-label="Dismiss notification"
      >
        ×
      </button>
    </div>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function PhotoUpload({ farmerId }: PhotoUploadProps) {
  const queryClient = useQueryClient()
  const fileInputRef = useRef<HTMLInputElement>(null)

  // ── Local state ──────────────────────────────────────────────────────────────
  const [isDragOver, setIsDragOver] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [validationError, setValidationError] = useState<string | null>(null)
  const [toast, setToast] = useState<ToastState | null>(null)

  // ── Fetch current profile to get existing photo URL ──────────────────────────
  const { data: farmerProfile, isLoading: profileLoading } =
    useQuery<FarmerProfileResponse>({
      queryKey: ['farmer-profile', farmerId],
      queryFn: async () => {
        const response = await axios.get(`${API_BASE}/api/farmers/${farmerId}`)
        return response.data
      },
      enabled: !!farmerId,
      staleTime: 5 * 60 * 1000,
      retry: 1,
    })

  const currentPhotoUrl = farmerProfile?.profile_photo_url ?? null

  // ── Helper: show a toast then auto-dismiss after 4 s ─────────────────────────
  const showToast = useCallback((message: string, variant: ToastVariant) => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 4000)
  }, [])

  // ── Helper: clear selected file and revoke object URL ────────────────────────
  const clearSelection = useCallback(() => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setValidationError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }, [previewUrl])

  // ── Helper: process a File picked by any means ───────────────────────────────
  const handleFileSelected = useCallback(
    (file: File) => {
      // Revoke any previous preview
      if (previewUrl) URL.revokeObjectURL(previewUrl)

      const error = validateFile(file)
      if (error) {
        setValidationError(error)
        setSelectedFile(null)
        setPreviewUrl(null)
        return
      }

      setValidationError(null)
      setSelectedFile(file)
      setPreviewUrl(URL.createObjectURL(file))
    },
    [previewUrl],
  )

  // ── Upload mutation ───────────────────────────────────────────────────────────
  const uploadMutation = useMutation<PhotoUploadResponse, Error, File>({
    mutationFn: async (file: File) => {
      const formData = new FormData()
      formData.append('file', file)

      const response = await axios.post<PhotoUploadResponse>(
        `${API_BASE}/api/farmers/${farmerId}/profile-photo`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        },
      )
      return response.data
    },
    onSuccess: () => {
      showToast('Profile photo uploaded successfully.', 'success')
      clearSelection()
      queryClient.invalidateQueries({ queryKey: ['farmer-profile', farmerId] })
    },
    onError: (error: Error) => {
      const message =
        (error as any)?.response?.data?.detail ??
        'Upload failed. Please try again.'
      showToast(message, 'error')
    },
  })

  // ── Remove mutation ───────────────────────────────────────────────────────────
  const removeMutation = useMutation<void, Error>({
    mutationFn: async () => {
      await axios.delete(
        `${API_BASE}/api/farmers/${farmerId}/profile-photo`,
      )
    },
    onSuccess: () => {
      showToast('Profile photo removed.', 'success')
      queryClient.invalidateQueries({ queryKey: ['farmer-profile', farmerId] })
    },
    onError: (error: Error) => {
      const message =
        (error as any)?.response?.data?.detail ??
        'Failed to remove photo. Please try again.'
      showToast(message, 'error')
    },
  })

  const isBusy = uploadMutation.isPending || removeMutation.isPending

  // ── Drag-and-drop handlers ────────────────────────────────────────────────────
  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(true)
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault()
    e.stopPropagation()
    setIsDragOver(false)

    const file = e.dataTransfer.files[0]
    if (file) handleFileSelected(file)
  }

  // ── Click-to-browse handler ───────────────────────────────────────────────────
  const handleInputChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) handleFileSelected(file)
  }

  const openFilePicker = () => {
    if (!isBusy) fileInputRef.current?.click()
  }

  // ── Render ────────────────────────────────────────────────────────────────────
  return (
    <div className="w-full max-w-sm space-y-4">
      {/* ── Current photo display ─────────────────────────────────────────────── */}
      {!previewUrl && currentPhotoUrl && (
        <div className="flex flex-col items-center gap-3">
          <img
            src={
              currentPhotoUrl.startsWith('http')
                ? currentPhotoUrl
                : `${API_BASE}${currentPhotoUrl}`
            }
            alt="Current profile photo"
            className="w-32 h-32 rounded-full object-cover border-4 border-green-200 shadow"
          />
          <p className="text-xs text-gray-500">Current profile photo</p>
          <button
            type="button"
            onClick={() => removeMutation.mutate()}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium text-red-600 border border-red-300 rounded-lg hover:bg-red-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            {removeMutation.isPending ? (
              <Spinner />
            ) : (
              <Trash2 size={15} />
            )}
            Remove photo
          </button>
        </div>
      )}

      {/* ── Drag-and-drop zone ────────────────────────────────────────────────── */}
      {!previewUrl && (
        <div
          role="button"
          tabIndex={isBusy ? -1 : 0}
          aria-label="Upload profile photo — drag and drop or click to browse"
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
          onClick={openFilePicker}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') openFilePicker()
          }}
          className={`
            relative flex flex-col items-center justify-center gap-3
            rounded-xl border-2 border-dashed p-8 text-center
            cursor-pointer transition-colors select-none
            ${isDragOver
              ? 'border-green-500 bg-green-50 text-green-700'
              : 'border-gray-300 bg-gray-50 text-gray-500 hover:border-green-400 hover:bg-green-50 hover:text-green-700'
            }
            ${isBusy ? 'opacity-60 cursor-not-allowed' : ''}
          `}
        >
          <ImageIcon size={36} className="opacity-60" />
          <div className="space-y-1">
            <p className="text-sm font-medium">
              {isDragOver ? 'Drop to select' : 'Drag & drop your photo here'}
            </p>
            <p className="text-xs opacity-70">
              or{' '}
              <span className="underline underline-offset-2">click to browse</span>
            </p>
          </div>
          <p className="text-xs opacity-60">
            {ALLOWED_EXTENSIONS} · max 5 MB
          </p>

          {/* Hidden native file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            className="sr-only"
            aria-hidden="true"
            tabIndex={-1}
            onChange={handleInputChange}
            disabled={isBusy}
          />
        </div>
      )}

      {/* ── Preview of selected (not-yet-uploaded) file ───────────────────────── */}
      {previewUrl && selectedFile && (
        <div className="flex flex-col items-center gap-3">
          <img
            src={previewUrl}
            alt="Preview of selected photo"
            className="w-32 h-32 rounded-full object-cover border-4 border-green-300 shadow"
          />
          <p className="text-xs text-gray-500 text-center">
            {selectedFile.name}{' '}
            <span className="text-gray-400">
              ({(selectedFile.size / (1024 * 1024)).toFixed(2)} MB)
            </span>
          </p>

          {/* Action row */}
          <div className="flex items-center gap-2">
            {/* Upload button */}
            <button
              type="button"
              onClick={() => uploadMutation.mutate(selectedFile)}
              disabled={isBusy}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {uploadMutation.isPending ? (
                <>
                  <Spinner />
                  Uploading…
                </>
              ) : (
                <>
                  <Upload size={15} />
                  Upload
                </>
              )}
            </button>

            {/* Cancel selection */}
            <button
              type="button"
              onClick={clearSelection}
              disabled={isBusy}
              className="px-4 py-2 text-sm font-medium text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {/* ── Validation error message ──────────────────────────────────────────── */}
      {validationError && (
        <p
          role="alert"
          className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-2"
        >
          {validationError}
        </p>
      )}

      {/* ── Profile loading state ─────────────────────────────────────────────── */}
      {profileLoading && (
        <div className="flex justify-center py-4">
          <Spinner className="text-green-600" size={24} />
        </div>
      )}

      {/* ── Toast notification ────────────────────────────────────────────────── */}
      {toast && (
        <Toast toast={toast} onDismiss={() => setToast(null)} />
      )}
    </div>
  )
}

// ─── Spinner sub-component ────────────────────────────────────────────────────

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
