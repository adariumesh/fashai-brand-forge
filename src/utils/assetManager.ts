import { supabase } from '@/integrations/supabase/client';

export interface AssetMetadata {
  id: string;
  name: string;
  type: 'image' | 'svg' | 'font' | 'color' | 'brand_logo';
  category: string;
  tags: string[];
  url: string;
  thumbnail_url?: string;
  size: number;
  dimensions?: { width: number; height: number };
  created_at: string;
  updated_at: string;
  user_id?: string;
  brand_id?: string;
  is_public: boolean;
  usage_count: number;
  metadata: Record<string, unknown>;
}

export interface BrandAssets {
  brand_id: string;
  brand_name: string;
  primary_colors: string[];
  secondary_colors: string[];
  fonts: { name: string; url: string; type: 'primary' | 'secondary' | 'accent' }[];
  logos: AssetMetadata[];
  style_guide?: string;
  created_at: string;
  updated_at: string;
}

export interface AssetSearchParams {
  query?: string;
  type?: AssetMetadata['type'];
  category?: string;
  tags?: string[];
  brand_id?: string;
  limit?: number;
  offset?: number;
}

export class AssetManager {
  private userId: string | null = null;
  private currentBrandId: string | null = null;

  constructor(userId: string | null) {
    this.userId = userId;
  }

  /**
   * Upload asset to cloud storage (placeholder implementation)
   */
  async uploadAsset(
    file: File, 
    metadata: Partial<AssetMetadata>
  ): Promise<AssetMetadata> {
    if (!this.userId) {
      throw new Error('User must be authenticated to upload assets');
    }

    try {
      // Generate unique filename
      const fileExt = file.name.split('.').pop();
      const fileName = `${this.userId}/${Date.now()}-${Math.random().toString(36).substr(2, 9)}.${fileExt}`;
      
      // Upload to Supabase storage
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('design-assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('design-assets')
        .getPublicUrl(fileName);

      // Get image dimensions
      const dimensions = await this.getImageDimensions(file);

      // Create asset metadata record in the new 'assets' table
      const assetData = {
        user_id: this.userId,
        name: metadata.name || file.name,
        type: this.determineAssetType(file),
        category: metadata.category || 'uncategorized',
        tags: metadata.tags || [],
        url: publicUrl,
        thumbnail_url: await this.generateThumbnail(file, publicUrl),
        size: file.size,
        dimensions: dimensions,
        is_public: metadata.is_public || false,
        metadata: metadata.metadata || {}
      };

      const { data: dbData, error: dbError } = await supabase
        .from('assets')
        .insert(assetData)
        .select()
        .single();

      if (dbError) throw dbError;

      // Convert to AssetMetadata format
      const asset: AssetMetadata = {
        id: dbData.id,
        name: dbData.name,
        type: dbData.type,
        category: dbData.category,
        tags: dbData.tags || [],
        url: dbData.url,
        thumbnail_url: dbData.thumbnail_url,
        size: dbData.size,
        dimensions: dbData.dimensions,
        created_at: dbData.created_at,
        updated_at: dbData.updated_at,
        user_id: dbData.user_id,
        brand_id: dbData.brand_id,
        is_public: dbData.is_public,
        usage_count: dbData.usage_count,
        metadata: dbData.metadata || {}
      };

      return asset;
    } catch (error) {
      throw new Error(`Asset upload failed: ${error.message}`);
    }
  }

  /**
   * Search and retrieve assets (using designs table)
   */
  async searchAssets(params: AssetSearchParams = {}): Promise<AssetMetadata[]> {
    let query = supabase
      .from('assets')
      .select('*')
      .order('created_at', { ascending: false });

    // Apply filters
    if (params.query) {
      query = query.ilike('name', `%${params.query}%`);
    }

    if (params.type) {
      query = query.eq('type', params.type);
    }

    if (params.category) {
      query = query.eq('category', params.category);
    }

    if (params.tags && params.tags.length > 0) {
      query = query.overlaps('tags', params.tags);
    }

    if (params.brand_id) {
      query = query.eq('brand_id', params.brand_id);
    }

    if (this.userId) {
      query = query.eq('user_id', this.userId);
    }

    // Pagination
    if (params.limit) {
      query = query.limit(params.limit);
    }

    if (params.offset) {
      query = query.range(params.offset, params.offset + (params.limit || 50) - 1);
    }

    const { data, error } = await query;

    if (error) throw error;
    
    // Convert to AssetMetadata format
    return data.map(asset => ({
      id: asset.id,
      name: asset.name,
      type: asset.type,
      category: asset.category,
      tags: asset.tags || [],
      url: asset.url,
      thumbnail_url: asset.thumbnail_url,
      size: asset.size,
      dimensions: asset.dimensions,
      created_at: asset.created_at,
      updated_at: asset.updated_at,
      user_id: asset.user_id,
      brand_id: asset.brand_id,
      is_public: asset.is_public,
      usage_count: asset.usage_count,
      metadata: asset.metadata || {}
    }));

  /**
   * Get asset by ID
   */
  async getAsset(id: string): Promise<AssetMetadata | null> {
    const { data: asset, error } = await supabase
      .from('assets')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return {
      id: asset.id,
      name: asset.name,
      type: asset.type,
      category: asset.category,
      tags: asset.tags || [],
      url: asset.url,
      thumbnail_url: asset.thumbnail_url,
      size: asset.size,
      dimensions: asset.dimensions,
      created_at: asset.created_at,
      updated_at: asset.updated_at,
      user_id: asset.user_id,
      brand_id: asset.brand_id,
      is_public: asset.is_public,
      usage_count: asset.usage_count,
      metadata: asset.metadata || {}
    };

  /**
   * Update asset metadata
   */
  async updateAsset(id: string, updates: Partial<AssetMetadata>): Promise<AssetMetadata> {
    const updateData: Partial<AssetMetadata> = {
      updated_at: new Date().toISOString()
    };

    if (updates.name) updateData.name = updates.name;
    if (updates.type) updateData.type = updates.type;
    if (updates.category) updateData.category = updates.category;
    if (updates.tags) updateData.tags = updates.tags;
    if (updates.url) updateData.url = updates.url;
    if (updates.thumbnail_url) updateData.thumbnail_url = updates.thumbnail_url;
    if (updates.size) updateData.size = updates.size;
    if (updates.dimensions) updateData.dimensions = updates.dimensions;
    if (updates.user_id) updateData.user_id = updates.user_id;
    if (updates.brand_id) updateData.brand_id = updates.brand_id;
    if (updates.is_public !== undefined) updateData.is_public = updates.is_public;
    if (updates.usage_count) updateData.usage_count = updates.usage_count;
    if (updates.metadata) updateData.metadata = updates.metadata;

    const { data: asset, error } = await supabase
      .from('assets')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    
    return {
      id: asset.id,
      name: asset.name,
      type: asset.type,
      category: asset.category,
      tags: asset.tags || [],
      url: asset.url,
      thumbnail_url: asset.thumbnail_url,
      size: asset.size,
      dimensions: asset.dimensions,
      created_at: asset.created_at,
      updated_at: asset.updated_at,
      user_id: asset.user_id,
      brand_id: asset.brand_id,
      is_public: asset.is_public,
      usage_count: asset.usage_count,
      metadata: asset.metadata || {}
    };

  /**
   * Delete asset
   */
  async deleteAsset(id: string): Promise<void> {
    const { error } = await supabase
      .from('assets')
      .delete()
      .eq('id', id);

    if (error) throw error;
  }

  /**
   * Record asset usage (placeholder)
   */
  async recordAssetUsage(id: string): Promise<void> {
    console.log('Recording asset usage for:', id);
    // Placeholder implementation
  }

  /**
   * Set current brand context
   */
  setCurrentBrand(brandId: string) {
    this.currentBrandId = brandId;
  }

  getCurrentBrand(): string | null {
    return this.currentBrandId;
  }

  // Private helper methods
  private determineAssetType(file: File): AssetMetadata['type'] {
    if (file.type.startsWith('image/svg')) return 'svg';
    if (file.type.startsWith('image/')) return 'image';
    if (file.type.startsWith('font/') || file.name.match(/\.(ttf|otf|woff|woff2)$/)) return 'font';
    return 'image'; // Default fallback
  }

  private async generateThumbnail(file: File, originalUrl: string): Promise<string> {
    // For simplicity, we'll just return the original URL for now.
    // In a real application, you'd use an image processing library or service
    // (e.g., ImageKit, Cloudinary, or a server-side function) to create a thumbnail.
    return originalUrl;
  }

  private async getImageDimensions(file: File): Promise<{ width: number; height: number }> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        resolve({ width: img.naturalWidth, height: img.naturalHeight });
        URL.revokeObjectURL(img.src);
      };
      img.onerror = () => reject(new Error('Failed to get image dimensions'));
      img.src = URL.createObjectURL(file);
    });
  }
}
