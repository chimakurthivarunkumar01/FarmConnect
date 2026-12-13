import { useState, useEffect, useCallback } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Save } from 'lucide-react'
import axios from 'axios'

const API_BASE = 'http://localhost:8000'

// ── Constants ──────────────────────────────────────────────────────────────────

const CATEGORIES = ['Vegetables', 'Fruits', 'Grains', 'Dairy', 'Spices', 'Other'] as const
const UNITS = ['kg', 'g', 'litre', 'piece', 'dozen'] as const

type Category = (typeof CATEGORIES)[number]
type Unit = (typeof UNITS)[number]

// ── Types ──────────────────────────────────────────────────────────────────────

interface Product {
  id: string | number
  name: string
  description: string
  category: string
  price_per_unit: number
  available_quantity: number
  unit: string
  min_order_quantity?: number | null
  seller_id?: string | number
}

interface ProductFormFields {
  name: string
  description: string
  category: Category | ''
  price_per_unit: string
  available_quantity: string
  unit: Unit | ''
  min_order_quantity: string
}

interface ProductFormErrors {
  name?: string
  description?: string
  category?: string
  price_per_unit?: string
  available_quantity?: string
  unit?: string
}

export interface ProductFormProps {
  /** The farmer's profile ID, used to associate product with seller */
  farmerId: string
  /** When provided, the form loads and updates the existing product */
  productId?: string
  /** Called after a successful create or update */
  onSuccess?: () => void
  /** Called when the user clicks "Back to catalog" */
  onCancel?: () => void
}

// ── API helpers ────────────────────────────────────────────────────────────────

async function fetchProduct(productId: string): Promise<Product> {
  const { data } = await axios.get(`${API_BASE}/api/products/${productId}`)
  return data
}

async function createProduct(
  farmerId: string,
  payload: Omit<ProductFormFields, 'price_per_unit' | 'available_quantity' | 'min_order_quantity'> & {
    price_per_unit: number
    available_quantity: number
    min_order_quantity?: number | null
    seller_id: string
  }
): Promise<Product> {
  const { data } = await axios.post(`${API_BASE}/api/products/`, payload)
  return data
}

async function updateProduct(
  productId: string,
  payload: Partial<{
    name: string
    description: string
    category: string
    price_per_unit: number
    available_quantity: number
    unit: string
    min_order_quantity: number | null
  }>
): Promise<Product> {
  const { data } = await axios.put(`${API_BASE}/api/products/${productId}`, payload)
  return data
}

// ── Spinner ───────────────────────────────────────────────────────────────────

function Spinner({ size = 16 }: { size?: number }) {
  return (
    <svg
      className="animate-spin text-white"
      style={{ width: size, height: size }}
      xmlns="http://www.w3.org/2000/svg"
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
  )
}

// ── Toast ─────────────────────────────────────────────────────────────────────

type ToastVariant = 'success' | 'error'

interface ToastState {
  message: string
  variant: ToastVariant
}

function Toast({ message, variant, onDismiss }: ToastState & { onDismiss: () => void }) {
  return (
    <div
      role="alert"
      className={[
        'fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all duration-300',
        variant === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white',
      ].join(' ')}
    >
      <span>{message}</span>
      <button
        onClick={onDismiss}
        className="ml-2 opacity-80 hover:opacity-100 transition-opacity text-white"
        aria-label="Dismiss notification"
      >
        ✕
      </button>
    </div>
  )
}

// ── Field helpers ─────────────────────────────────────────────────────────────

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return (
    <p className="mt-1 text-xs text-red-600" role="alert">
      {message}
    </p>
  )
}

const inputBase =
  'w-full px-3 py-2 rounded-lg border text-sm text-gray-900 placeholder-gray-400 ' +
  'focus:outline-none focus:ring-2 focus:ring-farm-green focus:border-transparent ' +
  'disabled:bg-gray-50 disabled:cursor-not-allowed transition'

function inputClasses(hasError: boolean) {
  return `${inputBase} ${hasError ? 'border-red-500 focus:ring-red-400' : 'border-gray-300'}`
}

// ── ProductForm ───────────────────────────────────────────────────────────────

/**
 * ProductForm
 *
 * Supports two modes:
 * - **Create** (`productId` absent): blank form, submits to `POST /api/products/`
 * - **Edit** (`productId` present): pre-fills from `GET /api/products/{productId}`,
 *   submits to `PUT /api/products/{productId}`
 *
 * - Validates required fields on submit and shows inline error messages.
 * - Save button shows a loading spinner while the request is in-flight.
 * - Displays a success toast on save; error toast on failure.
 * - Calls `onSuccess()` after a successful save if the prop is provided.
 * - "Back to catalog" button calls `onCancel()` if provided, or uses browser history.
 */
export default function ProductForm({
  farmerId,
  productId,
  onSuccess,
  onCancel,
}: ProductFormProps) {
  const isEditMode = Boolean(productId)
  const queryClient = useQueryClient()

  const [fields, setFields] = useState<ProductFormFields>({
    name: '',
    description: '',
    category: '',
    price_per_unit: '',
    available_quantity: '',
    unit: '',
    min_order_quantity: '',
  })
  const [errors, setErrors] = useState<ProductFormErrors>({})
  const [toast, setToast] = useState<ToastState | null>(null)

  // ── Load existing product in edit mode ────────────────────────────────────

  const {
    data: existingProduct,
    isLoading: isLoadingProduct,
    isError: isLoadError,
  } = useQuery<Product>({
    queryKey: ['product', productId],
    queryFn: () => fetchProduct(productId!),
    enabled: isEditMode,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  useEffect(() => {
    if (existingProduct) {
      setFields({
        name: existingProduct.name ?? '',
        description: existingProduct.description ?? '',
        category: (CATEGORIES.includes(existingProduct.category as Category)
          ? existingProduct.category
          : '') as Category | '',
        price_per_unit:
          existingProduct.price_per_unit != null
            ? String(existingProduct.price_per_unit)
            : '',
        available_quantity:
          existingProduct.available_quantity != null
            ? String(existingProduct.available_quantity)
            : '',
        unit: (UNITS.includes(existingProduct.unit as Unit)
          ? existingProduct.unit
          : '') as Unit | '',
        min_order_quantity:
          existingProduct.min_order_quantity != null
            ? String(existingProduct.min_order_quantity)
            : '',
      })
    }
  }, [existingProduct])

  // ── Toast helper ──────────────────────────────────────────────────────────

  const showToast = useCallback((message: string, variant: ToastVariant) => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 3500)
  }, [])

  // ── Create mutation ───────────────────────────────────────────────────────

  const createMutation = useMutation<Product, Error, Parameters<typeof createProduct>[1]>({
    mutationFn: (payload) => createProduct(farmerId, payload),
    onSuccess: (newProduct) => {
      queryClient.invalidateQueries({ queryKey: ['farmer-products', farmerId] })
      queryClient.setQueryData(['product', String(newProduct.id)], newProduct)
      showToast('Product created successfully!', 'success')
      onSuccess?.()
    },
    onError: (err) => {
      const message =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : 'Failed to create product. Please try again.'
      showToast(message, 'error')
    },
  })

  // ── Update mutation ───────────────────────────────────────────────────────

  const updateMutation = useMutation<Product, Error, Parameters<typeof updateProduct>[1]>({
    mutationFn: (payload) => updateProduct(productId!, payload),
    onSuccess: (updatedProduct) => {
      queryClient.setQueryData(['product', productId], updatedProduct)
      queryClient.invalidateQueries({ queryKey: ['farmer-products', farmerId] })
      showToast('Product saved successfully!', 'success')
      onSuccess?.()
    },
    onError: (err) => {
      const message =
        axios.isAxiosError(err) && err.response?.data?.detail
          ? err.response.data.detail
          : 'Failed to save product. Please try again.'
      showToast(message, 'error')
    },
  })

  const isPending = createMutation.isPending || updateMutation.isPending

  // ── Validation ────────────────────────────────────────────────────────────

  function validate(): boolean {
    const newErrors: ProductFormErrors = {}

    if (!fields.name.trim()) {
      newErrors.name = 'Product name is required.'
    }

    if (!fields.description.trim()) {
      newErrors.description = 'Description is required.'
    }

    if (!fields.category) {
      newErrors.category = 'Category is required.'
    }

    const price = parseFloat(fields.price_per_unit)
    if (!fields.price_per_unit.trim()) {
      newErrors.price_per_unit = 'Price is required.'
    } else if (isNaN(price) || price <= 0) {
      newErrors.price_per_unit = 'Price must be greater than 0.'
    }

    const qty = parseInt(fields.available_quantity, 10)
    if (!fields.available_quantity.trim()) {
      newErrors.available_quantity = 'Available quantity is required.'
    } else if (isNaN(qty) || qty < 1) {
      newErrors.available_quantity = 'Quantity must be at least 1.'
    }

    if (!fields.unit) {
      newErrors.unit = 'Unit is required.'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ── Field change handler ──────────────────────────────────────────────────

  function handleChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) {
    const { name, value } = e.target
    setFields((prev) => ({ ...prev, [name]: value }))
    // Clear the error for the field being edited
    if (name in errors) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  // ── Submit ────────────────────────────────────────────────────────────────

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    const minQty = fields.min_order_quantity.trim()
      ? parseInt(fields.min_order_quantity, 10)
      : null

    if (isEditMode) {
      updateMutation.mutate({
        name: fields.name.trim(),
        description: fields.description.trim(),
        category: fields.category,
        price_per_unit: parseFloat(fields.price_per_unit),
        available_quantity: parseInt(fields.available_quantity, 10),
        unit: fields.unit,
        min_order_quantity: minQty,
      })
    } else {
      createMutation.mutate({
        name: fields.name.trim(),
        description: fields.description.trim(),
        category: fields.category,
        price_per_unit: parseFloat(fields.price_per_unit),
        available_quantity: parseInt(fields.available_quantity, 10),
        unit: fields.unit as Unit,
        min_order_quantity: minQty,
        seller_id: farmerId,
      })
    }
  }

  // ── Back handler ──────────────────────────────────────────────────────────

  function handleBack() {
    if (onCancel) {
      onCancel()
    } else {
      window.history.back()
    }
  }

  // ── Loading skeleton (edit mode only) ─────────────────────────────────────

  if (isEditMode && isLoadingProduct) {
    return (
      <div className="max-w-2xl mx-auto">
        {/* Back button skeleton */}
        <div className="mb-6 h-9 w-36 bg-gray-200 rounded-lg animate-pulse" />
        <div className="bg-white rounded-xl shadow p-6 animate-pulse space-y-5">
          <div className="h-7 bg-gray-200 rounded w-48 mb-6" />
          {[...Array(6)].map((_, i) => (
            <div key={i}>
              <div className="h-4 bg-gray-200 rounded w-28 mb-2" />
              <div className="h-10 bg-gray-100 rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    )
  }

  // ── Load error (edit mode only) ───────────────────────────────────────────

  if (isEditMode && isLoadError) {
    return (
      <div className="max-w-2xl mx-auto">
        <button
          onClick={handleBack}
          className="flex items-center gap-2 text-sm text-farm-green hover:text-farm-dark font-medium mb-6 transition-colors"
        >
          <ArrowLeft size={16} />
          Back to catalog
        </button>
        <div className="bg-white rounded-xl shadow p-6">
          <p className="text-sm text-red-600">
            Unable to load product. Please try refreshing the page.
          </p>
        </div>
      </div>
    )
  }

  // ── Main form ─────────────────────────────────────────────────────────────

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}

      <div className="max-w-2xl mx-auto">
        {/* Back to catalog */}
        <button
          type="button"
          onClick={handleBack}
          disabled={isPending}
          className="flex items-center gap-2 text-sm text-farm-green hover:text-farm-dark font-medium mb-6 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <ArrowLeft size={16} />
          Back to catalog
        </button>

        <div className="bg-white rounded-xl shadow p-6">
          {/* Page heading */}
          <h1 className="text-xl font-bold text-gray-900 mb-6">
            {isEditMode ? 'Edit Product' : 'Add New Product'}
          </h1>

          <form id="product-form" onSubmit={handleSubmit} noValidate>
            <div className="space-y-5">
              {/* Name */}
              <div>
                <label
                  htmlFor="name"
                  className="block text-sm font-semibold text-gray-700 mb-1"
                >
                  Product Name <span className="text-red-500">*</span>
                </label>
                <input
                  id="name"
                  name="name"
                  type="text"
                  value={fields.name}
                  onChange={handleChange}
                  placeholder="e.g. Organic Tomatoes"
                  disabled={isPending}
                  className={inputClasses(!!errors.name)}
                />
                <FieldError message={errors.name} />
              </div>

              {/* Description */}
              <div>
                <label
                  htmlFor="description"
                  className="block text-sm font-semibold text-gray-700 mb-1"
                >
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="description"
                  name="description"
                  rows={4}
                  value={fields.description}
                  onChange={handleChange}
                  placeholder="Describe your product — quality, freshness, growing methods…"
                  disabled={isPending}
                  className={[
                    inputClasses(!!errors.description),
                    'resize-none',
                  ].join(' ')}
                />
                <FieldError message={errors.description} />
              </div>

              {/* Category */}
              <div>
                <label
                  htmlFor="category"
                  className="block text-sm font-semibold text-gray-700 mb-1"
                >
                  Category <span className="text-red-500">*</span>
                </label>
                <select
                  id="category"
                  name="category"
                  value={fields.category}
                  onChange={handleChange}
                  disabled={isPending}
                  className={inputClasses(!!errors.category)}
                >
                  <option value="">Select a category…</option>
                  {CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <FieldError message={errors.category} />
              </div>

              {/* Price + Unit — two-column row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Price per unit */}
                <div>
                  <label
                    htmlFor="price_per_unit"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Price per Unit (₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="price_per_unit"
                    name="price_per_unit"
                    type="number"
                    min="0.01"
                    step="0.01"
                    value={fields.price_per_unit}
                    onChange={handleChange}
                    placeholder="e.g. 45.00"
                    disabled={isPending}
                    className={inputClasses(!!errors.price_per_unit)}
                  />
                  <FieldError message={errors.price_per_unit} />
                </div>

                {/* Unit */}
                <div>
                  <label
                    htmlFor="unit"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Unit <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="unit"
                    name="unit"
                    value={fields.unit}
                    onChange={handleChange}
                    disabled={isPending}
                    className={inputClasses(!!errors.unit)}
                  >
                    <option value="">Select unit…</option>
                    {UNITS.map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                  <FieldError message={errors.unit} />
                </div>
              </div>

              {/* Qty + Min order — two-column row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {/* Available quantity */}
                <div>
                  <label
                    htmlFor="available_quantity"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Available Quantity <span className="text-red-500">*</span>
                  </label>
                  <input
                    id="available_quantity"
                    name="available_quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={fields.available_quantity}
                    onChange={handleChange}
                    placeholder="e.g. 100"
                    disabled={isPending}
                    className={inputClasses(!!errors.available_quantity)}
                  />
                  <FieldError message={errors.available_quantity} />
                </div>

                {/* Minimum order quantity */}
                <div>
                  <label
                    htmlFor="min_order_quantity"
                    className="block text-sm font-semibold text-gray-700 mb-1"
                  >
                    Min. Order Quantity{' '}
                    <span className="text-xs font-normal text-gray-400">(optional)</span>
                  </label>
                  <input
                    id="min_order_quantity"
                    name="min_order_quantity"
                    type="number"
                    min="1"
                    step="1"
                    value={fields.min_order_quantity}
                    onChange={handleChange}
                    placeholder="e.g. 5"
                    disabled={isPending}
                    className={inputClasses(false)}
                  />
                </div>
              </div>
            </div>

            {/* Footer actions */}
            <div className="flex items-center justify-end gap-3 mt-8 pt-5 border-t border-gray-100">
              <button
                type="button"
                onClick={handleBack}
                disabled={isPending}
                className="px-4 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isPending}
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-farm-green text-white text-sm font-semibold hover:bg-farm-dark disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              >
                {isPending ? (
                  <>
                    <Spinner size={16} />
                    <span>Saving…</span>
                  </>
                ) : (
                  <>
                    <Save size={16} />
                    <span>{isEditMode ? 'Save Changes' : 'Create Product'}</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  )
}
