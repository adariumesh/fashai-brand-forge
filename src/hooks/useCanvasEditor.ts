
import { useState, useCallback } from 'react';
import { Canvas, FabricObject } from 'fabric';

export interface CanvasState {
  objects: FabricObject[];
  activeObject: FabricObject | null;
  history: string[];
  historyIndex: number;
}

export const useCanvasEditor = (canvas: Canvas | null) => {
  const [state, setState] = useState<CanvasState>({
    objects: [],
    activeObject: null,
    history: [],
    historyIndex: -1
  });

  const saveState = useCallback(() => {
    if (!canvas) return;
    
    const canvasData = JSON.stringify(canvas.toJSON());
    setState(prev => {
      const newHistory = prev.history.slice(0, prev.historyIndex + 1);
      newHistory.push(canvasData);
      
      // Limit history to 50 states
      if (newHistory.length > 50) {
        newHistory.shift();
      }
      
      return {
        ...prev,
        history: newHistory,
        historyIndex: newHistory.length - 1
      };
    });
  }, [canvas]);

  const undo = useCallback(() => {
    if (!canvas || state.historyIndex <= 0) return;
    
    const prevIndex = state.historyIndex - 1;
    const prevState = state.history[prevIndex];
    
    canvas.loadFromJSON(prevState).then(() => {
      canvas.renderAll();
      setState(prev => ({ ...prev, historyIndex: prevIndex }));
    });
  }, [canvas, state.history, state.historyIndex]);

  const redo = useCallback(() => {
    if (!canvas || state.historyIndex >= state.history.length - 1) return;
    
    const nextIndex = state.historyIndex + 1;
    const nextState = state.history[nextIndex];
    
    canvas.loadFromJSON(nextState).then(() => {
      canvas.renderAll();
      setState(prev => ({ ...prev, historyIndex: nextIndex }));
    });
  }, [canvas, state.history, state.historyIndex]);

  const canUndo = state.historyIndex > 0;
  const canRedo = state.historyIndex < state.history.length - 1;

  const duplicateObject = useCallback(() => {
    if (!canvas || !state.activeObject) return;
    
    state.activeObject.clone().then((cloned: FabricObject) => {
      cloned.set({
        left: (cloned.left || 0) + 20,
        top: (cloned.top || 0) + 20,
      });
      canvas.add(cloned);
      canvas.setActiveObject(cloned);
      canvas.renderAll();
      saveState();
    });
  }, [canvas, state.activeObject, saveState]);

  const bringToFront = useCallback(() => {
    if (!canvas || !state.activeObject) return;
    canvas.bringObjectToFront(state.activeObject);
    canvas.renderAll();
    saveState();
  }, [canvas, state.activeObject, saveState]);

  const sendToBack = useCallback(() => {
    if (!canvas || !state.activeObject) return;
    canvas.sendObjectToBack(state.activeObject);
    canvas.renderAll();
    saveState();
  }, [canvas, state.activeObject, saveState]);

  const centerObject = useCallback(() => {
    if (!canvas || !state.activeObject) return;
    canvas.centerObject(state.activeObject);
    canvas.renderAll();
    saveState();
  }, [canvas, state.activeObject, saveState]);

  return {
    state,
    setState,
    saveState,
    undo,
    redo,
    canUndo,
    canRedo,
    duplicateObject,
    bringToFront,
    sendToBack,
    centerObject
  };
};
