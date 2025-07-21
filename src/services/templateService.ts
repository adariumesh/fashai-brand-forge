import { supabase } from '@/integrations/supabase/client';

export interface DesignTemplate {
  id: string;
  name: string;
  description: string;
  category: 'business' | 'social' | 'print' | 'marketing' | 'event' | 'personal';
  subcategory: string;
  tags: string[];
  thumbnail_url: string;
  preview_url: string;
  canvas_data: string; // JSON string of Fabric.js canvas state
  dimensions: {
    width: number;
    height: number;
  };
  color_palette: string[];
  fonts_used: string[];
  elements_count: number;
  difficulty_level: 'beginner' | 'intermediate' | 'advanced';
  estimated_time: number; // in minutes
  is_premium: boolean;
  is_featured: boolean;
  usage_count: number;
  rating: number;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface TemplateSearchParams {
  query?: string;
  category?: DesignTemplate['category'];
  subcategory?: string;
  tags?: string[];
  difficulty?: DesignTemplate['difficulty_level'];
  is_premium?: boolean;
  color?: string;
  page?: number;
  per_page?: number;
  sort_by?: 'popular' | 'recent' | 'rating' | 'name';
}

export interface TemplateSearchResponse {
  templates: DesignTemplate[];
  total: number;
  total_pages: number;
  current_page: number;
  featured_templates: DesignTemplate[];
}

export class TemplateService {
  /**
   * Search for design templates
   */
  async searchTemplates(params: TemplateSearchParams): Promise<TemplateSearchResponse> {
    try {
      let query = supabase
        .from('design_templates')
        .select('*', { count: 'exact' });

      // Apply filters
      if (params.query) {
        query = query.or(
          `name.ilike.%${params.query}%,description.ilike.%${params.query}%,tags.cs.{${params.query}}`
        );
      }

      if (params.category) {
        query = query.eq('category', params.category);
      }

      if (params.subcategory) {
        query = query.eq('subcategory', params.subcategory);
      }

      if (params.difficulty) {
        query = query.eq('difficulty_level', params.difficulty);
      }

      if (params.is_premium !== undefined) {
        query = query.eq('is_premium', params.is_premium);
      }

      if (params.tags && params.tags.length > 0) {
        query = query.contains('tags', params.tags);
      }

      if (params.color) {
        query = query.contains('color_palette', [params.color]);
      }

      // Apply sorting
      switch (params.sort_by) {
        case 'popular':
          query = query.order('usage_count', { ascending: false });
          break;
        case 'recent':
          query = query.order('created_at', { ascending: false });
          break;
        case 'rating':
          query = query.order('rating', { ascending: false });
          break;
        case 'name':
          query = query.order('name', { ascending: true });
          break;
        default:
          query = query.order('usage_count', { ascending: false });
      }

      // Apply pagination
      const page = params.page || 1;
      const per_page = params.per_page || 24;
      const from = (page - 1) * per_page;
      const to = from + per_page - 1;

      query = query.range(from, to);

      const { data, error, count } = await query;

      if (error) throw error;

      // Get featured templates separately
      const { data: featuredData } = await supabase
        .from('design_templates')
        .select('*')
        .eq('is_featured', true)
        .order('usage_count', { ascending: false })
        .limit(8);

      return {
        templates: data || [],
        total: count || 0,
        total_pages: Math.ceil((count || 0) / per_page),
        current_page: page,
        featured_templates: featuredData || []
      };
    } catch (error) {
      console.error('Error searching templates:', error);
      throw error;
    }
  }

  /**
   * Get templates by category
   */
  async getTemplatesByCategory(category: DesignTemplate['category'], limit = 12): Promise<DesignTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('design_templates')
        .select('*')
        .eq('category', category)
        .order('usage_count', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting templates by category:', error);
      throw error;
    }
  }

  /**
   * Get featured templates
   */
  async getFeaturedTemplates(limit = 12): Promise<DesignTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('design_templates')
        .select('*')
        .eq('is_featured', true)
        .order('usage_count', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting featured templates:', error);
      throw error;
    }
  }

  /**
   * Get popular templates
   */
  async getPopularTemplates(limit = 20): Promise<DesignTemplate[]> {
    try {
      const { data, error } = await supabase
        .from('design_templates')
        .select('*')
        .order('usage_count', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting popular templates:', error);
      throw error;
    }
  }

  /**
   * Get template by ID
   */
  async getTemplate(templateId: string): Promise<DesignTemplate | null> {
    try {
      const { data, error } = await supabase
        .from('design_templates')
        .select('*')
        .eq('id', templateId)
        .single();

      if (error) throw error;

      // Increment usage count
      await this.incrementUsageCount(templateId);

      return data;
    } catch (error) {
      console.error('Error getting template:', error);
      throw error;
    }
  }

  /**
   * Get quick-start templates based on user preferences
   */
  async getQuickStartTemplates(userPreferences?: {
    categories?: string[];
    style?: string;
    experience_level?: string;
  }): Promise<{
    beginner: DesignTemplate[];
    popular: DesignTemplate[];
    trending: DesignTemplate[];
    recommended: DesignTemplate[];
  }> {
    try {
      const [beginnerData, popularData, trendingData, recommendedData] = await Promise.all([
        // Beginner-friendly templates
        supabase
          .from('design_templates')
          .select('*')
          .eq('difficulty_level', 'beginner')
          .order('rating', { ascending: false })
          .limit(6),
        
        // Popular templates
        supabase
          .from('design_templates')
          .select('*')
          .order('usage_count', { ascending: false })
          .limit(6),
        
        // Trending templates (high recent usage)
        supabase
          .from('design_templates')
          .select('*')
          .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
          .order('usage_count', { ascending: false })
          .limit(6),
        
        // Recommended based on preferences
        userPreferences?.categories && userPreferences.categories.length > 0
          ? supabase
              .from('design_templates')
              .select('*')
              .in('category', userPreferences.categories)
              .order('rating', { ascending: false })
              .limit(6)
          : supabase
              .from('design_templates')
              .select('*')
              .eq('is_featured', true)
              .limit(6)
      ]);

      return {
        beginner: beginnerData.data || [],
        popular: popularData.data || [],
        trending: trendingData.data || [],
        recommended: recommendedData.data || []
      };
    } catch (error) {
      console.error('Error getting quick-start templates:', error);
      throw error;
    }
  }

  /**
   * Get template categories with counts
   */
  async getTemplateCategories(): Promise<{ category: string; count: number; subcategories: string[] }[]> {
    try {
      const { data, error } = await supabase
        .from('design_templates')
        .select('category, subcategory');

      if (error) throw error;

      // Count categories and collect subcategories
      const categoryData: Record<string, { count: number; subcategories: Set<string> }> = {};
      
      data?.forEach(item => {
        if (!categoryData[item.category]) {
          categoryData[item.category] = { count: 0, subcategories: new Set() };
        }
        categoryData[item.category].count++;
        if (item.subcategory) {
          categoryData[item.category].subcategories.add(item.subcategory);
        }
      });

      return Object.entries(categoryData).map(([category, data]) => ({
        category,
        count: data.count,
        subcategories: Array.from(data.subcategories)
      }));
    } catch (error) {
      console.error('Error getting template categories:', error);
      throw error;
    }
  }

  /**
   * Apply template to canvas
   */
  async applyTemplate(templateId: string): Promise<{
    canvasData: Record<string, unknown>;
    template: DesignTemplate;
  }> {
    try {
      const template = await this.getTemplate(templateId);
      if (!template) {
        throw new Error('Template not found');
      }

      const canvasData = JSON.parse(template.canvas_data);
      
      return {
        canvasData,
        template
      };
    } catch (error) {
      console.error('Error applying template:', error);
      throw error;
    }
  }

  /**
   * Save user template
   */
  async saveUserTemplate(templateData: {
    name: string;
    description?: string;
    category: DesignTemplate['category'];
    subcategory?: string;
    tags: string[];
    canvas_data: string;
    thumbnail_url: string;
    dimensions: { width: number; height: number };
    color_palette: string[];
    fonts_used: string[];
  }): Promise<DesignTemplate> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('User not authenticated');
      }

      const template = {
        ...templateData,
        elements_count: this.countCanvasElements(templateData.canvas_data),
        difficulty_level: 'intermediate' as const,
        estimated_time: this.estimateCompletionTime(templateData.canvas_data),
        is_premium: false,
        is_featured: false,
        usage_count: 0,
        rating: 0,
        created_by: user.id
      };

      const { data, error } = await supabase
        .from('design_templates')
        .insert(template)
        .select()
        .single();

      if (error) throw error;

      return data;
    } catch (error) {
      console.error('Error saving user template:', error);
      throw error;
    }
  }

  /**
   * Get template suggestions based on current canvas
   */
  async getTemplateSuggestions(canvasData: string, limit = 8): Promise<DesignTemplate[]> {
    try {
      // Analyze current canvas to suggest similar templates
      const analysis = this.analyzeCanvas(canvasData);
      
      let query = supabase
        .from('design_templates')
        .select('*');

      // Filter by detected category
      if (analysis.suggestedCategory) {
        query = query.eq('category', analysis.suggestedCategory);
      }

      // Filter by color palette if detected
      if (analysis.dominantColors.length > 0) {
        query = query.overlaps('color_palette', analysis.dominantColors);
      }

      const { data, error } = await query
        .order('rating', { ascending: false })
        .limit(limit);

      if (error) throw error;

      return data || [];
    } catch (error) {
      console.error('Error getting template suggestions:', error);
      throw error;
    }
  }

  // Private helper methods

  private async incrementUsageCount(templateId: string): Promise<void> {
    try {
      await supabase.rpc('increment_template_usage', { template_id: templateId });
    } catch (error) {
      console.error('Error incrementing usage count:', error);
      // Don't throw - this is non-critical
    }
  }

  private countCanvasElements(canvasData: string): number {
    try {
      const data = JSON.parse(canvasData);
      return data.objects?.length || 0;
    } catch {
      return 0;
    }
  }

  private estimateCompletionTime(canvasData: string): number {
    try {
      const elementCount = this.countCanvasElements(canvasData);
      // Rough estimate: 2 minutes per element + 5 minute base
      return Math.max(5, elementCount * 2);
    } catch {
      return 15; // Default estimate
    }
  }

  private analyzeCanvas(canvasData: string): {
    suggestedCategory: DesignTemplate['category'] | null;
    dominantColors: string[];
    elementTypes: string[];
  } {
    try {
      const data = JSON.parse(canvasData);
      const objects = data.objects || [];
      
      // Analyze element types
      const elementTypes = objects.map((obj: Record<string, unknown>) => obj.type);
      const hasText = elementTypes.includes('text');
      const hasImages = elementTypes.includes('image');
      const hasShapes = elementTypes.some((type: string) => ['rect', 'circle', 'triangle'].includes(type));
      
      // Suggest category based on content
      let suggestedCategory: DesignTemplate['category'] | null = null;
      if (hasText && hasImages) {
        suggestedCategory = 'marketing';
      } else if (hasText && hasShapes) {
        suggestedCategory = 'business';
      } else if (hasImages) {
        suggestedCategory = 'social';
      }
      
      // Extract colors (simplified)
      const colors = objects
        .map((obj: Record<string, unknown>) => obj.fill)
        .filter((color: unknown) => typeof color === 'string' && color.startsWith('#'))
        .slice(0, 3);
      
      return {
        suggestedCategory,
        dominantColors: colors,
        elementTypes: [...new Set(elementTypes)]
      };
    } catch {
      return {
        suggestedCategory: null,
        dominantColors: [],
        elementTypes: []
      };
    }
  }
}

export const templateService = new TemplateService();