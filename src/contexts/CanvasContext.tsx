
import React, { createContext, useContext, useRef, useEffect } from 'react';
import { Canvas, FabricObject } from 'fabric';
import { useCanvasCore } from '@/hooks/useCanvasCore';

interface CanvasContextValue {
  canvas: Canvas | null;
  selectedObject: FabricObject | null;
  selectedObjects: FabricObject[];
  isLoading: boolean;
  error: Error | null;
  initializeCanvas: (canvasElement: HTMLCanvasElement) => void;
  destroyCanvas: () => void;
  resetCanvas: () => void;
  saveState: () => void;
  undo: () => boolean;
  redo: () => boolean;
  addObject: (object: FabricObject) => void;
  removeObject: (object: FabricObject) => void;
  clearCanvas: () => void;
  exportCanvas: (options?: { format?: 'png' | 'jpeg' | 'svg'; quality?: number; multiplier?: number }) => string;
  clearError: () => void;
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

export const useCanvasContext = () => {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error('useCanvasContext must be used within a CanvasProvider');
  }
  return context;
};

interface CanvasProviderProps {
  children: React.ReactNode;
  designId?: string;
  config?: {
    width?: number;
    height?: number;
    backgroundColor?: string;
  };
}

export const CanvasProvider: React.FC<CanvasProviderProps> = ({
  children,
  designId,
  config = {}
}) => {
  const { state, actions } = useCanvasCore({
    config,
    designId,
    enableGestures: true,
    enablePersistence: true,
    enableStateManager: true,
    enableLocalBackup: true,
    enableVersioning: true
  });

  const value: CanvasContextValue = {
    canvas: state.canvas,
    selectedObject: state.selectedObject,
    selectedObjects: state.selectedObjects,
    isLoading: state.isLoading,
    error: state.error,
    initializeCanvas: actions.initializeCanvas,
    destroyCanvas: actions.destroyCanvas,
    resetCanvas: actions.resetCanvas,
    saveState: actions.saveState,
    undo: actions.undo,
    redo: actions.redo,
    addObject: actions.addObject,
    removeObject: actions.removeObject,
    clearCanvas: actions.clearCanvas,
    exportCanvas: actions.exportCanvas,
    clearError: actions.clearError
  };

  return (
    <CanvasContext.Provider value={value}>
      {children}
    </CanvasContext.Provider>
  );
};
