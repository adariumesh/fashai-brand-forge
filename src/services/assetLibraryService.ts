import { supabase } from '@/integrations/supabase/client';

export interface AssetItem {
  id: string;
  name: string;
  type: 'icon' | 'graphic' | 'shape' | 'uploaded' | 'vector';
  category: string;
  subcategory?: string;
  tags: string[];
  file_url: string;
  thumbnail_url: string;
  preview_url?: string;
  file_type: 'svg' | 'png' | 'jpg' | 'webp';
  file_size: number;
  dimensions: {
    width: number;
    height: number;
  };
  metadata: {
    color_palette?: string[];
    style?: string;
    complexity?: 'simple' | 'medium' | 'complex';
    license?: string;
    attribution?: string;
  };
  created_at: string;
  updated_at: string;
  user_id?: string;
  is_public: boolean;
  download_count: number;
  like_count: number;
}

export interface AssetCollection {
  id: string;
  name: string;
  description: string;
  category: string;
  asset_count: number;
  thumbnail_url: string;
  assets: AssetItem[];
  created_at: string;
  is_featured: boolean;
}

export interface AssetSearchParams {
  query?: string;
  category?: string;
  subcategory?: string;
  tags?: string[];
  type?: AssetItem['type'];
  style?: string;
  color?: string;
  license?: string;
  page?: number;
  per_page?: number;
  sort_by?: 'popular' | 'recent' | 'name' | 'downloads';
  user_assets_only?: boolean;
}

export interface AssetSearchResponse {
  assets: AssetItem[];
  total: number;
  total_pages: number;
  current_page: number;
}

export class AssetLibraryService {
  /**
   * Search for assets with filters
   */
  async searchAssets(params: AssetSearchParams): Promise<AssetSearchResponse> {
    try {
      let query = supabase
        .from('asset_library')
        .select('*', { count: 'exact' });

      // Apply filters
      if (params.query) {
        query = query.or(
          `name.ilike.%${params.query}%,tags.cs.{${params.query}},category.ilike.%${params.query}%`
        );
      }

      if (params.category) {
        query = query.eq('category', params.category);
      }

      if (params.subcategory) {
        query = query.eq('subcategory', params.subcategory);
      }

      if (params.type) {
        query = query.eq('type', params.type);
      }

      if (params.tags && params.tags.length > 0) {
        query = query.contains('tags', params.tags);
      }

      if (params.user_assets_only) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          query = query.eq('user_id', user.id);
        }
      } else {
        query = query.eq('is_public', true);
      }

      // Apply sorting
      switch (params.sort_by) {
        case 'popular':
          query = query.order('download_count', { ascending: false });
          break;
        case 'recent':
          query = query.order('created_at', { ascending: false });
          break;
        case 'name':
          query = query.order('name', { ascending: true });
          break;
        case 'downloads':
          query = query.order('download_count', { ascending: false });
          break;
        default:
          query = query.order('created_at', { ascending: false });
      }

      // Apply pagination
      const page = params.page || 1;
      const per_page = params.per_page || 30;
      const from = (page - 1) * per_page;
      const to = from + per_page - 1;

      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      return {
        assets: data || [],
        total: count || 0,
        total_pages: Math.ceil((count || 0) / per_page),
        current_page: page
      };
    } catch (error) {
      console.error('Error searching assets:', error);
      throw error;
    }
  }

  /**
   * Get featured asset collections
   */
  async getFeaturedCollections(): Promise<AssetCollection[]> {
    try {
      const { data, error } = await supabase
        .from('asset_collections')
        .select(`
          *,
          asset_library!inner(*)
        `)
        .eq('is_featured', true)
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      return (data || []).map(collection => ({
        ...collection,
        assets: collection.asset_library || []
      }));
    } catch (error) {
      console.error('Error getting featured collections:', error);
      throw error;
    }
  }

  /**
   * Get assets by category
   */
  async getAssetsByCategory(category: string, limit = 20): Promise<AssetItem[]> {
    try {
      const { data, error } = await supabase
        .from('asset_library')
        .select('*')
        .eq('category', category)
        .eq('is_public', true)
        .order('download_count', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting assets by category:', error);
      throw error;
    }
  }

  /**
   * Get popular assets
   */
  async getPopularAssets(limit = 30): Promise<AssetItem[]> {
    try {
      const { data, error } = await supabase
        .from('asset_library')
        .select('*')
        .eq('is_public', true)
        .order('download_count', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting popular assets:', error);
      throw error;
    }
  }

  /**
   * Get recent assets
   */
  async getRecentAssets(limit = 30): Promise<AssetItem[]> {
    try {
      const { data, error } = await supabase
        .from('asset_library')
        .select('*')
        .eq('is_public', true)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting recent assets:', error);
      throw error;
    }
  }

  /**
   * Get user's uploaded assets
   */
  async getUserAssets(userId?: string): Promise<AssetItem[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = userId || user?.id;

      if (!targetUserId) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('asset_library')
        .select('*')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting user assets:', error);
      throw error;
    }
  }

  /**
   * Upload new asset
   */
  async uploadAsset(
    file: File,
    metadata: {
      name: string;
      category: string;
      subcategory?: string;
      tags: string[];
      type: AssetItem['type'];
      is_public?: boolean;
    }
  ): Promise<AssetItem> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      // Upload file to storage
      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = `assets/${user.id}/${fileName}`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('design-assets')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('design-assets')
        .getPublicUrl(filePath);

      // Create thumbnail if needed
      const thumbnailUrl = await this.createThumbnail(publicUrl, file.type);

      // Get file dimensions
      const dimensions = await this.getFileDimensions(file);

      // Save asset metadata to database
      const assetData = {
        name: metadata.name,
        type: metadata.type,
        category: metadata.category,
        subcategory: metadata.subcategory,
        tags: metadata.tags,
        file_url: publicUrl,
        thumbnail_url: thumbnailUrl,
        file_type: fileExt as AssetItem['file_type'],
        file_size: file.size,
        dimensions,
        metadata: {
          license: 'user_uploaded',
          complexity: this.detectComplexity(file.size, dimensions)
        },
        user_id: user.id,
        is_public: metadata.is_public || false,
        download_count: 0,
        like_count: 0
      };

      const { data, error } = await supabase
        .from('asset_library')
        .insert(assetData)
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error uploading asset:', error);
      throw error;
    }
  }

  /**
   * Download asset for canvas use
   */
  async downloadAsset(assetId: string): Promise<{
    url: string;
    type: string;
    dimensions: { width: number; height: number };
    metadata: AssetItem['metadata'];
  }> {
    try {
      // Get asset data
      const { data: asset, error } = await supabase
        .from('asset_library')
        .select('*')
        .eq('id', assetId)
        .single();

      if (error) throw error;
      if (!asset) throw new Error('Asset not found');

      // Increment download count
      await supabase
        .from('asset_library')
        .update({ download_count: asset.download_count + 1 })
        .eq('id', assetId);

      return {
        url: asset.file_url,
        type: asset.file_type,
        dimensions: asset.dimensions,
        metadata: asset.metadata
      };
    } catch (error) {
      console.error('Error downloading asset:', error);
      throw error;
    }
  }

  /**
   * Get asset recommendations based on current canvas
   */
  async getAssetRecommendations(
    canvasColors: string[],
    canvasStyle?: string,
    usedAssets: string[] = []
  ): Promise<AssetItem[]> {
    try {
      let query = supabase
        .from('asset_library')
        .select('*')
        .eq('is_public', true);

      // Exclude already used assets
      if (usedAssets.length > 0) {
        query = query.not('id', 'in', `(${usedAssets.join(',')})`);
      }

      // Filter by style if provided
      if (canvasStyle) {
        query = query.contains('tags', [canvasStyle]);
      }

      const { data, error } = await query
        .order('download_count', { ascending: false })
        .limit(20);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting asset recommendations:', error);
      throw error;
    }
  }

  /**
   * Get all available categories
   */
  async getCategories(): Promise<{ category: string; count: number }[]> {
    try {
      const { data, error } = await supabase
        .from('asset_library')
        .select('category')
        .eq('is_public', true);

      if (error) throw error;

      // Count categories
      const categoryCount: Record<string, number> = {};
      data?.forEach(item => {
        categoryCount[item.category] = (categoryCount[item.category] || 0) + 1;
      });

      return Object.entries(categoryCount).map(([category, count]) => ({
        category,
        count
      }));
    } catch (error) {
      console.error('Error getting categories:', error);
      throw error;
    }
  }

  // Private helper methods

  private async createThumbnail(fileUrl: string, fileType: string): Promise<string> {
    // For now, return the original URL
    // In production, you'd want to create actual thumbnails
    return fileUrl;
  }

  private async getFileDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve) => {
      if (file.type.startsWith('image/')) {
        const img = new Image();
        img.onload = () => {
          resolve({ width: img.width, height: img.height });
        };
        img.onerror = () => {
          resolve({ width: 100, height: 100 }); // Default dimensions
        };
        img.src = URL.createObjectURL(file);
      } else {
        resolve({ width: 100, height: 100 }); // Default for non-images
      }
    });
  }

  private detectComplexity(fileSize: number, dimensions: { width: number; height: number }): 'simple' | 'medium' | 'complex' {
    const totalPixels = dimensions.width * dimensions.height;
    
    if (fileSize < 50000 && totalPixels < 250000) return 'simple';
    if (fileSize < 200000 && totalPixels < 1000000) return 'medium';
    return 'complex';
  }
}

export const assetLibraryService = new AssetLibraryService();