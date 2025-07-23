import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';

interface CanvasDesign {
  imageUrl: string;
  prompt: string;
  enhancedPrompt?: string;
}

// Enhanced canvas types for real functionality
interface CanvasLayer {
  id: string;
  type: 'image' | 'text';
  name: string;
  visible: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  scale: number;
  zIndex: number;
  // Type-specific properties
  imageUrl?: string;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  color?: string;
  locked: boolean;
}

interface CanvasState {
  layers: CanvasLayer[];
  selectedLayerId: string | null;
  zoom: number;
  panX: number;
  panY: number;
  canvasWidth: number;
  canvasHeight: number;
  // Product context
  currentProduct: {
    id: string;
    name: string;
    side: 'front' | 'back';
    printAreaBounds: {
      x: number;
      y: number;
      width: number;
      height: number;
    };
  };
}

interface CanvasAction {
  type: string;
  data: any;
  timestamp: number;
}

interface CanvasHistory {
  past: CanvasAction[];
  future: CanvasAction[];
}

interface CanvasContextType {
  // Design state
  currentDesign: CanvasDesign | null;
  setCurrentDesign: (design: CanvasDesign | null) => void;
  
  // User state
  user: User | null;
  setUser: (user: User | null) => void;
  
  // Enhanced canvas state
  canvasState: CanvasState;
  history: CanvasHistory;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  error: string | null;
  setError: (error: string | null) => void;
  
  // Simple data for callbacks (no functions)
  designChangeData: string | null;
  exportData: string | null;
  shouldGoBack: boolean;
  
  // Layer management methods
  addLayer: (layer: Omit<CanvasLayer, 'id' | 'zIndex'>) => void;
  removeLayer: (layerId: string) => void;
  updateLayer: (layerId: string, updates: Partial<CanvasLayer>) => void;
  selectLayer: (layerId: string | null) => void;
  reorderLayer: (layerId: string, newZIndex: number) => void;
  toggleLayerVisibility: (layerId: string) => void;
  duplicateLayer: (layerId: string) => void;
  
  // Canvas interaction methods
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetView: () => void;
  
  // History methods
  undo: () => void;
  redo: () => void;
  canUndo: boolean;
  canRedo: boolean;
  
  // Product methods
  setCurrentProduct: (productId: string, side: 'front' | 'back') => void;
  
  // Tool methods
  addTextLayer: (text: string, x: number, y: number) => void;
  addImageLayer: (imageUrl: string, x: number, y: number, name?: string) => void;
  
  // Legacy methods (for backward compatibility)
  updateDesign: (updates: Partial<CanvasDesign>) => void;
  clearError: () => void;
  triggerDesignChange: (data: string) => void;
  triggerExport: (data: string) => void;
  triggerBack: () => void;
}

const CanvasContext = createContext<CanvasContextType | undefined>(undefined);

interface CanvasProviderProps {
  children: ReactNode;
  initialDesign?: CanvasDesign;
  user?: User | null;
}

export const CanvasProvider: React.FC<CanvasProviderProps> = ({
  children,
  initialDesign = null,
  user = null
}) => {
  const [currentDesign, setCurrentDesign] = useState<CanvasDesign | null>(initialDesign);
  const [currentUser, setCurrentUser] = useState<User | null>(user);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  // Simple data states instead of function callbacks
  const [designChangeData, setDesignChangeData] = useState<string | null>(null);
  const [exportData, setExportData] = useState<string | null>(null);
  const [shouldGoBack, setShouldGoBack] = useState(false);

  // Enhanced canvas state
  const [canvasState, setCanvasState] = useState<CanvasState>({
    layers: [],
    selectedLayerId: null,
    zoom: 1,
    panX: 0,
    panY: 0,
    canvasWidth: 500,
    canvasHeight: 600,
    currentProduct: {
      id: 'default-tshirt',
      name: 'Unisex Ultra Cotton Long Sleeve Tee',
      side: 'front',
      printAreaBounds: {
        x: 125,
        y: 175,
        width: 250,
        height: 300
      }
    }
  });

  const [history, setHistory] = useState<CanvasHistory>({
    past: [],
    future: []
  });

  // Helper function to generate unique IDs
  const generateId = () => Math.random().toString(36).substr(2, 9);

  // Helper function to record action in history
  const recordAction = useCallback((action: CanvasAction) => {
    setHistory(prev => ({
      past: [...prev.past, action],
      future: [] // Clear future when new action is performed
    }));
  }, []);

  // Layer management methods
  const addLayer = useCallback((layer: Omit<CanvasLayer, 'id' | 'zIndex'>) => {
    const newLayer: CanvasLayer = {
      ...layer,
      id: generateId(),
      zIndex: canvasState.layers.length
    };
    
    setCanvasState(prev => ({
      ...prev,
      layers: [...prev.layers, newLayer],
      selectedLayerId: newLayer.id
    }));
    
    recordAction({
      type: 'ADD_LAYER',
      data: newLayer,
      timestamp: Date.now()
    });
  }, [canvasState.layers.length, recordAction]);

  const removeLayer = useCallback((layerId: string) => {
    const layerToRemove = canvasState.layers.find(l => l.id === layerId);
    if (!layerToRemove) return;
    
    setCanvasState(prev => ({
      ...prev,
      layers: prev.layers.filter(l => l.id !== layerId),
      selectedLayerId: prev.selectedLayerId === layerId ? null : prev.selectedLayerId
    }));
    
    recordAction({
      type: 'REMOVE_LAYER',
      data: { layerId, layer: layerToRemove },
      timestamp: Date.now()
    });
  }, [canvasState.layers, recordAction]);

  const updateLayer = useCallback((layerId: string, updates: Partial<CanvasLayer>) => {
    const oldLayer = canvasState.layers.find(l => l.id === layerId);
    if (!oldLayer) return;
    
    setCanvasState(prev => ({
      ...prev,
      layers: prev.layers.map(layer =>
        layer.id === layerId ? { ...layer, ...updates } : layer
      )
    }));
    
    recordAction({
      type: 'UPDATE_LAYER',
      data: { layerId, oldLayer, updates },
      timestamp: Date.now()
    });
  }, [canvasState.layers, recordAction]);

  const selectLayer = useCallback((layerId: string | null) => {
    setCanvasState(prev => ({
      ...prev,
      selectedLayerId: layerId
    }));
  }, []);

  const toggleLayerVisibility = useCallback((layerId: string) => {
    const layer = canvasState.layers.find(l => l.id === layerId);
    if (layer) {
      updateLayer(layerId, { visible: !layer.visible });
    }
  }, [canvasState.layers, updateLayer]);

  const duplicateLayer = useCallback((layerId: string) => {
    const layer = canvasState.layers.find(l => l.id === layerId);
    if (layer) {
      const { id, zIndex, ...layerData } = layer;
      addLayer({
        ...layerData,
        name: `${layer.name} Copy`,
        x: layer.x + 10,
        y: layer.y + 10
      });
    }
  }, [canvasState.layers, addLayer]);

  // Canvas interaction methods
  const setZoom = useCallback((zoom: number) => {
    setCanvasState(prev => ({
      ...prev,
      zoom: Math.max(0.1, Math.min(5, zoom))
    }));
  }, []);

  const setPan = useCallback((x: number, y: number) => {
    setCanvasState(prev => ({
      ...prev,
      panX: x,
      panY: y
    }));
  }, []);

  const resetView = useCallback(() => {
    setCanvasState(prev => ({
      ...prev,
      zoom: 1,
      panX: 0,
      panY: 0
    }));
  }, []);

  // History methods
  const undo = useCallback(() => {
    if (history.past.length === 0) return;
    
    const lastAction = history.past[history.past.length - 1];
    // Implement undo logic based on action type
    // This is a simplified version - would need full implementation
    
    setHistory(prev => ({
      past: prev.past.slice(0, -1),
      future: [lastAction, ...prev.future]
    }));
  }, [history.past]);

  const redo = useCallback(() => {
    if (history.future.length === 0) return;
    
    const nextAction = history.future[0];
    // Implement redo logic based on action type
    // This is a simplified version - would need full implementation
    
    setHistory(prev => ({
      past: [...prev.past, nextAction],
      future: prev.future.slice(1)
    }));
  }, [history.future]);

  // Tool methods
  const addTextLayer = useCallback((text: string, x: number, y: number) => {
    addLayer({
      type: 'text',
      name: `Text: ${text.substring(0, 20)}${text.length > 20 ? '...' : ''}`,
      visible: true,
      x,
      y,
      width: 100,
      height: 30,
      rotation: 0,
      scale: 1,
      text,
      fontSize: 24,
      fontFamily: 'Arial',
      color: '#000000',
      locked: false
    });
  }, [addLayer]);

  const addImageLayer = useCallback((imageUrl: string, x: number, y: number, name?: string) => {
    // Create a more descriptive name
    const layerName = name || `Image ${canvasState.layers.length + 1}`;
    
    addLayer({
      type: 'image',
      name: layerName,
      visible: true,
      x,
      y,
      width: 80, // Smaller initial size to fit in print area
      height: 80,
      rotation: 0,
      scale: 1,
      imageUrl,
      locked: false
    });
  }, [addLayer, canvasState.layers.length]);

  const setCurrentProduct = useCallback((productId: string, side: 'front' | 'back') => {
    setCanvasState(prev => ({
      ...prev,
      currentProduct: {
        ...prev.currentProduct,
        id: productId,
        side
      }
    }));
  }, []);

  // Legacy methods for backward compatibility
  const updateDesign = useCallback((updates: Partial<CanvasDesign>) => {
    setCurrentDesign(prev => prev ? { ...prev, ...updates } : null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const triggerDesignChange = useCallback((data: string) => {
    setDesignChangeData(data);
  }, []);

  const triggerExport = useCallback((data: string) => {
    setExportData(data);
  }, []);

  const triggerBack = useCallback(() => {
    setShouldGoBack(true);
  }, []);

  const contextValue: CanvasContextType = {
    // Legacy state
    currentDesign,
    setCurrentDesign,
    user: currentUser,
    setUser: setCurrentUser,
    isLoading,
    setIsLoading,
    error,
    setError,
    designChangeData,
    exportData,
    shouldGoBack,
    
    // Enhanced canvas state
    canvasState,
    history,
    
    // Layer management methods
    addLayer,
    removeLayer,
    updateLayer,
    selectLayer,
    reorderLayer: (layerId: string, newZIndex: number) => {
      updateLayer(layerId, { zIndex: newZIndex });
    },
    toggleLayerVisibility,
    duplicateLayer,
    
    // Canvas interaction methods
    setZoom,
    setPan,
    resetView,
    
    // History methods
    undo,
    redo,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
    
    // Product methods
    setCurrentProduct,
    
    // Tool methods
    addTextLayer,
    addImageLayer,
    
    // Legacy methods (for backward compatibility)
    updateDesign,
    clearError,
    triggerDesignChange,
    triggerExport,
    triggerBack
  };

  return (
    <CanvasContext.Provider value={contextValue}>
      {children}
    </CanvasContext.Provider>
  );
};

export const useCanvas = (): CanvasContextType => {
  const context = useContext(CanvasContext);
  if (context === undefined) {
    throw new Error('useCanvas must be used within a CanvasProvider');
  }
  return context;
};

// Export types for use in other components
export type { CanvasLayer, CanvasState, CanvasAction, CanvasHistory };

export default CanvasContext;