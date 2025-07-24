// DEPRECATED: Image URL Handler - No longer needed with permanent storage
// All images are now stored as permanent URLs, no expiry checking required

export interface ImageUrlCheck {
  isValid: boolean;
  isExpired: boolean;
  shouldShowPlaceholder: boolean;
  errorMessage?: string;
  reason?: string;
}

export class ImageUrlHandler {
  /**
   * DEPRECATED: All images are now permanent, no checking needed
   */
  static async checkImageUrl(url: string): Promise<ImageUrlCheck> {
    // Always return valid since we use permanent URLs now
    return {
      isValid: true,
      isExpired: false,
      shouldShowPlaceholder: false,
      reason: 'permanent_storage'
    };
  }

  /**
   * DEPRECATED: Check if URL is from OpenAI - not needed anymore
   */
  static isOpenAIUrl(url: string): boolean {
    return false; // We don't use OpenAI URLs anymore
  }

  /**
   * Check if URL is from Supabase Storage (permanent)
   */
  static isSupabaseStorageUrl(url: string): boolean {
    return url.includes('supabase.co/storage/') ||
           url.includes('supabase.in/storage/');
  }
}

/**
 * DEPRECATED: React hook for handling image URL errors - simplified for permanent URLs
 */
export const useImageErrorHandler = () => {
  const handleImageError = (
    event: React.SyntheticEvent<HTMLImageElement>,
    originalUrl: string,
    onError?: (message: string) => void
  ) => {
    // Simple error handling for permanent URLs
    if (onError) {
      onError('Failed to load image');
    }
    
    console.warn('Image failed to load (permanent URL):', originalUrl.substring(0, 50));
  };

  return { handleImageError };
};