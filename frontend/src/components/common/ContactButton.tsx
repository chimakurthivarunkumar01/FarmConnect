import { useState, useCallback } from 'react'
import { Phone, Mail, MessageSquare, Copy, Check } from 'lucide-react'

/**
 * ContactButton Component
 *
 * Displays farmer contact information with options to:
 * - Click phone/email to open tel: or mailto: links
 * - Copy phone/email to clipboard with visual feedback
 * - Send in-app message via onMessageClick callback
 * - Shows toast notification when contact info is copied
 *
 * @example
 * ```tsx
 * <ContactButton
 *   farmerId="123"
 *   phone="+1234567890"
 *   email="farmer@example.com"
 *   businessName="Green Valley Farm"
 *   onMessageClick={() => console.log('Message clicked')}
 * />
 * ```
 */

export interface ContactButtonProps {
  farmerId: string
  phone?: string
  email?: string
  businessName: string
  onMessageClick?: () => void
}

type ToastVariant = 'success' | 'info'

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
        variant === 'success' ? 'bg-green-600 text-white' : 'bg-blue-600 text-white',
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

export default function ContactButton({
  farmerId,
  phone,
  email,
  businessName,
  onMessageClick,
}: ContactButtonProps) {
  const [toast, setToast] = useState<ToastState | null>(null)
  const [copiedField, setCopiedField] = useState<'phone' | 'email' | null>(null)

  const showToast = useCallback((message: string, variant: ToastVariant = 'success') => {
    setToast({ message, variant })
    setTimeout(() => setToast(null), 3000)
  }, [])

  const handleCopy = useCallback(
    async (text: string, fieldType: 'phone' | 'email') => {
      try {
        await navigator.clipboard.writeText(text)
        setCopiedField(fieldType)
        showToast(`${fieldType === 'phone' ? 'Phone' : 'Email'} copied to clipboard`)
        setTimeout(() => setCopiedField(null), 2000)
      } catch (err) {
        showToast('Failed to copy', 'info')
      }
    },
    [showToast]
  )

  const hasContact = phone || email

  return (
    <>
      <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6">
        {/* Header */}
        <div className="mb-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-1">Contact Farmer</h3>
          <p className="text-sm text-gray-600">{businessName}</p>
        </div>

        {/* Contact Information */}
        <div className="space-y-4 mb-6">
          {/* Phone */}
          {phone ? (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
              <div className="flex items-center gap-3 min-w-0">
                <Phone size={18} className="text-farm-green flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-gray-600 mb-1">Phone</p>
                  <a
                    href={`tel:${phone}`}
                    className="text-sm font-medium text-farm-green hover:text-farm-dark transition truncate"
                    title={phone}
                  >
                    {phone}
                  </a>
                </div>
              </div>
              <button
                onClick={() => handleCopy(phone, 'phone')}
                className={[
                  'flex-shrink-0 ml-2 p-2 rounded transition-colors',
                  copiedField === 'phone'
                    ? 'bg-green-500 text-white'
                    : 'bg-white text-gray-500 hover:text-farm-green hover:bg-gray-200',
                ].join(' ')}
                aria-label="Copy phone number"
                title="Copy phone number"
              >
                {copiedField === 'phone' ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg opacity-50">
              <Phone size={18} className="text-gray-400 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-600 mb-1">Phone</p>
                <p className="text-sm text-gray-500">Not provided</p>
              </div>
            </div>
          )}

          {/* Email */}
          {email ? (
            <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition">
              <div className="flex items-center gap-3 min-w-0">
                <Mail size={18} className="text-farm-green flex-shrink-0" />
                <div className="min-w-0">
                  <p className="text-xs text-gray-600 mb-1">Email</p>
                  <a
                    href={`mailto:${email}`}
                    className="text-sm font-medium text-farm-green hover:text-farm-dark transition truncate"
                    title={email}
                  >
                    {email}
                  </a>
                </div>
              </div>
              <button
                onClick={() => handleCopy(email, 'email')}
                className={[
                  'flex-shrink-0 ml-2 p-2 rounded transition-colors',
                  copiedField === 'email'
                    ? 'bg-green-500 text-white'
                    : 'bg-white text-gray-500 hover:text-farm-green hover:bg-gray-200',
                ].join(' ')}
                aria-label="Copy email address"
                title="Copy email address"
              >
                {copiedField === 'email' ? <Check size={18} /> : <Copy size={18} />}
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg opacity-50">
              <Mail size={18} className="text-gray-400 flex-shrink-0" />
              <div>
                <p className="text-xs text-gray-600 mb-1">Email</p>
                <p className="text-sm text-gray-500">Not provided</p>
              </div>
            </div>
          )}
        </div>

        {/* No Contact Info Alert */}
        {!hasContact && (
          <div className="mb-6 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              This farmer hasn't provided contact information yet.
            </p>
          </div>
        )}

        {/* Send Message Button */}
        <button
          onClick={onMessageClick}
          disabled={!onMessageClick}
          className={[
            'w-full flex items-center justify-center gap-2 px-4 py-3 rounded-lg font-medium transition-colors',
            onMessageClick
              ? 'bg-farm-green text-white hover:bg-farm-dark active:scale-95'
              : 'bg-gray-300 text-gray-600 cursor-not-allowed',
          ].join(' ')}
          aria-label="Send message to farmer"
        >
          <MessageSquare size={18} />
          <span>Send Message</span>
        </button>

        {/* Info Text */}
        <p className="mt-4 text-xs text-gray-600 text-center">
          Click on phone or email to contact directly, or use the message button for in-app messaging.
        </p>
      </div>

      {/* Toast Notification */}
      {toast && (
        <Toast message={toast.message} variant={toast.variant} onDismiss={() => setToast(null)} />
      )}
    </>
  )
}
