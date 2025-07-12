
import { useState, useEffect, useCallback, useMemo } from 'react';
import { Canvas } from 'fabric';

declare global {
  interface Navigator {
    deviceMemory?: number;
  }
  interface Performance {
    memory?: {
      usedJSHeapSize: number;
      totalJSHeapSize: number;
      jsHeapSizeLimit: number;
    };
  }
}

interface ResponsiveConfig {
  isMobile: boolean;
  isTablet: boolean;
  canvasScale: number;
  containerWidth: number;
  containerHeight: number;
  touchEnabled: boolean;
  performanceMode: 'high' | 'medium' | 'low';
  maxObjects: number;
}

export const useResponsiveCanvas = (canvas: Canvas | null) => {
  const [config, setConfig] = useState<ResponsiveConfig>({
    isMobile: false,
    isTablet: false,
    canvasScale: 1,
    containerWidth: 400,
    containerHeight: 500,
    touchEnabled: true,
    performanceMode: 'high',
    maxObjects: 50
  });

  // Performance detection based on device capabilities
  const detectPerformanceMode = useCallback((): 'high' | 'medium' | 'low' => {
    const userAgent = navigator.userAgent;
    const memory = navigator.deviceMemory;
    const cores = navigator.hardwareConcurrency;
    
    // Check for low-end devices
    if (memory && memory < 2) return 'low';
    if (cores && cores < 2) return 'low';
    if (userAgent.includes('Android') && userAgent.includes('Chrome/')) {
      const version = parseInt(userAgent.match(/Chrome\/(\d+)/)?.[1] || '0');
      if (version < 80) return 'low';
    }
    
    // Check for high-end devices
    if (memory && memory >= 4 && cores && cores >= 4) return 'high';
    
    return 'medium';
  }, []);

  // Check device type and update config
  const updateResponsiveConfig = useCallback(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    const isMobile = width < 768;
    const isTablet = width >= 768 && width < 1024;
    const performanceMode = detectPerformanceMode();
    
    // Calculate optimal canvas size for mobile
    let containerWidth = 400;
    let containerHeight = 500;
    let canvasScale = 1;
    let maxObjects = 50;

    if (isMobile) {
      // Leave some padding on mobile
      const availableWidth = Math.min(width - 40, 360);
      canvasScale = Math.max(0.6, availableWidth / 400); // Minimum scale 60%, original canvas width is 400
      containerWidth = availableWidth;
      containerHeight = Math.min(500 * canvasScale, height * 0.5); // Don't exceed 50% of screen height
      
      // Reduce max objects on mobile for better performance
      maxObjects = performanceMode === 'low' ? 15 : performanceMode === 'medium' ? 25 : 35;
    } else if (isTablet) {
      const availableWidth = Math.min(width * 0.6, 400);
      canvasScale = availableWidth / 400;
      containerWidth = availableWidth;
      containerHeight = 500 * canvasScale;
      maxObjects = performanceMode === 'low' ? 25 : performanceMode === 'medium' ? 40 : 50;
    }

    setConfig({
      isMobile,
      isTablet,
      canvasScale,
      containerWidth,
      containerHeight,
      touchEnabled: true,
      performanceMode,
      maxObjects
    });
  }, [detectPerformanceMode]);

  // Apply responsive scaling to canvas with performance optimizations
  const applyResponsiveScale = useCallback(() => {
    if (!canvas) return;

    const { canvasScale, containerWidth, containerHeight, performanceMode } = config;
    
    // Update canvas container size
    if (canvas.getElement().parentElement) {
      const container = canvas.getElement().parentElement;
      container.style.width = `${containerWidth}px`;
      container.style.height = `${containerHeight}px`;
    }

    // Performance optimizations based on device capabilities
    if (performanceMode === 'low') {
      canvas.renderOnAddRemove = false;
      canvas.skipTargetFind = true;
      canvas.perPixelTargetFind = false;
    } else if (performanceMode === 'medium') {
      canvas.renderOnAddRemove = true;
      canvas.skipTargetFind = false;
      canvas.perPixelTargetFind = false;
    } else {
      canvas.renderOnAddRemove = true;
      canvas.skipTargetFind = false;
      canvas.perPixelTargetFind = true;
    }

    // Scale canvas for mobile with improved touch targets
    if (config.isMobile || config.isTablet) {
      canvas.setZoom(canvasScale);
      canvas.setDimensions({
        width: containerWidth,
        height: containerHeight
      });
      
      // Optimize for touch interaction
      canvas.targetFindTolerance = 15; // Larger touch target area
      canvas.freeDrawingBrush.width = Math.max(2, 4 * canvasScale);
    } else {
      canvas.setZoom(1);
      canvas.setDimensions({
        width: 400,
        height: 500
      });
      
      // Desktop optimizations
      canvas.targetFindTolerance = 5;
      canvas.freeDrawingBrush.width = 2;
    }

    // Batch render for better performance
    requestAnimationFrame(() => {
      canvas.renderAll();
    });
  }, [canvas, config]);

  // Enhanced touch handling for mobile with gesture support
  const setupMobileInteractions = useCallback(() => {
    if (!canvas || !config.isMobile || !config.touchEnabled) return;

    const canvasElement = canvas.getElement();
    let touchStartTime = 0;
    let touchStartDistance = 0;
    let lastTouchTime = 0;
    const touchMoveThreshold = 10;
    
    // Handle touch start
    const handleTouchStart = (e: TouchEvent) => {
      touchStartTime = Date.now();
      lastTouchTime = touchStartTime;
      
      if (e.touches.length === 2) {
        // Calculate initial distance for pinch zoom
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        touchStartDistance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) +
          Math.pow(touch2.clientY - touch1.clientY, 2)
        );
      }
      
      // Prevent default only if we're actually interacting with the canvas
      if (e.target === canvasElement) {
        e.preventDefault();
      }
    };
    
    // Handle touch move with throttling
    const handleTouchMove = (e: TouchEvent) => {
      const now = Date.now();
      
      // Throttle touch move events for better performance
      if (now - lastTouchTime < 16) return; // ~60fps
      lastTouchTime = now;
      
      if (e.touches.length === 2) {
        // Handle pinch zoom
        const touch1 = e.touches[0];
        const touch2 = e.touches[1];
        const currentDistance = Math.sqrt(
          Math.pow(touch2.clientX - touch1.clientX, 2) +
          Math.pow(touch2.clientY - touch1.clientY, 2)
        );
        
        if (touchStartDistance > 0) {
          const scale = currentDistance / touchStartDistance;
          const currentZoom = canvas.getZoom();
          const newZoom = Math.min(3, Math.max(0.5, currentZoom * scale));
          
          canvas.setZoom(newZoom);
          touchStartDistance = currentDistance;
        }
      }
      
      if (e.target === canvasElement) {
        e.preventDefault();
      }
    };
    
    // Handle touch end
    const handleTouchEnd = (e: TouchEvent) => {
      const touchDuration = Date.now() - touchStartTime;
      
      // Handle double tap to zoom
      if (touchDuration < 300 && e.changedTouches.length === 1) {
        const touch = e.changedTouches[0];
        const rect = canvasElement.getBoundingClientRect();
        const x = touch.clientX - rect.left;
        const y = touch.clientY - rect.top;
        
        // Check if this is a double tap
        const doubleTapThreshold = 300;
        if (touchDuration < doubleTapThreshold) {
          const currentZoom = canvas.getZoom();
          const newZoom = currentZoom === 1 ? 2 : 1;
          canvas.setZoom(newZoom);
        }
      }
      
      touchStartDistance = 0;
    };
    
    // Add optimized touch event listeners
    const options = { passive: false };
    canvasElement.addEventListener('touchstart', handleTouchStart, options);
    canvasElement.addEventListener('touchmove', handleTouchMove, options);
    canvasElement.addEventListener('touchend', handleTouchEnd, options);

    return () => {
      canvasElement.removeEventListener('touchstart', handleTouchStart);
      canvasElement.removeEventListener('touchmove', handleTouchMove);
      canvasElement.removeEventListener('touchend', handleTouchEnd);
    };
  }, [canvas, config.isMobile, config.touchEnabled]);

  // Reset canvas to default view
  const resetCanvasView = useCallback(() => {
    if (!canvas) return;
    
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    applyResponsiveScale();
  }, [canvas, applyResponsiveScale]);

  // Fit canvas to viewport
  const fitToViewport = useCallback(() => {
    if (!canvas) return;
    applyResponsiveScale();
  }, [canvas, applyResponsiveScale]);

  // Setup responsive behavior
  useEffect(() => {
    updateResponsiveConfig();
    
    const handleResize = () => {
      updateResponsiveConfig();
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [updateResponsiveConfig]);

  // Apply scaling when config changes
  useEffect(() => {
    applyResponsiveScale();
  }, [applyResponsiveScale]);

  // Setup mobile interactions
  useEffect(() => {
    return setupMobileInteractions();
  }, [setupMobileInteractions]);

  // Performance monitoring
  const performanceStats = useMemo(() => {
    if (!canvas) return null;
    
    const objects = canvas.getObjects();
    return {
      objectCount: objects.length,
      isNearLimit: objects.length > config.maxObjects * 0.8,
      memoryUsage: performance.memory ? 
        Math.round(performance.memory.usedJSHeapSize / 1024 / 1024) : 0
    };
  }, [canvas, config.maxObjects]);
  
  // Cleanup function for performance optimization
  const optimizePerformance = useCallback(() => {
    if (!canvas) return;
    
    const objects = canvas.getObjects();
    
    // Remove objects that are too far from viewport
    const viewport = canvas.vptCoords;
    objects.forEach(obj => {
      const objCoords = obj.getBoundingRect();
      const isVisible = (
        objCoords.left < viewport.br.x &&
        objCoords.top < viewport.br.y &&
        objCoords.left + objCoords.width > viewport.tl.x &&
        objCoords.top + objCoords.height > viewport.tl.y
      );
      
      // Hide objects that are not visible to improve performance
      if (!isVisible && config.performanceMode === 'low') {
        obj.set('visible', false);
      } else {
        obj.set('visible', true);
      }
    });
    
    // Limit object count for low-end devices
    if (objects.length > config.maxObjects) {
      const excess = objects.length - config.maxObjects;
      const oldestObjects = objects.slice(0, excess);
      oldestObjects.forEach(obj => canvas.remove(obj));
    }
    
    canvas.renderAll();
  }, [canvas, config.maxObjects, config.performanceMode]);
  
  return {
    ...config,
    resetCanvasView,
    fitToViewport,
    applyResponsiveScale,
    optimizePerformance,
    performanceStats
  };
};
