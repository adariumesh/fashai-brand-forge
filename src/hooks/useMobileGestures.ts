
import { useCallback, useEffect, useRef, useState } from 'react';
import { Canvas, Point } from 'fabric';

interface MobileGestureState {
  isDragging: boolean;
  isRotating: boolean;
  isScaling: boolean;
  lastTouchTime: number;
  touchStartPos: Point | null;
  initialDistance: number;
  initialAngle: number;
  longPressTimer: NodeJS.Timeout | null;
}

export const useMobileGestures = (canvas: Canvas | null) => {
  const [gestureState, setGestureState] = useState<MobileGestureState>({
    isDragging: false,
    isRotating: false,
    isScaling: false,
    lastTouchTime: 0,
    touchStartPos: null,
    initialDistance: 0,
    initialAngle: 0,
    longPressTimer: null
  });

  const gestureStateRef = useRef(gestureState);
  gestureStateRef.current = gestureState;

  // Helper function to calculate distance between two points
  const calculateDistance = useCallback((touch1: Touch, touch2: Touch): number => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }, []);

  // Helper function to calculate angle between two points
  const calculateAngle = useCallback((touch1: Touch, touch2: Touch): number => {
    const dx = touch1.clientX - touch2.clientX;
    const dy = touch1.clientY - touch2.clientY;
    return Math.atan2(dy, dx) * 180 / Math.PI;
  }, []);

  // Helper function to get touch position relative to canvas
  const getTouchPos = useCallback((touch: Touch): Point => {
    if (!canvas) return new Point(0, 0);
    
    const rect = canvas.upperCanvasEl?.getBoundingClientRect();
    if (!rect) return new Point(0, 0);
    
    return new Point(
      touch.clientX - rect.left,
      touch.clientY - rect.top
    );
  }, [canvas]);

  // Handle long press for context menu
  const handleLongPress = useCallback(() => {
    if (!canvas) return;
    
    const activeObject = canvas.getActiveObject();
    if (activeObject) {
      // Show context menu for object
      console.log('Long press detected on object:', activeObject.type);
      // You can implement context menu logic here
    }
  }, [canvas]);

  // Handle touch start
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!canvas) return;
    
    e.preventDefault();
    
    const touches = e.touches;
    const now = Date.now();
    
    if (touches.length === 1) {
      // Single touch - start dragging or long press
      const touch = touches[0];
      const touchPos = getTouchPos(touch);
      
      setGestureState(prev => ({
        ...prev,
        isDragging: true,
        touchStartPos: touchPos,
        lastTouchTime: now,
        longPressTimer: setTimeout(handleLongPress, 500)
      }));
      
      // Check for double tap
      if (now - gestureStateRef.current.lastTouchTime < 300) {
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
          // Double tap to enter edit mode or zoom
          canvas.setActiveObject(activeObject);
          canvas.renderAll();
        }
      }
    } else if (touches.length === 2) {
      // Two touches - start pinch/rotate
      const touch1 = touches[0];
      const touch2 = touches[1];
      
      const distance = calculateDistance(touch1, touch2);
      const angle = calculateAngle(touch1, touch2);
      
      setGestureState(prev => ({
        ...prev,
        isDragging: false,
        isScaling: true,
        isRotating: true,
        initialDistance: distance,
        initialAngle: angle,
        longPressTimer: prev.longPressTimer ? (clearTimeout(prev.longPressTimer), null) : null
      }));
    }
  }, [canvas, getTouchPos, calculateDistance, calculateAngle, handleLongPress]);

  // Handle touch move
  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!canvas) return;
    
    e.preventDefault();
    
    const touches = e.touches;
    const state = gestureStateRef.current;
    
    if (touches.length === 1 && state.isDragging) {
      // Single touch drag
      const touch = touches[0];
      const touchPos = getTouchPos(touch);
      
      if (state.touchStartPos) {
        const deltaX = touchPos.x - state.touchStartPos.x;
        const deltaY = touchPos.y - state.touchStartPos.y;
        
        const activeObject = canvas.getActiveObject();
        if (activeObject) {
          activeObject.set({
            left: (activeObject.left || 0) + deltaX,
            top: (activeObject.top || 0) + deltaY
          });
          canvas.renderAll();
        } else {
          // Pan canvas
          const vpt = canvas.viewportTransform;
          if (vpt) {
            vpt[4] += deltaX;
            vpt[5] += deltaY;
            canvas.setViewportTransform(vpt);
          }
        }
        
        setGestureState(prev => ({
          ...prev,
          touchStartPos: touchPos
        }));
      }
    } else if (touches.length === 2 && (state.isScaling || state.isRotating)) {
      // Two touch pinch/rotate
      const touch1 = touches[0];
      const touch2 = touches[1];
      
      const distance = calculateDistance(touch1, touch2);
      const angle = calculateAngle(touch1, touch2);
      
      const activeObject = canvas.getActiveObject();
      if (activeObject) {
        if (state.isScaling) {
          const scale = distance / state.initialDistance;
          const newScale = (activeObject.scaleX || 1) * scale;
          activeObject.set({
            scaleX: newScale,
            scaleY: newScale
          });
        }
        
        if (state.isRotating) {
          const rotation = angle - state.initialAngle;
          activeObject.set({
            angle: (activeObject.angle || 0) + rotation
          });
        }
        
        canvas.renderAll();
      }
      
      setGestureState(prev => ({
        ...prev,
        initialDistance: distance,
        initialAngle: angle
      }));
    }
  }, [canvas, getTouchPos, calculateDistance, calculateAngle]);

  // Handle touch end
  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!canvas) return;
    
    e.preventDefault();
    
    const state = gestureStateRef.current;
    
    // Clear long press timer
    if (state.longPressTimer) {
      clearTimeout(state.longPressTimer);
    }
    
    setGestureState(prev => ({
      ...prev,
      isDragging: false,
      isScaling: false,
      isRotating: false,
      touchStartPos: null,
      longPressTimer: null
    }));
  }, [canvas]);

  // Set up touch event listeners
  useEffect(() => {
    if (!canvas || !canvas.upperCanvasEl) return;
    
    const canvasElement = canvas.upperCanvasEl;
    
    canvasElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvasElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvasElement.addEventListener('touchend', handleTouchEnd, { passive: false });
    
    return () => {
      canvasElement.removeEventListener('touchstart', handleTouchStart);
      canvasElement.removeEventListener('touchmove', handleTouchMove);
      canvasElement.removeEventListener('touchend', handleTouchEnd);
    };
  }, [canvas, handleTouchStart, handleTouchMove, handleTouchEnd]);

  // Helper functions for gesture recognition
  const enablePinchToZoom = useCallback(() => {
    if (!canvas) return;
    
    // Enable pinch to zoom on canvas viewport
    console.log('Pinch to zoom enabled');
  }, [canvas]);

  const enableRotationGesture = useCallback(() => {
    if (!canvas) return;
    
    // Enable rotation gestures
    console.log('Rotation gestures enabled');
  }, [canvas]);

  const enableTapGestures = useCallback(() => {
    if (!canvas) return;
    
    // Enable tap gestures for selection
    console.log('Tap gestures enabled');
  }, [canvas]);

  return {
    gestureState,
    enablePinchToZoom,
    enableRotationGesture,
    enableTapGestures,
    isGestureActive: gestureState.isDragging || gestureState.isScaling || gestureState.isRotating
  };
};
