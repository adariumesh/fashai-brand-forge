
import { useState, useEffect, useCallback } from 'react';
import { Canvas } from 'fabric';

interface ResponsiveConfig {
  isMobile: boolean;
  isTablet: boolean;
  canvasScale: number;
  containerWidth: number;
  containerHeight: number;
}

export const useResponsiveCanvas = (canvas: Canvas | null) => {
  const [config, setConfig] = useState<ResponsiveConfig>({
    isMobile: false,
    isTablet: false,
    canvasScale: 1,
    containerWidth: 400,
    containerHeight: 500
  });

  // Check device type and update config
  const updateResponsiveConfig = useCallback(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    
    const isMobile = width < 768;
    const isTablet = width >= 768 && width < 1024;
    
    // Calculate optimal canvas size for mobile
    let containerWidth = 400;
    let containerHeight = 500;
    let canvasScale = 1;

    if (isMobile) {
      // Leave some padding on mobile
      const availableWidth = Math.min(width - 32, 360);
      canvasScale = availableWidth / 400; // Original canvas width is 400
      containerWidth = availableWidth;
      containerHeight = 500 * canvasScale;
    } else if (isTablet) {
      const availableWidth = Math.min(width * 0.6, 400);
      canvasScale = availableWidth / 400;
      containerWidth = availableWidth;
      containerHeight = 500 * canvasScale;
    }

    setConfig({
      isMobile,
      isTablet,
      canvasScale,
      containerWidth,
      containerHeight
    });
  }, []);

  // Apply responsive scaling to canvas
  const applyResponsiveScale = useCallback(() => {
    if (!canvas) return;

    const { canvasScale, containerWidth, containerHeight } = config;
    
    // Update canvas container size
    if (canvas.getElement().parentElement) {
      const container = canvas.getElement().parentElement;
      container.style.width = `${containerWidth}px`;
      container.style.height = `${containerHeight}px`;
    }

    // Scale canvas for mobile
    if (config.isMobile || config.isTablet) {
      canvas.setZoom(canvasScale);
      canvas.setDimensions({
        width: containerWidth,
        height: containerHeight
      });
    } else {
      canvas.setZoom(1);
      canvas.setDimensions({
        width: 400,
        height: 500
      });
    }

    canvas.renderAll();
  }, [canvas, config]);

  // Handle touch events for mobile
  const setupMobileInteractions = useCallback(() => {
    if (!canvas || !config.isMobile) return;

    // Disable default touch behavior on canvas
    const canvasElement = canvas.getElement();
    
    const preventTouchScroll = (e: TouchEvent) => {
      // Only prevent scroll if touching the canvas
      if (e.target === canvasElement) {
        e.preventDefault();
      }
    };

    // Add touch event listeners
    canvasElement.addEventListener('touchstart', preventTouchScroll, { passive: false });
    canvasElement.addEventListener('touchmove', preventTouchScroll, { passive: false });

    return () => {
      canvasElement.removeEventListener('touchstart', preventTouchScroll);
      canvasElement.removeEventListener('touchmove', preventTouchScroll);
    };
  }, [canvas, config.isMobile]);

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

  return {
    ...config,
    resetCanvasView,
    fitToViewport,
    applyResponsiveScale
  };
};
