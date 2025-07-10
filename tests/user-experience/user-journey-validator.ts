/**
 * Comprehensive User Experience Validation Tool
 * Tests real user journeys and identifies UX friction points
 */

export interface UserJourneyResult {
  journey: string
  status: 'success' | 'warning' | 'error'
  duration: number
  issues: UserIssue[]
  score: number // 0-100
  recommendations: string[]
}

export interface UserIssue {
  severity: 'low' | 'medium' | 'high' | 'critical'
  category: 'usability' | 'performance' | 'accessibility' | 'functionality'
  description: string
  location: string
  impact: string
  solution: string
}

export class UserJourneyValidator {
  private issues: UserIssue[] = []
  private startTime: number = 0

  async validateNewUserOnboarding(): Promise<UserJourneyResult> {
    this.startJourney('New User Onboarding')
    
    try {
      // Test signup process
      await this.validateSignup()
      
      // Test guided tour
      await this.validateGuidedTour()
      
      // Test first design creation
      await this.validateFirstDesign()
      
      return this.completeJourney('New User Onboarding')
    } catch (error) {
      return this.failJourney('New User Onboarding', error as Error)
    }
  }

  async validateDesignCreationFlow(): Promise<UserJourneyResult> {
    this.startJourney('Design Creation Flow')
    
    try {
      // Test prompt input and enhancement
      await this.validatePromptInput()
      
      // Test AI generation
      await this.validateAIGeneration()
      
      // Test canvas editing
      await this.validateCanvasEditing()
      
      // Test saving
      await this.validateDesignSaving()
      
      return this.completeJourney('Design Creation Flow')
    } catch (error) {
      return this.failJourney('Design Creation Flow', error as Error)
    }
  }

  async validatePurchaseFlow(): Promise<UserJourneyResult> {
    this.startJourney('Purchase Flow')
    
    try {
      // Test product selection
      await this.validateProductSelection()
      
      // Test customization
      await this.validateProductCustomization()
      
      // Test checkout
      await this.validateCheckout()
      
      // Test payment
      await this.validatePayment()
      
      return this.completeJourney('Purchase Flow')
    } catch (error) {
      return this.failJourney('Purchase Flow', error as Error)
    }
  }

  async validateCreatorWorkflow(): Promise<UserJourneyResult> {
    this.startJourney('Creator Workflow')
    
    try {
      // Test design publishing
      await this.validateDesignPublishing()
      
      // Test earnings tracking
      await this.validateEarningsTracking()
      
      // Test profile management
      await this.validateProfileManagement()
      
      return this.completeJourney('Creator Workflow')
    } catch (error) {
      return this.failJourney('Creator Workflow', error as Error)
    }
  }

  private async validateSignup(): Promise<void> {
    const signupForm = document.querySelector('[data-testid="signup-form"]')
    if (!signupForm) {
      this.addIssue({
        severity: 'high',
        category: 'functionality',
        description: 'Signup form not found',
        location: '/auth',
        impact: 'Users cannot create accounts',
        solution: 'Ensure signup form has proper data-testid attribute'
      })
      return
    }

    // Check form validation
    const emailInput = signupForm.querySelector('input[type="email"]') as HTMLInputElement
    const passwordInput = signupForm.querySelector('input[type="password"]') as HTMLInputElement
    
    if (!emailInput || !passwordInput) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Required input fields missing in signup form',
        location: '/auth',
        impact: 'Users cannot complete signup',
        solution: 'Add email and password input fields'
      })
    }

    // Check accessibility
    if (!emailInput?.getAttribute('aria-label') && !emailInput?.labels?.length) {
      this.addIssue({
        severity: 'medium',
        category: 'accessibility',
        description: 'Email input lacks proper labeling',
        location: '/auth',
        impact: 'Screen reader users cannot identify field purpose',
        solution: 'Add proper labels or aria-label attributes'
      })
    }
  }

  private async validateGuidedTour(): Promise<void> {
    const tourModal = document.querySelector('[data-testid="onboarding-tour"]')
    if (!tourModal) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'Onboarding tour not automatically triggered',
        location: '/dashboard',
        impact: 'New users miss important guidance',
        solution: 'Implement automatic tour trigger for new users'
      })
    }

    // Check tour navigation
    const nextButton = tourModal?.querySelector('[data-testid="tour-next"]')
    const prevButton = tourModal?.querySelector('[data-testid="tour-previous"]')
    
    if (tourModal && (!nextButton || !prevButton)) {
      this.addIssue({
        severity: 'low',
        category: 'usability',
        description: 'Tour navigation buttons missing',
        location: '/dashboard',
        impact: 'Users cannot navigate through tour steps',
        solution: 'Add next/previous navigation buttons'
      })
    }
  }

  private async validatePromptInput(): Promise<void> {
    const promptInput = document.querySelector('[data-testid="prompt-input"]') as HTMLTextAreaElement
    if (!promptInput) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Prompt input field not found',
        location: '/design',
        impact: 'Users cannot input design prompts',
        solution: 'Ensure prompt input has proper data-testid'
      })
      return
    }

    // Check character counter
    const charCounter = document.querySelector('[data-testid="char-counter"]')
    if (!charCounter) {
      this.addIssue({
        severity: 'low',
        category: 'usability',
        description: 'Character counter missing for prompt input',
        location: '/design',
        impact: 'Users unaware of prompt length limits',
        solution: 'Add character counter display'
      })
    }

    // Check prompt suggestions
    const suggestions = document.querySelector('[data-testid="prompt-suggestions"]')
    if (!suggestions) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'Prompt suggestions not available',
        location: '/design',
        impact: 'New users struggle with prompt creation',
        solution: 'Add prompt suggestion feature'
      })
    }
  }

  private async validateAIGeneration(): Promise<void> {
    const generateButton = document.querySelector('[data-testid="generate-button"]') as HTMLButtonElement
    if (!generateButton) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Generate button not found',
        location: '/design',
        impact: 'Users cannot trigger AI generation',
        solution: 'Ensure generate button has proper data-testid'
      })
      return
    }

    // Check loading state
    generateButton.click()
    await new Promise(resolve => setTimeout(resolve, 100))
    
    const loadingIndicator = document.querySelector('[data-testid="generation-loading"]')
    if (!loadingIndicator) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'No loading indicator during AI generation',
        location: '/design',
        impact: 'Users uncertain if generation is in progress',
        solution: 'Add loading spinner and progress indicator'
      })
    }

    // Check error handling
    const errorContainer = document.querySelector('[data-testid="generation-error"]')
    if (!errorContainer) {
      this.addIssue({
        severity: 'medium',
        category: 'functionality',
        description: 'No error handling UI for failed generation',
        location: '/design',
        impact: 'Users confused when generation fails',
        solution: 'Add error display and retry functionality'
      })
    }
  }

  private async validateCanvasEditing(): Promise<void> {
    const canvas = document.querySelector('[data-testid="fabric-canvas"]') as HTMLCanvasElement
    if (!canvas) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Design canvas not found',
        location: '/design',
        impact: 'Users cannot edit designs',
        solution: 'Ensure canvas element has proper data-testid'
      })
      return
    }

    // Check canvas tools
    const textTool = document.querySelector('[data-testid="text-tool"]')
    const shapeTool = document.querySelector('[data-testid="shape-tool"]')
    
    if (!textTool || !shapeTool) {
      this.addIssue({
        severity: 'high',
        category: 'functionality',
        description: 'Essential canvas tools missing',
        location: '/design',
        impact: 'Users have limited editing capabilities',
        solution: 'Ensure all tools have proper data-testids'
      })
    }

    // Check mobile canvas performance
    if (window.innerWidth < 768) {
      const canvasContainer = canvas.parentElement
      if (!canvasContainer?.classList.contains('mobile-optimized')) {
        this.addIssue({
          severity: 'medium',
          category: 'performance',
          description: 'Canvas not optimized for mobile',
          location: '/design',
          impact: 'Poor performance on mobile devices',
          solution: 'Add mobile optimization classes and touch handling'
        })
      }
    }
  }

  private async validateDesignSaving(): Promise<void> {
    const saveButton = document.querySelector('[data-testid="save-design-button"]') as HTMLButtonElement
    if (!saveButton) {
      this.addIssue({
        severity: 'high',
        category: 'functionality',
        description: 'Save button not found',
        location: '/design',
        impact: 'Users cannot save their work',
        solution: 'Ensure save button has proper data-testid'
      })
      return
    }

    // Check auto-save functionality
    const autoSaveIndicator = document.querySelector('[data-testid="auto-save-status"]')
    if (!autoSaveIndicator) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'No auto-save status indicator',
        location: '/design',
        impact: 'Users uncertain about save status',
        solution: 'Add auto-save status indicator'
      })
    }
  }

  private async validateProductSelection(): Promise<void> {
    const productGrid = document.querySelector('[data-testid="product-grid"]')
    if (!productGrid) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Product grid not found',
        location: '/place',
        impact: 'Users cannot select products',
        solution: 'Ensure product grid has proper data-testid'
      })
      return
    }

    // Check product filters
    const filters = document.querySelector('[data-testid="product-filters"]')
    if (!filters) {
      this.addIssue({
        severity: 'low',
        category: 'usability',
        description: 'Product filters not available',
        location: '/place',
        impact: 'Users cannot narrow product selection',
        solution: 'Add product filtering capabilities'
      })
    }

    // Check search functionality
    const searchInput = document.querySelector('[data-testid="product-search"]')
    if (!searchInput) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'Product search not available',
        location: '/place',
        impact: 'Users cannot quickly find specific products',
        solution: 'Add product search functionality'
      })
    }
  }

  private async validateProductCustomization(): Promise<void> {
    const mockupGenerator = document.querySelector('[data-testid="mockup-generator"]')
    if (!mockupGenerator) {
      this.addIssue({
        severity: 'high',
        category: 'functionality',
        description: 'Mockup generator not found',
        location: '/place',
        impact: 'Users cannot preview their design on products',
        solution: 'Ensure mockup generator has proper data-testid'
      })
    }

    // Check variant selection
    const sizeSelector = document.querySelector('[data-testid="size-selector"]')
    const colorSelector = document.querySelector('[data-testid="color-selector"]')
    
    if (!sizeSelector || !colorSelector) {
      this.addIssue({
        severity: 'medium',
        category: 'functionality',
        description: 'Product variant selectors missing',
        location: '/place',
        impact: 'Users cannot customize product options',
        solution: 'Add size and color selection controls'
      })
    }
  }

  private async validateCheckout(): Promise<void> {
    const checkoutForm = document.querySelector('[data-testid="checkout-form"]')
    if (!checkoutForm) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Checkout form not found',
        location: '/checkout',
        impact: 'Users cannot complete purchases',
        solution: 'Ensure checkout form has proper data-testid'
      })
      return
    }

    // Check shipping address form
    const shippingForm = document.querySelector('[data-testid="shipping-form"]')
    if (!shippingForm) {
      this.addIssue({
        severity: 'high',
        category: 'functionality',
        description: 'Shipping address form missing',
        location: '/checkout',
        impact: 'Users cannot specify delivery address',
        solution: 'Add shipping address form'
      })
    }

    // Check order summary
    const orderSummary = document.querySelector('[data-testid="order-summary"]')
    if (!orderSummary) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'Order summary not displayed',
        location: '/checkout',
        impact: 'Users cannot review order before payment',
        solution: 'Add order summary component'
      })
    }
  }

  private async validatePayment(): Promise<void> {
    const paymentOptions = document.querySelector('[data-testid="payment-options"]')
    if (!paymentOptions) {
      this.addIssue({
        severity: 'critical',
        category: 'functionality',
        description: 'Payment options not found',
        location: '/checkout',
        impact: 'Users cannot complete payment',
        solution: 'Ensure payment options have proper data-testid'
      })
      return
    }

    // Check payment security indicators
    const securityBadge = document.querySelector('[data-testid="security-badge"]')
    if (!securityBadge) {
      this.addIssue({
        severity: 'medium',
        category: 'usability',
        description: 'Payment security indicators missing',
        location: '/checkout',
        impact: 'Users uncertain about payment security',
        solution: 'Add SSL and security badges'
      })
    }
  }

  private async validateDesignPublishing(): Promise<void> {
    const publishButton = document.querySelector('[data-testid="publish-button"]')
    if (!publishButton) {
      this.addIssue({
        severity: 'high',
        category: 'functionality',
        description: 'Publish button not found',
        location: '/design',
        impact: 'Creators cannot publish designs to marketplace',
        solution: 'Add publish functionality with proper data-testid'
      })
    }
  }

  private async validateEarningsTracking(): Promise<void> {
    const earningsDashboard = document.querySelector('[data-testid="earnings-dashboard"]')
    if (!earningsDashboard) {
      this.addIssue({
        severity: 'medium',
        category: 'functionality',
        description: 'Earnings dashboard not found',
        location: '/creator',
        impact: 'Creators cannot track their earnings',
        solution: 'Add earnings dashboard with proper data-testid'
      })
    }
  }

  private async validateProfileManagement(): Promise<void> {
    const profileForm = document.querySelector('[data-testid="profile-form"]')
    if (!profileForm) {
      this.addIssue({
        severity: 'low',
        category: 'functionality',
        description: 'Profile management form not found',
        location: '/profile',
        impact: 'Users cannot update their profiles',
        solution: 'Add profile management form'
      })
    }
  }

  private startJourney(journey: string): void {
    this.issues = []
    this.startTime = performance.now()
    console.log(`🚀 Starting user journey: ${journey}`)
  }

  private completeJourney(journey: string): UserJourneyResult {
    const duration = performance.now() - this.startTime
    const criticalIssues = this.issues.filter(i => i.severity === 'critical').length
    const highIssues = this.issues.filter(i => i.severity === 'high').length
    const mediumIssues = this.issues.filter(i => i.severity === 'medium').length
    
    // Calculate score (0-100)
    let score = 100
    score -= criticalIssues * 25
    score -= highIssues * 15
    score -= mediumIssues * 10
    score -= this.issues.filter(i => i.severity === 'low').length * 5
    score = Math.max(0, score)

    const status = criticalIssues > 0 ? 'error' : 
                  highIssues > 0 ? 'warning' : 'success'

    const recommendations = this.generateRecommendations()

    console.log(`✅ Completed user journey: ${journey} (Score: ${score}/100)`)
    
    return {
      journey,
      status,
      duration,
      issues: this.issues,
      score,
      recommendations
    }
  }

  private failJourney(journey: string, error: Error): UserJourneyResult {
    const duration = performance.now() - this.startTime
    
    this.addIssue({
      severity: 'critical',
      category: 'functionality',
      description: `Journey failed: ${error.message}`,
      location: 'Unknown',
      impact: 'Complete journey failure',
      solution: 'Debug and fix the underlying error'
    })

    console.log(`❌ Failed user journey: ${journey}`)
    
    return {
      journey,
      status: 'error',
      duration,
      issues: this.issues,
      score: 0,
      recommendations: ['Fix critical errors before proceeding']
    }
  }

  private addIssue(issue: UserIssue): void {
    this.issues.push(issue)
    console.log(`⚠️ UX Issue [${issue.severity}]: ${issue.description}`)
  }

  private generateRecommendations(): string[] {
    const recommendations: string[] = []
    
    if (this.issues.some(i => i.category === 'accessibility')) {
      recommendations.push('Improve accessibility with proper ARIA labels and keyboard navigation')
    }
    
    if (this.issues.some(i => i.category === 'performance')) {
      recommendations.push('Optimize performance for mobile devices and slow connections')
    }
    
    if (this.issues.some(i => i.category === 'usability')) {
      recommendations.push('Enhance user experience with better visual feedback and guidance')
    }
    
    if (this.issues.some(i => i.category === 'functionality')) {
      recommendations.push('Fix missing functionality and ensure all features work correctly')
    }

    return recommendations
  }
}