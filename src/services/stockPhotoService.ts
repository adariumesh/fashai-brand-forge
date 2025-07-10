import { supabase } from '@/integrations/supabase/client';

export interface StockPhoto {
  id: string;
  description: string;
  alt_description: string;
  urls: {
    raw: string;
    full: string;
    regular: string;
    small: string;
    thumb: string;
  };
  user: {
    id: string;
    name: string;
    username: string;
    portfolio_url?: string;
    bio?: string;
    profile_image: {
      small: string;
      medium: string;
      large: string;
    };
  };
  width: number;
  height: number;
  color: string;
  blur_hash?: string;
  likes: number;
  download_url: string;
  created_at: string;
  updated_at: string;
}

export interface StockPhotoSearchParams {
  query: string;
  page?: number;
  per_page?: number;
  order_by?: 'latest' | 'oldest' | 'popular';
  color?: string;
  orientation?: 'landscape' | 'portrait' | 'squarish';
  category?: string;
  min_width?: number;
  min_height?: number;
}

export interface StockPhotoSearchResponse {
  total: number;
  total_pages: number;
  results: StockPhoto[];
}

export class StockPhotoService {
  private readonly UNSPLASH_BASE_URL = 'https://api.unsplash.com';
  private readonly PEXELS_BASE_URL = 'https://api.pexels.com/v1';
  
  private async getUnsplashAccessKey(): Promise<string> {
    // In production, store this in environment variables
    const { data } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'unsplash_access_key')
      .single();
    
    return data?.value || process.env.NEXT_PUBLIC_UNSPLASH_ACCESS_KEY || '';
  }

  private async getPexelsAccessKey(): Promise<string> {
    // In production, store this in environment variables
    const { data } = await supabase
      .from('app_settings')
      .select('value')
      .eq('key', 'pexels_access_key')
      .single();
    
    return data?.value || process.env.NEXT_PUBLIC_PEXELS_ACCESS_KEY || '';
  }

  /**
   * Search for stock photos using Unsplash API
   */
  async searchUnsplash(params: StockPhotoSearchParams): Promise<StockPhotoSearchResponse> {
    try {
      const accessKey = await this.getUnsplashAccessKey();
      if (!accessKey) {
        throw new Error('Unsplash access key not configured');
      }

      const url = new URL(`${this.UNSPLASH_BASE_URL}/search/photos`);
      url.searchParams.append('query', params.query);
      url.searchParams.append('page', (params.page || 1).toString());
      url.searchParams.append('per_page', (params.per_page || 30).toString());
      url.searchParams.append('order_by', params.order_by || 'popular');
      
      if (params.color) url.searchParams.append('color', params.color);
      if (params.orientation) url.searchParams.append('orientation', params.orientation);
      if (params.category) url.searchParams.append('category', params.category);

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Client-ID ${accessKey}`,
          'Accept-Version': 'v1'
        }
      });

      if (!response.ok) {
        throw new Error(`Unsplash API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        total: data.total,
        total_pages: data.total_pages,
        results: data.results.map(this.transformUnsplashPhoto)
      };
    } catch (error) {
      console.error('Error searching Unsplash:', error);
      throw error;
    }
  }

  /**
   * Search for stock photos using Pexels API
   */
  async searchPexels(params: StockPhotoSearchParams): Promise<StockPhotoSearchResponse> {
    try {
      const accessKey = await this.getPexelsAccessKey();
      if (!accessKey) {
        throw new Error('Pexels access key not configured');
      }

      const url = new URL(`${this.PEXELS_BASE_URL}/search`);
      url.searchParams.append('query', params.query);
      url.searchParams.append('page', (params.page || 1).toString());
      url.searchParams.append('per_page', (params.per_page || 30).toString());
      
      if (params.orientation) url.searchParams.append('orientation', params.orientation);
      if (params.min_width) url.searchParams.append('min_width', params.min_width.toString());
      if (params.min_height) url.searchParams.append('min_height', params.min_height.toString());

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': accessKey
        }
      });

      if (!response.ok) {
        throw new Error(`Pexels API error: ${response.status}`);
      }

      const data = await response.json();
      
      return {
        total: data.total_results,
        total_pages: Math.ceil(data.total_results / (params.per_page || 30)),
        results: data.photos.map(this.transformPexelsPhoto)
      };
    } catch (error) {
      console.error('Error searching Pexels:', error);
      throw error;
    }
  }

  /**
   * Search multiple stock photo services and combine results
   */
  async searchMultipleServices(params: StockPhotoSearchParams): Promise<StockPhotoSearchResponse> {
    try {
      const [unsplashResults, pexelsResults] = await Promise.allSettled([
        this.searchUnsplash(params),
        this.searchPexels(params)
      ]);

      const combinedResults: StockPhoto[] = [];
      let totalResults = 0;

      if (unsplashResults.status === 'fulfilled') {
        combinedResults.push(...unsplashResults.value.results);
        totalResults += unsplashResults.value.total;
      }

      if (pexelsResults.status === 'fulfilled') {
        combinedResults.push(...pexelsResults.value.results);
        totalResults += pexelsResults.value.total;
      }

      // Shuffle results to mix sources
      const shuffledResults = this.shuffleArray(combinedResults);

      return {
        total: totalResults,
        total_pages: Math.ceil(totalResults / (params.per_page || 30)),
        results: shuffledResults.slice(0, params.per_page || 30)
      };
    } catch (error) {
      console.error('Error searching multiple services:', error);
      throw error;
    }
  }

  /**
   * Get curated photo collections for different categories
   */
  async getCuratedCollections(): Promise<{ category: string; photos: StockPhoto[] }[]> {
    const categories = [
      'nature',
      'business',
      'technology',
      'food',
      'travel',
      'lifestyle',
      'abstract',
      'minimal'
    ];

    const collections = await Promise.allSettled(
      categories.map(async (category) => {
        const results = await this.searchMultipleServices({
          query: category,
          per_page: 12,
          order_by: 'popular'
        });
        return {
          category,
          photos: results.results
        };
      })
    );

    return collections
      .filter((result): result is PromiseFulfilledResult<{ category: string; photos: StockPhoto[] }> => 
        result.status === 'fulfilled'
      )
      .map(result => result.value);
  }

  /**
   * Download and prepare image for canvas use
   */
  async downloadImageForCanvas(photo: StockPhoto, quality: 'thumb' | 'small' | 'regular' = 'regular'): Promise<{
    url: string;
    width: number;
    height: number;
    attribution: string;
  }> {
    try {
      const imageUrl = photo.urls[quality];
      
      // Track download for attribution
      await this.trackDownload(photo);

      return {
        url: imageUrl,
        width: photo.width,
        height: photo.height,
        attribution: `Photo by ${photo.user.name} on ${this.getPhotoSource(photo.id)}`
      };
    } catch (error) {
      console.error('Error downloading image for canvas:', error);
      throw error;
    }
  }

  /**
   * Get trending/popular photos
   */
  async getTrendingPhotos(category?: string): Promise<StockPhoto[]> {
    const params: StockPhotoSearchParams = {
      query: category || 'popular',
      per_page: 30,
      order_by: 'popular'
    };

    const results = await this.searchMultipleServices(params);
    return results.results;
  }

  /**
   * Get photo recommendations based on current canvas content
   */
  async getPhotoRecommendations(canvasColors: string[], canvasTheme?: string): Promise<StockPhoto[]> {
    const query = canvasTheme || 'design';
    const color = canvasColors[0] || undefined;

    const results = await this.searchMultipleServices({
      query,
      color,
      per_page: 20,
      order_by: 'popular'
    });

    return results.results;
  }

  // Private helper methods

  private transformUnsplashPhoto(photo: UnsplashPhoto): StockPhoto {
    return {
      id: `unsplash_${photo.id}`,
      description: photo.description || photo.alt_description || '',
      alt_description: photo.alt_description || '',
      urls: photo.urls,
      user: {
        id: photo.user.id,
        name: photo.user.name,
        username: photo.user.username,
        portfolio_url: photo.user.portfolio_url,
        bio: photo.user.bio,
        profile_image: photo.user.profile_image
      },
      width: photo.width,
      height: photo.height,
      color: photo.color,
      blur_hash: photo.blur_hash,
      likes: photo.likes,
      download_url: photo.links.download,
      created_at: photo.created_at,
      updated_at: photo.updated_at
    };
  }

  private transformPexelsPhoto(photo: PexelsPhoto): StockPhoto {
    return {
      id: `pexels_${photo.id}`,
      description: photo.alt || `Photo by ${photo.photographer}`,
      alt_description: photo.alt || '',
      urls: {
        raw: photo.src.original,
        full: photo.src.original,
        regular: photo.src.large,
        small: photo.src.medium,
        thumb: photo.src.small
      },
      user: {
        id: photo.photographer_id?.toString() || photo.photographer,
        name: photo.photographer,
        username: photo.photographer,
        portfolio_url: photo.photographer_url,
        profile_image: {
          small: photo.photographer_url,
          medium: photo.photographer_url,
          large: photo.photographer_url
        }
      },
      width: photo.width,
      height: photo.height,
      color: photo.avg_color || '#000000',
      likes: 0,
      download_url: photo.src.original,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }

  private getPhotoSource(photoId: string): string {
    if (photoId.startsWith('unsplash_')) return 'Unsplash';
    if (photoId.startsWith('pexels_')) return 'Pexels';
    return 'Stock Photo';
  }

  private async trackDownload(photo: StockPhoto): Promise<void> {
    try {
      // Track download in analytics
      await supabase
        .from('stock_photo_downloads')
        .insert({
          photo_id: photo.id,
          photo_source: this.getPhotoSource(photo.id),
          photographer: photo.user.name,
          download_url: photo.download_url,
          downloaded_at: new Date().toISOString()
        });
    } catch (error) {
      console.error('Error tracking download:', error);
      // Don't throw - this is just for analytics
    }
  }
}

export const stockPhotoService = new StockPhotoService();