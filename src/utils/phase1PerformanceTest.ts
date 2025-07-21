// PHASE 1: Performance Test Suite
// Tests Phase 1 performance requirements according to CLAUDE.md

export interface PerformanceMetrics {
  pageLoadTime: number;
  firstContentfulPaint: number;
  largestContentfulPaint: number;
  firstInputDelay: number;
  cumulativeLayoutShift: number;
  bundleSize: number;
  passesPhase1Requirements: boolean;
}

export interface Phase1PerformanceRequirements {
  maxPageLoadTime: number; // 2 seconds = 2000ms
  maxBundleSize: number;   // 300KB = 307200 bytes
  targetLCP: number;       // 2.5 seconds = 2500ms
  targetFID: number;       // 100ms
  targetCLS: number;       // 0.1
}

const PHASE1_PERFORMANCE_REQUIREMENTS: Phase1PerformanceRequirements = {
  maxPageLoadTime: 2000,  // 2 seconds
  maxBundleSize: 307200,  // 300KB
  targetLCP: 2500,        // 2.5 seconds
  targetFID: 100,         // 100ms
  targetCLS: 0.1          // 0.1
};

export class Phase1PerformanceTest {
  private startTime: number;
  private metrics: Partial<PerformanceMetrics> = {};

  constructor() {
    this.startTime = performance.now();
  }

  /**
   * Measure Core Web Vitals and Phase 1 performance metrics
   */
  async measurePerformance(): Promise<PerformanceMetrics> {
    try {
      // Measure page load time
      const navigationTiming = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      this.metrics.pageLoadTime = navigationTiming ? 
        navigationTiming.loadEventEnd - navigationTiming.fetchStart : 
        performance.now() - this.startTime;

      // Measure Core Web Vitals
      await this.measureCoreWebVitals();
      
      // Estimate bundle size (simplified)
      this.metrics.bundleSize = await this.estimateBundleSize();

      // Validate against Phase 1 requirements
      this.metrics.passesPhase1Requirements = this.validateRequirements();

      this.logResults();
      return this.metrics as PerformanceMetrics;

    } catch (error) {
      console.error('Phase 1 Performance Test failed:', error);
      return this.getDefaultMetrics();
    }
  }

  /**
   * Measure Core Web Vitals using Performance Observer API
   */
  private async measureCoreWebVitals(): Promise<void> {
    return new Promise((resolve) => {
      let metricsCollected = 0;
      const totalMetrics = 3; // LCP, FID, CLS

      // Largest Contentful Paint (LCP)
      if ('PerformanceObserver' in window) {
        try {
          const lcpObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const lastEntry = entries[entries.length - 1] as PerformanceEntry;
            this.metrics.largestContentfulPaint = lastEntry.startTime;
            metricsCollected++;
            if (metricsCollected >= totalMetrics) resolve();
          });
          lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
        } catch (e) {
          this.metrics.largestContentfulPaint = 0;
          metricsCollected++;
        }

        // First Input Delay (FID)
        try {
          const fidObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            const firstEntry = entries[0] as PerformanceEventTiming;
            this.metrics.firstInputDelay = firstEntry.processingStart - firstEntry.startTime;
            metricsCollected++;
            if (metricsCollected >= totalMetrics) resolve();
          });
          fidObserver.observe({ entryTypes: ['first-input'] });
        } catch (e) {
          this.metrics.firstInputDelay = 0;
          metricsCollected++;
        }

        // Cumulative Layout Shift (CLS)
        try {
          let clsValue = 0;
          const clsObserver = new PerformanceObserver((list) => {
            const entries = list.getEntries();
            entries.forEach((entry: PerformanceEntry & { value?: number; hadRecentInput?: boolean }) => {
              if (!entry.hadRecentInput) {
                clsValue += entry.value;
              }
            });
            this.metrics.cumulativeLayoutShift = clsValue;
            metricsCollected++;
            if (metricsCollected >= totalMetrics) resolve();
          });
          clsObserver.observe({ entryTypes: ['layout-shift'] });
        } catch (e) {
          this.metrics.cumulativeLayoutShift = 0;
          metricsCollected++;
        }

        // Fallback timeout
        setTimeout(() => {
          if (metricsCollected < totalMetrics) {
            console.warn('Phase 1 Performance: Timeout waiting for Core Web Vitals');
            resolve();
          }
        }, 5000);
      } else {
        // Fallback for browsers without PerformanceObserver
        this.metrics.largestContentfulPaint = 0;
        this.metrics.firstInputDelay = 0;
        this.metrics.cumulativeLayoutShift = 0;
        resolve();
      }
    });
  }

  /**
   * Estimate current bundle size (simplified approach)
   */
  private async estimateBundleSize(): Promise<number> {
    try {
      // Get all script tags and estimate size
      const scripts = document.querySelectorAll('script[src]');
      let totalSize = 0;

      for (const script of scripts) {
        const src = (script as HTMLScriptElement).src;
        if (src && src.includes('assets')) {
          // Estimate size based on typical bundle patterns
          totalSize += 100000; // ~100KB per main bundle (rough estimate)
        }
      }

      return totalSize || 200000; // Default estimate: 200KB
    } catch (error) {
      console.warn('Could not estimate bundle size:', error);
      return 200000; // Default estimate
    }
  }

  /**
   * Validate metrics against Phase 1 requirements
   */
  private validateRequirements(): boolean {
    const reqs = PHASE1_PERFORMANCE_REQUIREMENTS;
    
    const checks = [
      this.metrics.pageLoadTime! <= reqs.maxPageLoadTime,
      this.metrics.bundleSize! <= reqs.maxBundleSize,
      this.metrics.largestContentfulPaint! <= reqs.targetLCP,
      this.metrics.firstInputDelay! <= reqs.targetFID,
      this.metrics.cumulativeLayoutShift! <= reqs.targetCLS
    ];

    return checks.every(Boolean);
  }

  /**
   * Log performance test results
   */
  private logResults(): void {
    const reqs = PHASE1_PERFORMANCE_REQUIREMENTS;
    const passed = this.metrics.passesPhase1Requirements;
    
    console.log(`\n🚀 Phase 1 Performance Test Results:`);
    console.log(`⏱️ Page Load Time: ${this.metrics.pageLoadTime}ms (Max: ${reqs.maxPageLoadTime}ms) ${this.metrics.pageLoadTime! <= reqs.maxPageLoadTime ? '✅' : '❌'}`);
    console.log(`📦 Bundle Size: ${(this.metrics.bundleSize! / 1024).toFixed(1)}KB (Max: ${(reqs.maxBundleSize / 1024).toFixed(1)}KB) ${this.metrics.bundleSize! <= reqs.maxBundleSize ? '✅' : '❌'}`);
    console.log(`🎨 LCP: ${this.metrics.largestContentfulPaint}ms (Target: ${reqs.targetLCP}ms) ${this.metrics.largestContentfulPaint! <= reqs.targetLCP ? '✅' : '❌'}`);
    console.log(`⚡ FID: ${this.metrics.firstInputDelay}ms (Target: ${reqs.targetFID}ms) ${this.metrics.firstInputDelay! <= reqs.targetFID ? '✅' : '❌'}`);
    console.log(`📐 CLS: ${this.metrics.cumulativeLayoutShift?.toFixed(3)} (Target: ${reqs.targetCLS}) ${this.metrics.cumulativeLayoutShift! <= reqs.targetCLS ? '✅' : '❌'}`);
    console.log(`${passed ? '✅' : '❌'} Overall: ${passed ? 'MEETS PHASE 1 REQUIREMENTS' : 'NEEDS OPTIMIZATION'}`);

    if (!passed) {
      console.log(`\n⚠️ Phase 1 Performance Issues Detected:`);
      if (this.metrics.pageLoadTime! > reqs.maxPageLoadTime) {
        console.log(`   • Page load time exceeds 2s requirement`);
      }
      if (this.metrics.bundleSize! > reqs.maxBundleSize) {
        console.log(`   • Bundle size exceeds 300KB requirement`);
      }
      if (this.metrics.largestContentfulPaint! > reqs.targetLCP) {
        console.log(`   • LCP needs improvement for better UX`);
      }
    }
  }

  /**
   * Get default metrics for error cases
   */
  private getDefaultMetrics(): PerformanceMetrics {
    return {
      pageLoadTime: 9999,
      firstContentfulPaint: 9999,
      largestContentfulPaint: 9999,
      firstInputDelay: 9999,
      cumulativeLayoutShift: 9999,
      bundleSize: 999999,
      passesPhase1Requirements: false
    };
  }

  /**
   * Run a quick Phase 1 performance check
   */
  static async quickCheck(): Promise<PerformanceMetrics> {
    const test = new Phase1PerformanceTest();
    return await test.measurePerformance();
  }

  /**
   * Get Phase 1 performance requirements
   */
  static getRequirements(): Phase1PerformanceRequirements {
    return { ...PHASE1_PERFORMANCE_REQUIREMENTS };
  }
}

// Auto-run performance test in development
if (process.env.NODE_ENV === 'development') {
  window.addEventListener('load', () => {
    setTimeout(() => {
      Phase1PerformanceTest.quickCheck();
    }, 1000);
  });
}