import { useState } from 'react'
import axios from 'axios'
import { Edit2, Save, X, AlertTriangle, Package } from 'lucide-react'

const API_BASE = 'http://localhost:8000'

// ── Types ──────────────────────────────────────────────────────────────────────

interface InventoryManagerProps {
  productId: string
  initialPrice: number
  initialQuantity: number
  lowStockThreshold?: number
  onUpdate?: () => void
}

type EditField = 'price' | 'quantity' | null

interface ValidationErrors {
  price?: string
  quantity?: string
}

// ── Helpers ────────────────────────────────────────────────────────────────────

function getStockStatus(quantity: number, threshold: number): 'in_stock' | 'low_stock' | 'out_of_stock' {
  if (quantity === 0) return 'out_of_stock'
  if (quantity < threshold) return 'low_stock'
  return 'in_stock'
}

function validate(field: 'price' | 'quantity', raw: string): string | undefined {
  const val = Number(raw)
  if (field === 'price') {
    if (raw.trim() === '' || isNaN(val)) return 'Price is required.'
    if (val <= 0) return 'Price must be greater than 0.'
  }
  if (field === 'quantity') {
    if (raw.trim() === '' || isNaN(val)) return 'Quantity is required.'
    if (!Number.isInteger(val)) return 'Quantity must be a whole number.'
    if (val < 0) return 'Quantity must be 0 or more.'
  }
  return undefined
}

// ── Toast ──────────────────────────────────────────────────────────────────────

interface ToastProps {
  message: string
  onClose: () => void
}

function SuccessToast({ message, onClose }: ToastProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-6 right-6 z-50 flex items-center gap-3 rounded-lg bg-green-600 px-4 py-3 text-white shadow-lg"
    >
      <Package size={18} className="shrink-0" />
      <span className="text-sm font-medium">{message}</span>
      <button
        onClick={onClose}
        aria-label="Dismiss notification"
        className="ml-2 rounded p-0.5 hover:bg-green-700 focus:outline-none focus:ring-2 focus:ring-white"
      >
        <X size={16} />
      </button>
    </div>
  )
}

// ── Main component ─────────────────────────────────────────────────────────────

export default function InventoryManager({
  productId,
  initialPrice,
  initialQuantity,
  lowStockThreshold = 10,
  onUpdate,
}: InventoryManagerProps) {
  const [price, setPrice] = useState<number>(initialPrice)
  const [quantity, setQuantity] = useState<number>(initialQuantity)

  const [editField, setEditField] = useState<EditField>(null)
  const [draftValue, setDraftValue] = useState<string>('')
  const [errors, setErrors] = useState<ValidationErrors>({})

  const [isSaving, setIsSaving] = useState(false)
  const [toast, setToast] = useState<string | null>(null)

  const stockStatus = getStockStatus(quantity, lowStockThreshold)

  // ── Badge styling ────────────────────────────────────────────────────────────

  const badgeStyles: Record<typeof stockStatus, string> = {
    in_stock: 'bg-green-100 text-green-800',
    low_stock: 'bg-yellow-100 text-yellow-800',
    out_of_stock: 'bg-red-100 text-red-700',
  }

  const badgeLabels: Record<typeof stockStatus, string> = {
    in_stock: 'In Stock',
    low_stock: 'Low Stock',
    out_of_stock: 'Out of Stock',
  }

  // ── Edit helpers ─────────────────────────────────────────────────────────────

  function startEdit(field: 'price' | 'quantity') {
    setEditField(field)
    setDraftValue(field === 'price' ? String(price) : String(quantity))
    setErrors({})
  }

  function cancelEdit() {
    setEditField(null)
    setDraftValue('')
    setErrors({})
  }

  async function handleSave() {
    if (!editField) return

    const error = validate(editField, draftValue)
    if (error) {
      setErrors({ [editField]: error })
      return
    }

    const numericValue = Number(draftValue)
    const payload =
      editField === 'price'
        ? { price_per_unit: numericValue }
        : { available_quantity: Math.floor(numericValue) }

    setIsSaving(true)
    try {
      await axios.put(`${API_BASE}/api/products/${productId}`, payload)

      if (editField === 'price') {
        setPrice(numericValue)
      } else {
        setQuantity(Math.floor(numericValue))
      }

      setToast(editField === 'price' ? 'Price updated successfully.' : 'Quantity updated successfully.')
      setEditField(null)
      setDraftValue('')
      onUpdate?.()
    } catch (err) {
      const message =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? String(err.response.data.detail)
          : 'Failed to save changes. Please try again.'
      setErrors({ [editField]: message })
    } finally {
      setIsSaving(false)
    }
  }

  function handleDraftChange(value: string) {
    setDraftValue(value)
    if (editField) {
      const error = validate(editField, value)
      setErrors({ [editField]: error })
    }
  }

  // ── Row renderer ─────────────────────────────────────────────────────────────

  function renderRow(
    label: string,
    field: 'price' | 'quantity',
    displayValue: string,
  ) {
    const isEditing = editField === field
    const error = errors[field]

    return (
      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium text-gray-500">{label}</span>
          {!isEditing && (
            <button
              onClick={() => startEdit(field)}
              aria-label={`Edit ${label}`}
              className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <Edit2 size={15} />
            </button>
          )}
        </div>

        {isEditing ? (
          <div className="flex items-center gap-2">
            <span className="text-gray-500">{field === 'price' ? '₹' : '#'}</span>
            <input
              type="number"
              value={draftValue}
              onChange={(e) => handleDraftChange(e.target.value)}
              min={field === 'quantity' ? 0 : 0.01}
              step={field === 'price' ? '0.01' : '1'}
              autoFocus
              aria-label={`New ${label}`}
              className={`w-32 rounded border px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-green-500 ${
                error ? 'border-red-400' : 'border-gray-300'
              }`}
            />
            <button
              onClick={handleSave}
              disabled={isSaving}
              aria-label="Save changes"
              className="flex items-center gap-1 rounded bg-green-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-green-700 disabled:opacity-60 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              {isSaving ? (
                <svg
                  className="h-3.5 w-3.5 animate-spin"
                  fill="none"
                  viewBox="0 0 24 24"
                  aria-hidden="true"
                >
                  <circle
                    className="opacity-25"
                    cx="12"
                    cy="12"
                    r="10"
                    stroke="currentColor"
                    strokeWidth="4"
                  />
                  <path
                    className="opacity-75"
                    fill="currentColor"
                    d="M4 12a8 8 0 018-8v8H4z"
                  />
                </svg>
              ) : (
                <Save size={13} />
              )}
              {isSaving ? 'Saving…' : 'Save'}
            </button>
            <button
              onClick={cancelEdit}
              disabled={isSaving}
              aria-label="Cancel editing"
              className="rounded p-1.5 text-gray-500 hover:bg-gray-100 hover:text-gray-700 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-green-500"
            >
              <X size={14} />
            </button>
          </div>
        ) : (
          <span className="text-lg font-semibold text-gray-900">{displayValue}</span>
        )}

        {isEditing && error && (
          <p className="text-xs text-red-600" role="alert">
            {error}
          </p>
        )}
      </div>
    )
  }

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
      {/* Header */}
      <div className="mb-4 flex items-center gap-2">
        <Package size={20} className="text-green-600" />
        <h3 className="text-base font-semibold text-gray-800">Inventory</h3>
        <span
          className={`ml-auto inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${badgeStyles[stockStatus]}`}
        >
          {badgeLabels[stockStatus]}
        </span>
      </div>

      {/* Low stock warning banner */}
      {stockStatus === 'low_stock' && (
        <div
          role="alert"
          className="mb-4 flex items-start gap-2 rounded-lg bg-yellow-50 px-3 py-2.5 text-yellow-800"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0 text-yellow-600" />
          <p className="text-xs leading-snug">
            <span className="font-semibold">Low stock warning.</span> Only{' '}
            {quantity} unit{quantity !== 1 ? 's' : ''} remaining (threshold:{' '}
            {lowStockThreshold}).
          </p>
        </div>
      )}

      {/* Fields */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        {renderRow('Current Price (₹)', 'price', `₹${price.toFixed(2)}`)}
        {renderRow('Available Quantity', 'quantity', String(quantity))}

        {/* Low stock threshold (read-only display) */}
        <div className="flex flex-col gap-1">
          <span className="text-sm font-medium text-gray-500">Low Stock Threshold</span>
          <span className="text-lg font-semibold text-gray-900">{lowStockThreshold} units</span>
        </div>
      </div>

      {/* Success toast */}
      {toast && (
        <SuccessToast message={toast} onClose={() => setToast(null)} />
      )}
    </div>
  )
}
