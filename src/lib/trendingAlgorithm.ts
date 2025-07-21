import { supabase } from '@/integrations/supabase/client';

interface EngagementMetrics {
  views: number;
  likes: number;
  shares: number;
  comments: number;
  purchases: number;
  downloads: number;
  saves: number;
  time_spent: number;
}

interface TrendingItem {
  id: string;
  type: 'design' | 'creator' | 'category' | 'tag';
  title: string;
  description?: string;
  thumbnail_url?: string;
  engagement_metrics: EngagementMetrics;
  trend_score: number;
  velocity: number;
  category: string;
  tags: string[];
  created_at: string;
  creator_id: string;
  creator_name: string;
  momentum_factor: number;
  recency_factor: number;
  quality_score: number;
}

interface TrendingConfig {
  time_windows: {
    short_term: number; // hours
    medium_term: number; // hours
    long_term: number; // hours
  };
  weights: {
    views: number;
    likes: number;
    shares: number;
    comments: number;
    purchases: number;
    downloads: number;
    saves: number;
    time_spent: number;
  };
  recency_decay: number;
  momentum_threshold: number;
  quality_threshold: number;
  min_engagement: number;
}

interface CategoryTrends {
  category: string;
  growth_rate: number;
  velocity: number;
  volume: number;
  trending_items: TrendingItem[];
  emerging_tags: string[];
  top_creators: string[];
}

interface UserPersonalization {
  user_id: string;
  preferred_categories: string[];
  interaction_history: Record<string, number>;
  engagement_patterns: {
    active_hours: number[];
    preferred_content_types: string[];
    engagement_frequency: number;
  };
  similarity_scores: Record<string, number>;
}

export class TrendingAlgorithm {
  private config: TrendingConfig;

  constructor(config?: Partial<TrendingConfig>) {
    this.config = {
      time_windows: {
        short_term: 24,
        medium_term: 168, // 7 days
        long_term: 720 // 30 days
      },
      weights: {
        views: 1.0,
        likes: 2.5,
        shares: 4.0,
        comments: 3.0,
        purchases: 10.0,
        downloads: 5.0,
        saves: 3.5,
        time_spent: 1.5
      },
      recency_decay: 0.95,
      momentum_threshold: 1.5,
      quality_threshold: 6.0,
      min_engagement: 10,
      ...config
    };
  }

  /**
   * Calculate trending score for an item based on engagement metrics
   */
  calculateTrendScore(item: Partial<TrendingItem>): number {
    if (!item.engagement_metrics) return 0;

    const metrics = item.engagement_metrics;
    const weights = this.config.weights;

    // Base engagement score
    const engagementScore = 
      (metrics.views * weights.views) +
      (metrics.likes * weights.likes) +
      (metrics.shares * weights.shares) +
      (metrics.comments * weights.comments) +
      (metrics.purchases * weights.purchases) +
      (metrics.downloads * weights.downloads) +
      (metrics.saves * weights.saves) +
      (metrics.time_spent * weights.time_spent);

    // Apply recency factor
    const hoursAgo = item.created_at 
      ? (Date.now() - new Date(item.created_at).getTime()) / (1000 * 60 * 60)
      : 0;
    const recencyFactor = Math.pow(this.config.recency_decay, hoursAgo);

    // Apply momentum factor (engagement velocity)
    const momentumFactor = item.momentum_factor || 1;
    
    // Apply quality multiplier
    const qualityMultiplier = item.quality_score 
      ? Math.max(0.5, item.quality_score / 10)
      : 1;

    return engagementScore * recencyFactor * momentumFactor * qualityMultiplier;
  }

  /**
   * Calculate engagement velocity to detect rapidly growing content
   */
  async calculateVelocity(itemId: string, timeWindow: number = 24): Promise<number> {
    try {
      const endTime = new Date();
      const startTime = new Date(endTime.getTime() - timeWindow * 60 * 60 * 1000);

      // Get engagement data for the time window
      const { data: recentEngagement } = await supabase
        .from('engagement_events')
        .select('event_type, created_at')
        .eq('item_id', itemId)
        .gte('created_at', startTime.toISOString())
        .lte('created_at', endTime.toISOString());

      const { data: previousEngagement } = await supabase
        .from('engagement_events')
        .select('event_type, created_at')
        .eq('item_id', itemId)
        .gte('created_at', new Date(startTime.getTime() - timeWindow * 60 * 60 * 1000).toISOString())
        .lt('created_at', startTime.toISOString());

      if (!recentEngagement || !previousEngagement) return 0;

      const recentScore = this.calculateEngagementScore(recentEngagement);
      const previousScore = this.calculateEngagementScore(previousEngagement);

      return previousScore > 0 ? (recentScore - previousScore) / previousScore : 0;
    } catch (error) {
      console.error('Error calculating velocity:', error);
      return 0;
    }
  }

  /**
   * Get trending items across all categories
   */
  async getTrendingItems(
    limit: number = 50,
    category?: string,
    timeWindow: 'short' | 'medium' | 'long' = 'medium'
  ): Promise<TrendingItem[]> {
    try {
      const windowHours = this.config.time_windows[`${timeWindow}_term`];
      const cutoffTime = new Date(Date.now() - windowHours * 60 * 60 * 1000);

      let query = supabase
        .from('published_designs')
        .select(`
          *,
          profiles!inner(username, display_name),
          design_analytics(
            views,
            likes,
            shares,
            comments,
            purchases,
            downloads,
            saves,
            avg_time_spent
          )
        `)
        .gte('created_at', cutoffTime.toISOString())
        .eq('is_published', true);

      if (category) {
        query = query.eq('primary_category', category);
      }

      const { data: designs, error } = await query.limit(limit * 2);

      if (error) throw error;

      // Calculate trend scores and sort
      const trendingItems: TrendingItem[] = await Promise.all(
        designs.map(async (design) => {
          const engagement_metrics = {
            views: design.design_analytics?.views || 0,
            likes: design.design_analytics?.likes || 0,
            shares: design.design_analytics?.shares || 0,
            comments: design.design_analytics?.comments || 0,
            purchases: design.design_analytics?.purchases || 0,
            downloads: design.design_analytics?.downloads || 0,
            saves: design.design_analytics?.saves || 0,
            time_spent: design.design_analytics?.avg_time_spent || 0
          };

          const velocity = await this.calculateVelocity(design.id, 24);
          const momentum_factor = Math.max(1, 1 + velocity);
          
          const item: TrendingItem = {
            id: design.id,
            type: 'design',
            title: design.title,
            description: design.description,
            thumbnail_url: design.preview_url,
            engagement_metrics,
            trend_score: 0,
            velocity,
            category: design.primary_category,
            tags: design.tags || [],
            created_at: design.created_at,
            creator_id: design.creator_id,
            creator_name: design.profiles?.display_name || design.profiles?.username,
            momentum_factor,
            recency_factor: this.calculateRecencyFactor(design.created_at),
            quality_score: design.quality_score || 7
          };

          item.trend_score = this.calculateTrendScore(item);
          return item;
        })
      );

      // Filter and sort by trend score
      return trendingItems
        .filter(item => 
          item.trend_score > this.config.min_engagement &&
          item.quality_score >= this.config.quality_threshold
        )
        .sort((a, b) => b.trend_score - a.trend_score)
        .slice(0, limit);

    } catch (error) {
      console.error('Error getting trending items:', error);
      return [];
    }
  }

  /**
   * Get trending categories with growth metrics
   */
  async getTrendingCategories(limit: number = 10): Promise<CategoryTrends[]> {
    try {
      // Get category engagement over different time periods
      const [currentPeriod, previousPeriod] = await Promise.all([
        this.getCategoryEngagement(7), // Last 7 days
        this.getCategoryEngagement(7, 7) // Previous 7 days
      ]);

      const categoryTrends: CategoryTrends[] = [];

      for (const [category, currentMetrics] of Object.entries(currentPeriod)) {
        const previousMetrics = previousPeriod[category] || { total: 0, velocity: 0 };
        
        const growth_rate = previousMetrics.total > 0 
          ? ((currentMetrics.total - previousMetrics.total) / previousMetrics.total) * 100
          : 100;

        const trending_items = await this.getTrendingItems(5, category, 'short');
        
        categoryTrends.push({
          category,
          growth_rate,
          velocity: currentMetrics.velocity,
          volume: currentMetrics.total,
          trending_items,
          emerging_tags: await this.getEmergingTags(category),
          top_creators: await this.getTopCreators(category)
        });
      }

      return categoryTrends
        .sort((a, b) => b.growth_rate - a.growth_rate)
        .slice(0, limit);

    } catch (error) {
      console.error('Error getting trending categories:', error);
      return [];
    }
  }

  /**
   * Get personalized trending content for a user
   */
  async getPersonalizedTrending(
    userId: string,
    limit: number = 20
  ): Promise<TrendingItem[]> {
    try {
      // Get user preferences and history
      const userPersonalization = await this.getUserPersonalization(userId);
      
      // Get trending items from preferred categories
      const categoryItems = await Promise.all(
        userPersonalization.preferred_categories.map(category =>
          this.getTrendingItems(10, category, 'medium')
        )
      );

      // Get items from similar users
      const similarUserItems = await this.getSimilarUserTrending(userId, 10);

      // Combine and deduplicate
      const allItems = [...categoryItems.flat(), ...similarUserItems];
      const uniqueItems = Array.from(
        new Map(allItems.map(item => [item.id, item])).values()
      );

      // Apply personalization scores
      const personalizedItems = uniqueItems.map(item => ({
        ...item,
        trend_score: this.applyPersonalizationScore(item, userPersonalization)
      }));

      return personalizedItems
        .sort((a, b) => b.trend_score - a.trend_score)
        .slice(0, limit);

    } catch (error) {
      console.error('Error getting personalized trending:', error);
      return this.getTrendingItems(limit);
    }
  }

  /**
   * Detect emerging trends before they peak
   */
  async getEmergingTrends(limit: number = 10): Promise<TrendingItem[]> {
    try {
      // Look for items with high velocity but still relatively low absolute engagement
      const recentItems = await this.getTrendingItems(100, undefined, 'short');
      
      const emergingTrends = recentItems.filter(item => {
        const totalEngagement = Object.values(item.engagement_metrics)
          .reduce((sum, value) => sum + value, 0);
        
        return (
          item.velocity > this.config.momentum_threshold &&
          totalEngagement < 1000 && // Still relatively small
          item.momentum_factor > 1.5
        );
      });

      return emergingTrends
        .sort((a, b) => b.velocity - a.velocity)
        .slice(0, limit);

    } catch (error) {
      console.error('Error getting emerging trends:', error);
      return [];
    }
  }

  /**
   * Update trending cache for real-time performance
   */
  async updateTrendingCache(): Promise<void> {
    try {
      const trending = await this.getTrendingItems(100);
      const categories = await this.getTrendingCategories(20);
      const emerging = await this.getEmergingTrends(20);

      // Cache in Redis or similar for fast access
      await Promise.all([
        this.setCacheData('trending_items', trending, 300), // 5 minutes
        this.setCacheData('trending_categories', categories, 600), // 10 minutes
        this.setCacheData('emerging_trends', emerging, 180) // 3 minutes
      ]);

    } catch (error) {
      console.error('Error updating trending cache:', error);
    }
  }

  // Private helper methods

  private calculateRecencyFactor(createdAt: string): number {
    const hoursAgo = (Date.now() - new Date(createdAt).getTime()) / (1000 * 60 * 60);
    return Math.pow(this.config.recency_decay, hoursAgo);
  }

  private calculateEngagementScore(engagementEvents: Record<string, unknown>[]): number {
    return engagementEvents.reduce((score, event) => {
      const weight = this.config.weights[event.event_type as keyof typeof this.config.weights] || 1;
      return score + weight;
    }, 0);
  }

  private async getCategoryEngagement(
    days: number,
    offset: number = 0
  ): Promise<Record<string, { total: number; velocity: number }>> {
    const endTime = new Date(Date.now() - offset * 24 * 60 * 60 * 1000);
    const startTime = new Date(endTime.getTime() - days * 24 * 60 * 60 * 1000);

    const { data } = await supabase
      .from('engagement_events')
      .select('item_id, event_type, published_designs!inner(primary_category)')
      .gte('created_at', startTime.toISOString())
      .lte('created_at', endTime.toISOString());

    const categoryMetrics: Record<string, { total: number; velocity: number }> = {};

    data?.forEach((event: Record<string, unknown>) => {
      const category = (event.published_designs as Record<string, unknown>)?.primary_category as string;
      if (!category) return;

      if (!categoryMetrics[category]) {
        categoryMetrics[category] = { total: 0, velocity: 0 };
      }

      const weight = this.config.weights[event.event_type as keyof typeof this.config.weights] || 1;
      categoryMetrics[category].total += weight;
    });

    return categoryMetrics;
  }

  private async getEmergingTags(category: string): Promise<string[]> {
    // Get tags that are growing quickly in this category
    const { data } = await supabase
      .from('design_tags')
      .select('tag, published_designs!inner(primary_category, created_at)')
      .eq('published_designs.primary_category', category)
      .gte('published_designs.created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString());

    const tagCounts: Record<string, number> = {};
    data?.forEach((item: Record<string, unknown>) => {
      const tag = item.tag as string;
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    });

    return Object.entries(tagCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([tag]) => tag);
  }

  private async getTopCreators(category: string): Promise<string[]> {
    const { data } = await supabase
      .from('published_designs')
      .select('creator_id, profiles!inner(username)')
      .eq('primary_category', category)
      .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
      .limit(5);

    return data?.map((item: Record<string, unknown>) => (item.profiles as Record<string, unknown>)?.username as string).filter(Boolean) || [];
  }

  private async getUserPersonalization(userId: string): Promise<UserPersonalization> {
    // Get user interaction history and preferences
    const { data: user } = await supabase
      .from('user_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    return {
      user_id: userId,
      preferred_categories: user?.preferred_categories || [],
      interaction_history: user?.interaction_history || {},
      engagement_patterns: user?.engagement_patterns || {
        active_hours: [],
        preferred_content_types: [],
        engagement_frequency: 1
      },
      similarity_scores: user?.similarity_scores || {}
    };
  }

  private async getSimilarUserTrending(userId: string, limit: number): Promise<TrendingItem[]> {
    // Find users with similar engagement patterns
    const { data: similarUsers } = await supabase
      .from('user_similarity')
      .select('similar_user_id, similarity_score')
      .eq('user_id', userId)
      .gte('similarity_score', 0.7)
      .order('similarity_score', { ascending: false })
      .limit(10);

    if (!similarUsers || similarUsers.length === 0) return [];

    // Get recent engagement from similar users
    const { data: recentEngagement } = await supabase
      .from('user_engagement')
      .select('item_id, engagement_score')
      .in('user_id', similarUsers.map(u => u.similar_user_id))
      .gte('created_at', new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString())
      .order('engagement_score', { ascending: false })
      .limit(limit);

    const itemIds = recentEngagement?.map(e => e.item_id) || [];
    
    if (itemIds.length === 0) return [];

    // Get the actual trending items
    const { data: items } = await supabase
      .from('published_designs')
      .select('*')
      .in('id', itemIds);

    return items?.map((item: Record<string, unknown>) => ({
      id: item.id,
      type: 'design' as const,
      title: item.title as string,
      thumbnail_url: item.preview_url as string,
      engagement_metrics: {} as EngagementMetrics,
      trend_score: 0,
      velocity: 0,
      category: item.primary_category as string,
      tags: (item.tags as string[]) || [],
      created_at: item.created_at as string,
      creator_id: item.creator_id as string,
      creator_name: '',
      momentum_factor: 1,
      recency_factor: 1,
      quality_score: (item.quality_score as number) || 7
    })) || [];
  }

  private applyPersonalizationScore(
    item: TrendingItem,
    personalization: UserPersonalization
  ): number {
    let score = item.trend_score;

    // Boost for preferred categories
    if (personalization.preferred_categories.includes(item.category)) {
      score *= 1.5;
    }

    // Boost for interaction history with similar tags
    const tagBoost = item.tags.reduce((boost, tag) => {
      const interactions = personalization.interaction_history[tag] || 0;
      return boost + (interactions * 0.1);
    }, 1);

    score *= tagBoost;

    // Boost for similar user preferences
    const creatorSimilarity = personalization.similarity_scores[item.creator_id] || 0;
    score *= (1 + creatorSimilarity * 0.3);

    return score;
  }

  private async setCacheData(key: string, data: Record<string, unknown>, ttl: number): Promise<void> {
    // In a real implementation, this would use Redis or similar
    // For now, we'll use localStorage or skip caching
    try {
      if (typeof window !== 'undefined') {
        const cacheItem = {
          data,
          expires: Date.now() + ttl * 1000
        };
        localStorage.setItem(`trending_cache_${key}`, JSON.stringify(cacheItem));
      }
    } catch (error) {
      console.error('Cache error:', error);
    }
  }

  async getCachedData(key: string): Promise<Record<string, unknown> | null> {
    try {
      if (typeof window !== 'undefined') {
        const cached = localStorage.getItem(`trending_cache_${key}`);
        if (cached) {
          const cacheItem = JSON.parse(cached);
          if (Date.now() < cacheItem.expires) {
            return cacheItem.data;
          }
        }
      }
    } catch (error) {
      console.error('Cache retrieval error:', error);
    }
    return null;
  }
}

// Export singleton instance
export const trendingAlgorithm = new TrendingAlgorithm();