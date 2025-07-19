import React from 'react';

interface LoadingFallbackProps {
  message?: string;
}

export const LoadingFallback: React.FC<LoadingFallbackProps> = ({ 
  message = "Loading..." 
}) => (
  <div className="min-h-screen bg-background flex items-center justify-center">
    <div className="text-center">
      <div className="loading-shimmer w-16 h-16 rounded-full bg-muted mx-auto mb-4"></div>
      <p className="text-muted-foreground text-lg">{message}</p>
    </div>
  </div>
);

export default LoadingFallback;