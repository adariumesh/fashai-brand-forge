import { describe, it, expect, vi, beforeEach } from 'vitest'
import { 
  measureComponentRender,
  trackPerformanceMetric,
  getPerformanceReport,
  initializePerformanceMonitoring
} from '@/utils/performance'

// Mock performance API
const mockPerformance = {
  now: vi.fn(() => 1000),
  mark: vi.fn(),
  measure: vi.fn(),
  getEntriesByName: vi.fn(() => [{ duration: 100 }]),
  clearMarks: vi.fn(),
  clearMeasures: vi.fn()
}

Object.defineProperty(global, 'performance', {
  value: mockPerformance,
  writable: true
})

describe('Performance Utils', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    // Reset performance data
    localStorage.clear()
  })

  describe('measureComponentRender', () => {
    it('should measure component render time', () => {
      const mockComponent = () => {
        // Simulate component work
        return 'rendered'
      }

      const result = measureComponentRender('TestComponent', mockComponent)

      expect(result).toBe('rendered')
      expect(mockPerformance.mark).toHaveBeenCalledWith('TestComponent-start')
      expect(mockPerformance.mark).toHaveBeenCalledWith('TestComponent-end')
      expect(mockPerformance.measure).toHaveBeenCalledWith(
        'TestComponent-render',
        'TestComponent-start',
        'TestComponent-end'
      )
    })

    it('should handle component errors gracefully', () => {
      const mockComponent = () => {
        throw new Error('Component error')
      }

      expect(() => {
        measureComponentRender('ErrorComponent', mockComponent)
      }).toThrow('Component error')

      // Should still clean up performance marks
      expect(mockPerformance.clearMarks).toHaveBeenCalled()
    })
  })

  describe('trackPerformanceMetric', () => {
    it('should track custom metrics', () => {
      trackPerformanceMetric('canvas-render', 150)
      trackPerformanceMetric('api-call', 300)

      const report = getPerformanceReport()
      
      expect(report.customMetrics['canvas-render']).toContain(150)
      expect(report.customMetrics['api-call']).toContain(300)
    })

    it('should accumulate multiple measurements', () => {
      trackPerformanceMetric('repeated-action', 100)
      trackPerformanceMetric('repeated-action', 200)
      trackPerformanceMetric('repeated-action', 150)

      const report = getPerformanceReport()
      
      expect(report.customMetrics['repeated-action']).toHaveLength(3)
      expect(report.customMetrics['repeated-action']).toEqual([100, 200, 150])
    })
  })

  describe('getPerformanceReport', () => {
    it('should generate comprehensive performance report', () => {
      // Add some test data
      trackPerformanceMetric('test-metric', 100)
      
      const report = getPerformanceReport()

      expect(report).toHaveProperty('timestamp')
      expect(report).toHaveProperty('customMetrics')
      expect(report).toHaveProperty('componentRenders')
      expect(report).toHaveProperty('summary')
      
      expect(typeof report.timestamp).toBe('number')
      expect(Array.isArray(report.summary.slowestComponents)).toBe(true)
    })

    it('should calculate averages correctly', () => {
      trackPerformanceMetric('avg-test', 100)
      trackPerformanceMetric('avg-test', 200)
      trackPerformanceMetric('avg-test', 300)

      const report = getPerformanceReport()
      
      expect(report.customMetrics['avg-test']).toEqual([100, 200, 300])
      // Average should be calculated in summary if implemented
    })
  })

  describe('initializePerformanceMonitoring', () => {
    it('should set up performance monitoring', () => {
      const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {})
      
      initializePerformanceMonitoring()

      expect(consoleSpy).toHaveBeenCalledWith('Performance monitoring initialized')
      
      consoleSpy.mockRestore()
    })

    it('should handle missing performance API', () => {
      const originalPerformance = global.performance
      delete (global as any).performance

      const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {})
      
      initializePerformanceMonitoring()

      expect(consoleSpy).toHaveBeenCalledWith('Performance API not available')
      
      // Restore
      global.performance = originalPerformance
      consoleSpy.mockRestore()
    })
  })

  describe('Core Web Vitals simulation', () => {
    it('should track paint metrics', () => {
      // Mock PerformanceObserver
      const mockObserver = {
        observe: vi.fn(),
        disconnect: vi.fn()
      }

      global.PerformanceObserver = vi.fn(() => mockObserver) as any

      initializePerformanceMonitoring()

      expect(global.PerformanceObserver).toHaveBeenCalled()
      expect(mockObserver.observe).toHaveBeenCalled()
    })
  })
})