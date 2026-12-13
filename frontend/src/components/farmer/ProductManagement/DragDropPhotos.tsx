/**
 * DragDropPhotos
 *
 * Reorder product photos via HTML5 drag-and-drop.
 *
 * Features:
 * - Displays photos as a responsive grid of draggable thumbnail cards
 * - Native HTML5 drag API — no external DnD library required
 * - Dragged card gets reduced opacity; drop target gets a highlighted border
 * - After reordering, a "Save order" button appears
 * - "Save order" is disabled when the order matches the last saved state
 * - Calls PUT /api/products/{productId}/photos with the new ordered photo ID list
 * - Loading spinner on the Save button while submitting
 * - Success / error toast notification after save
 * - Calls onOrderSaved() prop callback on successful save
 *
 * Props:
 *   productId    – string ID of the product whose photos are being reordered
 *   photos       – initial list of photos (id, thumbnail_url, display_order)
 *   onOrderSaved – callback invoked after a successful save
 *
 * Implements Requirements: 10.4
 */

import { useState, useRef, useCallback, useEffect, DragEvent } from 'react'
import axios from 'axios'
import { GripVertical } from 'lucide-react'

// ─── Constants ────────────────────────────────────────────────────────────────

const API_BASE = 'http://localhost:8000'

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ProductPhoto {
  id: string
  thumbnail_url: string
  display_order: number
}

export interface DragDropPhotosProps {
  productId: string
  photos: ProductPhoto[]
  onOrderSaved: () => void
}

type ToastVariant = 'success' | 'error'

interface ToastState {
  message: string
  variant: ToastVariant
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** Returns true when two ordered ID arrays are identical. */
function orderEquals(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false
  return a.every((id, i) => id === b[i])
}

/** Reorders an array by moving the item at `from` in front of the item at `to`. */
function reorder<T>(list: T[], from: number, to: number): T[] {
  if (from === to) return list
  const result = [...list]
  const [moved] = result.splice(from, 1)
  result.splice(to, 0, moved)
  return result
}

// ─── Toast notification ───────────────────────────────────────────────────────

function Toast({
  toast,
  onDismiss,
}: {
  toast: ToastState
  onDismiss: () => void
}) {
  const base =
    'fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-lg px-4 py-3 shadow-lg text-sm font-medium transition-all'
  const colours =
    toast.variant === 'success'
      ? 'bg-green-600 text-white'
      : 'bg-red-600 text-white'

  return (
    <div className={`${base} ${colours}`} role="alert" aria-live="polite">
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

// ─── Spinner ──────────────────────────────────────────────────────────────────

function Spinner({ size = 16 }: { size?: number }) {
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
      className="animate-spin"
      aria-hidden="true"
    >
      <path d="M21 12a9 9 0 1 1-6.219-8.56" />
    </svg>
  )
}

// ─── Main component ────────────────────────────────────────────────────────────

export default function DragDropPhotos({
  productId,
  photos,
  onOrderSaved,
}: DragDropPhotosProps) {
  // Sort incoming photos by display_order so the initial list is predictable.
  const sorted = [...photos].sort((a, b) => a.display_order - b.display_order)

  const [items, setItems] = useState<ProductPhoto[]>(sorted)
  const [savedOrder, setSavedOrder] = useState<string[]>(sorted.map((p) => p.id))

  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  // Keep state in sync if the parent re-provides photos (e.g. after a refresh).
  useEffect(() => {
    const newSorted = [...photos].sort((a, b) => a.display_order - b.display_order)
    setItems(newSorted)
    setSavedOrder(newSorted.map((p) => p.id))
  }, [photos])

  // ── Drag state ────────────────────────────────────────────────────────────────

  /** Index of the card currently being dragged. */
  const dragIndexRef = useRef<number | null>(null)
  /** Index of the card the dragged item is hovering over. */
  const [dropTargetIndex, setDropTargetIndex] = useState<number | null>(null)
  /** Index of the card being dragged (tracked in state for opacity styling). */
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null)

  // ── Toast helper ──────────────────────────────────────────────────────────────

  const showToast = useCallback((message: string, variant: ToastVariant) => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 4000)
  }, [])

  // ── Drag handlers ─────────────────────────────────────────────────────────────

  const handleDragStart = (e: DragEvent<HTMLDivElement>, index: number) => {
    dragIndexRef.current = index
    setDraggingIndex(index)
    // Required for Firefox
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', String(index))
  }

  const handleDragOver = (e: DragEvent<HTMLDivElement>, index: number) => {
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    if (dragIndexRef.current !== null && dragIndexRef.current !== index) {
      setDropTargetIndex(index)
    }
  }

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    // Only clear the target when leaving the card entirely (not just a child).
    if (!e.currentTarget.contains(e.relatedTarget as Node)) {
      setDropTargetIndex(null)
    }
  }

  const handleDrop = (e: DragEvent<HTMLDivElement>, toIndex: number) => {
    e.preventDefault()
    const fromIndex = dragIndexRef.current
    if (fromIndex === null || fromIndex === toIndex) {
      setDropTargetIndex(null)
      setDraggingIndex(null)
      dragIndexRef.current = null
      return
    }

    setItems((prev) => reorder(prev, fromIndex, toIndex))
    setDropTargetIndex(null)
    setDraggingIndex(null)
    dragIndexRef.current = null
  }

  const handleDragEnd = () => {
    setDraggingIndex(null)
    setDropTargetIndex(null)
    dragIndexRef.current = null
  }

  // ── Save order ────────────────────────────────────────────────────────────────

  const currentOrder = items.map((p) => p.id)
  const hasChanged = !orderEquals(currentOrder, savedOrder)

  const handleSaveOrder = async () => {
    setIsSaving(true)
    try {
      await axios.put(`${API_BASE}/api/products/${productId}/photos`, {
        photo_ids: currentOrder,
      })
      setSavedOrder(currentOrder)
      showToast('Photo order saved successfully.', 'success')
      onOrderSaved()
    } catch (err: unknown) {
      const detail =
        (err as any)?.response?.data?.detail ??
        'Failed to save photo order. Please try again.'
      showToast(detail, 'error')
    } finally {
      setIsSaving(false)
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────────

  if (items.length === 0) {
    return (
      <p className="text-sm text-gray-500 italic">
        No photos to reorder yet.
      </p>
    )
  }

  return (
    <div className="space-y-4">
      {/* ── Photo grid ──────────────────────────────────────────────────────── */}
      <div
        className="flex flex-wrap gap-3"
        role="list"
        aria-label="Draggable product photos"
      >
        {items.map((photo, index) => {
          const isDragging = draggingIndex === index
          const isDropTarget =
            dropTargetIndex === index && draggingIndex !== index

          return (
            <div
              key={photo.id}
              role="listitem"
              draggable
              onDragStart={(e) => handleDragStart(e, index)}
              onDragOver={(e) => handleDragOver(e, index)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, index)}
              onDragEnd={handleDragEnd}
              aria-label={`Photo ${index + 1} of ${items.length}. Drag to reorder.`}
              className={[
                // Base card
                'relative flex flex-col items-center justify-between',
                'w-28 h-32 rounded-lg border-2 overflow-hidden',
                'cursor-grab active:cursor-grabbing select-none',
                'bg-white shadow-sm transition-all duration-150',
                // Dragging: reduce opacity
                isDragging ? 'opacity-40 shadow-none' : 'opacity-100',
                // Drop target: highlighted border
                isDropTarget
                  ? 'border-green-500 ring-2 ring-green-400 ring-offset-1'
                  : 'border-gray-200 hover:border-gray-300',
              ].join(' ')}
            >
              {/* Thumbnail */}
              <img
                src={
                  photo.thumbnail_url.startsWith('http')
                    ? photo.thumbnail_url
                    : `${API_BASE}${photo.thumbnail_url}`
                }
                alt={`Product photo ${index + 1}`}
                className="w-full flex-1 object-cover"
                draggable={false}
              />

              {/* Drag handle bar */}
              <div className="w-full flex items-center justify-center gap-1 px-2 py-1 bg-gray-50 border-t border-gray-100">
                <GripVertical
                  size={14}
                  className="text-gray-400 shrink-0"
                  aria-hidden="true"
                />
                <span className="text-xs text-gray-400 font-medium leading-none">
                  {index + 1}
                </span>
              </div>
            </div>
          )
        })}
      </div>

      {/* ── Save order button ────────────────────────────────────────────────── */}
      <button
        type="button"
        onClick={handleSaveOrder}
        disabled={!hasChanged || isSaving}
        className={[
          'inline-flex items-center gap-2 px-5 py-2.5',
          'text-sm font-semibold rounded-lg transition-colors',
          hasChanged && !isSaving
            ? 'bg-green-600 text-white hover:bg-green-700 cursor-pointer'
            : 'bg-gray-100 text-gray-400 cursor-not-allowed',
        ].join(' ')}
        aria-busy={isSaving}
      >
        {isSaving && <Spinner size={15} />}
        {isSaving ? 'Saving…' : 'Save order'}
      </button>

      {/* ── Toast notification ───────────────────────────────────────────────── */}
      {toast && <Toast toast={toast} onDismiss={() => setToast(null)} />}
    </div>
  )
}
