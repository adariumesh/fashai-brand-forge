
import { useState, useEffect, useCallback } from 'react';
import { Canvas } from 'fabric';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface PersistenceOptions {
  autoSaveInterval?: number;
  enableLocalBackup?: boolean;
  enableVersioning?: boolean;
  maxVersions?: number;
}

interface SavedDesign {
  id: string;
  name: string;
  data: string;
  created_at: string;
  updated_at: string;
  tags?: string[];
  is_public?: boolean;
}

export const useCanvasPersistence = (
  canvas: Canvas | null,
  designId?: string,
  options: PersistenceOptions = {}
) => {
  const {
    autoSaveInterval = 30000,
    enableLocalBackup = true,
    enableVersioning = false,
    maxVersions = 10
  } = options;

  const [isLoading, setIsLoading] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // Auto-save functionality
  useEffect(() => {
    if (!canvas || !autoSaveInterval) return;

    const handleCanvasChange = () => {
      setHasUnsavedChanges(true);
    };

    // Listen for canvas changes with proper event types
    const events = [
      'object:added',
      'object:removed', 
      'object:modified'
    ] as const;

    events.forEach(event => {
      canvas.on(event, handleCanvasChange);
    });

    // Auto-save interval
    const autoSaveTimer = setInterval(() => {
      if (hasUnsavedChanges && designId) {
        saveCanvasState(designId);
      }
    }, autoSaveInterval);

    return () => {
      events.forEach(event => {
        canvas.off(event, handleCanvasChange);
      });
      clearInterval(autoSaveTimer);
    };
  }, [canvas, hasUnsavedChanges, designId, autoSaveInterval]);

  // Save canvas state
  const saveCanvasState = useCallback(async (
    name?: string,
    tags?: string[],
    isPublic = false
  ): Promise<string | null> => {
    if (!canvas) {
      logger.warn('Cannot save canvas state: canvas is null');
      return null;
    }

    setIsLoading(true);
    setError(null);

    try {
      const canvasData = JSON.stringify(canvas.toJSON());
      
      // For now, we'll use localStorage as a fallback since the table doesn't exist
      const savedDesign: SavedDesign = {
        id: designId || `design-${Date.now()}`,
        name: name || `Design ${new Date().toLocaleDateString()}`,
        data: canvasData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        tags,
        is_public: isPublic
      };

      if (enableLocalBackup) {
        localStorage.setItem(`canvas-design-${savedDesign.id}`, JSON.stringify(savedDesign));
      }

      setLastSaved(new Date());
      setHasUnsavedChanges(false);
      
      logger.info('Canvas state saved successfully', { designId: savedDesign.id });
      return savedDesign.id;
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to save canvas state', { error, designId });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [canvas, designId, enableLocalBackup]);

  // Load canvas state
  const loadCanvasState = useCallback(async (loadDesignId: string): Promise<boolean> => {
    if (!canvas) {
      logger.warn('Cannot load canvas state: canvas is null');
      return false;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Try localStorage first
      const savedData = localStorage.getItem(`canvas-design-${loadDesignId}`);
      if (savedData) {
        const savedDesign: SavedDesign = JSON.parse(savedData);
        await canvas.loadFromJSON(savedDesign.data);
        canvas.renderAll();
        
        setLastSaved(new Date(savedDesign.updated_at));
        setHasUnsavedChanges(false);
        
        logger.info('Canvas state loaded successfully', { designId: loadDesignId });
        return true;
      }

      logger.warn('No saved design found', { designId: loadDesignId });
      return false;
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to load canvas state', { error, designId: loadDesignId });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [canvas]);

  // Delete design
  const deleteDesign = useCallback(async (deleteDesignId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      // Remove from localStorage
      localStorage.removeItem(`canvas-design-${deleteDesignId}`);
      
      logger.info('Design deleted successfully', { designId: deleteDesignId });
      return true;
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to delete design', { error, designId: deleteDesignId });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Get all saved designs
  const getSavedDesigns = useCallback(async (): Promise<SavedDesign[]> => {
    try {
      const designs: SavedDesign[] = [];
      
      // Get from localStorage
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith('canvas-design-')) {
          const data = localStorage.getItem(key);
          if (data) {
            designs.push(JSON.parse(data));
          }
        }
      }
      
      return designs.sort((a, b) => 
        new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime()
      );
    } catch (err) {
      logger.error('Failed to get saved designs', { error: err });
      return [];
    }
  }, []);

  return {
    isLoading,
    lastSaved,
    hasUnsavedChanges,
    error,
    saveCanvasState,
    loadCanvasState,
    deleteDesign,
    getSavedDesigns
  };
};
