import { useState, useCallback, useRef, useEffect } from 'react';
import * as fabric from 'fabric';

interface TouchGesture {
  type: 'pan' | 'pinch' | 'rotate' | 'swipe' | 'tap' | 'long-press';
  startTime: number;
  currentTime: number;
  startPosition: { x: number; y: number };
  currentPosition: { x: number; y: number };
  velocity: { x: number; y: number };
  scale: number;
  rotation: number;
}

interface ApplePencilData {
  pressure: number;
  altitude: number;
  azimuth: number;
  supported: boolean;
  active: boolean;
}

interface GestureConfig {
  panThreshold: number;
  pinchThreshold: number;
  rotateThreshold: number;
  swipeThreshold: number;
  longPressThreshold: number;
  doubleTapThreshold: number;
}

export const useAdvancedMobileCanvas = (canvas: fabric.Canvas | null) => {
  const [isTouch, setIsTouch] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);
  const [applePencil, setApplePencil] = useState<ApplePencilData>({
    pressure: 0,
    altitude: 0,
    azimuth: 0,
    supported: false,
    active: false
  });

  const gestureRef = useRef<TouchGesture | null>(null);
  const lastTouchRef = useRef<{ x: number; y: number; time: number } | null>(null);
  const touchHistoryRef = useRef<Array<{ x: number; y: number; time: number }>>([]);
  
  const [gestureConfig] = useState<GestureConfig>({
    panThreshold: 10,
    pinchThreshold: 20,
    rotateThreshold: 15,
    swipeThreshold: 100,
    longPressThreshold: 500,
    doubleTapThreshold: 300
  });

  // Detect Apple Pencil support
  const detectApplePencilSupport = useCallback(() => {
    const isIOSDevice = /iPad|iPhone|iPod/.test(navigator.userAgent);
    const supportsPointerEvents = 'PointerEvent' in window;
    const supported = isIOSDevice && supportsPointerEvents;
    
    setApplePencil(prev => ({ ...prev, supported }));
    return supported;
  }, []);

  // Calculate velocity from touch history
  const calculateVelocity = useCallback(() => {
    const history = touchHistoryRef.current;
    if (history.length < 2) return { x: 0, y: 0 };

    const recent = history.slice(-3);
    const deltaTime = recent[recent.length - 1].time - recent[0].time;
    const deltaX = recent[recent.length - 1].x - recent[0].x;
    const deltaY = recent[recent.length - 1].y - recent[0].y;

    return {
      x: deltaTime > 0 ? deltaX / deltaTime : 0,
      y: deltaTime > 0 ? deltaY / deltaTime : 0
    };
  }, []);

  // Enhanced touch start handler
  const handleTouchStart = useCallback((e: TouchEvent) => {
    if (!canvas) return;

    const touches = Array.from(e.touches);
    const touch = touches[0];
    const now = Date.now();

    // Clear touch history and start new gesture
    touchHistoryRef.current = [{ x: touch.clientX, y: touch.clientY, time: now }];

    if (touches.length === 1) {
      // Single finger - potential pan, tap, or long press
      gestureRef.current = {
        type: 'tap',
        startTime: now,
        currentTime: now,
        startPosition: { x: touch.clientX, y: touch.clientY },
        currentPosition: { x: touch.clientX, y: touch.clientY },
        velocity: { x: 0, y: 0 },
        scale: 1,
        rotation: 0
      };

      // Check for double tap
      if (lastTouchRef.current && 
          now - lastTouchRef.current.time < gestureConfig.doubleTapThreshold) {
        const distance = Math.sqrt(
          Math.pow(touch.clientX - lastTouchRef.current.x, 2) +
          Math.pow(touch.clientY - lastTouchRef.current.y, 2)
        );
        
        if (distance < 50) {
          handleDoubleTap(touch.clientX, touch.clientY);
          return;
        }
      }

      lastTouchRef.current = { x: touch.clientX, y: touch.clientY, time: now };

      // Set up long press detection
      setTimeout(() => {
        if (gestureRef.current && 
            gestureRef.current.type === 'tap' &&
            now - gestureRef.current.startTime >= gestureConfig.longPressThreshold) {
          handleLongPress(touch.clientX, touch.clientY);
        }
      }, gestureConfig.longPressThreshold);

    } else if (touches.length === 2) {
      // Two fingers - pinch/zoom or rotate
      const touch1 = touches[0];
      const touch2 = touches[1];
      
      const distance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );

      const angle = Math.atan2(
        touch2.clientY - touch1.clientY,
        touch2.clientX - touch1.clientX
      );

      gestureRef.current = {
        type: 'pinch',
        startTime: now,
        currentTime: now,
        startPosition: { 
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2
        },
        currentPosition: { 
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2
        },
        velocity: { x: 0, y: 0 },
        scale: distance,
        rotation: angle
      };

      setIsZooming(true);
    }

    setIsTouch(true);
    e.preventDefault();
  }, [canvas, gestureConfig]);

  // Enhanced touch move handler
  const handleTouchMove = useCallback((e: TouchEvent) => {
    if (!canvas || !gestureRef.current) return;

    const touches = Array.from(e.touches);
    const now = Date.now();

    // Update touch history
    if (touches.length === 1) {
      const touch = touches[0];
      touchHistoryRef.current.push({ x: touch.clientX, y: touch.clientY, time: now });
      
      // Keep only recent history
      if (touchHistoryRef.current.length > 5) {
        touchHistoryRef.current.shift();
      }

      const gesture = gestureRef.current;
      const deltaX = touch.clientX - gesture.startPosition.x;
      const deltaY = touch.clientY - gesture.startPosition.y;
      const distance = Math.sqrt(deltaX * deltaX + deltaY * deltaY);

      // Determine gesture type based on movement
      if (distance > gestureConfig.panThreshold && gesture.type === 'tap') {
        gesture.type = 'pan';
        setIsPanning(true);
      }

      gesture.currentPosition = { x: touch.clientX, y: touch.clientY };
      gesture.currentTime = now;
      gesture.velocity = calculateVelocity();

      // Handle panning
      if (gesture.type === 'pan') {
        const canvasElement = canvas.getElement();
        const rect = canvasElement.getBoundingClientRect();
        const canvasX = (touch.clientX - rect.left) / zoomLevel;
        const canvasY = (touch.clientY - rect.top) / zoomLevel;

        // Pan the viewport
        const vpt = canvas.viewportTransform!;
        vpt[4] += deltaX * 0.5;
        vpt[5] += deltaY * 0.5;
        canvas.setViewportTransform(vpt);
        canvas.renderAll();
      }

    } else if (touches.length === 2) {
      // Handle pinch/zoom and rotation
      const touch1 = touches[0];
      const touch2 = touches[1];
      
      const currentDistance = Math.sqrt(
        Math.pow(touch2.clientX - touch1.clientX, 2) +
        Math.pow(touch2.clientY - touch1.clientY, 2)
      );

      const currentAngle = Math.atan2(
        touch2.clientY - touch1.clientY,
        touch2.clientX - touch1.clientX
      );

      const gesture = gestureRef.current;
      const scaleChange = currentDistance / gesture.scale;
      const rotationChange = currentAngle - gesture.rotation;

      // Apply zoom
      if (Math.abs(scaleChange - 1) > 0.05) {
        const newZoom = Math.max(0.1, Math.min(5, zoomLevel * scaleChange));
        setZoomLevel(newZoom);
        
        const center = {
          x: (touch1.clientX + touch2.clientX) / 2,
          y: (touch1.clientY + touch2.clientY) / 2
        };

        const canvasElement = canvas.getElement();
        const rect = canvasElement.getBoundingClientRect();
        const point = new fabric.Point(center.x - rect.left, center.y - rect.top);
        
        canvas.zoomToPoint(point, newZoom);
        gesture.scale = currentDistance;
      }

      // Apply rotation to selected object
      if (Math.abs(rotationChange) > 0.1) {
        const activeObject = canvas.getActiveObject();
        if (activeObject && activeObject.type !== 'group') {
          const currentRotation = activeObject.angle || 0;
          activeObject.set('angle', currentRotation + (rotationChange * 180 / Math.PI));
          canvas.renderAll();
          gesture.rotation = currentAngle;
          setIsRotating(true);
        }
      }
    }

    e.preventDefault();
  }, [canvas, zoomLevel, gestureConfig, calculateVelocity]);

  // Touch end handler
  const handleTouchEnd = useCallback((e: TouchEvent) => {
    if (!gestureRef.current) return;

    const gesture = gestureRef.current;
    const now = Date.now();
    const duration = now - gesture.startTime;
    const velocity = calculateVelocity();

    // Handle swipe gestures
    if (gesture.type === 'pan' && duration < 300) {
      const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
      if (speed > gestureConfig.swipeThreshold) {
        handleSwipe(velocity);
      }
    }

    // Handle tap
    if (gesture.type === 'tap' && duration < 300) {
      handleTap(gesture.startPosition.x, gesture.startPosition.y);
    }

    // Reset states
    gestureRef.current = null;
    setIsTouch(false);
    setIsPanning(false);
    setIsZooming(false);
    setIsRotating(false);

    e.preventDefault();
  }, [calculateVelocity, gestureConfig]);

  // Apple Pencil pointer event handlers
  const handlePointerDown = useCallback((e: PointerEvent) => {
    if (e.pointerType === 'pen') {
      setApplePencil(prev => ({
        ...prev,
        active: true,
        pressure: e.pressure,
        altitude: (e as any).altitudeAngle || 0,
        azimuth: (e as any).azimuthAngle || 0
      }));
    }
  }, []);

  const handlePointerMove = useCallback((e: PointerEvent) => {
    if (e.pointerType === 'pen' && applePencil.active) {
      setApplePencil(prev => ({
        ...prev,
        pressure: e.pressure,
        altitude: (e as any).altitudeAngle || 0,
        azimuth: (e as any).azimuthAngle || 0
      }));

      // Use pressure for brush size or opacity
      const activeObject = canvas?.getActiveObject();
      if (activeObject && activeObject.type === 'path') {
        // Apply pressure-based styling
        const opacity = Math.max(0.1, e.pressure);
        activeObject.set('opacity', opacity);
        canvas?.renderAll();
      }
    }
  }, [applePencil.active, canvas]);

  const handlePointerUp = useCallback((e: PointerEvent) => {
    if (e.pointerType === 'pen') {
      setApplePencil(prev => ({ ...prev, active: false }));
    }
  }, []);

  // Gesture handlers
  const handleTap = useCallback((x: number, y: number) => {
    // Handle single tap - select object or deselect
    console.log('Tap detected at:', x, y);
  }, []);

  const handleDoubleTap = useCallback((x: number, y: number) => {
    // Handle double tap - zoom to fit or zoom to selection
    if (canvas) {
      const activeObject = canvas.getActiveObject();
      if (activeObject) {
        canvas.centerObject(activeObject);
        canvas.zoomToPoint(
          new fabric.Point(x, y),
          Math.min(2, canvas.getZoom() * 1.5)
        );
      } else {
        // Reset zoom and center
        canvas.setZoom(1);
        canvas.absolutePan(new fabric.Point(0, 0));
      }
      canvas.renderAll();
    }
  }, [canvas]);

  const handleLongPress = useCallback((x: number, y: number) => {
    // Handle long press - show context menu
    console.log('Long press detected at:', x, y);
    // TODO: Show context menu
  }, []);

  const handleSwipe = useCallback((velocity: { x: number; y: number }) => {
    // Handle swipe - navigate between tools or undo/redo
    const speed = Math.sqrt(velocity.x * velocity.x + velocity.y * velocity.y);
    
    if (Math.abs(velocity.x) > Math.abs(velocity.y)) {
      // Horizontal swipe
      if (velocity.x > 0) {
        console.log('Swipe right - next tool');
      } else {
        console.log('Swipe left - previous tool');
      }
    } else {
      // Vertical swipe
      if (velocity.y > 0) {
        console.log('Swipe down - show tools');
      } else {
        console.log('Swipe up - hide tools');
      }
    }
  }, []);

  // Initialize advanced touch support
  const initializeAdvancedTouch = useCallback(() => {
    if (!canvas) return;

    const canvasElement = canvas.getElement();
    
    // Add touch event listeners
    canvasElement.addEventListener('touchstart', handleTouchStart, { passive: false });
    canvasElement.addEventListener('touchmove', handleTouchMove, { passive: false });
    canvasElement.addEventListener('touchend', handleTouchEnd, { passive: false });

    // Add Apple Pencil support
    if (detectApplePencilSupport()) {
      canvasElement.addEventListener('pointerdown', handlePointerDown);
      canvasElement.addEventListener('pointermove', handlePointerMove);
      canvasElement.addEventListener('pointerup', handlePointerUp);
    }

    return () => {
      canvasElement.removeEventListener('touchstart', handleTouchStart);
      canvasElement.removeEventListener('touchmove', handleTouchMove);
      canvasElement.removeEventListener('touchend', handleTouchEnd);
      
      if (applePencil.supported) {
        canvasElement.removeEventListener('pointerdown', handlePointerDown);
        canvasElement.removeEventListener('pointermove', handlePointerMove);
        canvasElement.removeEventListener('pointerup', handlePointerUp);
      }
    };
  }, [
    canvas,
    handleTouchStart,
    handleTouchMove,
    handleTouchEnd,
    handlePointerDown,
    handlePointerMove,
    handlePointerUp,
    detectApplePencilSupport,
    applePencil.supported
  ]);

  // Reset zoom and pan
  const resetZoom = useCallback(() => {
    if (canvas) {
      canvas.setZoom(1);
      canvas.absolutePan(new fabric.Point(0, 0));
      canvas.renderAll();
      setZoomLevel(1);
    }
  }, [canvas]);

  // Zoom to fit canvas
  const zoomToFit = useCallback(() => {
    if (canvas) {
      const objects = canvas.getObjects().filter(obj => obj.selectable !== false);
      if (objects.length > 0) {
        const group = new fabric.Group(objects, { canvas });
        const groupBounds = group.getBoundingRect();
        
        const canvasWidth = canvas.width || 400;
        const canvasHeight = canvas.height || 500;
        
        const scaleX = canvasWidth / groupBounds.width;
        const scaleY = canvasHeight / groupBounds.height;
        const scale = Math.min(scaleX, scaleY) * 0.8; // 80% of available space
        
        const center = new fabric.Point(
          groupBounds.left + groupBounds.width / 2,
          groupBounds.top + groupBounds.height / 2
        );
        
        canvas.zoomToPoint(center, scale);
        canvas.centerObject(group);
        setZoomLevel(scale);
        
        // Clean up temporary group
        group.destroy();
      }
      canvas.renderAll();
    }
  }, [canvas]);

  // Initialize on canvas change
  useEffect(() => {
    if (canvas) {
      return initializeAdvancedTouch();
    }
  }, [canvas, initializeAdvancedTouch]);

  return {
    isTouch,
    isPanning,
    isZooming,
    isRotating,
    zoomLevel,
    applePencil,
    gestureConfig,
    resetZoom,
    zoomToFit,
    initializeAdvancedTouch
  };
};