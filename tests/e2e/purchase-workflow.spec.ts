import { test, expect } from '@playwright/test'

test.describe('Product Purchase Workflow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    
    // Mock authenticated user
    await page.addInitScript(() => {
      window.localStorage.setItem('supabase.auth.token', JSON.stringify({
        access_token: 'test-token',
        user: {
          id: 'test-user-id',
          email: 'test@promptheus.com'
        }
      }))
    })
  })

  test('complete purchase flow from design to checkout', async ({ page }) => {
    // Create a design first
    await page.goto('/design')
    await page.fill('[data-testid="prompt-input"]', 'Test design for purchase')
    await page.click('[data-testid="generate-button"]')
    await page.waitForSelector('[data-testid="generated-image"]')
    
    // Proceed to product placement
    await page.click('[data-testid="place-on-product-button"]')
    await page.waitForSelector('[data-testid="product-catalog"]')
    
    // Select a product
    await page.click('[data-testid="product-card"]:first-child')
    await page.waitForSelector('[data-testid="mockup-generator"]')
    
    // Verify mockup generation
    await page.waitForSelector('[data-testid="product-mockup"]', { timeout: 10000 })
    const mockup = page.locator('[data-testid="product-mockup"]')
    await expect(mockup).toBeVisible()
    
    // Customize product options
    await page.selectOption('[data-testid="size-select"]', 'Medium')
    await page.selectOption('[data-testid="color-select"]', 'Black')
    
    // Adjust quantity
    await page.click('[data-testid="quantity-increase"]')
    await expect(page.locator('[data-testid="quantity-display"]')).toContainText('2')
    
    // Add to cart
    await page.click('[data-testid="add-to-cart-button"]')
    await page.waitForSelector('[data-testid="cart-notification"]')
    
    // Go to checkout
    await page.click('[data-testid="checkout-button"]')
    await page.waitForSelector('[data-testid="checkout-form"]')
    
    // Fill shipping information
    await page.fill('[data-testid="shipping-name"]', 'John Doe')
    await page.fill('[data-testid="shipping-address"]', '123 Test Street')
    await page.fill('[data-testid="shipping-city"]', 'Test City')
    await page.selectOption('[data-testid="shipping-state"]', 'CA')
    await page.fill('[data-testid="shipping-zip"]', '12345')
    
    // Review order
    await page.click('[data-testid="review-order-button"]')
    await page.waitForSelector('[data-testid="order-summary"]')
    
    // Verify order details
    await expect(page.locator('[data-testid="order-total"]')).toContainText('$39.98') // 2 items
    await expect(page.locator('[data-testid="shipping-address-review"]')).toContainText('123 Test Street')
    
    // Proceed to payment
    await page.click('[data-testid="proceed-to-payment"]')
    await page.waitForSelector('[data-testid="payment-options"]')
    
    // Select PayPal payment
    await page.click('[data-testid="paypal-option"]')
    await page.waitForSelector('[data-testid="paypal-buttons"]')
    
    // Mock PayPal payment success
    await page.route('**/api/paypal/create-order', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ id: 'PAYPAL123456' })
      })
    })
    
    await page.route('**/api/paypal/capture-order', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ 
          id: 'PAYPAL123456',
          status: 'COMPLETED',
          payer: { email_address: 'test@promptheus.com' }
        })
      })
    })
    
    // Complete PayPal payment
    await page.click('[data-testid="paypal-pay-button"]')
    
    // Wait for payment processing
    await page.waitForSelector('[data-testid="payment-processing"]')
    await page.waitForSelector('[data-testid="payment-success"]', { timeout: 10000 })
    
    // Verify order confirmation
    await expect(page.locator('[data-testid="order-confirmation"]')).toBeVisible()
    await expect(page.locator('[data-testid="order-number"]')).toContainText('ORD-')
    
    // Check order tracking link
    const trackingLink = page.locator('[data-testid="tracking-link"]')
    await expect(trackingLink).toBeVisible()
    await trackingLink.click()
    
    // Verify tracking page
    await page.waitForSelector('[data-testid="order-tracking"]')
    await expect(page.locator('[data-testid="order-status"]')).toContainText('Processing')
  })

  test('guest checkout workflow', async ({ page }) => {
    // Start without authentication
    await page.goto('/catalog')
    
    // Browse products
    await page.click('[data-testid="product-card"]:first-child')
    await page.waitForSelector('[data-testid="product-details"]')
    
    // Add to cart without login
    await page.selectOption('[data-testid="size-select"]', 'Large')
    await page.click('[data-testid="add-to-cart-button"]')
    
    // Should prompt for guest checkout
    await page.waitForSelector('[data-testid="checkout-options"]')
    await page.click('[data-testid="guest-checkout-button"]')
    
    // Fill guest information
    await page.fill('[data-testid="guest-email"]', 'guest@example.com')
    await page.fill('[data-testid="guest-name"]', 'Guest User')
    await page.fill('[data-testid="guest-phone"]', '555-0123')
    
    // Continue with shipping
    await page.click('[data-testid="continue-as-guest"]')
    await page.waitForSelector('[data-testid="guest-shipping-form"]')
    
    // Fill shipping information
    await page.fill('[data-testid="shipping-address"]', '456 Guest Ave')
    await page.fill('[data-testid="shipping-city"]', 'Guest City')
    await page.selectOption('[data-testid="shipping-state"]', 'NY')
    await page.fill('[data-testid="shipping-zip"]', '54321')
    
    // Proceed to payment
    await page.click('[data-testid="continue-to-payment"]')
    await page.waitForSelector('[data-testid="guest-payment-form"]')
    
    // Complete checkout
    await page.click('[data-testid="stripe-option"]')
    
    // Mock Stripe payment
    await page.route('**/api/stripe/create-payment-intent', route => {
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ 
          client_secret: 'pi_test_client_secret',
          status: 'succeeded'
        })
      })
    })
    
    await page.fill('[data-testid="card-number"]', '4242424242424242')
    await page.fill('[data-testid="card-expiry"]', '12/25')
    await page.fill('[data-testid="card-cvc"]', '123')
    
    await page.click('[data-testid="complete-payment"]')
    
    // Verify guest order completion
    await page.waitForSelector('[data-testid="guest-order-confirmation"]')
    await expect(page.locator('[data-testid="guest-order-email"]')).toContainText('guest@example.com')
  })

  test('cart management and modifications', async ({ page }) => {
    await page.goto('/catalog')
    
    // Add multiple items to cart
    await page.click('[data-testid="product-card"]:nth-child(1)')
    await page.selectOption('[data-testid="size-select"]', 'Medium')
    await page.click('[data-testid="add-to-cart-button"]')
    
    await page.goBack()
    await page.click('[data-testid="product-card"]:nth-child(2)')
    await page.selectOption('[data-testid="size-select"]', 'Large')
    await page.click('[data-testid="add-to-cart-button"]')
    
    // Open cart
    await page.click('[data-testid="cart-icon"]')
    await page.waitForSelector('[data-testid="cart-drawer"]')
    
    // Verify cart contents
    const cartItems = page.locator('[data-testid="cart-item"]')
    await expect(cartItems).toHaveCount(2)
    
    // Modify quantities
    await page.click('[data-testid="quantity-increase"]:first-child')
    await expect(page.locator('[data-testid="cart-total"]')).toContainText('$59.97') // Updated total
    
    // Remove item
    await page.click('[data-testid="remove-item"]:last-child')
    await expect(cartItems).toHaveCount(1)
    
    // Apply discount code
    await page.fill('[data-testid="discount-code"]', 'TEST10')
    await page.click('[data-testid="apply-discount"]')
    await page.waitForSelector('[data-testid="discount-applied"]')
    
    // Proceed to checkout
    await page.click('[data-testid="checkout-from-cart"]')
    await page.waitForSelector('[data-testid="checkout-form"]')
  })

  test('mobile purchase experience', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/catalog')
    
    // Mobile product browsing
    await page.click('[data-testid="mobile-filter-button"]')
    await page.selectOption('[data-testid="category-filter"]', 'apparel')
    await page.click('[data-testid="apply-filters"]')
    
    // Product selection on mobile
    await page.click('[data-testid="product-card"]:first-child')
    await page.waitForSelector('[data-testid="mobile-product-view"]')
    
    // Mobile product customization
    await page.click('[data-testid="mobile-size-selector"]')
    await page.click('[data-testid="size-option-medium"]')
    
    // Sticky mobile cart button
    const stickyButton = page.locator('[data-testid="sticky-add-to-cart"]')
    await expect(stickyButton).toBeVisible()
    await stickyButton.click()
    
    // Mobile checkout process
    await page.click('[data-testid="mobile-checkout-button"]')
    await page.waitForSelector('[data-testid="mobile-checkout-form"]')
    
    // Touch-friendly form filling
    await page.click('[data-testid="mobile-shipping-name"]')
    await page.fill('[data-testid="mobile-shipping-name"]', 'Mobile User')
    
    // Mobile payment
    await page.click('[data-testid="mobile-payment-section"]')
    await page.click('[data-testid="mobile-paypal-button"]')
    
    // Complete mobile checkout
    await page.waitForSelector('[data-testid="mobile-order-confirmation"]')
    await expect(page.locator('[data-testid="mobile-success-message"]')).toBeVisible()
  })

  test('error handling during checkout', async ({ page }) => {
    await page.goto('/catalog')
    await page.click('[data-testid="product-card"]:first-child')
    await page.click('[data-testid="add-to-cart-button"]')
    await page.click('[data-testid="checkout-button"]')
    
    // Test validation errors
    await page.click('[data-testid="continue-to-payment"]')
    await expect(page.locator('[data-testid="shipping-error"]')).toContainText('Shipping address is required')
    
    // Fill partial information
    await page.fill('[data-testid="shipping-name"]', 'Test User')
    await page.click('[data-testid="continue-to-payment"]')
    await expect(page.locator('[data-testid="address-error"]')).toContainText('Address is required')
    
    // Test payment failures
    await page.fill('[data-testid="shipping-address"]', '123 Test St')
    await page.fill('[data-testid="shipping-city"]', 'Test City')
    await page.selectOption('[data-testid="shipping-state"]', 'CA')
    await page.fill('[data-testid="shipping-zip"]', '12345')
    
    await page.click('[data-testid="continue-to-payment"]')
    await page.waitForSelector('[data-testid="payment-form"]')
    
    // Mock payment failure
    await page.route('**/api/payment/process', route => {
      route.fulfill({
        status: 402,
        contentType: 'application/json',
        body: JSON.stringify({ 
          error: 'Your card was declined'
        })
      })
    })
    
    await page.click('[data-testid="stripe-option"]')
    await page.fill('[data-testid="card-number"]', '4000000000000002') // Declined card
    await page.fill('[data-testid="card-expiry"]', '12/25')
    await page.fill('[data-testid="card-cvc"]', '123')
    
    await page.click('[data-testid="complete-payment"]')
    
    // Verify error handling
    await page.waitForSelector('[data-testid="payment-error"]')
    await expect(page.locator('[data-testid="payment-error"]')).toContainText('Your card was declined')
    
    // Test retry functionality
    await page.click('[data-testid="retry-payment"]')
    await page.waitForSelector('[data-testid="payment-form"]')
  })
})