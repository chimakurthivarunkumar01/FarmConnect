/**
 * Utility functions for formatting various data types for display.
 */

/**
 * Format a number as Indian Rupees (₹) currency.
 * Uses locale-aware formatting with Indian numbering system.
 *
 * @param value - The numeric value to format (null/undefined returns "₹0")
 * @returns Formatted currency string (e.g., "₹1,23,456.78")
 */
export const formatCurrency = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) {
    return '₹0.00'
  }
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(value)
}

/**
 * Format a date string to a readable format.
 *
 * @param date - The date string or Date object (null/undefined returns empty string)
 * @returns Formatted date string (e.g., "15 Jan 2024")
 */
export const formatDate = (date: string | Date | null | undefined): string => {
  if (!date) {
    return ''
  }
  try {
    const dateObj = typeof date === 'string' ? new Date(date) : date
    if (isNaN(dateObj.getTime())) {
      return ''
    }
    return new Intl.DateTimeFormat('en-IN', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    }).format(dateObj)
  } catch {
    return ''
  }
}

/**
 * Format a rating with stars representation.
 *
 * @param value - The numeric rating value (0-5, null/undefined returns empty string)
 * @returns Rating string with filled and empty stars (e.g., "★★★★☆ 4.0")
 */
export const formatRating = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) {
    return ''
  }
  
  // Clamp rating between 0 and 5
  const rating = Math.max(0, Math.min(5, Math.round(value * 10) / 10))
  const fullStars = Math.floor(rating)
  const hasHalfStar = rating % 1 !== 0
  const emptyStars = 5 - fullStars - (hasHalfStar ? 1 : 0)
  
  const stars = '★'.repeat(fullStars) + (hasHalfStar ? '½' : '') + '☆'.repeat(emptyStars)
  return `${stars} ${rating.toFixed(1)}`
}

/**
 * Format large numbers in human-readable format.
 *
 * @param value - The numeric value (null/undefined returns "0")
 * @returns Human-readable number (e.g., "1.2K", "1.5M")
 */
export const formatCount = (value: number | null | undefined): string => {
  if (value === null || value === undefined || isNaN(value)) {
    return '0'
  }
  
  const absValue = Math.abs(value)
  const sign = value < 0 ? '-' : ''
  
  if (absValue >= 1_000_000) {
    return `${sign}${(absValue / 1_000_000).toFixed(1)}M`
  }
  if (absValue >= 1_000) {
    return `${sign}${(absValue / 1_000).toFixed(1)}K`
  }
  return value.toString()
}
