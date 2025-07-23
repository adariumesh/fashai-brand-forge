import React, { useState, useEffect } from 'react';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { useCanvas } from '@/contexts/CanvasContext';

// CRITICAL FIX: Remove React.lazy to eliminate serialization issues
// Use regular dynamic import with state management instead

interface LazyCanvasLoaderProps {
  // No props needed anymore
}

/**
 * Dynamic Canvas Loader - Bundle optimization without React.lazy
 * 
 * Features:
 * - Dynamically loads canvas components only when needed
 * - Reduces initial bundle size
 * - Professional loading states
 * - Error boundaries for graceful failures
 * - No serialization issues
 * 
 * Performance Impact:
 * - Splits canvas code into separate chunk via dynamic import
 * - Loads only when canvas is actually needed
 * - Maintains UX with skeleton loading
 */
export const LazyCanvasLoader: React.FC<LazyCanvasLoaderProps> = () => {
  const { currentDesign, error, clearError } = useCanvas();
  const [CanvasComponent, setCanvasComponent] = useState<React.ComponentType<any> | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Dynamically import the canvas component
  useEffect(() => {
    const loadCanvasComponent = async () => {
      try {
        setIsLoading(true);
        setLoadError(null);
        
        // Dynamic import of new professional canvas
        const module = await import('./ProfessionalCanvas');
        setCanvasComponent(() => module.ProfessionalCanvas);
      } catch (error) {
        console.error('Failed to load canvas component:', error);
        setLoadError('Failed to load canvas component');
      } finally {
        setIsLoading(false);
      }
    };

    loadCanvasComponent();
  }, []);

  // Show loading skeleton while component loads
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <CanvasLoadingSkeleton />
      </div>
    );
  }

  // Show error if component failed to load
  if (loadError || !CanvasComponent) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-2">Canvas Loading Error</h3>
            <p className="text-gray-600 mb-4">Unable to load the canvas editor. Please refresh the page to try again.</p>
            <div className="space-y-2">
              <button 
                onClick={() => window.location.reload()}
                className="px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700 mr-2"
              >
                Try Again
              </button>
              <button 
                onClick={() => window.location.reload()} 
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              >
                Refresh Page
              </button>
            </div>
            {(error || loadError) && (
              <p className="text-sm text-red-600 mt-2">{error || loadError}</p>
            )}
          </div>
        </div>
      </div>
    );
  }

  // Render the dynamically loaded component
  return (
    <div className="min-h-screen bg-gray-50">
      <ErrorBoundary
        fallback={
          <div className="flex items-center justify-center min-h-screen bg-gray-50">
            <div className="text-center p-8 bg-white rounded-lg shadow-lg max-w-md">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Canvas Runtime Error</h3>
              <p className="text-gray-600 mb-4">The canvas editor encountered an error. Please refresh to try again.</p>
              <button 
                onClick={() => window.location.reload()} 
                className="px-4 py-2 bg-purple-600 text-white rounded hover:bg-purple-700"
              >
                Refresh Page
              </button>
            </div>
          </div>
        }
      >
        <CanvasComponent />
      </ErrorBoundary>
    </div>
  );
};

/**
 * Canvas Loading Skeleton - Professional loading state
 * Maintains layout while canvas loads asynchronously
 */
const CanvasLoadingSkeleton: React.FC = () => {
  return (
    <div className="h-full flex flex-col bg-gray-100">
      {/* Header Skeleton */}
      <div className="bg-white border-b border-gray-200 p-4">
        <div className="flex items-center justify-between">
          <div className="h-6 bg-gray-200 rounded w-32 animate-pulse"></div>
          <div className="flex items-center gap-4">
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <div key={i} className="w-6 h-6 rounded-full bg-gray-200 animate-pulse"></div>
              ))}
            </div>
            <div className="h-8 bg-purple-200 rounded w-24 animate-pulse"></div>
          </div>
        </div>
      </div>
      
      {/* Main Content Skeleton */}
      <div className="flex-1 flex overflow-hidden">
        {/* Canvas Area */}
        <div className="flex-1 bg-gray-50 flex flex-col">
          <div className="flex-1 flex items-center justify-center p-8">
            <div className="relative">
              <div className="w-96 h-96 bg-gray-200 rounded-lg animate-pulse flex items-center justify-center">
                <LoadingSpinner />
              </div>
            </div>
          </div>
          
          {/* Side Toggle Skeleton */}
          <div className="flex justify-center py-4">
            <div className="flex bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="w-20 h-8 bg-gray-200 animate-pulse"></div>
              <div className="w-20 h-8 bg-gray-200 animate-pulse"></div>
            </div>
          </div>
          
          {/* Zoom Controls Skeleton */}
          <div className="absolute bottom-6 left-6 flex items-center bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden">
            <div className="w-8 h-8 bg-gray-200 animate-pulse"></div>
            <div className="w-12 h-8 bg-gray-200 animate-pulse"></div>
            <div className="w-8 h-8 bg-gray-200 animate-pulse"></div>
            <div className="w-8 h-8 bg-gray-200 animate-pulse"></div>
          </div>
        </div>
        
        {/* Layer Controls Skeleton */}
        <div className="w-80 bg-white border-l border-gray-200 flex flex-col">
          <div className="p-4 border-b border-gray-200">
            <div className="h-6 bg-gray-200 rounded w-24 animate-pulse mb-4"></div>
            <div className="space-y-2">
              <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
              <div className="h-8 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
          
          <div className="flex-1 p-4">
            <div className="h-6 bg-gray-200 rounded w-16 animate-pulse mb-4"></div>
            <div className="space-y-3">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-12 bg-gray-100 rounded border border-gray-200 animate-pulse"></div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LazyCanvasLoader;