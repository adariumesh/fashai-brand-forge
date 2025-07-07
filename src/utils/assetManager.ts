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

      // Create asset metadata record using designs table as placeholder
      const assetData = {
        user_id: this.userId,
        prompt: metadata.name || file.name,
        asset_url: publicUrl,
        status: 'draft',
        design_metadata: {
          type: this.determineAssetType(file),
          category: metadata.category || 'uncategorized',
          tags: metadata.tags || [],
          size: file.size,
          original_name: file.name,
          mime_type: file.type,
          upload_date: new Date().toISOString(),
          ...metadata.metadata
        }
      };

      const { data: dbData, error: dbError } = await supabase
        .from('designs')
        .insert(assetData)
        .select()
        .single();

      if (dbError) throw dbError;

      // Convert to AssetMetadata format
      const asset: AssetMetadata = {
        id: dbData.id,
        name: metadata.name || file.name,
        type: this.determineAssetType(file),
        category: metadata.category || 'uncategorized',
        tags: metadata.tags || [],
        url: publicUrl,
        size: file.size,
        created_at: dbData.created_at,
        updated_at: dbData.updated_at,
        user_id: this.userId,
        is_public: metadata.is_public || false,
        usage_count: 0,
        metadata: dbData.design_metadata as Record<string, any>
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
      .from('designs')
      .select('*')
      .order('updated_at', { ascending: false });

    // Apply filters
    if (params.query) {
      query = query.ilike('prompt', `%${params.query}%`);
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
    
    // Convert designs to AssetMetadata format
    return data.map(design => ({
      id: design.id,
      name: design.prompt,
      type: 'image' as const,
      category: 'design',
      tags: design.tags || [],
      url: design.asset_url,
      size: 0,
      created_at: design.created_at,
      updated_at: design.updated_at,
      user_id: design.user_id,
      is_public: design.status === 'published',
      usage_count: 0,
      metadata: design.design_metadata as Record<string, any> || {}
    }));
  }

  /**
   * Get asset by ID
   */
  async getAsset(id: string): Promise<AssetMetadata | null> {
    const { data, error } = await supabase
      .from('designs')
      .select('*')
      .eq('id', id)
      .single();

    if (error) {
      if (error.code === 'PGRST116') return null; // Not found
      throw error;
    }

    return {
      id: data.id,
      name: data.prompt,
      type: 'image' as const,
      category: 'design',
      tags: data.tags || [],
      url: data.asset_url,
      size: 0,
      created_at: data.created_at,
      updated_at: data.updated_at,
      user_id: data.user_id,
      is_public: data.status === 'published',
      usage_count: 0,
      metadata: data.design_metadata as Record<string, any> || {}
    };
  }

  /**
   * Update asset metadata
   */
  async updateAsset(id: string, updates: Partial<AssetMetadata>): Promise<AssetMetadata> {
    const updateData: any = {
      updated_at: new Date().toISOString()
    };

    if (updates.name) updateData.prompt = updates.name;
    if (updates.tags) updateData.tags = updates.tags;
    if (updates.is_public !== undefined) {
      updateData.status = updates.is_public ? 'published' : 'draft';
    }

    const { data, error } = await supabase
      .from('designs')
      .update(updateData)
      .eq('id', id)
      .select()
      .single();

    if (error) throw error;
    
    return {
      id: data.id,
      name: data.prompt,
      type: 'image' as const,
      category: 'design',
      tags: data.tags || [],
      url: data.asset_url,
      size: 0,
      created_at: data.created_at,
      updated_at: data.updated_at,
      user_id: data.user_id,
      is_public: data.status === 'published',
      usage_count: 0,
      metadata: data.design_metadata as Record<string, any> || {}
    };
  }

  /**
   * Delete asset
   */
  async deleteAsset(id: string): Promise<void> {
    const { error } = await supabase
      .from('designs')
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

  private async generateThumbnail(file: File, originalPath: string): Promise<string> {
    // Placeholder implementation
    return originalPath;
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
