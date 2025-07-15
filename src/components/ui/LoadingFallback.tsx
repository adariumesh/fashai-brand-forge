import React from 'react';

interface LoadingFallbackProps {
  message?: string;
}

export const LoadingFallback: React.FC<LoadingFallbackProps> = ({ 
  message = "Loading..." 
}) => (
  <div className="min-h-screen bg-[var(--color-background)] flex items-center justify-center">
    <div className="text-center">
      <div className="loading-shimmer w-16 h-16 rounded-full bg-[var(--color-surface)] mx-auto mb-4"></div>
      <p className="text-[var(--color-text-secondary)] text-lg">{message}</p>
    </div>
  </div>
);

export default LoadingFallback;