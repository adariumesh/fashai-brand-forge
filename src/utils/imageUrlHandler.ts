// Image URL Handler - Handle expired URLs gracefully
import { logger } from './logger';

export interface ImageUrlCheck {
  isValid: boolean;
  isExpired: boolean;
  shouldShowPlaceholder: boolean;
  errorMessage?: string;
}

export class ImageUrlHandler {
  /**
   * Check if image URL is accessible and handle errors gracefully
   */
  static async checkImageUrl(url: string): Promise<ImageUrlCheck> {
    try {
      // Quick check for obviously expired OpenAI URLs
      if (this.isOpenAIUrl(url)) {
        // OpenAI URLs typically expire after 1 hour
        // We can't easily determine expiry without trying to load them
        const isAccessible = await this.testImageAccess(url);
        if (!isAccessible) {
          return {
            isValid: false,
            isExpired: true,
            shouldShowPlaceholder: true,
            errorMessage: 'This AI-generated image URL has expired. Future generations will be stored permanently.'
          };
        }
      }

      return {
        isValid: true,
        isExpired: false,
        shouldShowPlaceholder: false
      };

    } catch (error) {
      logger.warn('Image URL check failed:', { url: url.substring(0, 50), error });
      
      return {
        isValid: false,
        isExpired: false,
        shouldShowPlaceholder: true,
        errorMessage: 'Unable to load image'
      };
    }
  }

  /**
   * Test if image URL is accessible
   */
  private static async testImageAccess(url: string): Promise<boolean> {
    try {
      const response = await fetch(url, { 
        method: 'HEAD', // Only get headers, not full image
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });
      return response.ok;
    } catch (error) {
      return false;
    }
  }

  /**
   * Check if URL is from OpenAI (likely to expire)
   */
  static isOpenAIUrl(url: string): boolean {
    return url.includes('oaidalleapiprodscus.blob.core.windows.net') ||
           url.includes('openai.com') ||
           url.includes('dalle');
  }

  /**
   * Check if URL is from Supabase Storage (permanent)
   */
  static isSupabaseStorageUrl(url: string): boolean {
    return url.includes('supabase.co/storage/') ||
           url.includes('supabase.in/storage/');
  }

  /**
   * Generate placeholder image URL for expired/broken images
   */
  static getPlaceholderImageUrl(width: number = 512, height: number = 512): string {
    return `https://via.placeholder.com/${width}x${height}/f3f4f6/6b7280?text=Image+Unavailable`;
  }

  /**
   * Get error message for display
   */
  static getErrorMessage(isExpired: boolean, isOpenAI: boolean): string {
    if (isExpired && isOpenAI) {
      return '⚠️ This AI-generated image URL has expired. New images are now stored permanently to prevent this issue.';
    }
    if (isExpired) {
      return '⚠️ This image is no longer available.';
    }
    return '❌ Unable to load image.';
  }
}

/**
 * React hook for handling image URL errors
 */
export const useImageErrorHandler = () => {
  const handleImageError = (
    event: React.SyntheticEvent<HTMLImageElement>,
    originalUrl: string,
    onError?: (message: string) => void
  ) => {
    const img = event.target as HTMLImageElement;
    const isOpenAI = ImageUrlHandler.isOpenAIUrl(originalUrl);
    const isExpired = isOpenAI; // Assume OpenAI URLs are expired if they error
    
    // Set placeholder image
    img.src = ImageUrlHandler.getPlaceholderImageUrl();
    
    // Call error callback with appropriate message
    if (onError) {
      const message = ImageUrlHandler.getErrorMessage(isExpired, isOpenAI);
      onError(message);
    }

    logger.warn('Image failed to load:', {
      originalUrl: originalUrl.substring(0, 50),
      isOpenAI,
      isExpired
    });
  };

  return { handleImageError };
};