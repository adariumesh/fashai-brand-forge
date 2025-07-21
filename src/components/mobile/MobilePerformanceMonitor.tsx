// Mobile Performance Monitor - Phase 1 Compliance Real-time Feedback
// Features: FPS counter, load time tracking, touch response monitoring

import { useState, useEffect, useCallback } from 'react';
import { Badge } from '@/components/ui/badge';
import { usePhase1WorkflowStore } from '@/stores/phase1WorkflowStore';

interface PerformanceMetrics {
  fps: number;
  loadTime: number;
  touchLatency: number;
  memoryUsage: number;
  isCompliant: boolean;
}

export const MobilePerformanceMonitor = () => {
  const [metrics, setMetrics] = useState<PerformanceMetrics>({
    fps: 60,
    loadTime: 0,
    touchLatency: 0,
    memoryUsage: 0,
    isCompliant: false
  });
  
  const [isVisible, setIsVisible] = useState(false);
  const isMobile = usePhase1WorkflowStore(state => state.isMobile);
  
  // FPS Monitoring (60fps requirement)
  useEffect(() => {
    if (!isMobile) return;
    
    let frameCount = 0;
    let lastTime = performance.now();
    let animationId: number;
    
    const measureFPS = () => {
      frameCount++;
      const currentTime = performance.now();
      
      if (currentTime - lastTime >= 1000) {
        const fps = Math.round((frameCount * 1000) / (currentTime - lastTime));
        setMetrics(prev => ({ ...prev, fps }));
        frameCount = 0;
        lastTime = currentTime;
      }
      
      animationId = requestAnimationFrame(measureFPS);
    };
    
    animationId = requestAnimationFrame(measureFPS);
    
    return () => {
      if (animationId) {
        cancelAnimationFrame(animationId);
      }
    };
  }, [isMobile]);
  
  // Load Time Monitoring (<2s requirement)
  useEffect(() => {
    const loadTime = performance.now();
    setMetrics(prev => ({ ...prev, loadTime }));
  }, []);
  
  // Touch Latency Monitoring
  const measureTouchLatency = useCallback((event: TouchEvent) => {
    const touchTime = performance.now();
    const eventTime = event.timeStamp;
    const latency = touchTime - eventTime;
    
    setMetrics(prev => ({ ...prev, touchLatency: latency }));
  }, []);
  
  useEffect(() => {
    if (!isMobile) return;
    
    document.addEventListener('touchstart', measureTouchLatency, { passive: true });
    
    return () => {
      document.removeEventListener('touchstart', measureTouchLatency);
    };
  }, [isMobile, measureTouchLatency]);
  
  // Memory Usage Monitoring
  useEffect(() => {
    const measureMemory = () => {
      // @ts-ignore - performance.memory is non-standard but widely supported
      if (performance.memory) {
        // @ts-ignore
        const usedMemory = performance.memory.usedJSHeapSize / (1024 * 1024); // MB
        setMetrics(prev => ({ ...prev, memoryUsage: usedMemory }));
      }
    };
    
    measureMemory();
    const interval = setInterval(measureMemory, 5000); // Every 5 seconds
    
    return () => clearInterval(interval);
  }, []);
  
  // Compliance Check
  useEffect(() => {
    const isCompliant = 
      metrics.fps >= 55 && // Allow slight tolerance for 60fps
      metrics.loadTime <= 2000 && // <2s load time
      metrics.touchLatency <= 100; // <100ms touch response
    
    setMetrics(prev => ({ ...prev, isCompliant }));
  }, [metrics.fps, metrics.loadTime, metrics.touchLatency]);
  
  // Toggle visibility with triple-tap
  useEffect(() => {
    if (!isMobile) return;
    
    let tapCount = 0;
    let tapTimer: NodeJS.Timeout;
    
    const handleTripleTap = () => {
      tapCount++;
      
      if (tapCount === 1) {
        tapTimer = setTimeout(() => {
          tapCount = 0;
        }, 1000);
      } else if (tapCount === 3) {
        clearTimeout(tapTimer);
        setIsVisible(prev => !prev);
        tapCount = 0;
      }
    };
    
    document.addEventListener('touchstart', handleTripleTap, { passive: true });
    
    return () => {
      document.removeEventListener('touchstart', handleTripleTap);
      if (tapTimer) clearTimeout(tapTimer);
    };
  }, [isMobile]);
  
  if (!isMobile || !isVisible) {
    return null;
  }
  
  return (
    <div className="fixed top-4 right-4 z-[9999] bg-black bg-opacity-80 text-white text-xs p-3 rounded-lg font-mono backdrop-blur">
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-2 h-2 rounded-full ${metrics.isCompliant ? 'bg-green-400' : 'bg-red-400'}`} />
        <span className="font-semibold">Phase 1 Performance</span>
      </div>
      
      <div className="space-y-1">
        <div className="flex justify-between">
          <span>FPS:</span>
          <Badge variant={metrics.fps >= 55 ? "default" : "destructive"} className="text-xs">
            {metrics.fps}
          </Badge>
        </div>
        
        <div className="flex justify-between">
          <span>Load:</span>
          <Badge variant={metrics.loadTime <= 2000 ? "default" : "destructive"} className="text-xs">
            {(metrics.loadTime / 1000).toFixed(1)}s
          </Badge>
        </div>
        
        <div className="flex justify-between">
          <span>Touch:</span>
          <Badge variant={metrics.touchLatency <= 100 ? "default" : "destructive"} className="text-xs">
            {metrics.touchLatency.toFixed(0)}ms
          </Badge>
        </div>
        
        <div className="flex justify-between">
          <span>Memory:</span>
          <Badge variant={metrics.memoryUsage <= 50 ? "default" : "destructive"} className="text-xs">
            {metrics.memoryUsage.toFixed(1)}MB
          </Badge>
        </div>
      </div>
      
      <div className="text-xs text-gray-400 mt-2 text-center">
        Triple-tap to hide
      </div>
    </div>
  );
};