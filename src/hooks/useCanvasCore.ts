
import { useCallback, useRef } from 'react';
import { fabric } from 'fabric';
import { logger } from '@/utils/logger';

export const useCanvasCore = () => {
  const canvasRef = useRef<fabric.Canvas | null>(null);

  const initializeCanvas = useCallback((canvasElement: HTMLCanvasElement) => {
    if (canvasRef.current) {
      canvasRef.current.dispose();
    }

    const canvas = new fabric.Canvas(canvasElement, {
      width: 800,
      height: 600,
      backgroundColor: 'white',
    });

    canvasRef.current = canvas;
    logger.info('Canvas initialized', { width: 800, height: 600 });
    
    return canvas;
  }, []);

  const addText = useCallback((text: string, options?: fabric.ITextOptions) => {
    if (!canvasRef.current) return;

    const textObject = new fabric.Text(text, {
      left: 100,
      top: 100,
      fontSize: 20,
      fill: 'black',
      ...options,
    });

    canvasRef.current.add(textObject);
    canvasRef.current.renderAll();
    logger.info('Text added to canvas', { text });
  }, []);

  const addImage = useCallback((imageUrl: string, options?: fabric.IImageOptions) => {
    if (!canvasRef.current) return;

    fabric.Image.fromURL(imageUrl, (img) => {
      if (!canvasRef.current) return;

      img.set({
        left: 100,
        top: 100,
        scaleX: 0.5,
        scaleY: 0.5,
        ...options,
      });

      canvasRef.current.add(img);
      canvasRef.current.renderAll();
      logger.info('Image added to canvas', { imageUrl: imageUrl.substring(0, 50) });
    });
  }, []);

  const exportCanvas = useCallback((format: 'png' | 'jpg' = 'png') => {
    if (!canvasRef.current) return null;

    const dataURL = canvasRef.current.toDataURL({
      format: `image/${format}`,
      quality: 1,
    });

    logger.info('Canvas exported', { format });
    return dataURL;
  }, []);

  const clearCanvas = useCallback(() => {
    if (!canvasRef.current) return;

    canvasRef.current.clear();
    canvasRef.current.backgroundColor = 'white';
    canvasRef.current.renderAll();
    logger.info('Canvas cleared');
  }, []);

  return {
    canvasRef,
    initializeCanvas,
    addText,
    addImage,
    exportCanvas,
    clearCanvas,
  };
};
