// Streamlined Image Component - No more temporary URL checking needed
// All images are now stored as permanent URLs, so no expiry logic required
import React, { useState } from 'react';
import { AlertCircle } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackText?: string;
  showErrorMessage?: boolean;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackText,
  showErrorMessage = false,
  className = '',
  ...props
}) => {
  const [imageError, setImageError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const handleLoad = () => {
    setIsLoading(false);
    setImageError(null);
  };

  const handleError = () => {
    setIsLoading(false);
    setImageError('Failed to load image');
  };

  if (imageError) {
    return (
      <div className={`flex items-center justify-center bg-gray-100 text-gray-500 ${className}`} {...props}>
        <div className="text-center p-4">
          <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
          {showErrorMessage && (
            <p className="text-sm">{imageError}</p>
          )}
          {fallbackText && (
            <p className="text-xs text-gray-400 mt-1">{fallbackText}</p>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="relative">
      {isLoading && (
        <div className={`absolute inset-0 flex items-center justify-center bg-gray-100 ${className}`}>
          <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
        </div>
      )}
      <img
        src={src}
        alt={alt}
        className={className}
        onLoad={handleLoad}
        onError={handleError}
        style={isLoading ? { opacity: 0 } : { opacity: 1 }}
        {...props}
      />
    </div>
  );
};