import { useEffect, useCallback, useRef } from 'react';
import * as fabric from 'fabric';
import { useToast } from '@/hooks/use-toast';

interface CanvasPersistenceOptions {
  autoSaveInterval?: number; // milliseconds
  maxHistoryEntries?: number;
  storageKey?: string;
}

interface CanvasState {
  data: string;
  timestamp: number;
  version: number;
}

export const useCanvasPersistence = (
  fabricCanvas: fabric.Canvas | null,
  options: CanvasPersistenceOptions = {}
) => {
  const {
    autoSaveInterval = 30000, // 30 seconds
    maxHistoryEntries = 10,
    storageKey = 'promptheos_canvas_state'
  } = options;

  const { toast } = useToast();
  const autoSaveTimeoutRef = useRef<NodeJS.Timeout>();
  const lastSavedDataRef = useRef<string>('');

  // Save canvas state to localStorage
  const saveCanvasState = useCallback(() => {
    if (!fabricCanvas) return;

    try {
      const canvasData = JSON.stringify(fabricCanvas.toJSON());
      
      // Don't save if nothing has changed
      if (canvasData === lastSavedDataRef.current) return;

      const newState: CanvasState = {
        data: canvasData,
        timestamp: Date.now(),
        version: 1
      };

      // Get existing states
      const existingStates = getStoredStates();
      
      // Add new state to beginning
      existingStates.unshift(newState);
      
      // Limit history size
      if (existingStates.length > maxHistoryEntries) {
        existingStates.splice(maxHistoryEntries);
      }

      // Save to localStorage
      localStorage.setItem(storageKey, JSON.stringify(existingStates));
      lastSavedDataRef.current = canvasData;

      console.log('🎨 Canvas state auto-saved');
      
    } catch (error) {
      console.error('Failed to save canvas state:', error);
    }
  }, [fabricCanvas, storageKey, maxHistoryEntries]);

  // Load canvas state from localStorage
  const loadCanvasState = useCallback((stateIndex: number = 0) => {
    if (!fabricCanvas) return false;

    try {
      const states = getStoredStates();
      if (states.length === 0 || !states[stateIndex]) return false;

      const state = states[stateIndex];
      
      fabricCanvas.loadFromJSON(state.data, () => {
        fabricCanvas.renderAll();
        lastSavedDataRef.current = state.data;
        
        toast({
          title: "Canvas Restored",
          description: `Loaded state from ${new Date(state.timestamp).toLocaleTimeString()}`,
        });
      });

      return true;
    } catch (error) {
      console.error('Failed to load canvas state:', error);
      toast({
        title: "Restore Failed",
        description: "Could not restore canvas state",
        variant: "destructive",
      });
      return false;
    }
  }, [fabricCanvas, storageKey, toast]);

  // Clear all saved states
  const clearSavedStates = useCallback(() => {
    localStorage.removeItem(storageKey);
    lastSavedDataRef.current = '';
    toast({
      title: "Canvas History Cleared",
      description: "All saved canvas states have been removed",
    });
  }, [storageKey, toast]);

  // Get stored states from localStorage
  const getStoredStates = useCallback((): CanvasState[] => {
    try {
      const stored = localStorage.getItem(storageKey);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Failed to parse stored canvas states:', error);
      return [];
    }
  }, [storageKey]);

  // Check if there are saved states available
  const hasSavedStates = useCallback((): boolean => {
    return getStoredStates().length > 0;
  }, [getStoredStates]);

  // Get summary of saved states for UI
  const getSavedStatesSummary = useCallback(() => {
    const states = getStoredStates();
    return states.map((state, index) => ({
      index,
      timestamp: state.timestamp,
      timeAgo: getTimeAgo(state.timestamp),
      isCurrent: index === 0
    }));
  }, [getStoredStates]);

  // Manual save (for user-triggered saves)
  const manualSave = useCallback(() => {
    saveCanvasState();
    toast({
      title: "Canvas Saved",
      description: "Your design has been saved locally",
    });
  }, [saveCanvasState, toast]);

  // Schedule auto-save
  const scheduleAutoSave = useCallback(() => {
    if (autoSaveTimeoutRef.current) {
      clearTimeout(autoSaveTimeoutRef.current);
    }

    autoSaveTimeoutRef.current = setTimeout(() => {
      saveCanvasState();
    }, autoSaveInterval);
  }, [saveCanvasState, autoSaveInterval]);

  // Set up auto-save when canvas changes
  useEffect(() => {
    if (!fabricCanvas) return;

    const handleCanvasChange = () => {
      scheduleAutoSave();
    };

    // Listen to canvas events that indicate changes
    fabricCanvas.on('object:added', handleCanvasChange);
    fabricCanvas.on('object:removed', handleCanvasChange);
    fabricCanvas.on('object:modified', handleCanvasChange);
    fabricCanvas.on('object:moved', handleCanvasChange);
    fabricCanvas.on('object:scaled', handleCanvasChange);
    fabricCanvas.on('object:rotated', handleCanvasChange);

    return () => {
      if (autoSaveTimeoutRef.current) {
        clearTimeout(autoSaveTimeoutRef.current);
      }
      
      fabricCanvas.off('object:added', handleCanvasChange);
      fabricCanvas.off('object:removed', handleCanvasChange);
      fabricCanvas.off('object:modified', handleCanvasChange);
      fabricCanvas.off('object:moved', handleCanvasChange);
      fabricCanvas.off('object:scaled', handleCanvasChange);
      fabricCanvas.off('object:rotated', handleCanvasChange);
    };
  }, [fabricCanvas, scheduleAutoSave]);

  // Auto-restore latest state on canvas initialization
  useEffect(() => {
    if (!fabricCanvas) return;

    // Check if there's a saved state to restore
    const states = getStoredStates();
    if (states.length > 0) {
      // Don't auto-restore if canvas already has content
      const objects = fabricCanvas.getObjects();
      const hasUserContent = objects.some(obj => 
        obj.selectable !== false && obj.evented !== false
      );

      if (!hasUserContent) {
        console.log('🎨 Found saved canvas state, auto-restoring...');
        loadCanvasState(0);
      }
    }
  }, [fabricCanvas, getStoredStates, loadCanvasState]);

  return {
    saveCanvasState: manualSave,
    loadCanvasState,
    clearSavedStates,
    hasSavedStates,
    getSavedStatesSummary,
    autoSaveEnabled: !!fabricCanvas
  };
};

// Helper function to get human-readable time ago
function getTimeAgo(timestamp: number): string {
  const now = Date.now();
  const diffMs = now - timestamp;
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}