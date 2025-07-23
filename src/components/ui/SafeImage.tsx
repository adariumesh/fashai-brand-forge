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

  // Check if URL looks problematic on mount
  useEffect(() => {
    if (ImageUrlHandler.isOpenAIUrl(src)) {
      console.warn('⚠️ Detected potentially expired OpenAI URL:', src.substring(0, 50));
    }
  }, [src]);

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
      {imageError && showErrorMessage && (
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