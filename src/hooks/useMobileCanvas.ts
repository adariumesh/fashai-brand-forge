import { useEffect, useState, useCallback } from 'react';
import * as fabric from 'fabric';

interface TouchGesture {
  type: 'pinch' | 'pan' | 'tap' | 'longpress';
  startTime: number;
  initialDistance?: number;
  initialPosition?: { x: number; y: number };
}

export const useMobileCanvas = (fabricCanvas: fabric.Canvas | null) => {
  const [isMobile, setIsMobile] = useState(false);
  const [currentGesture, setCurrentGesture] = useState<TouchGesture | null>(null);
  const [canvasScale, setCanvasScale] = useState(1);
  const [canvasOffset, setCanvasOffset] = useState({ x: 0, y: 0 });

  // Detect mobile device
  useEffect(() => {
    const checkMobile = () => {
      const userAgent = navigator.userAgent || navigator.vendor;
      const isMobileDevice = /android|ipad|iphone|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
      const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      setIsMobile(isMobileDevice || (isTouchDevice && window.innerWidth < 768));
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Calculate distance between two touch points
  const getTouchDistance = useCallback((touch1: Touch, touch2: Touch): number => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  // Handle pinch-to-zoom
  const handlePinchZoom = useCallback((e: TouchEvent) => {
    if (!fabricCanvas || e.touches.length !== 2) return;

    e.preventDefault();
    
    const touch1 = e.touches[0];
    const touch2 = e.touches[1];
    const distance = getTouchDistance(touch1, touch2);

    if (currentGesture?.type === 'pinch' && currentGesture.initialDistance) {
      const scaleFactor = distance / currentGesture.initialDistance;
      const newScale = Math.min(Math.max(scaleFactor * canvasScale, 0.5), 3);
      
      // Apply zoom
      const center = fabricCanvas.getCenter();
      fabricCanvas.zoomToPoint(
        { x: center.left, y: center.top },
        newScale
      );
      
      setCanvasScale(newScale);
    } else {
      // Start pinch gesture
      setCurrentGesture({
        type: 'pinch',
        startTime: Date.now(),
        initialDistance: distance
      });
    }
  }, [fabricCanvas, currentGesture, canvasScale, getTouchDistance]);

  // Handle touch pan
  const handleTouchPan = useCallback((e: TouchEvent) => {
    if (!fabricCanvas || e.touches.length !== 1) return;

    const touch = e.touches[0];
    
    if (currentGesture?.type === 'pan' && currentGesture.initialPosition) {
      e.preventDefault();
      
      const deltaX = touch.clientX - currentGesture.initialPosition.x;
      const deltaY = touch.clientY - currentGesture.initialPosition.y;
      
      // Apply pan
      const vpt = fabricCanvas.viewportTransform;
      if (vpt) {
        vpt[4] = canvasOffset.x + deltaX;
        vpt[5] = canvasOffset.y + deltaY;
        fabricCanvas.setViewportTransform(vpt);
      }
    } else if (!currentGesture) {
      // Start pan gesture
      setCurrentGesture({
        type: 'pan',
        startTime: Date.now(),
        initialPosition: { x: touch.clientX, y: touch.clientY }
      });
    }
  }, [fabricCanvas, currentGesture, canvasOffset]);

  // Handle long press for context menu
  const handleLongPress = useCallback((e: TouchEvent) => {
    if (!fabricCanvas || e.touches.length !== 1) return;

    const touch = e.touches[0];
    
    if (!currentGesture) {
      setCurrentGesture({
        type: 'longpress',
        startTime: Date.now(),
        initialPosition: { x: touch.clientX, y: touch.clientY }
      });

      // Check for long press after delay
      setTimeout(() => {
        const now = Date.now();
        if (currentGesture?.type === 'longpress' && 
            (now - currentGesture.startTime) >= 500) {
          
          // Trigger context menu or selection
          const pointer = fabricCanvas.getPointer(e);
          const target = fabricCanvas.findTarget(e as any, false);
          
          if (target) {
            fabricCanvas.setActiveObject(target);
            fabricCanvas.renderAll();
          }
        }
      }, 500);
    }
  }, [fabricCanvas, currentGesture]);

  // Enhanced touch event handling
  useEffect(() => {
    if (!fabricCanvas || !isMobile) return;

    const canvasElement = fabricCanvas.upperCanvasEl;
    if (!canvasElement) return;

    // Touch start handler
    const handleTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        handlePinchZoom(e);
      } else if (e.touches.length === 1) {
        handleLongPress(e);
      }
    };

    // Touch move handler
    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        handlePinchZoom(e);
      } else if (e.touches.length === 1) {
        handleTouchPan(e);
      }
    };

    // Touch end handler
    const handleTouchEnd = (e: TouchEvent) => {
      if (currentGesture?.type === 'pan') {
        // Save final pan position
        const vpt = fabricCanvas.viewportTransform;
        if (vpt) {
          setCanvasOffset({ x: vpt[4], y: vpt[5] });
        }
      }
      setCurrentGesture(null);
    };

    // Add event listeners
    canvasElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvasElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvasElement.addEventListener('touchend', handleTouchEnd, { passive: false });

    // Improve touch target sizes
    if (isMobile) {
      fabricCanvas.selection = true;
      fabricCanvas.hoverCursor = 'pointer';
      fabricCanvas.moveCursor = 'grabbing';
      
      // Increase selection tolerance for mobile
      fabricCanvas.targetFindTolerance = 15;
      
      // Make controls larger for mobile
      fabric.Object.prototype.borderColor = '#3b82f6';
      fabric.Object.prototype.cornerColor = '#3b82f6';
      fabric.Object.prototype.cornerSize = 20; // Larger corners for mobile
      fabric.Object.prototype.transparentCorners = false;
    }

    return () => {
      canvasElement.removeEventListener('touchstart', handleTouchStart);
      canvasElement.removeEventListener('touchmove', handleTouchMove);
      canvasElement.removeEventListener('touchend', handleTouchEnd);
    };
  }, [fabricCanvas, isMobile, currentGesture, handlePinchZoom, handleTouchPan, handleLongPress]);

  // Reset zoom and pan
  const resetViewport = useCallback(() => {
    if (!fabricCanvas) return;
    
    fabricCanvas.setZoom(1);
    fabricCanvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    setCanvasScale(1);
    setCanvasOffset({ x: 0, y: 0 });
  }, [fabricCanvas]);

  // Fit canvas to viewport (mobile optimization)
  const fitToViewport = useCallback(() => {
    if (!fabricCanvas) return;

    const canvasElement = fabricCanvas.getElement();
    const container = canvasElement.parentElement;
    if (!container) return;

    const containerWidth = container.clientWidth;
    const containerHeight = container.clientHeight;
    
    const canvasWidth = fabricCanvas.width || 400;
    const canvasHeight = fabricCanvas.height || 500;
    
    const scaleX = containerWidth / canvasWidth;
    const scaleY = containerHeight / canvasHeight;
    const scale = Math.min(scaleX, scaleY, 1); // Don't scale up
    
    if (scale < 1) {
      fabricCanvas.setZoom(scale);
      setCanvasScale(scale);
    }
  }, [fabricCanvas]);

  // Auto-fit on mobile when canvas loads
  useEffect(() => {
    if (fabricCanvas && isMobile) {
      // Small delay to ensure container is rendered
      setTimeout(fitToViewport, 100);
    }
  }, [fabricCanvas, isMobile, fitToViewport]);

  return {
    isMobile,
    canvasScale,
    canvasOffset,
    currentGesture: currentGesture?.type || null,
    resetViewport,
    fitToViewport,
    // Mobile-specific utilities
    increaseTouchTargets: isMobile,
    optimizedForMobile: isMobile
  };
};