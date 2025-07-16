import { logger } from '@/utils/logger';
interface ABTestVariant {
  id: string;
  name: string;
  weight: number; // 0-100 percentage
  config: Record<string, unknown>;
}

interface ABTest {
  id: string;
  name: string;
  description: string;
  variants: ABTestVariant[];
  isActive: boolean;
  startDate: string;
  endDate?: string;
}

interface ABTestResult {
  testId: string;
  variantId: string;
  userId: string;
  event: string;
  value?: number;
  metadata?: Record<string, unknown>;
  timestamp: number;
}

class ABTestingFramework {
  private tests: Map<string, ABTest> = new Map();
  private userVariants: Map<string, string> = new Map();
  private results: ABTestResult[] = [];

  // Register a new A/B test
  public registerTest(test: ABTest): void {
    this.tests.set(test.id, test);
    logger.info(`Registered A/B test: ${test.name}`);
  }

  // Get user's variant for a test
  public getVariant(testId: string, userId: string): ABTestVariant | null {
    const test = this.tests.get(testId);
    if (!test || !test.isActive) return null;

    // Check if user already has a variant assigned
    const userKey = `${testId}:${userId}`;
    if (this.userVariants.has(userKey)) {
      const variantId = this.userVariants.get(userKey)!;
      return test.variants.find(v => v.id === variantId) || null;
    }

    // Assign variant based on user hash and weights
    const variant = this.assignVariant(test, userId);
    if (variant) {
      this.userVariants.set(userKey, variant.id);
    }

    return variant;
  }

  private assignVariant(test: ABTest, userId: string): ABTestVariant | null {
    // Simple hash function for consistent assignment
    const hash = this.hashString(`${test.id}:${userId}`);
    const bucket = hash % 100;

    let cumulativeWeight = 0;
    for (const variant of test.variants) {
      cumulativeWeight += variant.weight;
      if (bucket < cumulativeWeight) {
        return variant;
      }
    }

    return null;
  }

  private hashString(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash);
  }

  // Track conversion event
  public trackConversion(testId: string, userId: string, event: string, value?: number, metadata?: Record<string, unknown>): void {
    const userKey = `${testId}:${userId}`;
    const variantId = this.userVariants.get(userKey);
    
    if (!variantId) return;

    this.results.push({
      testId,
      variantId,
      userId,
      event,
      value,
      metadata,
      timestamp: Date.now()
    });

    // Store in localStorage for persistence
    this.saveResults();
  }

  // Get test results and statistics
  public getTestResults(testId: string): Record<string, unknown> {
    const testResults = this.results.filter(r => r.testId === testId);
    const test = this.tests.get(testId);
    
    if (!test) return {};

    const stats: Record<string, unknown> = {};

    for (const variant of test.variants) {
      const variantResults = testResults.filter(r => r.variantId === variant.id);
      const totalUsers = new Set(variantResults.map(r => r.userId)).size;
      const conversions = variantResults.filter(r => r.event === 'conversion').length;
      const conversionRate = totalUsers > 0 ? (conversions / totalUsers) * 100 : 0;
      
      stats[variant.id] = {
        name: variant.name,
        totalUsers,
        conversions,
        conversionRate,
        avgValue: variantResults.reduce((sum, r) => sum + (r.value || 0), 0) / Math.max(conversions, 1)
      };
    }

    return stats;
  }

  private saveResults(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('ab_test_results', JSON.stringify(this.results));
      localStorage.setItem('ab_test_variants', JSON.stringify(Array.from(this.userVariants.entries())));
    }
  }

  private loadResults(): void {
    if (typeof localStorage !== 'undefined') {
      const savedResults = localStorage.getItem('ab_test_results');
      if (savedResults) {
        this.results = JSON.parse(savedResults);
      }

      const savedVariants = localStorage.getItem('ab_test_variants');
      if (savedVariants) {
        this.userVariants = new Map(JSON.parse(savedVariants));
      }
    }
  }

  // Initialize framework
  public initialize(): void {
    this.loadResults();
  }
}

// Global A/B testing instance
export const abTesting = new ABTestingFramework();

// Initialize A/B testing
abTesting.initialize();

// Register conversion optimization tests
abTesting.registerTest({
  id: 'landing_page_cta',
  name: 'Landing Page CTA Test',
  description: 'Test different call-to-action button texts on landing page',
  isActive: true,
  startDate: new Date().toISOString(),
  variants: [
    {
      id: 'control',
      name: 'Create My T-Shirt Design',
      weight: 50,
      config: { ctaText: 'Create My T-Shirt Design' }
    },
    {
      id: 'variant_a',
      name: 'Get My Custom Design',
      weight: 50,
      config: { ctaText: 'Get My Custom Design' }
    }
  ]
});

abTesting.registerTest({
  id: 'pricing_display',
  name: 'Pricing Display Test',
  description: 'Test showing price with vs without shipping',
  isActive: true,
  startDate: new Date().toISOString(),
  variants: [
    {
      id: 'control',
      name: '$19.99 + shipping',
      weight: 50,
      config: { showShipping: true }
    },
    {
      id: 'variant_a',
      name: 'From $24.98',
      weight: 50,
      config: { showShipping: false, totalPrice: true }
    }
  ]
});

abTesting.registerTest({
  id: 'style_selection',
  name: 'Style Selection Method',
  description: 'Test visual vs text style selection',
  isActive: true,
  startDate: new Date().toISOString(),
  variants: [
    {
      id: 'control',
      name: 'Visual Style Buttons',
      weight: 50,
      config: { visualStyles: true }
    },
    {
      id: 'variant_a',
      name: 'Dropdown Selection',
      weight: 50,
      config: { visualStyles: false, dropdown: true }
    }
  ]
});

// Helper functions for React components
export const useABTest = (testId: string): ABTestVariant | null => {
  const userId = getUserId();
  return abTesting.getVariant(testId, userId);
};

export const trackABConversion = (testId: string, event: string = 'conversion', value?: number): void => {
  const userId = getUserId();
  abTesting.trackConversion(testId, userId, event, value);
};

// Get or create user ID for consistent testing
function getUserId(): string {
  if (typeof localStorage === 'undefined') return 'anonymous';
  
  let userId = localStorage.getItem('ab_test_user_id');
  if (!userId) {
    userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    localStorage.setItem('ab_test_user_id', userId);
  }
  return userId;
}

// Export results for analytics
export const exportABTestResults = (): Record<string, unknown> => {
  const results: Record<string, unknown> = {};
  
  for (const [testId] of abTesting['tests']) {
    results[testId] = abTesting.getTestResults(testId);
  }
  
  return results;
};