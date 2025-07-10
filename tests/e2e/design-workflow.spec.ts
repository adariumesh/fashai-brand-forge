import { test, expect } from '@playwright/test'

test.describe('Design Creation Workflow', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/')
    
    // Mock authentication for testing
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

  test('complete design creation flow', async ({ page }) => {
    // Start design process
    await page.click('[data-testid="create-design-button"]')
    
    // Fill in creative brief
    await page.fill('[data-testid="prompt-input"]', 'A beautiful sunset over mountains')
    await page.selectOption('[data-testid="style-select"]', 'photorealistic')
    await page.selectOption('[data-testid="color-scheme"]', 'warm')
    
    // Submit brief
    await page.click('[data-testid="generate-button"]')
    
    // Wait for AI generation
    await page.waitForSelector('[data-testid="generated-image"]', { timeout: 30000 })
    
    // Verify image was generated
    const generatedImage = page.locator('[data-testid="generated-image"]')
    await expect(generatedImage).toBeVisible()
    
    // Proceed to canvas editor
    await page.click('[data-testid="refine-design-button"]')
    
    // Wait for canvas to load
    await page.waitForSelector('[data-testid="fabric-canvas"]')
    
    // Add text to design
    await page.click('[data-testid="add-text-tool"]')
    await page.fill('[data-testid="text-input"]', 'Promptheus')
    await page.press('[data-testid="text-input"]', 'Enter')
    
    // Verify text was added
    const textElement = page.locator('[data-testid="canvas-text-element"]')
    await expect(textElement).toBeVisible()
    
    // Save design
    await page.click('[data-testid="save-design-button"]')
    
    // Wait for save confirmation
    await page.waitForSelector('[data-testid="save-success-toast"]')
    
    // Verify success message
    await expect(page.locator('[data-testid="save-success-toast"]')).toContainText('Design saved successfully')
  })

  test('design with multiple elements', async ({ page }) => {
    await page.goto('/design')
    
    // Skip initial brief and go to canvas
    await page.click('[data-testid="skip-to-canvas"]')
    
    // Add background image
    await page.click('[data-testid="background-tool"]')
    await page.click('[data-testid="stock-photos-tab"]')
    await page.fill('[data-testid="photo-search"]', 'nature')
    await page.press('[data-testid="photo-search"]', 'Enter')
    
    await page.waitForSelector('[data-testid="stock-photo-result"]')
    await page.click('[data-testid="stock-photo-result"]:first-child')
    
    // Add shapes
    await page.click('[data-testid="shapes-tool"]')
    await page.click('[data-testid="circle-shape"]')
    
    // Click on canvas to add circle
    await page.click('[data-testid="fabric-canvas"]', { 
      position: { x: 200, y: 200 }
    })
    
    // Add text
    await page.click('[data-testid="text-tool"]')
    await page.fill('[data-testid="text-input"]', 'Creative Design')
    await page.click('[data-testid="add-text"]')
    
    // Verify multiple elements exist
    const elements = page.locator('[data-testid="layer-item"]')
    await expect(elements).toHaveCount(3) // Background, circle, text
    
    // Test layer management
    await page.click('[data-testid="layers-panel"]')
    await page.dragAndDrop(
      '[data-testid="layer-item"]:nth-child(1)',
      '[data-testid="layer-item"]:nth-child(2)'
    )
    
    // Save design
    await page.click('[data-testid="save-design-button"]')
    await page.waitForSelector('[data-testid="save-success-toast"]')
  })

  test('mobile design workflow', async ({ page, context }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 })
    
    await page.goto('/design')
    
    // Test mobile-optimized interface
    await page.click('[data-testid="mobile-menu-toggle"]')
    await page.click('[data-testid="mobile-prompt-input"]')
    
    // Fill prompt using mobile keyboard
    await page.fill('[data-testid="mobile-prompt-input"]', 'Mobile design test')
    await page.click('[data-testid="mobile-generate-button"]')
    
    // Wait for generation
    await page.waitForSelector('[data-testid="generated-image"]')
    
    // Test mobile canvas interactions
    await page.click('[data-testid="refine-design-button"]')
    await page.waitForSelector('[data-testid="mobile-canvas"]')
    
    // Test touch interactions
    await page.touchscreen.tap(200, 300)
    await page.touchscreen.tap(250, 350)
    
    // Test pinch zoom (simulated)
    await page.mouse.move(200, 200)
    await page.mouse.down()
    await page.mouse.move(250, 250)
    await page.mouse.up()
    
    // Save on mobile
    await page.click('[data-testid="mobile-save-button"]')
    await page.waitForSelector('[data-testid="save-success-toast"]')
  })

  test('error handling in design workflow', async ({ page }) => {
    await page.goto('/design')
    
    // Test empty prompt handling
    await page.click('[data-testid="generate-button"]')
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Prompt is required')
    
    // Test invalid prompt
    await page.fill('[data-testid="prompt-input"]', 'a')
    await page.click('[data-testid="generate-button"]')
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Prompt too short')
    
    // Test network error simulation
    await page.route('**/functions/v1/multi-modal-generate', route => {
      route.abort('networkerror')
    })
    
    await page.fill('[data-testid="prompt-input"]', 'Test prompt for network error')
    await page.click('[data-testid="generate-button"]')
    
    await page.waitForSelector('[data-testid="error-message"]')
    await expect(page.locator('[data-testid="error-message"]')).toContainText('Network error')
    
    // Test retry functionality
    await page.unroute('**/functions/v1/multi-modal-generate')
    await page.click('[data-testid="retry-button"]')
    
    // Should recover and generate successfully
    await page.waitForSelector('[data-testid="generated-image"]')
  })

  test('design collaboration workflow', async ({ page, context }) => {
    await page.goto('/design')
    
    // Create a design
    await page.fill('[data-testid="prompt-input"]', 'Collaborative design test')
    await page.click('[data-testid="generate-button"]')
    await page.waitForSelector('[data-testid="generated-image"]')
    
    // Go to canvas
    await page.click('[data-testid="refine-design-button"]')
    await page.waitForSelector('[data-testid="fabric-canvas"]')
    
    // Open collaboration panel
    await page.click('[data-testid="collaboration-button"]')
    await page.waitForSelector('[data-testid="collaboration-panel"]')
    
    // Share design
    await page.click('[data-testid="share-design-button"]')
    await page.fill('[data-testid="collaborator-email"]', 'collaborator@promptheus.com')
    await page.selectOption('[data-testid="permission-level"]', 'edit')
    await page.click('[data-testid="send-invite-button"]')
    
    // Verify invite sent
    await expect(page.locator('[data-testid="invite-success"]')).toContainText('Invitation sent')
    
    // Test real-time cursor tracking
    await page.mouse.move(300, 300)
    await page.waitForSelector('[data-testid="cursor-indicator"]')
    
    // Test comment system
    await page.click('[data-testid="add-comment-button"]')
    await page.fill('[data-testid="comment-input"]', 'This looks great!')
    await page.click('[data-testid="submit-comment"]')
    
    await expect(page.locator('[data-testid="comment-item"]')).toContainText('This looks great!')
  })
})