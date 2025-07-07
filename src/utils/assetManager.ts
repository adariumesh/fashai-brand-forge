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
  metadata: Record<string, any>;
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

  constructor() {
    this.initializeUser();
  }

  private async initializeUser() {
    const { data: { user } } = await supabase.auth.getUser();
    this.userId = user?.id || null;
  }

  /**
   * Upload asset to cloud storage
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
        .from('assets')
        .upload(fileName, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('assets')
        .getPublicUrl(fileName);

      // Create thumbnail for images
      let thumbnailUrl: string | undefined;
      if (file.type.startsWith('image/')) {
        thumbnailUrl = await this.generateThumbnail(file, fileName);
      }

      // Get image dimensions
      let dimensions: { width: number; height: number } | undefined;
      if (file.type.startsWith('image/')) {
        dimensions = await this.getImageDimensions(file);
      }

      // Save metadata to database
      const assetData: Partial<AssetMetadata> = {
        name: metadata.name || file.name,
        type: this.determineAssetType(file),
        category: metadata.category || 'uncategorized',
        tags: metadata.tags || [],
        url: publicUrl,
        thumbnail_url: thumbnailUrl,
        size: file.size,
        dimensions,
        user_id: this.userId,
        brand_id: this.currentBrandId,
        is_public: metadata.is_public || false,
        usage_count: 0,
        metadata: {
          original_name: file.name,
          mime_type: file.type,
          upload_date: new Date().toISOString(),
          ...metadata.metadata
        }
      };

      const { data: dbData, error: dbError } = await supabase
        .from('assets')
        .insert(assetData)
        .select()
        .single();

      if (dbError) throw dbError;

      return dbData as AssetMetadata;
    } catch (error) {
      throw new Error(`Asset upload failed: ${error.message}`);
    }
  }

  /**
   * Search and retrieve assets
   */
  async searchAssets(params: AssetSearchParams = {}): Promise<AssetMetadata[]> {
    let query = supabase
      .from('assets')
      .select('*')
      .order('updated_at', { ascending: false });

    // Apply filters
    if (params.query) {
      query = query.or(`name.ilike.%${params.query}%,tags.cs.{${params.query}}`);
    }

    if (params.type) {
      query = query.eq('type', params.type);
    }

    if (params.category) {
      query = query.eq('category', params.category);
    }

    if (params.brand_id) {
      query = query.eq('brand_id', params.brand_id);
    } else if (this.userId) {
      // Show user's assets and public assets
      query = query.or(`user_id.eq.${this.userId},is_public.eq.true`);
    } else {
      // Only public assets for non-authenticated users
      query = query.eq('is_public', true);
    }

    if (params.tags && params.tags.length > 0) {
      query = query.contains('tags', params.tags);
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
    return data as AssetMetadata[];
  }

  /**
   * Get asset by ID
   */
  async getAsset(id: string): Promise<AssetMetadata | null> {
    const { data, error } = await supabase
      .from('assets')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return data as AssetMetadata;
  }

  /**
   * Update asset metadata
   */
  async updateAsset(id: string, updates: Partial<AssetMetadata>): Promise<AssetMetadata> {
    const { data, error } = await supabase
      .from('assets')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    return data as AssetMetadata;
  }

  /**
   * Delete asset
   */
  async deleteAsset(id: string): Promise<void> {
    // Get asset to find storage path
    const asset = await this.getAsset(id);
    if (!asset) throw new Error('Asset not found');

    // Delete from storage
    const urlParts = asset.url.split('/');
    const filePath = urlParts.slice(-2).join('/'); // user_id/filename

    const { error: storageError } = await supabase.storage
      .from('assets')
      .remove([filePath]);

    if (storageError) throw storageError;

    // Delete thumbnail if exists
    if (asset.thumbnail_url) {
      const thumbUrlParts = asset.thumbnail_url.split('/');
      const thumbPath = thumbUrlParts.slice(-2).join('/');
      await supabase.storage.from('assets').remove([thumbPath]);
    }

    // Delete from database
    const { error: dbError } = await supabase
      .from('assets')
      .delete()
      .eq('id', id);

    if (dbError) throw dbError;
  }

  /**
   * Increment usage count
   */
  async recordAssetUsage(id: string): Promise<void> {
    const { error } = await supabase.rpc('increment_asset_usage', { asset_id: id });
    if (error) console.warn('Failed to record asset usage:', error);
  }

  /**
   * Brand management
   */
  async createBrand(brandData: Partial<BrandAssets>): Promise<BrandAssets> {
    if (!this.userId) throw new Error('User must be authenticated');

    const { data, error } = await supabase
      .from('brands')
      .insert({
        ...brandData,
        user_id: this.userId,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .select()
      .single();

    if (error) throw error;
    return data as BrandAssets;
  }

  async getBrand(brandId: string): Promise<BrandAssets | null> {
    const { data, error } = await supabase
      .from('brands')
      .select('*')
      .eq('brand_id', brandId)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null;
      throw error;
    }

    return data as BrandAssets;
  }

  async updateBrand(brandId: string, updates: Partial<BrandAssets>): Promise<BrandAssets> {
    const { data, error } = await supabase
      .from('brands')
      .update({
        ...updates,
        updated_at: new Date().toISOString()
      })
      .eq('brand_id', brandId)
      .select()
      .single();

    if (error) throw error;
    return data as BrandAssets;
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

  private async generateThumbnail(file: File, originalPath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const img = new Image();

      img.onload = async () => {
        // Set thumbnail size
        const maxSize = 200;
        const ratio = Math.min(maxSize / img.width, maxSize / img.height);
        canvas.width = img.width * ratio;
        canvas.height = img.height * ratio;

        // Draw scaled image
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);

        // Convert to blob
        canvas.toBlob(async (blob) => {
          if (!blob) {
            reject(new Error('Failed to generate thumbnail'));
            return;
          }

          try {
            // Upload thumbnail
            const thumbPath = originalPath.replace(/\.[^.]+$/, '_thumb.jpg');
            const { error } = await supabase.storage
              .from('assets')
              .upload(thumbPath, blob);

            if (error) throw error;

            const { data: { publicUrl } } = supabase.storage
              .from('assets')
              .getPublicUrl(thumbPath);

            resolve(publicUrl);
          } catch (error) {
            reject(error);
          }
        }, 'image/jpeg', 0.8);
      };

      img.onerror = () => reject(new Error('Failed to load image for thumbnail'));
      img.src = URL.createObjectURL(file);
    });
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