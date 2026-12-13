import { useState, useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { Edit2, Save, X } from 'lucide-react'
import axios from 'axios'

const API_BASE = 'http://localhost:8000'

// ── Types ──────────────────────────────────────────────────────────────────────

interface FarmerProfile {
  id: string | number
  user_id: string | number
  business_name: string
  description?: string | null
  primary_crops?: string | null
  land_size_acres?: number | null
  is_profile_complete?: boolean
  average_rating?: number
  total_reviews?: number
  total_products?: number
  profile_photo_url?: string | null
}

interface ProfileFormFields {
  business_name: string
  description: string
  primary_crops: string
  land_size_acres: string
}

/** The shape sent to PUT /api/farmers/{farmerId} */
interface ProfileUpdatePayload {
  business_name: string
  description?: string | null
  primary_crops?: string | null
  land_size_acres?: number | null
}

interface ProfileFormErrors {
  business_name?: string
}

interface ProfileFormProps {
  /** The farmer's profile ID, used to fetch and update the profile */
  farmerId: string
}

// ── API helpers ────────────────────────────────────────────────────────────────

async function fetchFarmerProfile(farmerId: string): Promise<FarmerProfile> {
  const response = await axios.get(`${API_BASE}/api/farmers/${farmerId}`)
  return response.data
}

async function updateFarmerProfile(
  farmerId: string,
  payload: ProfileUpdatePayload
): Promise<FarmerProfile> {
  const response = await axios.put(`${API_BASE}/api/farmers/${farmerId}`, payload)
  return response.data
}

// ── Toast component ────────────────────────────────────────────────────────────

type ToastVariant = 'success' | 'error'

interface ToastProps {
  message: string
  variant: ToastVariant
  onDismiss: () => void
}

function Toast({ message, variant, onDismiss }: ToastProps) {
  const baseClasses =
    'fixed top-4 right-4 z-50 flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg text-sm font-medium transition-all duration-300'
  const variantClasses =
    variant === 'success'
      ? 'bg-green-600 text-white'
      : 'bg-red-600 text-white'

  return (
    <div className={`${baseClasses} ${variantClasses}`} role="alert">
      <span>{message}</span>
      <button
        onClick={onDismiss}
        className="ml-2 opacity-80 hover:opacity-100 transition-opacity"
        aria-label="Dismiss notification"
      >
        <X size={16} />
      </button>
    </div>
  )
}

// ── ProfileForm ────────────────────────────────────────────────────────────────

/**
 * ProfileForm
 *
 * Allows a farmer to view and edit their profile information.
 *
 * - Displays read-only view by default
 * - "Edit" button (Edit2 icon) switches to form mode
 * - "Save" (Save icon) submits the update via PUT /api/farmers/{farmerId}
 * - "Cancel" (X icon) reverts to view mode without persisting changes
 * - Shows a green success toast for 3 seconds on successful save
 * - Shows a red error toast on failure
 * - Validates: business_name required, min 2 characters
 *
 * Implements Requirements: 1.1, 1.2, 1.6, 1.7
 */
export default function ProfileForm({ farmerId }: ProfileFormProps) {
  const queryClient = useQueryClient()
  const [isEditing, setIsEditing] = useState(false)
  const [formFields, setFormFields] = useState<ProfileFormFields>({
    business_name: '',
    description: '',
    primary_crops: '',
    land_size_acres: '',
  })
  const [errors, setErrors] = useState<ProfileFormErrors>({})
  const [toast, setToast] = useState<{ message: string; variant: ToastVariant } | null>(null)

  // ── Data fetching ────────────────────────────────────────────────────────────

  const {
    data: profile,
    isLoading,
    isError,
  } = useQuery<FarmerProfile>({
    queryKey: ['farmer-profile', farmerId],
    queryFn: () => fetchFarmerProfile(farmerId),
    enabled: !!farmerId,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
    refetchOnWindowFocus: false,
  })

  // Seed form fields whenever the fetched profile changes (or on first load)
  useEffect(() => {
    if (profile) {
      setFormFields({
        business_name: profile.business_name ?? '',
        description: profile.description ?? '',
        primary_crops: profile.primary_crops ?? '',
        land_size_acres:
          profile.land_size_acres != null ? String(profile.land_size_acres) : '',
      })
    }
  }, [profile])

  // ── Mutation ─────────────────────────────────────────────────────────────────

  const mutation = useMutation<FarmerProfile, Error, ProfileUpdatePayload>({
    mutationFn: (payload) => updateFarmerProfile(farmerId, payload),
    onSuccess: (updatedProfile) => {
      // Update cached data immediately
      queryClient.setQueryData(['farmer-profile', farmerId], updatedProfile)
      setIsEditing(false)
      showToast('Profile saved successfully!', 'success')
    },
    onError: () => {
      showToast('Failed to save profile. Please try again.', 'error')
    },
  })

  // ── Toast helpers ─────────────────────────────────────────────────────────────

  function showToast(message: string, variant: ToastVariant) {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 3000)
  }

  // ── Validation ────────────────────────────────────────────────────────────────

  function validate(): boolean {
    const newErrors: ProfileFormErrors = {}
    const name = formFields.business_name.trim()
    if (!name) {
      newErrors.business_name = 'Business name is required.'
    } else if (name.length < 2) {
      newErrors.business_name = 'Business name must be at least 2 characters.'
    }
    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // ── Event handlers ────────────────────────────────────────────────────────────

  function handleEditClick() {
    // Reset form to current profile values before entering edit mode
    if (profile) {
      setFormFields({
        business_name: profile.business_name ?? '',
        description: profile.description ?? '',
        primary_crops: profile.primary_crops ?? '',
        land_size_acres:
          profile.land_size_acres != null ? String(profile.land_size_acres) : '',
      })
    }
    setErrors({})
    setIsEditing(true)
  }

  function handleCancelClick() {
    setErrors({})
    setIsEditing(false)
  }

  function handleFieldChange(
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) {
    const { name, value } = e.target
    setFormFields((prev) => ({ ...prev, [name]: value }))
    // Clear field-level error on change
    if (name in errors) {
      setErrors((prev) => ({ ...prev, [name]: undefined }))
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!validate()) return

    const payload = {
      business_name: formFields.business_name.trim(),
      description: formFields.description.trim() || null,
      primary_crops: formFields.primary_crops.trim() || null,
      land_size_acres: formFields.land_size_acres
        ? parseFloat(formFields.land_size_acres)
        : null,
    }
    mutation.mutate(payload)
  }

  // ── Render: loading ────────────────────────────────────────────────────────────

  if (isLoading) {
    return (
      <div className="bg-white rounded-lg shadow p-6 animate-pulse">
        <div className="flex items-center justify-between mb-6">
          <div className="h-6 bg-gray-200 rounded w-40" />
          <div className="h-9 w-9 bg-gray-200 rounded-lg" />
        </div>
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="mb-4">
            <div className="h-4 bg-gray-200 rounded w-28 mb-2" />
            <div className="h-10 bg-gray-100 rounded-lg" />
          </div>
        ))}
      </div>
    )
  }

  // ── Render: error ─────────────────────────────────────────────────────────────

  if (isError || !profile) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <p className="text-sm text-red-600">
          Unable to load profile. Please try refreshing the page.
        </p>
      </div>
    )
  }

  // ── Render: view mode ─────────────────────────────────────────────────────────

  if (!isEditing) {
    return (
      <>
        {toast && (
          <Toast
            message={toast.message}
            variant={toast.variant}
            onDismiss={() => setToast(null)}
          />
        )}

        <div className="bg-white rounded-lg shadow p-6">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold text-gray-900">Farmer Profile</h2>
            <button
              onClick={handleEditClick}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-farm-green text-white text-sm font-medium hover:bg-green-700 transition-colors"
              aria-label="Edit profile"
            >
              <Edit2 size={16} />
              <span>Edit</span>
            </button>
          </div>

          {/* Profile fields – read-only */}
          <dl className="space-y-5">
            <div>
              <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Business Name
              </dt>
              <dd className="text-base text-gray-900 font-medium">
                {profile.business_name || <span className="text-gray-400 italic">Not set</span>}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Description
              </dt>
              <dd className="text-base text-gray-700 whitespace-pre-line">
                {profile.description || <span className="text-gray-400 italic">Not provided</span>}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Primary Crops
              </dt>
              <dd className="text-base text-gray-700">
                {profile.primary_crops || <span className="text-gray-400 italic">Not specified</span>}
              </dd>
            </div>

            <div>
              <dt className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-1">
                Land Size (acres)
              </dt>
              <dd className="text-base text-gray-700">
                {profile.land_size_acres != null ? (
                  `${profile.land_size_acres} acres`
                ) : (
                  <span className="text-gray-400 italic">Not specified</span>
                )}
              </dd>
            </div>
          </dl>
        </div>
      </>
    )
  }

  // ── Render: edit mode ─────────────────────────────────────────────────────────

  return (
    <>
      {toast && (
        <Toast
          message={toast.message}
          variant={toast.variant}
          onDismiss={() => setToast(null)}
        />
      )}

      <div className="bg-white rounded-lg shadow p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-900">Edit Profile</h2>
          <div className="flex items-center gap-2">
            {/* Cancel */}
            <button
              type="button"
              onClick={handleCancelClick}
              disabled={mutation.isPending}
              className="flex items-center gap-2 px-3 py-2 rounded-lg border border-gray-300 text-gray-700 text-sm font-medium hover:bg-gray-50 disabled:opacity-50 transition-colors"
              aria-label="Cancel editing"
            >
              <X size={16} />
              <span>Cancel</span>
            </button>

            {/* Save */}
            <button
              type="submit"
              form="profile-form"
              disabled={mutation.isPending}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-farm-green text-white text-sm font-medium hover:bg-green-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
              aria-label="Save profile"
            >
              {mutation.isPending ? (
                <>
                  <svg
                    className="animate-spin h-4 w-4 text-white"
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
                  <span>Saving…</span>
                </>
              ) : (
                <>
                  <Save size={16} />
                  <span>Save</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Form */}
        <form id="profile-form" onSubmit={handleSubmit} noValidate>
          <div className="space-y-5">
            {/* Business Name */}
            <div>
              <label
                htmlFor="business_name"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Business Name <span className="text-red-500">*</span>
              </label>
              <input
                id="business_name"
                name="business_name"
                type="text"
                value={formFields.business_name}
                onChange={handleFieldChange}
                placeholder="e.g. Green Valley Farm"
                disabled={mutation.isPending}
                className={`w-full px-3 py-2 rounded-lg border text-sm text-gray-900 placeholder-gray-400
                  focus:outline-none focus:ring-2 focus:ring-farm-green focus:border-transparent
                  disabled:bg-gray-50 disabled:cursor-not-allowed transition
                  ${errors.business_name ? 'border-red-500 focus:ring-red-400' : 'border-gray-300'}`}
              />
              {errors.business_name && (
                <p className="mt-1 text-xs text-red-600" role="alert">
                  {errors.business_name}
                </p>
              )}
            </div>

            {/* Description */}
            <div>
              <label
                htmlFor="description"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Description{' '}
                <span className="text-xs font-normal text-gray-400">(optional)</span>
              </label>
              <textarea
                id="description"
                name="description"
                rows={4}
                value={formFields.description}
                onChange={handleFieldChange}
                placeholder="Tell retailers about your farm, your practices, and what makes you unique…"
                disabled={mutation.isPending}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm text-gray-900 placeholder-gray-400
                  focus:outline-none focus:ring-2 focus:ring-farm-green focus:border-transparent
                  disabled:bg-gray-50 disabled:cursor-not-allowed transition resize-none"
              />
            </div>

            {/* Primary Crops */}
            <div>
              <label
                htmlFor="primary_crops"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Primary Crops{' '}
                <span className="text-xs font-normal text-gray-400">(optional)</span>
              </label>
              <input
                id="primary_crops"
                name="primary_crops"
                type="text"
                value={formFields.primary_crops}
                onChange={handleFieldChange}
                placeholder="e.g. Wheat, Rice, Tomatoes"
                disabled={mutation.isPending}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm text-gray-900 placeholder-gray-400
                  focus:outline-none focus:ring-2 focus:ring-farm-green focus:border-transparent
                  disabled:bg-gray-50 disabled:cursor-not-allowed transition"
              />
            </div>

            {/* Land Size */}
            <div>
              <label
                htmlFor="land_size_acres"
                className="block text-sm font-semibold text-gray-700 mb-1"
              >
                Land Size (acres){' '}
                <span className="text-xs font-normal text-gray-400">(optional)</span>
              </label>
              <input
                id="land_size_acres"
                name="land_size_acres"
                type="number"
                min="0"
                step="0.01"
                value={formFields.land_size_acres}
                onChange={handleFieldChange}
                placeholder="e.g. 12.5"
                disabled={mutation.isPending}
                className="w-full px-3 py-2 rounded-lg border border-gray-300 text-sm text-gray-900 placeholder-gray-400
                  focus:outline-none focus:ring-2 focus:ring-farm-green focus:border-transparent
                  disabled:bg-gray-50 disabled:cursor-not-allowed transition"
              />
            </div>
          </div>
        </form>
      </div>
    </>
  )
}
