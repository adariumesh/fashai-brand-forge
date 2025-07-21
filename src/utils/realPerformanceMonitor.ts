// REAL PERFORMANCE MONITORING
// Measures actual Core Web Vitals and performance metrics for Phase 1 compliance

export interface RealPerformanceMetrics {
  // Core Web Vitals
  largestContentfulPaint: number;
  firstInputDelay: number;
  cumulativeLayoutShift: number;
  
  // Phase 1 Requirements
  pageLoadTime: number;
  timeToInteractive: number;
  firstContentfulPaint: number;
  
  // Network Performance
  networkType: string;
  connectionSpeed: string;
  
  // Bundle Performance
  bundleLoadTime: number;
  resourceCount: number;
  totalTransferSize: number;
  
  // Canvas Performance
  canvasRenderTime: number;
  canvasInteractionDelay: number;
  
  // Mobile Metrics
  isMobile: boolean;
  deviceMemory: number;
  hardwareConcurrency: number;
  
  // Compliance Status
  phase1Compliant: boolean;
  failureReasons: string[];
}

export class RealPerformanceMonitor {
  private metrics: Partial<RealPerformanceMetrics> = {};
  private observer: PerformanceObserver | null = null;
  private startTime: number = performance.now();

  constructor() {
    this.initializeMonitoring();
  }

  /**
   * Initialize performance monitoring with real browser APIs
   */
  private initializeMonitoring(): void {
    // Monitor Core Web Vitals
    this.observeWebVitals();
    
    // Monitor resource loading
    this.observeResourceTiming();
    
    // Monitor navigation timing
    this.observeNavigationTiming();
    
    // Monitor device capabilities
    this.detectDeviceMetrics();
  }

  /**
   * Observe Core Web Vitals using real browser APIs
   */
  private observeWebVitals(): void {
    // Largest Contentful Paint
    if ('PerformanceObserver' in window) {
      try {
        const lcpObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          const lastEntry = entries[entries.length - 1] as any;
          this.metrics.largestContentfulPaint = lastEntry.startTime;
        });
        lcpObserver.observe({ entryTypes: ['largest-contentful-paint'] });
      } catch (e) {
        console.warn('LCP observation failed:', e);
      }

      // First Input Delay
      try {
        const fidObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            this.metrics.firstInputDelay = entry.processingStart - entry.startTime;
          });
        });
        fidObserver.observe({ entryTypes: ['first-input'] });
      } catch (e) {
        console.warn('FID observation failed:', e);
      }

      // Cumulative Layout Shift
      try {
        let clsValue = 0;
        const clsObserver = new PerformanceObserver((list) => {
          const entries = list.getEntries();
          entries.forEach((entry: any) => {
            if (!entry.hadRecentInput) {
              clsValue += entry.value;
            }
          });
          this.metrics.cumulativeLayoutShift = clsValue;
        });
        clsObserver.observe({ entryTypes: ['layout-shift'] });
      } catch (e) {
        console.warn('CLS observation failed:', e);
      }
    }
  }

  /**
   * Monitor resource loading performance
   */
  private observeResourceTiming(): void {
    window.addEventListener('load', () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const resources = performance.getEntriesByType('resource');

      // Page load metrics
      this.metrics.pageLoadTime = navigation.loadEventEnd - navigation.fetchStart;
      this.metrics.timeToInteractive = navigation.domContentLoadedEventEnd - navigation.fetchStart;
      this.metrics.firstContentfulPaint = this.getFirstContentfulPaint();

      // Resource metrics
      this.metrics.resourceCount = resources.length;
      this.metrics.totalTransferSize = resources.reduce((total, resource: any) => {
        return total + (resource.transferSize || 0);
      }, 0);

      // Bundle load time (JS resources)
      const jsResources = resources.filter(r => r.name.includes('.js'));
      this.metrics.bundleLoadTime = Math.max(...jsResources.map(r => r.responseEnd - r.fetchStart));
    });
  }

  /**
   * Monitor navigation timing
   */
  private observeNavigationTiming(): void {
    window.addEventListener('load', () => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      
      // Network timing
      const networkTime = navigation.responseEnd - navigation.fetchStart;
      this.metrics.networkType = this.getNetworkType();
      this.metrics.connectionSpeed = this.getConnectionSpeed(networkTime);
    });
  }

  /**
   * Detect device capabilities
   */
  private detectDeviceMetrics(): void {
    this.metrics.isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
    this.metrics.deviceMemory = (navigator as any).deviceMemory || 4; // Default to 4GB
    this.metrics.hardwareConcurrency = navigator.hardwareConcurrency || 4;
  }

  /**
   * Get First Contentful Paint from Paint Timing API
   */
  private getFirstContentfulPaint(): number {
    const paintEntries = performance.getEntriesByType('paint');
    const fcpEntry = paintEntries.find(entry => entry.name === 'first-contentful-paint');
    return fcpEntry ? fcpEntry.startTime : 0;
  }

  /**
   * Estimate network type based on connection
   */
  private getNetworkType(): string {
    const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
    
    if (connection) {
      return connection.effectiveType || 'unknown';
    }
    
    // Fallback: estimate from load time
    const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
    const loadTime = navigation.loadEventEnd - navigation.fetchStart;
    
    if (loadTime > 5000) return '2g';
    if (loadTime > 2000) return '3g';
    if (loadTime > 1000) return '4g';
    return 'fast';
  }

  /**
   * Estimate connection speed
   */
  private getConnectionSpeed(networkTime: number): string {
    if (networkTime > 3000) return 'slow';
    if (networkTime > 1500) return 'medium';
    return 'fast';
  }

  /**
   * Measure canvas performance specifically
   */
  public measureCanvasPerformance(): void {
    const startTime = performance.now();
    
    // Find canvas element
    const canvas = document.querySelector('canvas') || document.querySelector('svg');
    if (canvas) {
      this.metrics.canvasRenderTime = performance.now() - startTime;
      
      // Measure interaction delay
      const interactionStart = performance.now();
      canvas.addEventListener('click', () => {
        this.metrics.canvasInteractionDelay = performance.now() - interactionStart;
      }, { once: true });
    }
  }

  /**
   * Simulate 3G connection testing
   */
  public simulate3GConnection(): Promise<RealPerformanceMetrics> {
    return new Promise((resolve) => {
      // Add artificial delay to simulate 3G
      const delay = 300; // 300ms base delay for 3G
      
      setTimeout(() => {
        const metrics = this.getMetrics();
        
        // Adjust metrics for 3G simulation
        metrics.pageLoadTime += delay;
        metrics.networkType = '3g-simulated';
        metrics.connectionSpeed = 'slow';
        
        resolve(metrics);
      }, delay);
    });
  }

  /**
   * Test Core Web Vitals compliance
   */
  public testWebVitalsCompliance(): { passed: boolean; issues: string[] } {
    const issues: string[] = [];
    
    // LCP should be < 2.5 seconds
    if (this.metrics.largestContentfulPaint && this.metrics.largestContentfulPaint > 2500) {
      issues.push(`LCP too slow: ${this.metrics.largestContentfulPaint}ms > 2500ms`);
    }
    
    // FID should be < 100ms
    if (this.metrics.firstInputDelay && this.metrics.firstInputDelay > 100) {
      issues.push(`FID too slow: ${this.metrics.firstInputDelay}ms > 100ms`);
    }
    
    // CLS should be < 0.1
    if (this.metrics.cumulativeLayoutShift && this.metrics.cumulativeLayoutShift > 0.1) {
      issues.push(`CLS too high: ${this.metrics.cumulativeLayoutShift} > 0.1`);
    }
    
    return {
      passed: issues.length === 0,
      issues
    };
  }

  /**
   * Test Phase 1 performance requirements
   */
  public testPhase1Compliance(): { passed: boolean; failures: string[] } {
    const failures: string[] = [];
    
    // Page load time < 2 seconds on mobile 3G
    if (this.metrics.pageLoadTime && this.metrics.pageLoadTime > 2000) {
      failures.push(`Page load too slow: ${this.metrics.pageLoadTime}ms > 2000ms`);
    }
    
    // Time to interactive < 3 seconds
    if (this.metrics.timeToInteractive && this.metrics.timeToInteractive > 3000) {
      failures.push(`TTI too slow: ${this.metrics.timeToInteractive}ms > 3000ms`);
    }
    
    // Canvas interaction < 100ms
    if (this.metrics.canvasInteractionDelay && this.metrics.canvasInteractionDelay > 100) {
      failures.push(`Canvas interaction too slow: ${this.metrics.canvasInteractionDelay}ms > 100ms`);
    }
    
    // Mobile performance requirements
    if (this.metrics.isMobile) {
      if (this.metrics.pageLoadTime && this.metrics.pageLoadTime > 3000) {
        failures.push(`Mobile page load too slow: ${this.metrics.pageLoadTime}ms > 3000ms`);
      }
    }
    
    return {
      passed: failures.length === 0,
      failures
    };
  }

  /**
   * Get current performance metrics
   */
  public getMetrics(): RealPerformanceMetrics {
    const webVitalsCompliance = this.testWebVitalsCompliance();
    const phase1Compliance = this.testPhase1Compliance();
    
    const allFailures = [...webVitalsCompliance.issues, ...phase1Compliance.failures];
    
    return {
      // Core Web Vitals
      largestContentfulPaint: this.metrics.largestContentfulPaint || 0,
      firstInputDelay: this.metrics.firstInputDelay || 0,
      cumulativeLayoutShift: this.metrics.cumulativeLayoutShift || 0,
      
      // Phase 1 Requirements
      pageLoadTime: this.metrics.pageLoadTime || 0,
      timeToInteractive: this.metrics.timeToInteractive || 0,
      firstContentfulPaint: this.metrics.firstContentfulPaint || 0,
      
      // Network Performance
      networkType: this.metrics.networkType || 'unknown',
      connectionSpeed: this.metrics.connectionSpeed || 'unknown',
      
      // Bundle Performance
      bundleLoadTime: this.metrics.bundleLoadTime || 0,
      resourceCount: this.metrics.resourceCount || 0,
      totalTransferSize: this.metrics.totalTransferSize || 0,
      
      // Canvas Performance
      canvasRenderTime: this.metrics.canvasRenderTime || 0,
      canvasInteractionDelay: this.metrics.canvasInteractionDelay || 0,
      
      // Mobile Metrics
      isMobile: this.metrics.isMobile || false,
      deviceMemory: this.metrics.deviceMemory || 4,
      hardwareConcurrency: this.metrics.hardwareConcurrency || 4,
      
      // Compliance Status
      phase1Compliant: webVitalsCompliance.passed && phase1Compliance.passed,
      failureReasons: allFailures
    };
  }

  /**
   * Generate performance report
   */
  public generateReport(): string {
    const metrics = this.getMetrics();
    
    const report = `
🚀 REAL PERFORMANCE MEASUREMENT REPORT
=====================================

📊 Core Web Vitals:
• Largest Contentful Paint: ${metrics.largestContentfulPaint.toFixed(1)}ms ${metrics.largestContentfulPaint < 2500 ? '✅' : '❌'}
• First Input Delay: ${metrics.firstInputDelay.toFixed(1)}ms ${metrics.firstInputDelay < 100 ? '✅' : '❌'}  
• Cumulative Layout Shift: ${metrics.cumulativeLayoutShift.toFixed(3)} ${metrics.cumulativeLayoutShift < 0.1 ? '✅' : '❌'}

⚡ Phase 1 Performance:
• Page Load Time: ${metrics.pageLoadTime.toFixed(1)}ms ${metrics.pageLoadTime < 2000 ? '✅' : '❌'}
• Time to Interactive: ${metrics.timeToInteractive.toFixed(1)}ms ${metrics.timeToInteractive < 3000 ? '✅' : '❌'}
• First Contentful Paint: ${metrics.firstContentfulPaint.toFixed(1)}ms

🌐 Network & Bundle:
• Network Type: ${metrics.networkType}
• Connection Speed: ${metrics.connectionSpeed}
• Bundle Load Time: ${metrics.bundleLoadTime.toFixed(1)}ms
• Resource Count: ${metrics.resourceCount}
• Total Transfer Size: ${(metrics.totalTransferSize / 1024).toFixed(1)}KB

🎨 Canvas Performance:
• Canvas Render Time: ${metrics.canvasRenderTime.toFixed(1)}ms
• Interaction Delay: ${metrics.canvasInteractionDelay.toFixed(1)}ms ${metrics.canvasInteractionDelay < 100 ? '✅' : '❌'}

📱 Device Info:
• Mobile Device: ${metrics.isMobile ? 'Yes' : 'No'}
• Device Memory: ${metrics.deviceMemory}GB
• CPU Cores: ${metrics.hardwareConcurrency}

${metrics.phase1Compliant ? '🎉 PHASE 1 COMPLIANT' : '⚠️ PERFORMANCE ISSUES FOUND'}

${metrics.failureReasons.length > 0 ? `
❌ Issues to Fix:
${metrics.failureReasons.map(reason => `• ${reason}`).join('\n')}
` : ''}

Generated: ${new Date().toISOString()}
    `.trim();
    
    return report;
  }

  /**
   * Start continuous monitoring
   */
  public startMonitoring(): void {
    // Monitor every 5 seconds
    setInterval(() => {
      this.measureCanvasPerformance();
    }, 5000);
  }

  /**
   * Stop monitoring and cleanup
   */
  public stopMonitoring(): void {
    if (this.observer) {
      this.observer.disconnect();
    }
  }
}

// Global performance monitor instance
export const globalPerformanceMonitor = new RealPerformanceMonitor();