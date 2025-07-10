interface PerformanceMetric {
  name: string;
  value: number;
  timestamp: number;
  metadata?: Record<string, unknown>;
}

interface PageSpeedMetrics {
  fcp: number; // First Contentful Paint
  lcp: number; // Largest Contentful Paint
  fid: number; // First Input Delay
  cls: number; // Cumulative Layout Shift
  ttfb: number; // Time to First Byte
}

class PerformanceMonitor {
  private metrics: PerformanceMetric[] = [];
  private apiResponseTimes: Map<string, number[]> = new Map();

  // Core Web Vitals monitoring
  public initializeCoreWebVitals(): void {
    if (typeof window === 'undefined') return;

    // First Contentful Paint
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        if (entry.name === 'first-contentful-paint') {
          this.recordMetric('FCP', entry.startTime, {
            entryType: entry.entryType,
            url: window.location.href
          });
        }
      }
    }).observe({ entryTypes: ['paint'] });

    // Largest Contentful Paint
    new PerformanceObserver((list) => {
      const entries = list.getEntries();
      const lastEntry = entries[entries.length - 1];
      this.recordMetric('LCP', lastEntry.startTime, {
        element: (lastEntry as PerformanceEntry).element?.tagName,
        url: window.location.href
      });
    }).observe({ entryTypes: ['largest-contentful-paint'] });

    // First Input Delay
    new PerformanceObserver((list) => {
      for (const entry of list.getEntries()) {
        this.recordMetric('FID', (entry as PerformanceEventTiming).processingStart - entry.startTime, {
          eventType: (entry as any).name,
          url: window.location.href
        });
      }
    }).observe({ entryTypes: ['first-input'] });

    // Cumulative Layout Shift
    new PerformanceObserver((list) => {
      let clsValue = 0;
      for (const entry of list.getEntries()) {
        if (!(entry as LayoutShift).hadRecentInput) {
          clsValue += (entry as LayoutShift).value;
        }
      }
      this.recordMetric('CLS', clsValue, {
        url: window.location.href
      });
    }).observe({ entryTypes: ['layout-shift'] });

    // Navigation timing
    this.measureNavigationTiming();
  }

  private measureNavigationTiming(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('load', () => {
      setTimeout(() => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        
        this.recordMetric('TTFB', navigation.responseStart - navigation.requestStart, {
          type: 'navigation',
          url: window.location.href
        });

        this.recordMetric('DOMContentLoaded', navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart, {
          type: 'navigation',
          url: window.location.href
        });

        this.recordMetric('LoadComplete', navigation.loadEventEnd - navigation.loadEventStart, {
          type: 'navigation',
          url: window.location.href
        });
      }, 0);
    });
  }

  // API response time monitoring
  public recordApiResponse(endpoint: string, responseTime: number, success: boolean): void {
    if (!this.apiResponseTimes.has(endpoint)) {
      this.apiResponseTimes.set(endpoint, []);
    }
    
    this.apiResponseTimes.get(endpoint)!.push(responseTime);
    
    this.recordMetric(`API_${endpoint}`, responseTime, {
      endpoint,
      success,
      timestamp: Date.now()
    });

    // Alert on slow responses
    if (responseTime > 5000) {
      console.warn(`Slow API response: ${endpoint} took ${responseTime}ms`);
    }
  }

  // Mobile-specific monitoring
  public monitorMobilePerformance(): void {
    if (typeof window === 'undefined') return;

    // Memory usage
    if ('memory' in performance) {
      const memory = (performance as Performance).memory;
      this.recordMetric('MemoryUsed', memory.usedJSHeapSize, {
        totalHeapSize: memory.totalJSHeapSize,
        heapSizeLimit: memory.jsHeapSizeLimit
      });
    }

    // Network information
    if ('connection' in navigator) {
      const connection = (navigator as Navigator).connection;
      this.recordMetric('NetworkSpeed', connection.downlink || 0, {
        effectiveType: connection.effectiveType,
        rtt: connection.rtt
      });
    }

    // Battery status (if available)
    if ('getBattery' in navigator) {
      (navigator as Navigator).getBattery().then((battery: BatteryManager) => {
        this.recordMetric('BatteryLevel', battery.level * 100, {
          charging: battery.charging
        });
      });
    }
  }

  private recordMetric(name: string, value: number, metadata?: Record<string, any>): void {
    this.metrics.push({
      name,
      value,
      timestamp: Date.now(),
      metadata
    });

    // Keep only last 100 metrics to prevent memory issues
    if (this.metrics.length > 100) {
      this.metrics = this.metrics.slice(-100);
    }
  }

  // Get performance summary
  public getPerformanceSummary(): PageSpeedMetrics {
    const getLatestMetric = (name: string): number => {
      const metric = this.metrics.filter(m => m.name === name).pop();
      return metric?.value || 0;
    };

    return {
      fcp: getLatestMetric('FCP'),
      lcp: getLatestMetric('LCP'),
      fid: getLatestMetric('FID'),
      cls: getLatestMetric('CLS'),
      ttfb: getLatestMetric('TTFB')
    };
  }

  // Get API performance stats
  public getApiStats(): Record<string, { avg: number; max: number; count: number }> {
    const stats: Record<string, { avg: number; max: number; count: number }> = {};
    
    for (const [endpoint, times] of this.apiResponseTimes.entries()) {
      const avg = times.length > 0 ? times.reduce((a, b) => a + b, 0) / times.length : 0;
      const max = Math.max(...times);
      
      stats[endpoint] = { avg, max, count: times.length };
    }
    
    return stats;
  }

  // Export metrics for analytics
  public exportMetrics(): PerformanceMetric[] {
    return [...this.metrics];
  }

  // Clear metrics
  public clearMetrics(): void {
    this.metrics = [];
    this.apiResponseTimes.clear();
  }
}

// Global performance monitor instance
export const performanceMonitor = new PerformanceMonitor();

// Enhanced fetch wrapper that tracks API performance
export const monitoredFetch = async (url: string, options?: RequestInit): Promise<Response> => {
  const startTime = performance.now();
  
  try {
    const response = await fetch(url, options);
    const endTime = performance.now();
    const responseTime = endTime - startTime;
    
    performanceMonitor.recordApiResponse(
      new URL(url, window.location.origin).pathname,
      responseTime,
      response.ok
    );
    
    return response;
  } catch (error) {
    const endTime = performance.now();
    const responseTime = endTime - startTime;
    
    performanceMonitor.recordApiResponse(
      new URL(url, window.location.origin).pathname,
      responseTime,
      false
    );
    
    throw error;
  }
};

// Performance recommendations based on metrics
export const getPerformanceRecommendations = (metrics: PageSpeedMetrics): string[] => {
  const recommendations: string[] = [];
  
  if (metrics.fcp > 3000) {
    recommendations.push('Optimize First Contentful Paint: Consider reducing bundle size or using code splitting');
  }
  
  if (metrics.lcp > 4000) {
    recommendations.push('Optimize Largest Contentful Paint: Compress images and prioritize critical resources');
  }
  
  if (metrics.fid > 300) {
    recommendations.push('Reduce First Input Delay: Break up long-running JavaScript tasks');
  }
  
  if (metrics.cls > 0.25) {
    recommendations.push('Improve Cumulative Layout Shift: Set dimensions on images and reserve space for dynamic content');
  }
  
  if (metrics.ttfb > 1500) {
    recommendations.push('Optimize Time to First Byte: Improve server response time or use a CDN');
  }
  
  return recommendations;
};

// Initialize performance monitoring on app start
export const initializePerformanceMonitoring = (): void => {
  if (typeof window !== 'undefined') {
    performanceMonitor.initializeCoreWebVitals();
    performanceMonitor.monitorMobilePerformance();
    
    // Log performance summary every 30 seconds in development
    if (process.env.NODE_ENV === 'development') {
      setInterval(() => {
        const summary = performanceMonitor.getPerformanceSummary();
        const apiStats = performanceMonitor.getApiStats();
        console.group('Performance Summary');
        console.table(summary);
        console.table(apiStats);
        console.groupEnd();
      }, 30000);
    }
  }
};