import { createApi } from 'unsplash-js';

export interface UnsplashPhoto {
  id: string;
  description: string | null;
  altDescription: string | null;
  urls: {
    raw: string;
    full: string;
    regular: string;
    small: string;
    thumb: string;
  };
  user: {
    id: string;
    username: string;
    name: string;
    profileImage: {
      small: string;
      medium: string;
      large: string;
    };
    links: {
      html: string;
    };
  };
  width: number;
  height: number;
  color: string;
  downloads: number;
  likes: number;
  tags: Array<{
    title: string;
  }>;
  links: {
    html: string;
    download: string;
    downloadLocation: string;
  };
}

export interface UnsplashSearchParams {
  query: string;
  page?: number;
  perPage?: number;
  orderBy?: 'latest' | 'oldest' | 'popular';
  collections?: string;
  contentFilter?: 'low' | 'high';
  color?: 'black_and_white' | 'black' | 'white' | 'yellow' | 'orange' | 'red' | 'purple' | 'magenta' | 'green' | 'teal' | 'blue';
  orientation?: 'landscape' | 'portrait' | 'squarish';
}

export interface UnsplashCollection {
  id: string;
  title: string;
  description: string | null;
  totalPhotos: number;
  coverPhoto: UnsplashPhoto;
  user: {
    username: string;
    name: string;
  };
}

export interface UnsplashSearchResult {
  results: UnsplashPhoto[];
  total: number;
  totalPages: number;
}

export class UnsplashService {
  private unsplash: Record<string, unknown> | null = null;
  private accessKey: string;

  constructor() {
    this.accessKey = process.env.VITE_UNSPLASH_ACCESS_KEY || '';
    
    if (!this.accessKey) {
      console.warn('Unsplash access key not configured. Stock photography will be limited.');
      return;
    }

    this.unsplash = createApi({
      accessKey: this.accessKey,
    }) as Record<string, unknown>;
  }

  /**
   * Search for photos based on query
   */
  async searchPhotos(params: UnsplashSearchParams): Promise<UnsplashSearchResult> {
    if (!this.unsplash) {
      throw new Error('Unsplash service not initialized');
    }

    try {
      const unsplashApi = this.unsplash as Record<string, unknown>;
      const searchApi = unsplashApi.search as Record<string, unknown>;
      const result = await (searchApi.getPhotos as Function)({
        query: params.query,
        page: params.page || 1,
        perPage: params.perPage || 20,
        orderBy: params.orderBy || 'relevant',
        color: params.color,
        orientation: params.orientation,
        contentFilter: params.contentFilter || 'low'
      });

      if (result.errors) {
        throw new Error(result.errors.join(', '));
      }

      return {
        results: result.response?.results.map(this.formatPhoto) || [],
        total: result.response?.total || 0,
        totalPages: result.response?.totalPages || 0
      };
    } catch (error) {
      throw new Error(`Unsplash search failed: ${error.message}`);
    }
  }

  /**
   * Get trending/popular photos
   */
  async getTrendingPhotos(params: {
    page?: number;
    perPage?: number;
    orderBy?: 'latest' | 'oldest' | 'popular';
  } = {}): Promise<UnsplashPhoto[]> {
    if (!this.unsplash) {
      throw new Error('Unsplash service not initialized');
    }

    try {
      const unsplashApi = this.unsplash as Record<string, unknown>;
      const photosApi = unsplashApi.photos as Record<string, unknown>;
      const result = await (photosApi.list as Function)({
        page: params.page || 1,
        perPage: params.perPage || 20,
        orderBy: params.orderBy || 'popular'
      });

      if (result.errors) {
        throw new Error(result.errors.join(', '));
      }

      return result.response?.results.map(this.formatPhoto) || [];
    } catch (error) {
      throw new Error(`Failed to get trending photos: ${error.message}`);
    }
  }

  /**
   * Get curated collections
   */
  async getCuratedCollections(params: {
    page?: number;
    perPage?: number;
  } = {}): Promise<UnsplashCollection[]> {
    if (!this.unsplash) {
      throw new Error('Unsplash service not initialized');
    }

    try {
      const unsplashApi = this.unsplash as Record<string, unknown>;
      const collectionsApi = unsplashApi.collections as Record<string, unknown>;
      const result = await (collectionsApi.list as Function)({
        page: params.page || 1,
        perPage: params.perPage || 10
      });

      if (result.errors) {
        throw new Error(result.errors.join(', '));
      }

      return result.response?.results.map(this.formatCollection) || [];
    } catch (error) {
      throw new Error(`Failed to get collections: ${error.message}`);
    }
  }

  /**
   * Get photos from a specific collection
   */
  async getCollectionPhotos(
    collectionId: string,
    params: {
      page?: number;
      perPage?: number;
    } = {}
  ): Promise<UnsplashPhoto[]> {
    if (!this.unsplash) {
      throw new Error('Unsplash service not initialized');
    }

    try {
      const unsplashApi = this.unsplash as Record<string, unknown>;
      const collectionsApi = unsplashApi.collections as Record<string, unknown>;
      const result = await (collectionsApi.getPhotos as Function)({
        collectionId,
        page: params.page || 1,
        perPage: params.perPage || 20
      });

      if (result.errors) {
        throw new Error(result.errors.join(', '));
      }

      return result.response?.results.map(this.formatPhoto) || [];
    } catch (error) {
      throw new Error(`Failed to get collection photos: ${error.message}`);
    }
  }

  /**
   * Get photo details by ID
   */
  async getPhoto(photoId: string): Promise<UnsplashPhoto> {
    if (!this.unsplash) {
      throw new Error('Unsplash service not initialized');
    }

    try {
      const unsplashApi = this.unsplash as Record<string, unknown>;
      const photosApi = unsplashApi.photos as Record<string, unknown>;
      const result = await (photosApi.get as Function)({ photoId });

      if (result.errors) {
        throw new Error(result.errors.join(', '));
      }

      if (!result.response) {
        throw new Error('Photo not found');
      }

      return this.formatPhoto(result.response);
    } catch (error) {
      throw new Error(`Failed to get photo: ${error.message}`);
    }
  }

  /**
   * Track photo download (required for API compliance)
   */
  async trackDownload(photo: UnsplashPhoto): Promise<void> {
    if (!this.unsplash) {
      console.warn('Unsplash service not initialized - download not tracked');
      return;
    }

    try {
      const unsplashApi = this.unsplash as Record<string, unknown>;
      const photosApi = unsplashApi.photos as Record<string, unknown>;
      await (photosApi.trackDownload as Function)({
        downloadLocation: photo.links.downloadLocation
      });
    } catch (error) {
      console.warn('Failed to track download:', error);
    }
  }

  /**
   * Get search suggestions based on query
   */
  async getSearchSuggestions(query: string): Promise<string[]> {
    // This is a simplified implementation - Unsplash doesn't have a direct suggestions API
    // In a real implementation, you might use their search autocomplete or maintain your own list
    const commonTags = [
      'nature', 'landscape', 'city', 'people', 'technology', 'business', 'food', 'fashion',
      'travel', 'abstract', 'pattern', 'texture', 'background', 'wallpaper', 'minimalist',
      'vintage', 'modern', 'colorful', 'black and white', 'portrait', 'architecture',
      'art', 'design', 'creative', 'professional', 'lifestyle', 'workspace', 'coffee',
      'computer', 'mobile', 'web', 'marketing', 'social media', 'celebration', 'party',
      'wedding', 'birthday', 'holiday', 'christmas', 'summer', 'winter', 'spring', 'autumn'
    ];

    return commonTags
      .filter(tag => tag.toLowerCase().includes(query.toLowerCase()))
      .slice(0, 8);
  }

  /**
   * Get photos optimized for design use
   */
  async getDesignPhotos(category: 'backgrounds' | 'textures' | 'patterns' | 'objects' | 'people'): Promise<UnsplashPhoto[]> {
    const searchQueries = {
      backgrounds: 'abstract background wallpaper gradient',
      textures: 'texture material surface pattern',
      patterns: 'geometric pattern design abstract',
      objects: 'objects product design flat lay',
      people: 'people portrait lifestyle business'
    };

    return this.searchPhotos({
      query: searchQueries[category],
      perPage: 20,
      orientation: category === 'backgrounds' ? 'landscape' : undefined
    }).then(result => result.results);
  }

  /**
   * Get photos by color theme
   */
  async getPhotosByColor(
    color: 'black_and_white' | 'black' | 'white' | 'yellow' | 'orange' | 'red' | 'purple' | 'magenta' | 'green' | 'teal' | 'blue',
    query: string = ''
  ): Promise<UnsplashPhoto[]> {
    return this.searchPhotos({
      query: query || 'design',
      color,
      perPage: 20
    }).then(result => result.results);
  }

  /**
   * Get high-resolution download URL with proper attribution tracking
   */
  async getDownloadUrl(photo: UnsplashPhoto, size: 'thumb' | 'small' | 'regular' | 'full' | 'raw' = 'regular'): Promise<string> {
    // Track the download for API compliance
    await this.trackDownload(photo);
    
    // Return the appropriate size URL
    return photo.urls[size];
  }

  /**
   * Generate attribution text for a photo
   */
  getAttributionText(photo: UnsplashPhoto): string {
    return `Photo by ${photo.user.name} on Unsplash`;
  }

  /**
   * Generate attribution HTML link
   */
  getAttributionLink(photo: UnsplashPhoto): string {
    return `Photo by <a href="${photo.user.links.html}?utm_source=your_app&utm_medium=referral">${photo.user.name}</a> on <a href="https://unsplash.com/?utm_source=your_app&utm_medium=referral">Unsplash</a>`;
  }

  /**
   * Check if service is properly configured
   */
  isConfigured(): boolean {
    return !!this.accessKey && !!this.unsplash;
  }

  /**
   * Get popular search terms for design
   */
  getPopularDesignSearches(): string[] {
    return [
      'abstract background',
      'geometric pattern',
      'minimal workspace',
      'colorful texture',
      'business people',
      'technology concept',
      'creative design',
      'modern architecture',
      'nature landscape',
      'urban city',
      'flat lay objects',
      'gradient background',
      'black and white',
      'vintage style',
      'professional portrait',
      'startup team',
      'coffee workspace',
      'digital device',
      'social media',
      'marketing concept'
    ];
  }

  /**
   * Search photos with smart suggestions
   */
  async smartSearch(query: string): Promise<{
    photos: UnsplashPhoto[];
    suggestions: string[];
    total: number;
  }> {
    const [searchResult, suggestions] = await Promise.all([
      this.searchPhotos({ query, perPage: 20 }),
      this.getSearchSuggestions(query)
    ]);

    return {
      photos: searchResult.results,
      suggestions,
      total: searchResult.total
    };
  }

  // Private helper methods
  private formatPhoto(photo: Record<string, unknown>): UnsplashPhoto {
    return {
      id: photo.id,
      description: photo.description,
      altDescription: photo.alt_description,
      urls: {
        raw: photo.urls.raw,
        full: photo.urls.full,
        regular: photo.urls.regular,
        small: photo.urls.small,
        thumb: photo.urls.thumb
      },
      user: {
        id: photo.user.id,
        username: photo.user.username,
        name: photo.user.name,
        profileImage: {
          small: photo.user.profile_image.small,
          medium: photo.user.profile_image.medium,
          large: photo.user.profile_image.large
        },
        links: {
          html: photo.user.links.html
        }
      },
      width: photo.width,
      height: photo.height,
      color: photo.color,
      downloads: photo.downloads || 0,
      likes: photo.likes || 0,
      tags: photo.tags?.map((tag: Record<string, unknown>) => ({ title: tag.title as string })) || [],
      links: {
        html: photo.links.html,
        download: photo.links.download,
        downloadLocation: photo.links.download_location
      }
    };
  }

  private formatCollection(collection: Record<string, unknown>): UnsplashCollection {
    return {
      id: collection.id,
      title: collection.title,
      description: collection.description,
      totalPhotos: collection.total_photos,
      coverPhoto: this.formatPhoto(collection.cover_photo as Record<string, unknown>),
      user: {
        username: collection.user.username,
        name: collection.user.name
      }
    };
  }
}