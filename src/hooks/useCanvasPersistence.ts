
import { useCallback, useState, useEffect, useRef } from 'react';
import { Canvas } from 'fabric';
import { supabase } from '@/integrations/supabase/client';
import { SupabaseErrorHandler } from '@/utils/errorRecovery';
import { SupabaseOperations } from '@/utils/supabaseOperations';
import { useAuth } from '@/hooks/useAuth';
import { logger } from '@/utils/logger';

interface SavedDesign {
  id: string;
  user_id: string;
  design_name: string;
  canvas_data: any;
  thumbnail_url?: string;
  tags: string[];
  version: number;
  is_public: boolean;
  created_at: string;
  updated_at: string;
  metadata?: {
    objectCount: number;
    canvasSize: { width: number; height: number };
    lastModified: string;
  };
}

interface SavedState {
  id: string;
  timestamp: number;
  timeAgo: string;
  isCurrent: boolean;
  designName: string;
  thumbnailUrl?: string;
  metadata?: SavedDesign['metadata'];
}

interface PersistenceOptions {
  autoSave?: boolean;
  autoSaveInterval?: number;
  enableLocalBackup?: boolean;
  enableVersioning?: boolean;
}

export const useCanvasPersistence = (
  canvas: Canvas | null, 
  designId?: string,
  options: PersistenceOptions = {}
) => {
  const { user } = useAuth();
  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [lastSaved, setLastSaved] = useState<Date | null>(null);
  const autoSaveTimerRef = useRef<NodeJS.Timeout>();
  const lastCanvasStateRef = useRef<string>('');

  const {
    autoSave = true,
    autoSaveInterval = 30000, // 30 seconds
    enableLocalBackup = true,
    enableVersioning = true
  } = options;

  // Enhanced save with Supabase integration
  const saveCanvasState = useCallback(async (
    designName?: string,
    tags: string[] = [],
    isPublic = false
  ): Promise<string | null> => {
    if (!canvas || !user) {
      console.warn('Cannot save: canvas or user not available');
      return null;
    }

    setIsLoading(true);
    
    try {
      const canvasData = canvas.toJSON();
      const canvasDataString = JSON.stringify(canvasData);
      
      // Don't save if nothing changed
      if (canvasDataString === lastCanvasStateRef.current && !designName) {
        setIsLoading(false);
        return designId || null;
      }

      // Generate thumbnail
      const thumbnailDataUrl = canvas.toDataURL({
        format: 'jpeg',
        quality: 0.6,
        multiplier: 0.3,
        width: 300,
        height: 200
      });

      // Prepare metadata
      const metadata = {
        objectCount: canvas.getObjects().length,
        canvasSize: { width: canvas.width!, height: canvas.height! },
        lastModified: new Date().toISOString()
      };

      const designData: Partial<SavedDesign> = {
        user_id: user.id,
        design_name: designName || `Design ${Date.now()}`,
        canvas_data: canvasData,
        thumbnail_url: thumbnailDataUrl,
        tags,
        is_public: isPublic,
        metadata,
        version: 1
      };

      let result;
      
      if (designId) {
        // Update existing design
        result = await SupabaseErrorHandler.withSupabaseRetry(
          async () => {
            const { data, error } = await supabase
              .from('saved_designs')
              .update({
                ...designData,
                updated_at: new Date().toISOString(),
                version: enableVersioning ? undefined : 1 // Let DB increment if versioning enabled
              })
              .eq('id', designId)
              .eq('user_id', user.id)
              .select()
              .single();

            if (error) throw error;
            return data;
          },
          'update design'
        );
      } else {
        // Create new design
        result = await SupabaseErrorHandler.withSupabaseRetry(
          async () => {
            const { data, error } = await supabase
              .from('saved_designs')
              .insert(designData)
              .select()
              .single();

            if (error) throw error;
            return data;
          },
          'create design'
        );
      }

      // Local backup if enabled
      if (enableLocalBackup) {
        try {
          const localBackup = {
            canvasData,
            timestamp: Date.now(),
            designName: designData.design_name,
            designId: result.id
          };
          localStorage.setItem('canvas_backup', JSON.stringify(localBackup));
        } catch (localError) {
          console.warn('Local backup failed:', localError);
        }
      }

      lastCanvasStateRef.current = canvasDataString;
      setLastSaved(new Date());
      logger.info('✅ Design saved successfully:', result.id);
      
      // Refresh saved designs list
      await fetchSavedDesigns();
      
      return result.id;
    } catch (error) {
      console.error('❌ Failed to save design:', error);
      SupabaseErrorHandler.logSupabaseError(error, 'save design');
      return null;
    } finally {
      setIsLoading(false);
    }
  }, [canvas, user, designId, enableLocalBackup, enableVersioning]);

  // Enhanced load with error recovery
  const loadCanvasState = useCallback(async (designId: string): Promise<boolean> => {
    if (!canvas || !user) return false;

    setIsLoading(true);

    try {
      const design = await SupabaseErrorHandler.withSupabaseRetry(
        async () => {
          const { data, error } = await supabase
            .from('saved_designs')
            .select('*')
            .eq('id', designId)
            .or(`user_id.eq.${user.id},is_public.eq.true`)
            .single();

          if (error) throw error;
          return data;
        },
        'load design'
      );

      if (!design) {
        throw new Error('Design not found or access denied');
      }

      // Validate canvas data before loading
      if (!design.canvas_data || typeof design.canvas_data !== 'object') {
        throw new Error('Invalid canvas data format');
      }

      await canvas.loadFromJSON(design.canvas_data);
      canvas.renderAll();
      
      lastCanvasStateRef.current = JSON.stringify(design.canvas_data);
      logger.info('✅ Design loaded successfully:', designId);
      
      return true;
    } catch (error) {
      console.error('❌ Failed to load design:', error);
      SupabaseErrorHandler.logSupabaseError(error, 'load design');
      
      // Try local backup as fallback
      if (enableLocalBackup) {
        try {
          const backup = localStorage.getItem('canvas_backup');
          if (backup) {
            const backupData = JSON.parse(backup);
            if (backupData.designId === designId) {
              await canvas.loadFromJSON(backupData.canvasData);
              canvas.renderAll();
              logger.info('📦 Loaded from local backup');
              return true;
            }
          }
        } catch (backupError) {
          console.warn('Local backup load failed:', backupError);
        }
      }
      
      return false;
    } finally {
      setIsLoading(false);
    }
  }, [canvas, user, enableLocalBackup]);

  // Fetch user's saved designs
  const fetchSavedDesigns = useCallback(async (): Promise<void> => {
    if (!user) return;

    try {
      const designs = await SupabaseOperations.getUserData(
        'saved_designs',
        {},
        {
          select: '*',
          pagination: {
            limit: 20,
            orderBy: 'updated_at',
            ascending: false
          },
          fallback: []
        }
      );

      setSavedDesigns(designs || []);
    } catch (error) {
      console.error('Failed to fetch saved designs:', error);
      setSavedDesigns([]);
    }
  }, [user]);

  // Delete design
  const deleteDesign = useCallback(async (designId: string): Promise<boolean> => {
    if (!user) return false;

    try {
      const success = await SupabaseOperations.delete(
        'saved_designs',
        { id: designId, user_id: user.id },
        { retries: 3 }
      );

      if (success) {
        // Remove from local state
        setSavedDesigns(prev => prev.filter(d => d.id !== designId));
        logger.info('✅ Design deleted successfully');
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Failed to delete design:', error);
      return false;
    }
  }, [user]);

  // Auto-save functionality
  const startAutoSave = useCallback(() => {
    if (!autoSave || autoSaveTimerRef.current) return;

    autoSaveTimerRef.current = setInterval(async () => {
      if (!canvas || !user) return;

      const currentState = JSON.stringify(canvas.toJSON());
      if (currentState !== lastCanvasStateRef.current && canvas.getObjects().length > 0) {
        await saveCanvasState('Auto-save', ['auto-save'], false);
      }
    }, autoSaveInterval);

    logger.info('🔄 Auto-save enabled');
  }, [autoSave, autoSaveInterval, saveCanvasState, canvas, user]);

  const stopAutoSave = useCallback(() => {
    if (autoSaveTimerRef.current) {
      clearInterval(autoSaveTimerRef.current);
      autoSaveTimerRef.current = undefined;
      logger.info('⏹️ Auto-save disabled');
    }
  }, []);

  // Clear all saved states
  const clearSavedStates = useCallback(async (): Promise<boolean> => {
    if (!user) return false;

    try {
      const success = await SupabaseOperations.delete(
        'saved_designs',
        { user_id: user.id },
        { retries: 3 }
      );

      if (success) {
        setSavedDesigns([]);
        
        if (enableLocalBackup) {
          localStorage.removeItem('canvas_backup');
        }
        
        logger.info('✅ All designs cleared');
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Failed to clear designs:', error);
      return false;
    }
  }, [user, enableLocalBackup]);

  // Check if has saved states
  const hasSavedStates = useCallback(() => {
    return savedDesigns.length > 0;
  }, [savedDesigns]);

  // Get saved states summary
  const getSavedStatesSummary = useCallback((): SavedState[] => {
    return savedDesigns.map(design => ({
      id: design.id,
      timestamp: new Date(design.updated_at).getTime(),
      timeAgo: formatTimeAgo(new Date(design.updated_at)),
      isCurrent: design.id === designId,
      designName: design.design_name,
      thumbnailUrl: design.thumbnail_url,
      metadata: design.metadata
    }));
  }, [savedDesigns, designId]);

  // Format time ago helper
  const formatTimeAgo = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  // Setup auto-save and fetch designs on mount
  useEffect(() => {
    if (user) {
      fetchSavedDesigns();
      if (autoSave) {
        startAutoSave();
      }
    }

    return () => {
      stopAutoSave();
    };
  }, [user, autoSave, fetchSavedDesigns, startAutoSave, stopAutoSave]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopAutoSave();
    };
  }, [stopAutoSave]);

  return {
    // Core functionality
    saveCanvasState,
    loadCanvasState,
    deleteDesign,
    clearSavedStates,
    
    // State queries
    hasSavedStates,
    getSavedStatesSummary,
    savedDesigns,
    
    // Status
    isLoading,
    lastSaved,
    
    // Auto-save control
    autoSaveEnabled: autoSave,
    startAutoSave,
    stopAutoSave,
    
    // Data management
    fetchSavedDesigns
  };
};
