import React, { useEffect, useCallback, useRef } from 'react';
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
  enableSwipeGestures: boolean;
  enableHapticFeedback: boolean;
  sensitivity: number;
  minZoom: number;
  maxZoom: number;
  touchTargetSize: number;
  gestureThreshold: number;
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
  const swipeStartPosition = useRef<{ x: number; y: number } | null>(null);
  const longPressTimer = useRef<number | null>(null);

  const settings: MobileGestureOptions = React.useMemo(() => ({
    enablePinchZoom: true,
    enableRotation: false,
    enablePanning: true,
    enableDoubleTap: true,
    enableLongPress: true,
    enableSwipeGestures: true,
    enableHapticFeedback: true,
    sensitivity: 1,
    minZoom: 0.5,
    maxZoom: 3,
    touchTargetSize: 44, // iOS/Android recommended touch target size
    gestureThreshold: 10, // Minimum distance to trigger gestures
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

  // Trigger haptic feedback
  const triggerHaptic = (type: 'light' | 'medium' | 'heavy' = 'light') => {
    if (!settings.enableHapticFeedback) return;
    
    if (navigator.vibrate) {
      const patterns = {
        light: [10],
        medium: [50],
        heavy: [100]
      };
      navigator.vibrate(patterns[type]);
    }
  };

  // Detect swipe gesture
  const detectSwipe = (startPos: { x: number; y: number }, endPos: { x: number; y: number }) => {
    const deltaX = endPos.x - startPos.x;
    const deltaY = endPos.y - startPos.y;
    const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);
    
    if (distance < settings.gestureThreshold * 3) return null;
    
    const angle = Math.atan2(deltaY, deltaX) * 180 / Math.PI;
    
    if (Math.abs(deltaX) > Math.abs(deltaY)) {
      return deltaX > 0 ? 'right' : 'left';
    } else {
      return deltaY > 0 ? 'down' : 'up';
    }
  };

  // Handle swipe gestures
  const handleSwipe = useCallback((direction: 'left' | 'right' | 'up' | 'down') => {
    if (!canvas || !settings.enableSwipeGestures) return;
    
    triggerHaptic('light');
    
    // Dispatch custom swipe event
    const swipeEvent = new CustomEvent('canvasSwipe', {
      detail: { direction, canvas }
    });
    canvas.getElement().dispatchEvent(swipeEvent);
  }, [canvas, settings.enableSwipeGestures]);

  // Handle touch start
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!canvas) return;

    const now = Date.now();
    const center = getTouchCenter(e.touches);
    
    // Clear any existing long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    
    gestureState.current = {
      isActive: true,
      startTime: now,
      startPosition: center,
      currentPosition: center,
      velocity: { x: 0, y: 0 },
      scale: canvas.getZoom(),
      rotation: 0
    };

    // Store swipe start position
    if (settings.enableSwipeGestures && e.touches.length === 1) {
      swipeStartPosition.current = center;
    }

    // Handle double tap with improved timing
    if (settings.enableDoubleTap && e.touches.length === 1) {
      const timeSinceLastTap = now - lastTap.current;
      
      if (timeSinceLastTap < 300 && timeSinceLastTap > 50) {
        // Double tap detected
        triggerHaptic('medium');
        const currentZoom = canvas.getZoom();
        const newZoom = currentZoom < 1.5 ? 2 : 1;
        
        canvas.zoomToPoint(
          new fabric.Point(center.x, center.y),
          Math.min(settings.maxZoom, Math.max(settings.minZoom, newZoom))
        );
        
        lastTap.current = 0; // Reset to prevent triple tap
        e.preventDefault();
        return;
      } else {
        lastTap.current = now;
      }
    }

    // Initialize pinch zoom with better conflict resolution
    if (settings.enablePinchZoom && e.touches.length === 2) {
      lastPinchDistance.current = getTouchDistance(e.touches);
      lastRotation.current = getTouchAngle(e.touches);
      swipeStartPosition.current = null; // Disable swipe for multi-touch
    }

    // Handle long press with improved cancellation
    if (settings.enableLongPress && e.touches.length === 1) {
      longPressTimer.current = window.setTimeout(() => {
        if (gestureState.current.isActive) {
          const currentPos = gestureState.current.currentPosition;
          const startPos = gestureState.current.startPosition;
          const distance = Math.sqrt(
            Math.pow(currentPos.x - startPos.x, 2) + 
            Math.pow(currentPos.y - startPos.y, 2)
          );
          
          // Only trigger long press if finger hasn't moved much
          if (distance < settings.gestureThreshold) {
            triggerHaptic('heavy');
            handleLongPress(center);
          }
        }
      }, 600); // Reduced from 800ms for better responsiveness
    }

    // Prevent default only for canvas interactions
    if (e.target === canvas.getElement()) {
      e.preventDefault();
    }
  }, [canvas, settings, handleLongPress]);

  // Handle touch move
  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!canvas || !gestureState.current.isActive) return;

    const center = getTouchCenter(e.touches);
    const deltaTime = Date.now() - gestureState.current.startTime;
    
    // Cancel long press if finger moved too much
    if (longPressTimer.current) {
      const distance = Math.sqrt(
        Math.pow(center.x - gestureState.current.startPosition.x, 2) + 
        Math.pow(center.y - gestureState.current.startPosition.y, 2)
      );
      
      if (distance > settings.gestureThreshold) {
        clearTimeout(longPressTimer.current);
        longPressTimer.current = null;
      }
    }
    
    // Update velocity with smoothing
    if (deltaTime > 16) { // ~60fps throttling
      const prevPos = gestureState.current.currentPosition;
      const timeDelta = Math.max(16, deltaTime);
      
      gestureState.current.velocity = {
        x: (center.x - prevPos.x) / timeDelta * 1000, // Convert to pixels/second
        y: (center.y - prevPos.y) / timeDelta * 1000
      };
      
      gestureState.current.currentPosition = center;
    }

    // Handle pinch zoom with improved responsiveness
    if (settings.enablePinchZoom && e.touches.length === 2) {
      const currentDistance = getTouchDistance(e.touches);
      const currentAngle = getTouchAngle(e.touches);
      
      if (lastPinchDistance.current > 0) {
        const scaleChange = currentDistance / lastPinchDistance.current;
        const currentZoom = canvas.getZoom();
        
        // Apply smoothing to prevent jittery zoom
        const smoothedScale = 1 + (scaleChange - 1) * 0.5;
        const newZoom = Math.min(
          settings.maxZoom,
          Math.max(settings.minZoom, currentZoom * smoothedScale)
        );
        
        canvas.zoomToPoint(
          new fabric.Point(center.x, center.y),
          newZoom
        );
        
        // Light haptic feedback for zoom
        if (Math.abs(scaleChange - 1) > 0.1) {
          triggerHaptic('light');
        }
      }
      
      // Handle rotation with improved threshold
      if (settings.enableRotation && lastRotation.current !== 0) {
        const rotationChange = currentAngle - lastRotation.current;
        const activeObject = canvas.getActiveObject();
        
        if (activeObject && Math.abs(rotationChange) > 3) {
          const newRotation = activeObject.angle + rotationChange * settings.sensitivity;
          activeObject.set('angle', newRotation);
          canvas.renderAll();
          triggerHaptic('light');
        }
      }
      
      lastPinchDistance.current = currentDistance;
      lastRotation.current = currentAngle;
    }

    // Handle panning with improved object detection
    if (settings.enablePanning && e.touches.length === 1) {
      const deltaX = center.x - gestureState.current.startPosition.x;
      const deltaY = center.y - gestureState.current.startPosition.y;
      
      // Check if we're interacting with a canvas object
      const canvasElement = canvas.getElement();
      const rect = canvasElement.getBoundingClientRect();
      const canvasPoint = new fabric.Point(
        center.x - rect.left,
        center.y - rect.top
      );
      
      const targetObject = canvas.findTarget(canvasPoint, false);
      
      // Only pan if not interacting with an object and movement is significant
      if (!targetObject && (Math.abs(deltaX) > settings.gestureThreshold || Math.abs(deltaY) > settings.gestureThreshold)) {
        const vpt = canvas.viewportTransform;
        if (vpt) {
          const panSensitivity = settings.sensitivity * 0.5; // Reduce sensitivity for smoother panning
          vpt[4] += deltaX * panSensitivity;
          vpt[5] += deltaY * panSensitivity;
          canvas.setViewportTransform(vpt);
        }
        
        gestureState.current.startPosition = center;
      }
    }

    // Only prevent default for canvas interactions
    if (e.target === canvas.getElement()) {
      e.preventDefault();
    }
  }, [canvas, settings]);

  // Handle touch end
  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!canvas || !gestureState.current.isActive) return;

    const endTime = Date.now();
    const duration = endTime - gestureState.current.startTime;
    const endPosition = gestureState.current.currentPosition;
    
    // Clear long press timer
    if (longPressTimer.current) {
      clearTimeout(longPressTimer.current);
      longPressTimer.current = null;
    }
    
    // Detect swipe gesture
    if (settings.enableSwipeGestures && swipeStartPosition.current && e.changedTouches.length === 1) {
      const swipeDirection = detectSwipe(swipeStartPosition.current, endPosition);
      if (swipeDirection && duration < 500) { // Quick swipe
        handleSwipe(swipeDirection);
      }
    }
    
    // Handle momentum/inertia for panning with improved physics
    if (settings.enablePanning && duration > 50 && duration < 300) {
      const velocity = gestureState.current.velocity;
      const momentum = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
      
      if (momentum > 100) { // Minimum velocity threshold (pixels/second)
        const decay = 0.92; // Slightly faster decay for more responsive feel
        const maxMomentumFrames = 60; // Max 1 second of momentum
        let frameCount = 0;
        
        const animate = () => {
          if (Math.abs(velocity.x) < 10 && Math.abs(velocity.y) < 10 || frameCount > maxMomentumFrames) {
            return;
          }
          
          const vpt = canvas.viewportTransform;
          if (vpt) {
            // Convert velocity from pixels/second to pixels/frame
            vpt[4] += velocity.x * 0.016; // 16ms frame time
            vpt[5] += velocity.y * 0.016;
            canvas.setViewportTransform(vpt);
          }
          
          velocity.x *= decay;
          velocity.y *= decay;
          frameCount++;
          
          animationFrame.current = requestAnimationFrame(animate);
        };
        
        if (animationFrame.current) {
          cancelAnimationFrame(animationFrame.current);
        }
        animationFrame.current = requestAnimationFrame(animate);
      }
    }

    // Handle tap-to-select on mobile
    if (duration < 200 && e.changedTouches.length === 1) {
      const touch = e.changedTouches[0];
      const canvasElement = canvas.getElement();
      const rect = canvasElement.getBoundingClientRect();
      const canvasPoint = new fabric.Point(
        touch.clientX - rect.left,
        touch.clientY - rect.top
      );
      
      const targetObject = canvas.findTarget(canvasPoint, false);
      if (targetObject) {
        canvas.setActiveObject(targetObject);
        canvas.renderAll();
        triggerHaptic('light');
      } else {
        canvas.discardActiveObject();
        canvas.renderAll();
      }
    }

    // Reset state
    gestureState.current.isActive = false;
    lastPinchDistance.current = 0;
    lastRotation.current = 0;
    swipeStartPosition.current = null;

    // Only prevent default for canvas interactions
    if (e.target === canvas.getElement()) {
      e.preventDefault();
    }
  }, [canvas, settings, handleSwipe]);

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