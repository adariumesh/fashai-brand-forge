// Design Service - Real database integration for saving/loading designs
import { supabase } from '@/integrations/supabase/client';
import { User } from '@supabase/supabase-js';
import { logger } from '@/utils/logger';

export interface SavedDesign {
  id: string;
  user_id: string;
  prompt: string;
  enhanced_prompt: string;
  asset_url: string;
  style: string;
  confidence_score: number;
  marketing_tags: string[];
  canvas_data?: string; // Serialized Fabric.js canvas
  created_at: string;
  updated_at: string;
  is_favorite: boolean;
  view_count: number;
  share_count: number;
}

export interface CreateDesignRequest {
  prompt: string;
  enhancedPrompt: string;
  imageUrl: string;
  style: string;
  confidence: number;
  marketingTags: string[];
  canvasData?: string;
}

class DesignService {
  /**
   * Save a new design to the database
   */
  async saveDesign(user: User | null, designData: CreateDesignRequest): Promise<SavedDesign | null> {
    if (!user) {
      console.warn('Cannot save design: user not authenticated');
      return null;
    }

    try {
      const { data, error } = await supabase
        .from('designs')
        .insert({
          user_id: user.id,
          prompt: designData.prompt,
          enhanced_prompt: designData.enhancedPrompt,
          asset_url: designData.imageUrl,
          style: designData.style,
          confidence_score: designData.confidence,
          marketing_tags: designData.marketingTags,
          canvas_data: designData.canvasData,
          is_favorite: false,
          view_count: 0,
          share_count: 0
        })
        .select()
        .single();

      if (error) {
        console.error('Error saving design:', error);
        throw error;
      }

      logger.info('✅ Design saved successfully:', data.id);
      return data as SavedDesign;
    } catch (error) {
      console.error('❌ Failed to save design:', error);
      throw error;
    }
  }

  /**
   * Get all designs for a user
   */
  async getUserDesigns(user: User | null, limit: number = 50): Promise<SavedDesign[]> {
    if (!user) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error fetching user designs:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('❌ Failed to fetch user designs:', error);
      return [];
    }
  }

  /**
   * Get a specific design by ID
   */
  async getDesignById(designId: string): Promise<SavedDesign | null> {
    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('id', designId)
        .single();

      if (error) {
        console.error('Error fetching design:', error);
        return null;
      }

      // Increment view count
      await this.incrementViewCount(designId);

      return data as SavedDesign;
    } catch (error) {
      console.error('❌ Failed to fetch design:', error);
      return null;
    }
  }

  /**
   * Toggle favorite status for a design
   */
  async toggleFavorite(designId: string, isFavorite: boolean): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('designs')
        .update({ is_favorite: isFavorite })
        .eq('id', designId);

      if (error) {
        console.error('Error toggling favorite:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to toggle favorite:', error);
      return false;
    }
  }

  /**
   * Update canvas data for a design
   */
  async updateCanvasData(designId: string, canvasData: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('designs')
        .update({ 
          canvas_data: canvasData,
          updated_at: new Date().toISOString()
        })
        .eq('id', designId);

      if (error) {
        console.error('Error updating canvas data:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to update canvas data:', error);
      return false;
    }
  }

  /**
   * Delete a design
   */
  async deleteDesign(designId: string, userId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('designs')
        .delete()
        .eq('id', designId)
        .eq('user_id', userId); // Ensure user owns the design

      if (error) {
        console.error('Error deleting design:', error);
        return false;
      }

      return true;
    } catch (error) {
      console.error('❌ Failed to delete design:', error);
      return false;
    }
  }

  /**
   * Get favorite designs for a user
   */
  async getFavoriteDesigns(user: User | null): Promise<SavedDesign[]> {
    if (!user) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_favorite', true)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching favorite designs:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('❌ Failed to fetch favorite designs:', error);
      return [];
    }
  }

  /**
   * Increment view count for a design
   */
  private async incrementViewCount(designId: string): Promise<void> {
    try {
      const { error } = await supabase.rpc('increment_design_views', {
        design_id: designId
      });

      if (error) {
        console.error('Error incrementing view count:', error);
      }
    } catch (error) {
      console.error('❌ Failed to increment view count:', error);
    }
  }

  /**
   * Increment share count for a design
   */
  async incrementShareCount(designId: string): Promise<void> {
    try {
      const { error } = await supabase.rpc('increment_design_shares', {
        design_id: designId
      });

      if (error) {
        console.error('Error incrementing share count:', error);
      }
    } catch (error) {
      console.error('❌ Failed to increment share count:', error);
    }
  }

  /**
   * Search designs by prompt or tags
   */
  async searchDesigns(user: User | null, query: string, limit: number = 20): Promise<SavedDesign[]> {
    if (!user) {
      return [];
    }

    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .or(`prompt.ilike.%${query}%,enhanced_prompt.ilike.%${query}%`)
        .order('created_at', { ascending: false })
        .limit(limit);

      if (error) {
        console.error('Error searching designs:', error);
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('❌ Failed to search designs:', error);
      return [];
    }
  }

  /**
   * Get design analytics for user
   */
  async getDesignAnalytics(user: User | null): Promise<{
    totalDesigns: number;
    totalFavorites: number;
    totalViews: number;
    totalShares: number;
    averageConfidence: number;
  }> {
    if (!user) {
      return {
        totalDesigns: 0,
        totalFavorites: 0,
        totalViews: 0,
        totalShares: 0,
        averageConfidence: 0
      };
    }

    try {
      const { data, error } = await supabase
        .from('designs')
        .select('confidence_score, view_count, share_count, is_favorite')
        .eq('user_id', user.id);

      if (error) {
        console.error('Error fetching design analytics:', error);
        throw error;
      }

      const analytics = data.reduce(
        (acc, design) => ({
          totalDesigns: acc.totalDesigns + 1,
          totalFavorites: acc.totalFavorites + (design.is_favorite ? 1 : 0),
          totalViews: acc.totalViews + design.view_count,
          totalShares: acc.totalShares + design.share_count,
          averageConfidence: acc.averageConfidence + design.confidence_score
        }),
        {
          totalDesigns: 0,
          totalFavorites: 0,
          totalViews: 0,
          totalShares: 0,
          averageConfidence: 0
        }
      );

      if (analytics.totalDesigns > 0) {
        analytics.averageConfidence = analytics.averageConfidence / analytics.totalDesigns;
      }

      return analytics;
    } catch (error) {
      console.error('❌ Failed to fetch design analytics:', error);
      return {
        totalDesigns: 0,
        totalFavorites: 0,
        totalViews: 0,
        totalShares: 0,
        averageConfidence: 0
      };
    }
  }
}

// Export singleton instance
export const designService = new DesignService();

// Export types
export type { SavedDesign, CreateDesignRequest };