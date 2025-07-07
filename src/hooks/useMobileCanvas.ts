
import { useState, useEffect } from 'react';
import { Canvas } from 'fabric';

export const useMobileCanvas = (canvas: Canvas | null) => {
  const [isMobile, setIsMobile] = useState(false);
  const [canvasScale, setCanvasScale] = useState(1);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  const resetViewport = () => {
    if (!canvas) return;
    canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
    setCanvasScale(1);
  };

  const fitToViewport = () => {
    if (!canvas || !isMobile) return;
    
    const containerWidth = Math.min(window.innerWidth - 32, 400);
    const scale = containerWidth / 400;
    setCanvasScale(scale);
    
    canvas.setZoom(scale);
    canvas.renderAll();
  };

  return {
    isMobile,
    canvasScale,
    resetViewport,
    fitToViewport,
    optimizedForMobile: isMobile
  };
};
