
import { useState } from 'react';
import { Canvas } from 'fabric';

export const useAdvancedMobileCanvas = (canvas: Canvas | null) => {
  const [isTouch, setIsTouch] = useState(false);
  const [isPanning, setIsPanning] = useState(false);
  const [isZooming, setIsZooming] = useState(false);
  const [isRotating, setIsRotating] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1);

  const applePencil = {
    supported: false,
    active: false,
    pressure: 0
  };

  const resetZoom = () => {
    if (!canvas) return;
    canvas.setZoom(1);
    setZoomLevel(1);
    canvas.renderAll();
  };

  const zoomToFit = () => {
    if (!canvas) return;
    const containerWidth = Math.min(window.innerWidth - 32, 400);
    const scale = containerWidth / 400;
    canvas.setZoom(scale);
    setZoomLevel(scale);
    canvas.renderAll();
  };

  return {
    isTouch,
    isPanning,
    isZooming,
    isRotating,
    zoomLevel,
    applePencil,
    resetZoom,
    zoomToFit
  };
};
