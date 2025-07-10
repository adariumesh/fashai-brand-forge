import { describe, it, expect, vi } from 'vitest'
import { PaymentService } from '@/lib/paymentService'

// Mock external dependencies
vi.mock('@supabase/supabase-js')

describe('PaymentService', () => {
  const paymentService = new PaymentService()

  describe('validatePaymentData', () => {
    it('should validate correct payment data', () => {
      const validPaymentData = {
        amount: 29.99,
        currency: 'USD',
        customer_email: 'test@promptheus.com',
        order_id: 'order-123',
        items: [
          {
            product_id: 'prod-1',
            variant_id: 'var-1',
            quantity: 1,
            price: 29.99
          }
        ]
      }

      const result = paymentService.validatePaymentData(validPaymentData)
      expect(result.isValid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('should reject invalid email format', () => {
      const invalidData = {
        amount: 29.99,
        currency: 'USD',
        customer_email: 'invalid-email',
        order_id: 'order-123',
        items: []
      }

      const result = paymentService.validatePaymentData(invalidData)
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Invalid email format')
    })

    it('should reject negative amounts', () => {
      const invalidData = {
        amount: -10,
        currency: 'USD',
        customer_email: 'test@promptheus.com',
        order_id: 'order-123',
        items: []
      }

      const result = paymentService.validatePaymentData(invalidData)
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Amount must be positive')
    })

    it('should reject empty order items', () => {
      const invalidData = {
        amount: 29.99,
        currency: 'USD',
        customer_email: 'test@promptheus.com',
        order_id: 'order-123',
        items: []
      }

      const result = paymentService.validatePaymentData(invalidData)
      expect(result.isValid).toBe(false)
      expect(result.errors).toContain('Order must contain at least one item')
    })
  })

  describe('calculateOrderTotal', () => {
    it('should calculate total correctly', () => {
      const items = [
        { price: 19.99, quantity: 2 },
        { price: 14.99, quantity: 1 }
      ]

      const total = paymentService.calculateOrderTotal(items)
      expect(total).toBe(54.97) // (19.99 * 2) + 14.99
    })

    it('should handle empty items array', () => {
      const total = paymentService.calculateOrderTotal([])
      expect(total).toBe(0)
    })

    it('should handle fractional quantities', () => {
      const items = [
        { price: 10.00, quantity: 1.5 }
      ]

      const total = paymentService.calculateOrderTotal(items)
      expect(total).toBe(15.00)
    })
  })

  describe('formatCurrency', () => {
    it('should format USD correctly', () => {
      const formatted = paymentService.formatCurrency(29.99, 'USD')
      expect(formatted).toBe('$29.99')
    })

    it('should format EUR correctly', () => {
      const formatted = paymentService.formatCurrency(29.99, 'EUR')
      expect(formatted).toBe('€29.99')
    })

    it('should handle zero amounts', () => {
      const formatted = paymentService.formatCurrency(0, 'USD')
      expect(formatted).toBe('$0.00')
    })
  })

  describe('generateOrderId', () => {
    it('should generate unique order IDs', () => {
      const id1 = paymentService.generateOrderId()
      const id2 = paymentService.generateOrderId()
      
      expect(id1).not.toBe(id2)
      expect(id1).toMatch(/^order-[a-z0-9]{8}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{4}-[a-z0-9]{12}$/)
    })
  })
})