import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { Canvas, FabricObject } from 'fabric';

// Import existing functionality
import { useCanvasStateManager } from './useCanvasStateManager';
import { useCanvasPersistence, PersistenceOptions } from './useCanvasPersistence';
import { useResponsiveCanvas } from './useResponsiveCanvas';
import { useMobileGestures } from './useMobileGestures';
import { logger } from '@/utils/logger';

// Types
interface CanvasConfig {
  width: number;
  height: number;
  backgroundColor?: string;
  selection?: boolean;
  preserveObjectStacking?: boolean;
}

interface CanvasCoreOptions extends PersistenceOptions {
  config?: Partial<CanvasConfig>;
  designId?: string;
  enableGestures?: boolean;
  enablePersistence?: boolean;
  enableStateManager?: boolean;
  gestureOptions?: {
    enablePinchZoom?: boolean;
    enableRotation?: boolean;
    enablePanning?: boolean;
    enableDoubleTap?: boolean;
    enableLongPress?: boolean;
    sensitivity?: number;
    minZoom?: number;
    maxZoom?: number;
  };
}

export interface CanvasCoreState {
  // Canvas instance
  canvas: Canvas | null;
  
  // Selection state
  selectedObject: FabricObject | null;
  selectedObjects: FabricObject[];
  
  // Loading states
  isLoading: boolean;
  isInitializing: boolean;
  
  // Error state
  error: Error | null;
  
  // Responsive info
  isMobile: boolean;
  isTablet: boolean;
  performanceMode: 'high' | 'medium' | 'low';
  canvasScale: number;
}

export interface CanvasCoreActions {
  // Canvas lifecycle
  initializeCanvas: (canvasElement: HTMLCanvasElement) => void;
  destroyCanvas: () => void;
  resetCanvas: () => void;
  
  // State management
  saveState: () => void;
  undo: () => boolean;
  redo: () => boolean;
  
  // Persistence
  saveDesign: (name?: string, tags?: string[], isPublic?: boolean) => Promise<string | null>;
  loadDesign: (designId: string) => Promise<boolean>;
  deleteDesign: (designId: string) => Promise<boolean>;
  
  // Object operations
  addObject: (object: FabricObject) => void;
  removeObject: (object: FabricObject) => void;
  clearCanvas: () => void;
  
  // Viewport operations
  zoomToFit: () => void;
  resetZoom: () => void;
  centerCanvas: () => void;
  
  // Export
  exportCanvas: (options?: { format?: string; quality?: number; multiplier?: number }) => string;
  
  // Error handling
  clearError: () => void;
}

const DEFAULT_CONFIG: CanvasConfig = {
  width: 500,
  height: 600,
  backgroundColor: '#ffffff',
  selection: true,
  preserveObjectStacking: true
};

export const useCanvasCore = (options: CanvasCoreOptions = {}): {
  state: CanvasCoreState;
  actions: CanvasCoreActions;
  stateManager: ReturnType<typeof useCanvasStateManager>;
  persistence: ReturnType<typeof useCanvasPersistence>;
  responsive: ReturnType<typeof useResponsiveCanvas>;
} => {
  const {
    config: userConfig = {},
    designId,
    enableGestures = true,
    enablePersistence = true,
    enableStateManager = true,
    gestureOptions = {},
    ...persistenceOptions
  } = options;

  // Merge configurations
  const config = useMemo(() => ({ ...DEFAULT_CONFIG, ...userConfig }), [userConfig]);
  
  // Core state
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [selectedObject, setSelectedObject] = useState<FabricObject | null>(null);
  const [selectedObjects, setSelectedObjects] = useState<FabricObject[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  
  // Integration hooks
  const stateManager = useCanvasStateManager(
    enableStateManager ? canvas : null,
    30000 // 30 second auto-save interval
  );
  
  const persistence = useCanvasPersistence(
    enablePersistence ? canvas : null,
    designId,
    {
      autoSave: true,
      autoSaveInterval: 30000,
      enableLocalBackup: true,
      enableVersioning: true,
      ...persistenceOptions
    }
  );
  
  const responsive = useResponsiveCanvas(canvas);
  
  const mobileGestures = useMobileGestures(
    enableGestures ? canvas : null,
    {
      enablePinchZoom: true,
      enableRotation: false,
      enablePanning: true,
      enableDoubleTap: true,
      enableLongPress: true,
      sensitivity: 1,
      minZoom: 0.25,
      maxZoom: 4,
      ...gestureOptions
    }
  );
  
  // Error handling
  const handleError = useCallback((err: Error, context: string) => {
    console.error(`Canvas error in ${context}:`, err);
    setError(err);
    setIsLoading(false);
    setIsInitializing(false);
  }, []);
  
  const clearError = useCallback(() => {
    setError(null);
  }, []);
  
  // Canvas initialization
  const initializeCanvas = useCallback((canvasElement: HTMLCanvasElement) => {
    if (canvas) {
      console.warn('Canvas already initialized, destroying existing instance');
      canvas.dispose();
    }
    
    setIsInitializing(true);
    setError(null);
    
    try {
      const newCanvas = new Canvas(canvasElement, config);
      
      // Setup event listeners
      newCanvas.on('selection:created', (e) => {
        const selected = e.selected || [];
        setSelectedObject(selected[0] || null);
        setSelectedObjects(selected);
      });
      
      newCanvas.on('selection:updated', (e) => {
        const selected = e.selected || [];
        setSelectedObject(selected[0] || null);
        setSelectedObjects(selected);
      });
      
      newCanvas.on('selection:cleared', () => {
        setSelectedObject(null);
        setSelectedObjects([]);
      });
      
      // Object modification tracking
      newCanvas.on('object:modified', () => {
        if (enableStateManager) {
          stateManager.saveToHistory();
        }
      });
      
      newCanvas.on('object:added', () => {
        if (enableStateManager) {
          stateManager.saveToHistory();
        }
      });
      
      newCanvas.on('object:removed', () => {
        if (enableStateManager) {
          stateManager.saveToHistory();
        }
      });
      
      setCanvas(newCanvas);
      logger.info('Canvas initialized successfully');
    } catch (err) {
      handleError(err as Error, 'initializeCanvas');
    } finally {
      setIsInitializing(false);
    }
  }, [config, canvas, enableStateManager, stateManager, handleError]);
  
  // Canvas destruction
  const destroyCanvas = useCallback(() => {
    if (canvas) {
      try {
        canvas.dispose();
        setCanvas(null);
        setSelectedObject(null);
        setSelectedObjects([]);
        logger.info('Canvas destroyed successfully');
      } catch (err) {
        handleError(err as Error, 'destroyCanvas');
      }
    }
  }, [canvas, handleError]);
  
  // Canvas reset
  const resetCanvas = useCallback(() => {
    if (!canvas) return;
    
    try {
      canvas.clear();
      canvas.setBackgroundColor(config.backgroundColor || '#ffffff', canvas.renderAll.bind(canvas));
      setSelectedObject(null);
      setSelectedObjects([]);
      
      if (enableStateManager) {
        stateManager.saveToHistory();
      }
    } catch (err) {
      handleError(err as Error, 'resetCanvas');
    }
  }, [canvas, config.backgroundColor, enableStateManager, stateManager, handleError]);
  
  // Object operations
  const addObject = useCallback((object: FabricObject) => {
    if (!canvas) return;
    
    try {
      canvas.add(object);
      canvas.setActiveObject(object);
      canvas.renderAll();
    } catch (err) {
      handleError(err as Error, 'addObject');
    }
  }, [canvas, handleError]);
  
  const removeObject = useCallback((object: FabricObject) => {
    if (!canvas) return;
    
    try {
      canvas.remove(object);
      canvas.renderAll();
    } catch (err) {
      handleError(err as Error, 'removeObject');
    }
  }, [canvas, handleError]);
  
  const clearCanvas = useCallback(() => {
    if (!canvas) return;
    
    try {
      canvas.clear();
      canvas.renderAll();
      setSelectedObject(null);
      setSelectedObjects([]);
    } catch (err) {
      handleError(err as Error, 'clearCanvas');
    }
  }, [canvas, handleError]);
  
  // Viewport operations
  const zoomToFit = useCallback(() => {
    if (!canvas) return;
    
    try {
      const objects = canvas.getObjects();
      if (objects.length === 0) return;
      
      const group = new (canvas.constructor as any).Group(objects);
      const bound = group.getBoundingRect();
      const zoom = Math.min(
        (canvas.width! - 40) / bound.width,
        (canvas.height! - 40) / bound.height
      );
      
      canvas.setZoom(zoom * 0.8); // Add some padding
      canvas.centerObject(group);
      canvas.renderAll();
    } catch (err) {
      handleError(err as Error, 'zoomToFit');
    }
  }, [canvas, handleError]);
  
  const resetZoom = useCallback(() => {
    if (!canvas) return;
    
    try {
      canvas.setZoom(1);
      canvas.setViewportTransform([1, 0, 0, 1, 0, 0]);
      canvas.renderAll();
    } catch (err) {
      handleError(err as Error, 'resetZoom');
    }
  }, [canvas, handleError]);
  
  const centerCanvas = useCallback(() => {
    if (!canvas) return;
    
    try {
      const objects = canvas.getObjects();
      if (objects.length === 0) return;
      
      const group = new (canvas.constructor as any).Group(objects);
      canvas.centerObject(group);
      canvas.renderAll();
    } catch (err) {
      handleError(err as Error, 'centerCanvas');
    }
  }, [canvas, handleError]);
  
  // Export
  const exportCanvas = useCallback((exportOptions?: {
    format?: string;
    quality?: number;
    multiplier?: number;
  }) => {
    if (!canvas) return '';
    
    try {
      const { format = 'png', quality = 1, multiplier = 1 } = exportOptions || {};
      return canvas.toDataURL({
        format,
        quality,
        multiplier
      });
    } catch (err) {
      handleError(err as Error, 'exportCanvas');
      return '';
    }
  }, [canvas, handleError]);
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (canvas) {
        canvas.dispose();
      }
    };
  }, [canvas]);
  
  // State object
  const state: CanvasCoreState = {
    canvas,
    selectedObject,
    selectedObjects,
    isLoading: isLoading || persistence.isLoading,
    isInitializing,
    error,
    isMobile: responsive.isMobile,
    isTablet: responsive.isTablet,
    performanceMode: responsive.performanceMode,
    canvasScale: responsive.canvasScale
  };
  
  // Actions object
  const actions: CanvasCoreActions = {
    initializeCanvas,
    destroyCanvas,
    resetCanvas,
    saveState: stateManager.saveToHistory,
    undo: stateManager.undo,
    redo: stateManager.redo,
    saveDesign: persistence.saveCanvasState,
    loadDesign: persistence.loadCanvasState,
    deleteDesign: persistence.deleteDesign,
    addObject,
    removeObject,
    clearCanvas,
    zoomToFit,
    resetZoom,
    centerCanvas,
    exportCanvas,
    clearError
  };
  
  return {
    state,
    actions,
    stateManager,
    persistence,
    responsive
  };
};

export default useCanvasCore;