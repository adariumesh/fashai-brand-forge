import React, { createContext, useContext, useRef, ReactNode } from 'react';
import { useCanvasCore, CanvasCoreState, CanvasCoreActions } from '@/hooks/useCanvasCore';

interface CanvasContextValue {
  state: CanvasCoreState;
  actions: CanvasCoreActions;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  stateManager: ReturnType<typeof useCanvasCore>['stateManager'];
  persistence: ReturnType<typeof useCanvasCore>['persistence'];
  responsive: ReturnType<typeof useCanvasCore>['responsive'];
}

const CanvasContext = createContext<CanvasContextValue | null>(null);

interface CanvasProviderProps {
  children: ReactNode;
  designId?: string;
  config?: {
    width?: number;
    height?: number;
    backgroundColor?: string;
  };
  enablePersistence?: boolean;
  enableGestures?: boolean;
}

export const CanvasProvider: React.FC<CanvasProviderProps> = ({
  children,
  designId,
  config,
  enablePersistence = true,
  enableGestures = true
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  const core = useCanvasCore({
    designId,
    config,
    enablePersistence,
    enableGestures,
    autoSave: true,
    autoSaveInterval: 30000,
    enableLocalBackup: true,
    enableVersioning: true
  });
  
  // Auto-initialize canvas when ref is available
  React.useEffect(() => {
    if (canvasRef.current && !core.state.canvas) {
      core.actions.initializeCanvas(canvasRef.current);
    }
  }, [canvasRef.current, core.state.canvas, core.actions]);
  
  const value: CanvasContextValue = {
    state: core.state,
    actions: core.actions,
    canvasRef,
    stateManager: core.stateManager,
    persistence: core.persistence,
    responsive: core.responsive
  };
  
  return (
    <CanvasContext.Provider value={value}>
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = (): CanvasContextValue => {
  const context = useContext(CanvasContext);
  if (!context) {
    throw new Error('useCanvas must be used within a CanvasProvider');
  }
  return context;
};

// Convenience hooks for specific features
export const useCanvasState = () => {
  const { state } = useCanvas();
  return state;
};

export const useCanvasActions = () => {
  const { actions } = useCanvas();
  return actions;
};

export const useCanvasSelection = () => {
  const { state } = useCanvas();
  return {
    selectedObject: state.selectedObject,
    selectedObjects: state.selectedObjects,
    hasSelection: state.selectedObject !== null
  };
};

export const useCanvasHistory = () => {
  const { actions, stateManager } = useCanvas();
  return {
    undo: actions.undo,
    redo: actions.redo,
    canUndo: stateManager.canUndo,
    canRedo: stateManager.canRedo,
    saveState: actions.saveState
  };
};

export const useCanvasPersistence = () => {
  const { actions, persistence } = useCanvas();
  return {
    saveDesign: actions.saveDesign,
    loadDesign: actions.loadDesign,
    deleteDesign: actions.deleteDesign,
    savedDesigns: persistence.savedDesigns,
    isLoading: persistence.isLoading,
    lastSaved: persistence.lastSaved
  };
};

export const useCanvasResponsive = () => {
  const { responsive } = useCanvas();
  return {
    isMobile: responsive.isMobile,
    isTablet: responsive.isTablet,
    performanceMode: responsive.performanceMode,
    canvasScale: responsive.canvasScale,
    containerWidth: responsive.containerWidth,
    containerHeight: responsive.containerHeight
  };
};

export default CanvasContext;