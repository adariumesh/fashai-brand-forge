
import { useState, useCallback, useEffect } from 'react';
import { Canvas } from 'fabric';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface PersistenceOptions {
  autoSave?: boolean;
  autoSaveInterval?: number;
  enableLocalBackup?: boolean;
  enableVersioning?: boolean;
  compressionLevel?: 'none' | 'low' | 'medium' | 'high';
}

interface SavedDesign {
  id: string;
  name: string;
  canvas_data: any;
  preview_url?: string;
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
  const [isLoading, setIsLoading] = useState(false);
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [currentDesignId, setCurrentDesignId] = useState<string | null>(designId || null);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const {
    autoSave = true,
    autoSaveInterval = 30000,
    enableLocalBackup = true,
    enableVersioning = true,
    compressionLevel = 'medium'
  } = options;

  // Auto-save logic
  useEffect(() => {
    if (!canvas || !autoSave || !currentDesignId) return;

    const interval = setInterval(() => {
      if (hasUnsavedChanges) {
        saveCanvasState();
      }
    }, autoSaveInterval);

    return () => clearInterval(interval);
  }, [canvas, autoSave, autoSaveInterval, currentDesignId, hasUnsavedChanges]);

  // Track changes
  useEffect(() => {
    if (!canvas) return;

    const handleCanvasChange = () => {
      setHasUnsavedChanges(true);
    };

    const events = ['object:added', 'object:removed', 'object:modified', 'path:created'];
    events.forEach(event => {
      canvas.on(event, handleCanvasChange);
    });

    return () => {
      events.forEach(event => {
        canvas.off(event, handleCanvasChange);
      });
    };
  }, [canvas]);

  // Save to local storage as backup
  const saveToLocalStorage = useCallback((designData: any, designName: string) => {
    if (!enableLocalBackup) return;

    try {
      const backupData = {
        name: designName,
        data: designData,
        timestamp: new Date().toISOString(),
        version: '1.0'
      };
      
      localStorage.setItem(`canvas-backup-${designName}`, JSON.stringify(backupData));
    } catch (error) {
      console.warn('Failed to save local backup:', error);
    }
  }, [enableLocalBackup]);

  // Load saved designs
  const loadSavedDesigns = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Mock implementation - replace with actual database call
      const mockDesigns: SavedDesign[] = [
        {
          id: '1',
          name: 'My Design 1',
          canvas_data: {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          tags: ['design', 'creative']
        }
      ];

      setSavedDesigns(mockDesigns);
      logger.info('Loaded saved designs', { count: mockDesigns.length });
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to load saved designs', { error });
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Save canvas state
  const saveCanvasState = useCallback(async (
    name?: string,
    tags?: string[],
    isPublic?: boolean
  ): Promise<string | null> => {
    if (!canvas) return null;

    setIsLoading(true);
    setError(null);

    try {
      const canvasData = canvas.toJSON();
      const designName = name || `Design ${Date.now()}`;
      
      // Save to local storage as backup
      saveToLocalStorage(canvasData, designName);
      
      // Mock save to database
      const savedDesign: SavedDesign = {
        id: currentDesignId || Date.now().toString(),
        name: designName,
        canvas_data: canvasData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        tags: tags || [],
        is_public: isPublic || false
      };

      setSavedDesigns(prev => {
        const existing = prev.find(d => d.id === savedDesign.id);
        if (existing) {
          return prev.map(d => d.id === savedDesign.id ? savedDesign : d);
        }
        return [...prev, savedDesign];
      });

      setCurrentDesignId(savedDesign.id);
      setLastSaved(new Date());
      setHasUnsavedChanges(false);

      logger.info('Canvas state saved', { designId: savedDesign.id, name: designName });
      return savedDesign.id;
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to save canvas state', { error });
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [canvas, currentDesignId, saveToLocalStorage]);

  // Load canvas state
  const loadCanvasState = useCallback(async (designId: string): Promise<boolean> => {
    if (!canvas) return false;

    setIsLoading(true);
    setError(null);

    try {
      const design = savedDesigns.find(d => d.id === designId);
      if (!design) {
        throw new Error('Design not found');
      }

      await new Promise<void>((resolve, reject) => {
        canvas.loadFromJSON(design.canvas_data, () => {
          canvas.renderAll();
          setCurrentDesignId(designId);
          setHasUnsavedChanges(false);
          setLastSaved(new Date(design.updated_at));
          resolve();
        });
      });

      logger.info('Canvas state loaded', { designId, name: design.name });
      return true;
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to load canvas state', { designId, error });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [canvas, savedDesigns]);

  // Delete design
  const deleteDesign = useCallback(async (designId: string): Promise<boolean> => {
    setIsLoading(true);
    setError(null);

    try {
      setSavedDesigns(prev => prev.filter(d => d.id !== designId));
      
      if (currentDesignId === designId) {
        setCurrentDesignId(null);
      }

      logger.info('Design deleted', { designId });
      return true;
    } catch (err) {
      const error = err as Error;
      setError(error);
      logger.error('Failed to delete design', { designId, error });
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [currentDesignId]);

  // Initialize
  useEffect(() => {
    loadSavedDesigns();
  }, [loadSavedDesigns]);

  return {
    // State
    isLoading,
    savedDesigns,
    currentDesignId,
    lastSaved,
    hasUnsavedChanges,
    error,
    
    // Actions
    saveCanvasState,
    loadCanvasState,
    deleteDesign,
    loadSavedDesigns,
    
    // Utils
    clearError: () => setError(null)
  };
};
