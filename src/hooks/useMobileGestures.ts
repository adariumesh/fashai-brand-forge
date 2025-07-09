import { useEffect, useCallback, useRef } from 'react';
import { Canvas, FabricObject } from 'fabric';

interface GestureState {
  isActive: boolean;
  startTime: number;
  startPosition: { x: number; y: number };
  currentPosition: { x: number; y: number };
  velocity: { x: number; y: number };
  scale: number;
  rotation: number;
}

interface MobileGestureOptions {
  enablePinchZoom: boolean;
  enableRotation: boolean;
  enablePanning: boolean;
  enableDoubleTap: boolean;
  enableLongPress: boolean;
  sensitivity: number;
  minZoom: number;
  maxZoom: number;
}

export const useMobileGestures = (
  canvas: Canvas | null,
  options: Partial<MobileGestureOptions> = {}
) => {
  const gestureState = useRef<GestureState>({
    isActive: false,
    startTime: 0,
    startPosition: { x: 0, y: 0 },
    currentPosition: { x: 0, y: 0 },
    velocity: { x: 0, y: 0 },
    scale: 1,
    rotation: 0
  });

  const lastTap = useRef<number>(0);
  const lastPinchDistance = useRef<number>(0);
  const lastRotation = useRef<number>(0);
  const animationFrame = useRef<number | null>(null);

  const settings: MobileGestureOptions = React.useMemo(() => ({
    enablePinchZoom: true,
    enableRotation: false,
    enablePanning: true,
    enableDoubleTap: true,
    enableLongPress: true,
    sensitivity: 1,
    minZoom: 0.5,
    maxZoom: 3,
    ...options
  }), [options]);

  // Calculate distance between two touch points
  const getTouchDistance = (touches: TouchList): number => {
    if (touches.length < 2) return 0;
    
    const touch1 = touches[0];
    const touch2 = touches[1];
    
    return Math.sqrt(
      Math.pow(touch2.clientX - touch1.clientX, 2) +
      Math.pow(touch2.clientY - touch1.clientY, 2)
    );
  };

  // Calculate angle between two touch points
  const getTouchAngle = (touches: TouchList): number => {
    if (touches.length < 2) return 0;
    
    const touch1 = touches[0];
    const touch2 = touches[1];
    
    return Math.atan2(
      touch2.clientY - touch1.clientY,
      touch2.clientX - touch1.clientX
    ) * 180 / Math.PI;
  };

  // Get center point of touches
  const getTouchCenter = (touches: TouchList): { x: number; y: number } => {
    if (touches.length === 1) {
      return { x: touches[0].clientX, y: touches[0].clientY };
    }
    
    let x = 0;
    let y = 0;
    for (let i = 0; i < touches.length; i++) {
      x += touches[i].clientX;
      y += touches[i].clientY;
    }
    
    return { x: x / touches.length, y: y / touches.length };
  };

  // Handle touch start
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!canvas) return;

    const now = Date.now();
    const center = getTouchCenter(e.touches);
    
    gestureState.current = {
      isActive: true,
      startTime: now,
      startPosition: center,
      currentPosition: center,
      velocity: { x: 0, y: 0 },
      scale: canvas.getZoom(),
      rotation: 0
    };

    // Handle double tap
    if (settings.enableDoubleTap && e.touches.length === 1) {
      const timeSinceLastTap = now - lastTap.current;
      
      if (timeSinceLastTap < 300) {
        // Double tap detected
        const currentZoom = canvas.getZoom();
        const newZoom = currentZoom === 1 ? 2 : 1;
        
        canvas.zoomToPoint(
          new fabric.Point(center.x, center.y),
          Math.min(settings.maxZoom, Math.max(settings.minZoom, newZoom))
        );
        
        lastTap.current = 0; // Reset to prevent triple tap
      } else {
        lastTap.current = now;
      }
    }

    // Initialize pinch zoom
    if (settings.enablePinchZoom && e.touches.length === 2) {
      lastPinchDistance.current = getTouchDistance(e.touches);
      lastRotation.current = getTouchAngle(e.touches);
    }

    // Handle long press
    if (settings.enableLongPress && e.touches.length === 1) {
      setTimeout(() => {
        if (gestureState.current.isActive) {
          const timeSinceStart = Date.now() - gestureState.current.startTime;
          if (timeSinceStart >= 800) {
            handleLongPress(center);
          }
        }
      }, 800);
    }

    e.preventDefault();
  }, [canvas, settings, handleLongPress]);

  // Handle touch move
  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!canvas || !gestureState.current.isActive) return;

    const center = getTouchCenter(e.touches);
    const deltaTime = Date.now() - gestureState.current.startTime;
    
    // Update velocity
    if (deltaTime > 0) {
      gestureState.current.velocity = {
        x: (center.x - gestureState.current.currentPosition.x) / deltaTime,
        y: (center.y - gestureState.current.currentPosition.y) / deltaTime
      };
    }
    
    gestureState.current.currentPosition = center;

    // Handle pinch zoom
    if (settings.enablePinchZoom && e.touches.length === 2) {
      const currentDistance = getTouchDistance(e.touches);
      const currentAngle = getTouchAngle(e.touches);
      
      if (lastPinchDistance.current > 0) {
        const scaleChange = currentDistance / lastPinchDistance.current;
        const currentZoom = canvas.getZoom();
        const newZoom = Math.min(
          settings.maxZoom,
          Math.max(settings.minZoom, currentZoom * scaleChange)
        );
        
        canvas.zoomToPoint(
          new fabric.Point(center.x, center.y),
          newZoom
        );
      }
      
      // Handle rotation
      if (settings.enableRotation && lastRotation.current !== 0) {
        const rotationChange = currentAngle - lastRotation.current;
        const activeObject = canvas.getActiveObject();
        
        if (activeObject && Math.abs(rotationChange) > 5) {
          const newRotation = activeObject.angle + rotationChange;
          activeObject.set('angle', newRotation);
          canvas.renderAll();
        }
      }
      
      lastPinchDistance.current = currentDistance;
      lastRotation.current = currentAngle;
    }

    // Handle panning
    if (settings.enablePanning && e.touches.length === 1) {
      const deltaX = center.x - gestureState.current.startPosition.x;
      const deltaY = center.y - gestureState.current.startPosition.y;
      
      // Only pan if we're not interacting with an object
      const activeObject = canvas.getActiveObject();
      if (!activeObject && (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10)) {
        const vpt = canvas.viewportTransform;
        if (vpt) {
          vpt[4] += deltaX * settings.sensitivity;
          vpt[5] += deltaY * settings.sensitivity;
          canvas.setViewportTransform(vpt);
        }
        
        gestureState.current.startPosition = center;
      }
    }

    e.preventDefault();
  }, [canvas, settings]);

  // Handle touch end
  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!canvas || !gestureState.current.isActive) return;

    const endTime = Date.now();
    const duration = endTime - gestureState.current.startTime;
    
    // Handle momentum/inertia for panning
    if (settings.enablePanning && duration > 50) {
      const velocity = gestureState.current.velocity;
      const momentum = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
      
      if (momentum > 0.5) {
        const decay = 0.95;
        const animate = () => {
          if (Math.abs(velocity.x) < 0.1 && Math.abs(velocity.y) < 0.1) {
            return;
          }
          
          const vpt = canvas.viewportTransform;
          if (vpt) {
            vpt[4] += velocity.x * 50;
            vpt[5] += velocity.y * 50;
            canvas.setViewportTransform(vpt);
          }
          
          velocity.x *= decay;
          velocity.y *= decay;
          
          animationFrame.current = requestAnimationFrame(animate);
        };
        
        if (animationFrame.current) {
          cancelAnimationFrame(animationFrame.current);
        }
        animationFrame.current = requestAnimationFrame(animate);
      }
    }

    // Reset state
    gestureState.current.isActive = false;
    lastPinchDistance.current = 0;
    lastRotation.current = 0;

    e.preventDefault();
  }, [canvas, settings]);

  // Handle long press
  const handleLongPress = useCallback((position: { x: number; y: number }) => {
    if (!canvas) return;
    
    // Convert screen coordinates to canvas coordinates
    const canvasRect = canvas.getElement().getBoundingClientRect();
    const canvasPoint = new fabric.Point(
      position.x - canvasRect.left,
      position.y - canvasRect.top
    );
    
    // Find object at position
    const object = canvas.findTarget(canvasPoint, false);
    
    if (object) {
      // Select object and show context menu
      canvas.setActiveObject(object);
      canvas.renderAll();
      
      // Trigger haptic feedback if available
      if (navigator.vibrate) {
        navigator.vibrate(50);
      }
      
      // Dispatch custom event for context menu
      const contextEvent = new CustomEvent('canvasLongPress', {
        detail: { object, position: canvasPoint }
      });
      canvas.getElement().dispatchEvent(contextEvent);
    }
  }, [canvas]);

  // Optimize canvas for touch
  const optimizeForTouch = useCallback(() => {
    if (!canvas) return;

    // Increase target find tolerance for better touch interaction
    canvas.targetFindTolerance = 10;
    
    // Enable better touch handling
    canvas.enableRetinaScaling = true;
    canvas.imageSmoothingEnabled = true;
    
    // Optimize selection for touch
    canvas.selection = true;
    canvas.hoverCursor = 'pointer';
    canvas.moveCursor = 'grab';
    
    // Optimize rendering for mobile
    canvas.renderOnAddRemove = true;
    canvas.skipTargetFind = false;
    canvas.perPixelTargetFind = false; // Better performance on mobile
    
    // Set mobile-friendly cursors
    canvas.defaultCursor = 'default';
    canvas.rotationCursor = 'grab';
    
    return () => {
      // Cleanup
      if (animationFrame.current) {
        cancelAnimationFrame(animationFrame.current);
      }
    };
  }, [canvas]);

  // Reset zoom and pan to fit canvas
  const resetView = useCallback(() => {
    if (!canvas) return;
    
    canvas.setZoom(1);
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    canvas.renderAll();
  }, [canvas]);

  // Fit canvas to viewport
  const fitToViewport = useCallback(() => {
    if (!canvas) return;
    
    const objects = canvas.getObjects();
    if (objects.length === 0) return;
    
    const group = new fabric.Group(objects, { canvas });
    const groupBounds = group.getBoundingRect();
    
    const canvasWidth = canvas.getWidth();
    const canvasHeight = canvas.getHeight();
    
    const scaleX = canvasWidth / groupBounds.width;
    const scaleY = canvasHeight / groupBounds.height;
    const scale = Math.min(scaleX, scaleY) * 0.8; // Leave some padding
    
    const zoom = Math.min(settings.maxZoom, Math.max(settings.minZoom, scale));
    
    canvas.setZoom(zoom);
    canvas.centerObject(group);
    canvas.renderAll();
    
    // Clean up temporary group
    group.destroy();
  }, [canvas, settings]);

  // Setup touch event listeners
  useEffect(() => {
    if (!canvas) return;

    const canvasElement = canvas.getElement();
    
    // Add touch event listeners
    canvasElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvasElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvasElement.addEventListener('touchend', handleTouchEnd, { passive: false });
    
    // Optimize canvas for touch
    const cleanup = optimizeForTouch();
    
    return () => {
      canvasElement.removeEventListener('touchstart', handleTouchStart);
      canvasElement.removeEventListener('touchmove', handleTouchMove);
      canvasElement.removeEventListener('touchend', handleTouchEnd);
      
      if (cleanup) {
        cleanup();
      }
    };
  }, [canvas, handleTouchStart, handleTouchMove, handleTouchEnd, optimizeForTouch]);

  return {
    resetView,
    fitToViewport,
    isGestureActive: gestureState.current.isActive,
    currentGesture: gestureState.current
  };
};