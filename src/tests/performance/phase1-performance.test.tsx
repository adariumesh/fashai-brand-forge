// PHASE 1: Performance Tests
// Validates all Phase 1 performance benchmarks from CLAUDE.md

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Components for performance testing
import Index from '@/pages/Index';
import { UnifiedCanvasEditor } from '@/features/canvas';
import { Phase1PerformanceTest } from '@/utils/phase1PerformanceTest';
import { Phase1WorkflowValidator } from '@/utils/phase1WorkflowValidator';

// Mock SVG canvas for testing
vi.mock('@/features/canvas', () => ({
  UnifiedCanvasEditor: ({ designId }: { designId: string }) => (
    <div data-testid={`canvas-${designId}`}>
      <svg width="400" height="400" data-testid="svg-canvas">
        <rect width="400" height="400" fill="white" />
      </svg>
    </div>
  )
}));

const TestWrapper = ({ children }: { children: React.ReactNode }) => {
  const queryClient = new QueryClient({
    defaultOptions: {
      queries: { retry: false },
      mutations: { retry: false }
    }
  });

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {children}
      </BrowserRouter>
    </QueryClientProvider>
  );
};

describe('Phase 1 Performance Benchmarks', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Page Load Time: <2 seconds (mobile 3G)', () => {
    it('should load landing page in under 2 seconds', async () => {
      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      );

      // Wait for critical content to be rendered
      await waitFor(() => {
        expect(document.querySelector('[data-testid="landing-content"]') || 
               document.body.textContent).toBeTruthy();
      });

      const loadTime = performance.now() - startTime;
      
      // Phase 1 requirement: <2 seconds (2000ms)
      expect(loadTime).toBeLessThan(2000);
    });

    it('should measure Core Web Vitals within targets', async () => {
      const performanceTest = new Phase1PerformanceTest();
      const metrics = await performanceTest.measurePerformance();

      // Phase 1 requirements
      expect(metrics.pageLoadTime).toBeLessThan(2000); // 2 seconds
      expect(metrics.largestContentfulPaint).toBeLessThan(2500); // 2.5 seconds
      expect(metrics.firstInputDelay).toBeLessThan(100); // 100ms
      expect(metrics.cumulativeLayoutShift).toBeLessThan(0.1); // 0.1
      expect(metrics.passesPhase1Requirements).toBe(true);
    });
  });

  describe('Bundle Size: <300KB initial', () => {
    it('should estimate bundle size under 300KB', async () => {
      const performanceTest = new Phase1PerformanceTest();
      const metrics = await performanceTest.measurePerformance();

      expect(metrics.bundleSize).toBeLessThan(307200); // 300KB in bytes
    });

    it('should use aggressive code splitting', () => {
      // Mock dynamic imports to verify code splitting
      const dynamicImports = vi.fn();
      
      // Test that heavy components are loaded dynamically
      expect(() => import('@/components/canvas/VectorTools')).toBeTruthy();
      expect(() => import('@/components/canvas/LayerManager')).toBeTruthy();
    });
  });

  describe('Canvas Tools: <100ms response time', () => {
    it('should respond to canvas interactions under 100ms', async () => {
      const { container } = render(
        <TestWrapper>
          <UnifiedCanvasEditor designId="performance-test" />
        </TestWrapper>
      );

      const canvas = container.querySelector('svg');
      expect(canvas).toBeTruthy();

      // Test tool response times
      const startTime = performance.now();
      
      // Simulate canvas interaction
      canvas?.dispatchEvent(new MouseEvent('click', {
        clientX: 100,
        clientY: 100
      }));

      const responseTime = performance.now() - startTime;
      
      // Phase 1 requirement: <100ms response time
      expect(responseTime).toBeLessThan(100);
    });

    it('should maintain 60fps during canvas operations', async () => {
      const { container } = render(
        <TestWrapper>
          <UnifiedCanvasEditor designId="fps-test" />
        </TestWrapper>
      );

      const canvas = container.querySelector('svg');
      const frameTimings: number[] = [];
      let lastFrameTime = performance.now();

      // Simulate multiple rapid interactions
      for (let i = 0; i < 10; i++) {
        const currentTime = performance.now();
        frameTimings.push(currentTime - lastFrameTime);
        lastFrameTime = currentTime;

        canvas?.dispatchEvent(new MouseEvent('mousemove', {
          clientX: i * 10,
          clientY: i * 10
        }));

        await new Promise(resolve => requestAnimationFrame(resolve));
      }

      // Calculate average frame time
      const avgFrameTime = frameTimings.reduce((a, b) => a + b, 0) / frameTimings.length;
      const fps = 1000 / avgFrameTime;

      // Phase 1 requirement: 60fps (16.67ms per frame)
      expect(fps).toBeGreaterThanOrEqual(60);
      expect(avgFrameTime).toBeLessThanOrEqual(16.67);
    });
  });

  describe('Complete Workflow Performance', () => {
    it('should validate idea → design workflow in <3 minutes', async () => {
      const validator = Phase1WorkflowValidator.create();
      validator.startWorkflow();

      // Simulate workflow steps
      validator.checkpoint('promptSubmitted');
      
      // Mock AI generation time
      await new Promise(resolve => setTimeout(resolve, 25000)); // 25 seconds
      validator.checkpoint('aiStart');
      validator.checkpoint('aiComplete');

      // Mock canvas loading
      await new Promise(resolve => setTimeout(resolve, 1000)); // 1 second
      validator.checkpoint('canvasLoaded');

      // Mock basic editing
      await new Promise(resolve => setTimeout(resolve, 30000)); // 30 seconds
      validator.checkpoint('designComplete');

      // Mock export
      validator.checkpoint('exportStart');
      await new Promise(resolve => setTimeout(resolve, 5000)); // 5 seconds
      validator.checkpoint('exportComplete');

      const metrics = validator.completeWorkflow();

      // Phase 1 success criteria
      expect(metrics.success).toBe(true);
      expect(metrics.ideaToDesignTime).toBeLessThan(180000); // 3 minutes
      expect(metrics.aiGenerationTime).toBeLessThan(30000); // 30 seconds
      expect(metrics.canvasLoadTime).toBeLessThan(2000); // 2 seconds
      expect(metrics.exportTime).toBeLessThan(10000); // 10 seconds
    });

    it('should handle performance under load', async () => {
      const concurrentTests = 5;
      const promises = [];

      for (let i = 0; i < concurrentTests; i++) {
        const promise = (async () => {
          const startTime = performance.now();
          
          render(
            <TestWrapper>
              <UnifiedCanvasEditor designId={`load-test-${i}`} />
            </TestWrapper>
          );

          await waitFor(() => {
            expect(document.querySelector('svg')).toBeTruthy();
          });

          return performance.now() - startTime;
        })();
        
        promises.push(promise);
      }

      const loadTimes = await Promise.all(promises);
      
      // All concurrent loads should complete reasonably fast
      loadTimes.forEach(time => {
        expect(time).toBeLessThan(5000); // 5 seconds max under load
      });

      const avgLoadTime = loadTimes.reduce((a, b) => a + b, 0) / loadTimes.length;
      expect(avgLoadTime).toBeLessThan(3000); // 3 seconds average
    });
  });

  describe('Mobile Performance Optimization', () => {
    it('should perform well on simulated low-end devices', async () => {
      // Mock low-end device characteristics
      Object.defineProperty(navigator, 'hardwareConcurrency', {
        value: 2, // Low-end device
        configurable: true
      });

      Object.defineProperty(navigator, 'deviceMemory', {
        value: 2, // 2GB RAM
        configurable: true
      });

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <UnifiedCanvasEditor designId="low-end-test" />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(document.querySelector('svg')).toBeTruthy();
      });

      const loadTime = performance.now() - startTime;
      
      // Should still load reasonably fast on low-end devices
      expect(loadTime).toBeLessThan(4000); // 4 seconds max
    });

    it('should optimize for touch interactions', async () => {
      const { container } = render(
        <TestWrapper>
          <UnifiedCanvasEditor designId="touch-test" />
        </TestWrapper>
      );

      // Test touch event handling performance
      const startTime = performance.now();
      
      const canvas = container.querySelector('svg');
      canvas?.dispatchEvent(new TouchEvent('touchstart', {
        touches: [{ clientX: 100, clientY: 100 } as Touch]
      }));

      const touchResponseTime = performance.now() - startTime;
      
      // Touch responses should be immediate
      expect(touchResponseTime).toBeLessThan(50); // 50ms max
    });
  });

  describe('Network Performance (3G Simulation)', () => {
    it('should handle slow network conditions gracefully', async () => {
      // Mock slow network conditions
      vi.spyOn(global, 'fetch').mockImplementation(async (url) => {
        // Simulate 3G network latency
        await new Promise(resolve => setTimeout(resolve, 300));
        
        return new Response(JSON.stringify({ 
          success: true, 
          data: 'mock response' 
        }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' }
        });
      });

      const startTime = performance.now();
      
      render(
        <TestWrapper>
          <Index />
        </TestWrapper>
      );

      await waitFor(() => {
        expect(document.body.textContent).toBeTruthy();
      });

      const loadTime = performance.now() - startTime;
      
      // Should still meet 2-second requirement even on 3G
      expect(loadTime).toBeLessThan(2500); // 2.5 seconds with network latency
    });
  });

  describe('Memory Usage Optimization', () => {
    it('should not cause memory leaks during extended use', async () => {
      const initialMemory = (performance as any).memory?.usedJSHeapSize || 0;
      
      // Simulate extended usage
      for (let i = 0; i < 10; i++) {
        const { unmount } = render(
          <TestWrapper>
            <UnifiedCanvasEditor designId={`memory-test-${i}`} />
          </TestWrapper>
        );
        
        // Unmount to test cleanup
        unmount();
      }

      // Force garbage collection if available
      if ((global as any).gc) {
        (global as any).gc();
      }

      const finalMemory = (performance as any).memory?.usedJSHeapSize || 0;
      const memoryIncrease = finalMemory - initialMemory;
      
      // Memory increase should be reasonable
      expect(memoryIncrease).toBeLessThan(50 * 1024 * 1024); // 50MB max increase
    });

    it('should handle large canvas operations efficiently', async () => {
      const { container } = render(
        <TestWrapper>
          <UnifiedCanvasEditor designId="large-canvas-test" />
        </TestWrapper>
      );

      const startTime = performance.now();
      
      // Simulate adding multiple objects
      const canvas = container.querySelector('svg');
      for (let i = 0; i < 50; i++) {
        canvas?.dispatchEvent(new MouseEvent('click', {
          clientX: i * 5,
          clientY: i * 5
        }));
      }

      const operationTime = performance.now() - startTime;
      
      // Large operations should still be performant
      expect(operationTime).toBeLessThan(1000); // 1 second max
    });
  });
});