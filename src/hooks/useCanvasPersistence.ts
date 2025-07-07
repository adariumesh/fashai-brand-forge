
import { useCallback } from 'react';
import { Canvas } from 'fabric';

interface SavedState {
  index: number;
  timestamp: number;
  timeAgo: string;
  isCurrent: boolean;
}

export const useCanvasPersistence = (canvas: Canvas | null) => {
  const saveCanvasState = useCallback(() => {
    if (!canvas) return;
    const canvasData = JSON.stringify(canvas.toJSON());
    localStorage.setItem('canvas_state', canvasData);
    console.log('Canvas state saved');
  }, [canvas]);

  const loadCanvasState = useCallback((index?: number) => {
    if (!canvas) return;
    const savedState = localStorage.getItem('canvas_state');
    if (savedState) {
      canvas.loadFromJSON(savedState).then(() => {
        canvas.renderAll();
        console.log('Canvas state loaded');
      });
    }
  }, [canvas]);

  const clearSavedStates = useCallback(() => {
    localStorage.removeItem('canvas_state');
    console.log('Canvas states cleared');
  }, []);

  const hasSavedStates = useCallback(() => {
    return localStorage.getItem('canvas_state') !== null;
  }, []);

  const getSavedStatesSummary = useCallback((): SavedState[] => {
    const savedState = localStorage.getItem('canvas_state');
    if (!savedState) return [];
    
    return [{
      index: 0,
      timestamp: Date.now(),
      timeAgo: 'Recently saved',
      isCurrent: true
    }];
  }, []);

  return {
    saveCanvasState,
    loadCanvasState,
    clearSavedStates,
    hasSavedStates,
    getSavedStatesSummary,
    autoSaveEnabled: false
  };
};
