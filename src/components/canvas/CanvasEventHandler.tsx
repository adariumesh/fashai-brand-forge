import React, { useEffect } from 'react';
import { useCanvas } from '@/contexts/CanvasContext';

interface CanvasEventHandlerProps {
  onDesignChange?: (designData: string) => void;
  onExport?: (exportUrl: string) => void;
  onBack?: () => void;
}

/**
 * CanvasEventHandler - Handles canvas events outside of lazy loading boundary
 * 
 * This component monitors the canvas context for data changes and triggers
 * the appropriate callbacks. It's separated from the lazy-loaded components
 * to avoid serialization issues.
 */
export const CanvasEventHandler: React.FC<CanvasEventHandlerProps> = ({
  onDesignChange,
  onExport,
  onBack
}) => {
  const { 
    designChangeData, 
    exportData, 
    shouldGoBack,
    setError
  } = useCanvas();

  // Handle design change events
  useEffect(() => {
    if (designChangeData && onDesignChange) {
      try {
        onDesignChange(designChangeData);
        console.log('🎨 Design change event handled:', { timestamp: Date.now() });
      } catch (error) {
        console.error('Design change callback error:', error);
        setError('Failed to save design changes');
      }
    }
  }, [designChangeData, onDesignChange, setError]);

  // Handle export events
  useEffect(() => {
    if (exportData && onExport) {
      const handleExport = async () => {
        try {
          await onExport(exportData);
          console.log('📤 Export event handled:', { timestamp: Date.now() });
        } catch (error) {
          console.error('Export callback error:', error);
          setError('Failed to export design');
        }
      };
      
      handleExport();
    }
  }, [exportData, onExport, setError]);

  // Handle back navigation events
  useEffect(() => {
    if (shouldGoBack && onBack) {
      try {
        onBack();
        console.log('🔙 Back navigation event handled:', { timestamp: Date.now() });
      } catch (error) {
        console.error('Back navigation callback error:', error);
        setError('Failed to navigate back');
      }
    }
  }, [shouldGoBack, onBack, setError]);

  // This component renders nothing - it's just for event handling
  return null;
};

export default CanvasEventHandler;