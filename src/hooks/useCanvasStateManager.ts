
import { useState, useCallback, useEffect, useRef } from 'react';
import { Canvas } from 'fabric';

interface CanvasState {
  data: string;
  timestamp: number;
  id: string;
}

interface StateManager {
  history: CanvasState[];
  currentIndex: number;
  hasUnsavedChanges: boolean;
}

export const useCanvasStateManager = (canvas: Canvas | null, autoSaveInterval = 30000) => {
  const [stateManager, setStateManager] = useState<StateManager>({
    history: [],
    currentIndex: -1,
    hasUnsavedChanges: false
  });
  
  const autoSaveTimerRef = useRef<NodeJS.Timeout>();
  const lastSavedRef = useRef<string>('');

  // Save current canvas state to history
  const saveToHistory = useCallback(() => {
    if (!canvas) return;

    const canvasData = JSON.stringify(canvas.toJSON());
    
    // Don't save if nothing changed
    if (canvasData === lastSavedRef.current) return;

    const newState: CanvasState = {
      data: canvasData,
      timestamp: Date.now(),
      id: `state_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };

    setStateManager(prev => {
      // Remove any states after current index (if user undid and then made changes)
      const newHistory = prev.history.slice(0, prev.currentIndex + 1);
      newHistory.push(newState);
      
      // Limit history to 20 states
      if (newHistory.length > 20) {
        newHistory.shift();
      }

      return {
        history: newHistory,
        currentIndex: newHistory.length - 1,
        hasUnsavedChanges: true
      };
    });

    lastSavedRef.current = canvasData;
    console.log('Canvas state saved to history');
  }, [canvas]);

  // Auto-save to localStorage
  const autoSave = useCallback(() => {
    if (!canvas || !stateManager.hasUnsavedChanges) return;

    try {
      const canvasData = JSON.stringify(canvas.toJSON());
      localStorage.setItem('canvas_autosave', canvasData);
      localStorage.setItem('canvas_autosave_timestamp', Date.now().toString());
      
      setStateManager(prev => ({ ...prev, hasUnsavedChanges: false }));
      console.log('Canvas auto-saved');
    } catch (error) {
      console.error('Auto-save failed:', error);
    }
  }, [canvas, stateManager.hasUnsavedChanges]);

  // Manual save
  const manualSave = useCallback(() => {
    if (!canvas) return;
    
    const canvasData = JSON.stringify(canvas.toJSON());
    localStorage.setItem('canvas_manual_save', canvasData);
    localStorage.setItem('canvas_manual_save_timestamp', Date.now().toString());
    
    setStateManager(prev => ({ ...prev, hasUnsavedChanges: false }));
    console.log('Canvas manually saved');
  }, [canvas]);

  // Load from localStorage
  const loadSaved = useCallback((type: 'auto' | 'manual' = 'manual') => {
    if (!canvas) return false;

    try {
      const key = type === 'auto' ? 'canvas_autosave' : 'canvas_manual_save';
      const savedData = localStorage.getItem(key);
      
      if (savedData) {
        canvas.loadFromJSON(savedData).then(() => {
          canvas.renderAll();
          setStateManager(prev => ({ ...prev, hasUnsavedChanges: false }));
          console.log(`Canvas loaded from ${type} save`);
        });
        return true;
      }
    } catch (error) {
      console.error('Load failed:', error);
    }
    return false;
  }, [canvas]);

  // Undo
  const undo = useCallback(() => {
    if (!canvas || stateManager.currentIndex <= 0) return false;

    const prevIndex = stateManager.currentIndex - 1;
    const prevState = stateManager.history[prevIndex];

    if (prevState) {
      canvas.loadFromJSON(prevState.data).then(() => {
        canvas.renderAll();
        setStateManager(prev => ({ ...prev, currentIndex: prevIndex }));
        console.log('Undo performed');
      });
      return true;
    }
    return false;
  }, [canvas, stateManager]);

  // Redo
  const redo = useCallback(() => {
    if (!canvas || stateManager.currentIndex >= stateManager.history.length - 1) return false;

    const nextIndex = stateManager.currentIndex + 1;
    const nextState = stateManager.history[nextIndex];

    if (nextState) {
      canvas.loadFromJSON(nextState.data).then(() => {
        canvas.renderAll();
        setStateManager(prev => ({ ...prev, currentIndex: nextIndex }));
        console.log('Redo performed');
      });
      return true;
    }
    return false;
  }, [canvas, stateManager]);

  // Check if auto-save is available
  const hasAutoSave = useCallback(() => {
    return localStorage.getItem('canvas_autosave') !== null;
  }, []);

  // Get auto-save info
  const getAutoSaveInfo = useCallback(() => {
    const timestamp = localStorage.getItem('canvas_autosave_timestamp');
    if (timestamp) {
      const date = new Date(parseInt(timestamp));
      return {
        timestamp: date,
        timeAgo: formatTimeAgo(date)
      };
    }
    return null;
  }, []);

  // Format time ago helper
  const formatTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minutes ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} days ago`;
  };

  // Setup auto-save timer
  useEffect(() => {
    if (autoSaveTimerRef.current) {
      clearInterval(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = setInterval(autoSave, autoSaveInterval);

    return () => {
      if (autoSaveTimerRef.current) {
        clearInterval(autoSaveTimerRef.current);
      }
    };
  }, [autoSave, autoSaveInterval]);

  // Listen for canvas changes
  useEffect(() => {
    if (!canvas) return;

    const handleCanvasChange = () => {
      setStateManager(prev => ({ ...prev, hasUnsavedChanges: true }));
    };

    canvas.on('object:added', handleCanvasChange);
    canvas.on('object:removed', handleCanvasChange);
    canvas.on('object:modified', handleCanvasChange);

    return () => {
      canvas.off('object:added', handleCanvasChange);
      canvas.off('object:removed', handleCanvasChange);
      canvas.off('object:modified', handleCanvasChange);
    };
  }, [canvas]);

  return {
    // State info
    hasUnsavedChanges: stateManager.hasUnsavedChanges,
    canUndo: stateManager.currentIndex > 0,
    canRedo: stateManager.currentIndex < stateManager.history.length - 1,
    historyLength: stateManager.history.length,
    
    // Actions
    saveToHistory,
    manualSave,
    loadSaved,
    undo,
    redo,
    
    // Auto-save info
    hasAutoSave: hasAutoSave(),
    autoSaveInfo: getAutoSaveInfo()
  };
};
