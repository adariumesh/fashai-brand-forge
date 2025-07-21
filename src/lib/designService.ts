
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface SavedDesign {
  id: string;
  user_id: string;
  title: string;
  description: string;
  prompt: string;
  enhanced_prompt: string;
  asset_url: string;
  style: string;
  confidence_score: number;
  marketing_tags: string[];
  category: string;
  mockups: Record<string, unknown>;
  ai_metadata: Record<string, unknown>;
  design_metadata: Record<string, unknown>;
  cost_estimate: number;
  is_favorite: boolean;
  view_count: number;
  created_at: string;
  updated_at: string;
  last_viewed_at: string;
}

export class DesignService {
  async saveDesign(designData: {
    title: string;
    description: string;
    prompt: string;
    enhanced_prompt: string;
    asset_url: string;
    style: string;
    confidence_score: number;
    marketing_tags: string[];
    category?: string;
    mockups?: Record<string, unknown>;
    ai_metadata?: Record<string, unknown>;
    design_metadata?: Record<string, unknown>;
    cost_estimate?: number;
  }): Promise<SavedDesign> {
    try {
      logger.info('Saving design', { title: designData.title });

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('designs')
        .insert({
          user_id: user.id,
          title: designData.title,
          description: designData.description,
          prompt: designData.prompt,
          enhanced_prompt: designData.enhanced_prompt,
          asset_url: designData.asset_url,
          style: designData.style,
          confidence_score: designData.confidence_score,
          marketing_tags: designData.marketing_tags,
          category: designData.category || 'general',
          mockups: designData.mockups || null,
          ai_metadata: designData.ai_metadata || null,
          design_metadata: designData.design_metadata || null,
          cost_estimate: designData.cost_estimate || 0,
          is_favorite: false,
          view_count: 0
        })
        .select()
        .single();

      if (error) throw error;

      logger.info('Design saved successfully', { designId: data.id });
      return data as SavedDesign;
    } catch (error) {
      logger.error('Failed to save design', { error: error instanceof Error ? error.message : 'Unknown error' });
      throw error;
    }
  }

  async getUserDesigns(): Promise<SavedDesign[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []) as SavedDesign[];
    } catch (error) {
      logger.error('Failed to fetch user designs', { error: error instanceof Error ? error.message : 'Unknown error' });
      return [];
    }
  }

  async getDesignById(designId: string): Promise<SavedDesign | null> {
    try {
      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('id', designId)
        .single();

      if (error) throw error;

      // Update view count
      await supabase
        .from('designs')
        .update({ 
          view_count: (data.view_count || 0) + 1,
          last_viewed_at: new Date().toISOString()
        })
        .eq('id', designId);

      return data as SavedDesign;
    } catch (error) {
      logger.error('Failed to fetch design', { error: error instanceof Error ? error.message : 'Unknown error', designId });
      return null;
    }
  }

  async updateDesign(designId: string, updates: Partial<SavedDesign>): Promise<SavedDesign | null> {
    try {
      const { data, error } = await supabase
        .from('designs')
        .update({
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', designId)
        .select()
        .single();

      if (error) throw error;

      logger.info('Design updated successfully', { designId });
      return data as SavedDesign;
    } catch (error) {
      logger.error('Failed to update design', { error: error instanceof Error ? error.message : 'Unknown error', designId });
      return null;
    }
  }

  async deleteDesign(designId: string): Promise<boolean> {
    try {
      const { error } = await supabase
        .from('designs')
        .delete()
        .eq('id', designId);

      if (error) throw error;

      logger.info('Design deleted successfully', { designId });
      return true;
    } catch (error) {
      logger.error('Failed to delete design', { error: error instanceof Error ? error.message : 'Unknown error', designId });
      return false;
    }
  }

  async toggleFavorite(designId: string): Promise<boolean> {
    try {
      // First get current state
      const design = await this.getDesignById(designId);
      if (!design) return false;

      const newFavoriteState = !design.is_favorite;

      const { error } = await supabase
        .from('designs')
        .update({ is_favorite: newFavoriteState })
        .eq('id', designId);

      if (error) throw error;

      logger.info('Design favorite status toggled', { designId, is_favorite: newFavoriteState });
      return newFavoriteState;
    } catch (error) {
      logger.error('Failed to toggle favorite', { error: error instanceof Error ? error.message : 'Unknown error', designId });
      return false;
    }
  }

  async getFavoriteDesigns(): Promise<SavedDesign[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .eq('is_favorite', true)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []) as SavedDesign[];
    } catch (error) {
      logger.error('Failed to fetch favorite designs', { error: error instanceof Error ? error.message : 'Unknown error' });
      return [];
    }
  }

  async searchDesigns(query: string): Promise<SavedDesign[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .or(`title.ilike.%${query}%,description.ilike.%${query}%,prompt.ilike.%${query}%`)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []) as SavedDesign[];
    } catch (error) {
      logger.error('Failed to search designs', { error: error instanceof Error ? error.message : 'Unknown error', query });
      return [];
    }
  }

  async getDesignsByCategory(category: string): Promise<SavedDesign[]> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('designs')
        .select('*')
        .eq('user_id', user.id)
        .eq('category', category)
        .order('created_at', { ascending: false });

      if (error) throw error;

      return (data || []) as SavedDesign[];
    } catch (error) {
      logger.error('Failed to fetch designs by category', { error: error instanceof Error ? error.message : 'Unknown error', category });
      return [];
    }
  }

  async getDesignStats(): Promise<{
    total: number;
    favorites: number;
    categories: Record<string, number>;
    totalViews: number;
  }> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('designs')
        .select('category, is_favorite, view_count')
        .eq('user_id', user.id);

      if (error) throw error;

      const stats = {
        total: data?.length || 0,
        favorites: data?.filter(d => d.is_favorite).length || 0,
        categories: {} as Record<string, number>,
        totalViews: data?.reduce((sum, d) => sum + (d.view_count || 0), 0) || 0
      };

      // Count by category
      data?.forEach(design => {
        const category = design.category || 'general';
        stats.categories[category] = (stats.categories[category] || 0) + 1;
      });

      return stats;
    } catch (error) {
      logger.error('Failed to fetch design stats', { error: error instanceof Error ? error.message : 'Unknown error' });
      return { total: 0, favorites: 0, categories: {}, totalViews: 0 };
    }
  }
}

export const designService = new DesignService();
