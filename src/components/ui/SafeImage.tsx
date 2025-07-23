// Safe Image Component - Handles expired URLs gracefully
import React, { useState, useEffect } from 'react';
import { ImageUrlHandler, useImageErrorHandler } from '@/utils/imageUrlHandler';
import { AlertCircle } from 'lucide-react';

interface SafeImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  alt: string;
  fallbackText?: string;
  showErrorMessage?: boolean;
  onUrlExpired?: (message: string) => void;
}

export const SafeImage: React.FC<SafeImageProps> = ({
  src,
  alt,
  fallbackText,
  showErrorMessage = false,
  onUrlExpired,
  className = '',
  ...props
}) => {
  const [imageError, setImageError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { handleImageError } = useImageErrorHandler();

  const handleLoad = () => {
    setIsLoading(false);
    setImageError(null);
  };

  const handleError = (event: React.SyntheticEvent<HTMLImageElement>) => {
    setIsLoading(false);
    handleImageError(event, src, (message) => {
      setImageError(message);
      if (onUrlExpired) {
        onUrlExpired(message);
      }
    });
  };

  // Check if URL looks problematic on mount and proactively validate
  useEffect(() => {
    if (ImageUrlHandler.isOpenAIUrl(src)) {
      console.warn('⚠️ Detected potentially expired OpenAI URL:', src.substring(0, 50));
      
      // Proactively check URL validity
      ImageUrlHandler.checkImageUrl(src).then((result) => {
        if (!result.isValid && result.reason === 'expired') {
          setImageError('This image URL has expired. Please regenerate the design.');
          if (onUrlExpired) {
            onUrlExpired('Image URL has expired and needs to be regenerated');
          }
        }
      }).catch((error) => {
        console.error('Failed to validate image URL:', error);
      });
    }
  }, [src, onUrlExpired]);

  // Show fallback UI if image has critical error (like expired URL)
  if (imageError && imageError.includes('expired')) {
    return (
      <div className={`relative ${className} bg-gray-100 border-2 border-dashed border-gray-300 flex flex-col items-center justify-center text-center p-4`}>
        <AlertCircle className="w-8 h-8 text-gray-400 mb-2" />
        <p className="text-sm text-gray-600 mb-2">Image URL Expired</p>
        <p className="text-xs text-gray-500">
          {fallbackText || 'Please regenerate this design to get a new image'}
        </p>
      </div>
    );
  }

  return (
    <div className="relative">
      <img
        src={src}
        alt={alt}
        onLoad={handleLoad}
        onError={handleError}
        className={`${className} ${isLoading ? 'opacity-50' : ''}`}
        {...props}
      />
      
      {/* Loading indicator */}
      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 animate-pulse">
          <div className="text-gray-400 text-sm">Loading...</div>
        </div>
      )}

      {/* Error message overlay */}
      {imageError && showErrorMessage && !imageError.includes('expired') && (
        <div className="absolute bottom-0 left-0 right-0 bg-red-50 border border-red-200 rounded-b p-2">
          <div className="flex items-center gap-2 text-red-700 text-xs">
            <AlertCircle className="w-3 h-3 flex-shrink-0" />
            <span>{imageError}</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default SafeImage;