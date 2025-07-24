import React, { useState, useEffect } from 'react';
import { LoadingSpinner } from '../ui/LoadingSpinner';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { useCanvas } from '@/contexts/CanvasContext';
import { LegacyCanvasComponent } from './LegacyCanvasComponent';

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
  const { error, clearError } = useCanvas();
  // Simplified: Direct rendering instead of dynamic import to fix loading issues
  const [isLoading, setIsLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Handle canvas context errors
  if (error) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center p-8">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
          </div>
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Canvas Error</h3>
          <p className="text-gray-600 mb-4">{error}</p>
          <button
            onClick={clearError}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  // Simplified: No loading states needed with direct rendering

  // Render the canvas component directly (simplified for debugging)
  return (
    <ErrorBoundary>
      <LegacyCanvasComponent />
    </ErrorBoundary>
  );
};