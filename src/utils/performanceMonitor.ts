/**
 * Phase 1 Performance Monitoring
 * Tracks <2s load time requirement from CLAUDE.md
 */

interface PerformanceMetrics {
  loadTime: number;
  firstContentfulPaint: number;
  largestContentfulPaint: number;
  firstInputDelay: number;
  cumulativeLayoutShift: number;
  timeToInteractive: number;
  networkSpeed: 'fast' | '3g' | 'slow';
}

interface UserJourneyMetrics {
  sessionId: string;
  startTime: number;
  promptToGeneration: number;
  generationToCanvas: number;
  canvasToExport: number;
  totalCompletionTime: number;
  completed: boolean;
  failurePoint?: string;
}

class PerformanceMonitor {
  private startTime: number = Date.now();
  private sessionId: string = this.generateSessionId();
  private metrics: Partial<PerformanceMetrics> = {};
  private journeyMetrics: Partial<UserJourneyMetrics> = {};

  constructor() {
    this.initializeMonitoring();
  }

  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private initializeMonitoring(): void {
    // Phase 1 requirement: Track initial load performance
    if (typeof window !== 'undefined') {
      // Track page load completion
      window.addEventListener('load', () => {
        this.recordLoadMetrics();
      });

      // Track Web Vitals for mobile performance
      this.observeWebVitals();

      // Detect network speed for 3G validation
      this.detectNetworkSpeed();
    }
  }

  private recordLoadMetrics(): void {
    if (performance && performance.timing) {
      const timing = performance.timing;
      const loadTime = timing.loadEventEnd - timing.navigationStart;
      
      this.metrics.loadTime = loadTime;
      
      // Phase 1 Critical: Log if load time exceeds 2s requirement
      if (loadTime > 2000) {
        console.warn(`⚠️ Phase 1 Performance Issue: Load time ${loadTime}ms exceeds 2s requirement`, {
          loadTime,
          networkSpeed: this.metrics.networkSpeed,
          sessionId: this.sessionId
        });
      } else {
        console.log(`✅ Phase 1 Performance: Load time ${loadTime}ms meets <2s requirement`);
      }
    }
  }

  private observeWebVitals(): void {
    // First Contentful Paint
    this.observePerformanceEntry('paint', (entries) => {
      const fcp = entries.find(entry => entry.name === 'first-contentful-paint');
      if (fcp) {
        this.metrics.firstContentfulPaint = fcp.startTime;
      }
    });

    // Largest Contentful Paint
    this.observePerformanceEntry('largest-contentful-paint', (entries) => {
      const lcp = entries[entries.length - 1];
      if (lcp) {
        this.metrics.largestContentfulPaint = lcp.startTime;
      }
    });

    // First Input Delay
    this.observePerformanceEntry('first-input', (entries) => {
      const fid = entries[0];
      if (fid) {
        this.metrics.firstInputDelay = fid.processingStart - fid.startTime;
      }
    });

    // Cumulative Layout Shift
    this.observePerformanceEntry('layout-shift', (entries) => {
      let cls = 0;
      entries.forEach((entry: PerformanceEntry & { value?: number; hadRecentInput?: boolean }) => {
        if (!entry.hadRecentInput) {
          cls += entry.value;
        }
      });
      this.metrics.cumulativeLayoutShift = cls;
    });
  }

  private observePerformanceEntry(type: string, callback: (entries: PerformanceEntry[]) => void): void {
    if ('PerformanceObserver' in window) {
      try {
        const observer = new PerformanceObserver((list) => {
          callback(list.getEntries());
        });
        observer.observe({ type, buffered: true });
      } catch (error) {
        console.warn(`Performance observer for ${type} not supported`);
      }
    }
  }

  private detectNetworkSpeed(): void {
    // Estimate network speed for 3G validation
    if ('connection' in navigator) {
      const connection = (navigator as unknown as { connection: { effectiveType: string } }).connection;
      
      if (connection.effectiveType) {
        switch (connection.effectiveType) {
          case 'slow-2g':
          case '2g':
            this.metrics.networkSpeed = 'slow';
            break;
          case '3g':
            this.metrics.networkSpeed = '3g';
            break;
          case '4g':
          default:
            this.metrics.networkSpeed = 'fast';
            break;
        }
      }
    } else {
      // Fallback: Estimate based on load time
      setTimeout(() => {
        if (this.metrics.loadTime && this.metrics.loadTime > 3000) {
          this.metrics.networkSpeed = '3g';
        } else {
          this.metrics.networkSpeed = 'fast';
        }
      }, 1000);
    }
  }

  // Phase 1 User Journey Tracking
  startUserJourney(): void {
    this.journeyMetrics = {
      sessionId: this.sessionId,
      startTime: Date.now(),
      completed: false
    };
    
    console.log('🚀 Phase 1 User Journey Started', { sessionId: this.sessionId });
  }

  recordPromptToGeneration(): void {
    if (this.journeyMetrics.startTime) {
      this.journeyMetrics.promptToGeneration = Date.now() - this.journeyMetrics.startTime;
      console.log('⏱️ Prompt to Generation:', this.journeyMetrics.promptToGeneration + 'ms');
    }
  }

  recordGenerationToCanvas(): void {
    if (this.journeyMetrics.startTime) {
      this.journeyMetrics.generationToCanvas = Date.now() - this.journeyMetrics.startTime;
      console.log('🎨 Generation to Canvas:', this.journeyMetrics.generationToCanvas + 'ms');
    }
  }

  recordCanvasToExport(): void {
    if (this.journeyMetrics.startTime) {
      this.journeyMetrics.canvasToExport = Date.now() - this.journeyMetrics.startTime;
      console.log('📤 Canvas to Export:', this.journeyMetrics.canvasToExport + 'ms');
    }
  }

  completeUserJourney(): void {
    if (this.journeyMetrics.startTime) {
      this.journeyMetrics.totalCompletionTime = Date.now() - this.journeyMetrics.startTime;
      this.journeyMetrics.completed = true;

      // Phase 1 Success Metric: 90% completion rate
      console.log('✅ Phase 1 User Journey Completed', {
        sessionId: this.sessionId,
        totalTime: this.journeyMetrics.totalCompletionTime + 'ms',
        metrics: this.journeyMetrics
      });

      this.sendMetricsToAnalytics();
    }
  }

  recordJourneyFailure(failurePoint: string): void {
    this.journeyMetrics.failurePoint = failurePoint;
    this.journeyMetrics.completed = false;

    console.warn('❌ Phase 1 User Journey Failed', {
      sessionId: this.sessionId,
      failurePoint,
      timeToFailure: this.journeyMetrics.startTime ? Date.now() - this.journeyMetrics.startTime : 0
    });

    this.sendMetricsToAnalytics();
  }

  private sendMetricsToAnalytics(): void {
    // Send to analytics service for Phase 1 KPI tracking
    const analyticsData = {
      performance: this.metrics,
      userJourney: this.journeyMetrics,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      viewport: {
        width: window.innerWidth,
        height: window.innerHeight
      }
    };

    // Log for Phase 1 monitoring
    console.log('📊 Phase 1 Analytics Data:', analyticsData);

    // In production, send to your analytics service
    // Example: analytics.track('phase1_performance', analyticsData);
  }

  // Get current performance status for Phase 1 validation
  getPhase1Status(): {
    loadTimeCompliant: boolean;
    networkOptimized: boolean;
    userJourneyComplete: boolean;
    overallPhase1Ready: boolean;
  } {
    const loadTimeCompliant = (this.metrics.loadTime || 0) <= 2000;
    const networkOptimized = this.metrics.networkSpeed !== 'slow';
    const userJourneyComplete = this.journeyMetrics.completed || false;

    return {
      loadTimeCompliant,
      networkOptimized,
      userJourneyComplete,
      overallPhase1Ready: loadTimeCompliant && networkOptimized
    };
  }

  // Force 3G simulation for testing
  simulate3G(): void {
    this.metrics.networkSpeed = '3g';
    console.log('🐌 Simulating 3G network for Phase 1 testing');
  }
}

// Singleton instance
export const performanceMonitor = new PerformanceMonitor();

// React hook for Phase 1 performance tracking
export const usePhase1Performance = () => {
  const startJourney = () => performanceMonitor.startUserJourney();
  const recordPrompt = () => performanceMonitor.recordPromptToGeneration();
  const recordGeneration = () => performanceMonitor.recordGenerationToCanvas();
  const recordCanvas = () => performanceMonitor.recordCanvasToExport();
  const completeJourney = () => performanceMonitor.completeUserJourney();
  const recordFailure = (point: string) => performanceMonitor.recordJourneyFailure(point);
  const getStatus = () => performanceMonitor.getPhase1Status();

  return {
    startJourney,
    recordPrompt,
    recordGeneration,
    recordCanvas,
    completeJourney,
    recordFailure,
    getStatus
  };
};

export default performanceMonitor;