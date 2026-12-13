/**
 * ContactButton Component Usage Examples
 *
 * This file demonstrates how to use the ContactButton component in your application.
 */

import ContactButton from './ContactButton'

/**
 * Example 1: Complete farmer with all contact information
 */
export function CompleteContactExample() {
  const handleMessage = () => {
    console.log('Opening messaging interface...')
    // Navigate to messaging or open a modal
  }

  return (
    <ContactButton
      farmerId="farmer-001"
      phone="+91-9876543210"
      email="farmer@greenvalley.com"
      businessName="Green Valley Farm"
      onMessageClick={handleMessage}
    />
  )
}

/**
 * Example 2: Farmer with only phone number
 */
export function PhoneOnlyExample() {
  return (
    <ContactButton
      farmerId="farmer-002"
      phone="+91-9876543210"
      businessName="Organic Harvest Co."
    />
  )
}

/**
 * Example 3: Farmer with only email
 */
export function EmailOnlyExample() {
  return (
    <ContactButton
      farmerId="farmer-003"
      email="contact@organicfarm.com"
      businessName="Organic Farm Collective"
    />
  )
}

/**
 * Example 4: Farmer with no contact information
 */
export function NoContactExample() {
  return (
    <ContactButton
      farmerId="farmer-004"
      businessName="Local Farmers Cooperative"
    />
  )
}

/**
 * Example 5: Integration in a Farmer Profile Card
 */
export function FarmerProfileCardExample() {
  return (
    <div className="max-w-md mx-auto bg-white rounded-lg shadow-lg p-6">
      {/* Farmer profile info */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">John Farmer</h1>
        <p className="text-gray-600">Vegetable & Fruit Producer</p>
        <div className="mt-2 flex gap-2 flex-wrap">
          <span className="inline-block px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-medium">
            Certified Organic
          </span>
          <span className="inline-block px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium">
            Local Delivery
          </span>
        </div>
      </div>

      {/* Contact section */}
      <ContactButton
        farmerId="farmer-005"
        phone="+91-9876543210"
        email="john@farmersmarket.com"
        businessName="John's Organic Farm"
        onMessageClick={() => alert('Message clicked')}
      />

      {/* Additional profile info */}
      <div className="mt-6 pt-6 border-t border-gray-200">
        <h3 className="font-semibold text-gray-900 mb-2">About</h3>
        <p className="text-sm text-gray-600">
          Growing fresh, organic vegetables and fruits for over 20 years. Committed to sustainable farming practices.
        </p>
      </div>
    </div>
  )
}

/**
 * Integration Notes:
 *
 * 1. Place the ContactButton in your farmer profile pages or product details pages
 *
 * 2. The component handles:
 *    - Tel: links for phone numbers
 *    - Mailto: links for emails
 *    - Copy-to-clipboard functionality with visual feedback
 *    - Toast notifications
 *    - Graceful handling of missing contact information
 *
 * 3. Toast Notifications:
 *    - Shows "Phone copied to clipboard" or "Email copied to clipboard"
 *    - Toast appears for 3 seconds in the top-right corner
 *    - Has a dismiss button (✕) for manual closure
 *
 * 4. Message Feature:
 *    - The "Send Message" button is disabled if onMessageClick is not provided
 *    - Implement onMessageClick to open your messaging interface/modal
 *    - You can track the farmer ID and implement real-time messaging
 *
 * 5. Styling:
 *    - Uses Tailwind CSS with custom colors (farm-green, farm-dark)
 *    - Responsive and accessible
 *    - Icons from lucide-react
 *
 * 6. Accessibility:
 *    - Proper ARIA labels on all interactive elements
 *    - Toast has role="alert"
 *    - Works with screen readers
 */
