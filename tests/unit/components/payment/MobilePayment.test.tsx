import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@/test/utils'
import { MobilePayment } from '@/components/mobile/MobilePayment'

// Mock PayPal provider
vi.mock('@paypal/react-paypal-js', () => ({
  PayPalScriptProvider: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  PayPalButtons: ({ onApprove, onError }: any) => (
    <div>
      <button 
        onClick={() => onApprove({ id: 'test-payment-id' })}
        data-testid="paypal-button"
      >
        PayPal Button
      </button>
      <button 
        onClick={() => onError(new Error('Payment failed'))}
        data-testid="paypal-error"
      >
        Trigger Error
      </button>
    </div>
  )
}))

// Mock Stripe
vi.mock('@stripe/stripe-js', () => ({
  loadStripe: () => Promise.resolve({
    confirmPayment: vi.fn(() => Promise.resolve({ error: null }))
  })
}))

const mockProps = {
  amount: 29.99,
  currency: 'USD',
  orderData: {
    items: [
      {
        product_id: 'prod-1',
        variant_id: 'var-1',
        quantity: 1,
        price: 29.99,
        title: 'Test Product'
      }
    ],
    shipping_address: {
      name: 'John Doe',
      address_line_1: '123 Test St',
      city: 'Test City',
      state: 'TS',
      postal_code: '12345',
      country: 'US'
    }
  },
  onPaymentSuccess: vi.fn(),
  onPaymentError: vi.fn()
}

describe('MobilePayment', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('renders payment options correctly', () => {
    render(<MobilePayment {...mockProps} />)

    expect(screen.getByText('Complete Payment')).toBeInTheDocument()
    expect(screen.getByText('$29.99')).toBeInTheDocument()
    expect(screen.getByTestId('paypal-button')).toBeInTheDocument()
  })

  it('displays order summary', () => {
    render(<MobilePayment {...mockProps} />)

    expect(screen.getByText('Test Product')).toBeInTheDocument()
    expect(screen.getByText('Qty: 1')).toBeInTheDocument()
    expect(screen.getByText('$29.99')).toBeInTheDocument()
  })

  it('shows shipping information', () => {
    render(<MobilePayment {...mockProps} />)

    expect(screen.getByText('John Doe')).toBeInTheDocument()
    expect(screen.getByText('123 Test St')).toBeInTheDocument()
    expect(screen.getByText('Test City, TS 12345')).toBeInTheDocument()
  })

  it('handles PayPal payment success', async () => {
    render(<MobilePayment {...mockProps} />)

    fireEvent.click(screen.getByTestId('paypal-button'))

    await waitFor(() => {
      expect(mockProps.onPaymentSuccess).toHaveBeenCalledWith({
        payment_id: 'test-payment-id',
        provider: 'paypal',
        amount: 29.99,
        currency: 'USD'
      })
    })
  })

  it('handles payment errors', async () => {
    render(<MobilePayment {...mockProps} />)

    fireEvent.click(screen.getByTestId('paypal-error'))

    await waitFor(() => {
      expect(mockProps.onPaymentError).toHaveBeenCalledWith(
        expect.objectContaining({
          message: 'Payment failed'
        })
      )
    })
  })

  it('shows loading state during payment processing', async () => {
    const slowProps = {
      ...mockProps,
      onPaymentSuccess: vi.fn().mockImplementation(() => 
        new Promise(resolve => setTimeout(resolve, 100))
      )
    }

    render(<MobilePayment {...slowProps} />)

    fireEvent.click(screen.getByTestId('paypal-button'))

    expect(screen.getByText('Processing...')).toBeInTheDocument()

    await waitFor(() => {
      expect(screen.queryByText('Processing...')).not.toBeInTheDocument()
    })
  })

  it('validates required props', () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {})

    const invalidProps = {
      ...mockProps,
      amount: 0 // Invalid amount
    }

    render(<MobilePayment {...invalidProps} />)

    expect(screen.getByText('Invalid payment amount')).toBeInTheDocument()

    consoleSpy.mockRestore()
  })

  it('handles mobile-specific interactions', () => {
    // Mock touch events
    const touchStartEvent = new TouchEvent('touchstart', {
      touches: [{ clientX: 100, clientY: 100 } as Touch]
    })

    render(<MobilePayment {...mockProps} />)

    const paymentButton = screen.getByTestId('paypal-button')
    fireEvent(paymentButton, touchStartEvent)

    // Should handle touch events without errors
    expect(paymentButton).toBeInTheDocument()
  })

  it('adapts to different screen sizes', () => {
    // Mock window dimensions
    Object.defineProperty(window, 'innerWidth', {
      writable: true,
      configurable: true,
      value: 375, // iPhone width
    })

    render(<MobilePayment {...mockProps} />)

    // Should render mobile-optimized layout
    const container = screen.getByRole('main')
    expect(container).toHaveClass('mobile-payment-container')
  })
})