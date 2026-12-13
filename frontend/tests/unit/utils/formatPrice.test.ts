import { describe, it, expect } from 'vitest'
import { formatCurrency } from '@/utils/formatters'

/**
 * Comprehensive test suite for price formatting utility (formatCurrency)
 * Tests cover basic formatting, thousands separators, decimal places,
 * edge cases, input validation, and currency localization
 */

describe('formatCurrency', () => {
  describe('Basic Formatting', () => {
    it('should format whole numbers with two decimal places', () => {
      expect(formatCurrency(1000)).toBe('₹1,000.00')
    })

    it('should format decimal numbers correctly', () => {
      expect(formatCurrency(99.99)).toBe('₹99.99')
    })

    it('should format zero as ₹0.00', () => {
      expect(formatCurrency(0)).toBe('₹0.00')
    })

    it('should format small decimal numbers correctly', () => {
      expect(formatCurrency(5.50)).toBe('₹5.50')
    })

    it('should format single digit amounts', () => {
      expect(formatCurrency(5)).toBe('₹5.00')
    })
  })

  describe('Thousands Separator (Indian Format)', () => {
    it('should use Indian numbering format with thousands separator', () => {
      expect(formatCurrency(1234567)).toBe('₹12,34,567.00')
    })

    it('should format one million with Indian format', () => {
      expect(formatCurrency(1000000.50)).toBe('₹10,00,000.50')
    })

    it('should format hundred thousand with Indian format', () => {
      expect(formatCurrency(100000)).toBe('₹1,00,000.00')
    })

    it('should format ten thousand with Indian format', () => {
      expect(formatCurrency(10000)).toBe('₹10,000.00')
    })

    it('should handle large numbers with Indian separators', () => {
      expect(formatCurrency(999999999.99)).toBe('₹99,99,99,999.99')
    })
  })

  describe('Decimal Places', () => {
    it('should show exactly 2 decimal places for whole number input', () => {
      expect(formatCurrency(100)).toBe('₹100.00')
    })

    it('should show 2 decimal places when input has 1 decimal', () => {
      expect(formatCurrency(100.1)).toBe('₹100.10')
    })

    it('should round to 2 decimal places correctly', () => {
      expect(formatCurrency(100.999)).toBe('₹101.00')
    })

    it('should round down correctly', () => {
      expect(formatCurrency(100.994)).toBe('₹100.99')
    })

    it('should handle trailing zeros in decimals', () => {
      expect(formatCurrency(50.00)).toBe('₹50.00')
    })
  })

  describe('Negative Numbers', () => {
    it('should format negative numbers with minus sign', () => {
      expect(formatCurrency(-99.99)).toBe('-₹99.99')
    })

    it('should format negative whole numbers', () => {
      expect(formatCurrency(-1000)).toBe('-₹1,000.00')
    })

    it('should format negative large numbers with Indian format', () => {
      expect(formatCurrency(-1234567)).toBe('-₹12,34,567.00')
    })

    it('should format small negative decimal', () => {
      expect(formatCurrency(-0.01)).toBe('-₹0.01')
    })
  })

  describe('Edge Cases - Very Large Numbers', () => {
    it('should handle very large numbers', () => {
      expect(formatCurrency(999999999.99)).toBe('₹99,99,99,999.99')
    })

    it('should handle very large round numbers', () => {
      expect(formatCurrency(1000000000)).toBe('₹1,00,00,00,000.00')
    })

    it('should handle maximum safe integer', () => {
      const result = formatCurrency(Number.MAX_SAFE_INTEGER)
      expect(result).toContain('₹')
      expect(result).toContain('.00')
    })
  })

  describe('Edge Cases - Very Small Numbers', () => {
    it('should format very small positive decimal', () => {
      expect(formatCurrency(0.01)).toBe('₹0.01')
    })

    it('should format very small decimal with rounding', () => {
      expect(formatCurrency(0.004)).toBe('₹0.00')
    })

    it('should format 0.99 correctly', () => {
      expect(formatCurrency(0.99)).toBe('₹0.99')
    })
  })

  describe('Input Validation - Null/Undefined', () => {
    it('should return ₹0.00 for null input', () => {
      expect(formatCurrency(null)).toBe('₹0.00')
    })

    it('should return ₹0.00 for undefined input', () => {
      expect(formatCurrency(undefined)).toBe('₹0.00')
    })
  })

  describe('Input Validation - Invalid Numbers', () => {
    it('should return ₹0.00 for NaN input', () => {
      expect(formatCurrency(NaN)).toBe('₹0.00')
    })
  })

  describe('Currency Symbol', () => {
    it('should use rupee symbol (₹) for all outputs', () => {
      expect(formatCurrency(100)).toContain('₹')
    })

    it('should include rupee symbol for negative amounts', () => {
      expect(formatCurrency(-100)).toContain('₹')
    })

    it('should include rupee symbol for zero', () => {
      expect(formatCurrency(0)).toContain('₹')
    })
  })

  describe('Return Type and Format', () => {
    it('should return a string', () => {
      expect(typeof formatCurrency(100)).toBe('string')
    })

    it('should always return a non-empty string', () => {
      expect(formatCurrency(100).length).toBeGreaterThan(0)
    })

    it('should start with rupee symbol or minus and rupee symbol', () => {
      const result1 = formatCurrency(100)
      const result2 = formatCurrency(-100)
      expect(result1).toMatch(/^₹/)
      expect(result2).toMatch(/^-₹/)
    })
  })

  describe('Parametrized Test Cases', () => {
    const testCases: [number | null | undefined, string][] = [
      [0, '₹0.00'],
      [1, '₹1.00'],
      [10, '₹10.00'],
      [100, '₹100.00'],
      [1000, '₹1,000.00'],
      [10000, '₹10,000.00'],
      [100000, '₹1,00,000.00'],
      [1000000, '₹10,00,000.00'],
      [0.01, '₹0.01'],
      [0.99, '₹0.99'],
      [99.99, '₹99.99'],
      [1234.56, '₹1,234.56'],
      [12345.67, '₹12,345.67'],
      [123456.78, '₹1,23,456.78'],
      [1234567.89, '₹12,34,567.89'],
      [-100, '-₹100.00'],
      [-1000, '-₹1,000.00'],
      [-99.99, '-₹99.99'],
      [null, '₹0.00'],
      [undefined, '₹0.00'],
    ]

    testCases.forEach(([input, expected]) => {
      it(`should format ${input} as ${expected}`, () => {
        expect(formatCurrency(input as any)).toBe(expected)
      })
    })
  })
})
