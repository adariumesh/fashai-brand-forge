// Social sharing analytics and tracking service
import { supabase } from '@/integrations/supabase/client';

export interface ShareEvent {
  id?: string;
  design_id?: string;
  user_id?: string;
  platform: string;
  share_type: 'design' | 'mockup' | 'process';
  share_data: Record<string, unknown>;
  created_at?: string;
}

export interface ShareAnalytics {
  totalShares: number;
  sharesByPlatform: Record<string, number>;
  recentShares: ShareEvent[];
  topPerformingDesigns: Array<{
    design_id: string;
    shares: number;
    platforms: string[];
  }>;
  viralScore: number;
}

export class SocialAnalyticsService {
  /**
   * Track a share event
   */
  static async trackShare(shareEvent: Omit<ShareEvent, 'id' | 'created_at'>): Promise<void> {
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      // Record share event in database
      const { error } = await supabase
        .from('social_shares')
        .insert({
          design_id: shareEvent.design_id,
          user_id: user?.id || null,
          platform: shareEvent.platform,
          share_type: shareEvent.share_type,
          share_data: shareEvent.share_data,
          created_at: new Date().toISOString()
        });

      if (error) {
        console.error('Failed to track share event:', error);
      }

      // Update design share count
      if (shareEvent.design_id) {
        await this.updateDesignShareCount(shareEvent.design_id);
      }

      // Track analytics in localStorage for immediate feedback
      const localShares = JSON.parse(localStorage.getItem('fashai_shares') || '[]');
      localShares.push({
        ...shareEvent,
        id: `local-${Date.now()}`,
        created_at: new Date().toISOString()
      });
      
      // Keep only last 100 shares
      if (localShares.length > 100) {
        localShares.splice(0, localShares.length - 100);
      }
      
      localStorage.setItem('fashai_shares', JSON.stringify(localShares));

      console.log('✅ Share event tracked:', shareEvent);
    } catch (error) {
      console.error('Error tracking share event:', error);
    }
  }

  /**
   * Get share analytics for a user
   */
  static async getUserShareAnalytics(userId?: string): Promise<ShareAnalytics> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      const targetUserId = userId || user?.id;

      if (!targetUserId) {
        return this.getDefaultAnalytics();
      }

      // Get user's share events
      const { data: shares, error } = await supabase
        .from('social_shares')
        .select('*')
        .eq('user_id', targetUserId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to fetch share analytics:', error);
        return this.getDefaultAnalytics();
      }

      return this.processShareAnalytics(shares || []);
    } catch (error) {
      console.error('Error fetching share analytics:', error);
      return this.getDefaultAnalytics();
    }
  }

  /**
   * Get share analytics for a specific design
   */
  static async getDesignShareAnalytics(designId: string): Promise<ShareAnalytics> {
    try {
      const { data: shares, error } = await supabase
        .from('social_shares')
        .select('*')
        .eq('design_id', designId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Failed to fetch design share analytics:', error);
        return this.getDefaultAnalytics();
      }

      return this.processShareAnalytics(shares || []);
    } catch (error) {
      console.error('Error fetching design share analytics:', error);
      return this.getDefaultAnalytics();
    }
  }

  /**
   * Get global share analytics
   */
  static async getGlobalShareAnalytics(): Promise<ShareAnalytics> {
    try {
      const { data: shares, error } = await supabase
        .from('social_shares')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(1000);

      if (error) {
        console.error('Failed to fetch global share analytics:', error);
        return this.getDefaultAnalytics();
      }

      return this.processShareAnalytics(shares || []);
    } catch (error) {
      console.error('Error fetching global share analytics:', error);
      return this.getDefaultAnalytics();
    }
  }

  /**
   * Process share data into analytics
   */
  private static processShareAnalytics(shares: ShareEvent[]): ShareAnalytics {
    const sharesByPlatform: Record<string, number> = {};
    const designShareCounts: Record<string, number> = {};
    const designPlatforms: Record<string, Set<string>> = {};

    shares.forEach(share => {
      // Count by platform
      sharesByPlatform[share.platform] = (sharesByPlatform[share.platform] || 0) + 1;

      // Count by design
      if (share.design_id) {
        designShareCounts[share.design_id] = (designShareCounts[share.design_id] || 0) + 1;
        
        if (!designPlatforms[share.design_id]) {
          designPlatforms[share.design_id] = new Set();
        }
        designPlatforms[share.design_id].add(share.platform);
      }
    });

    // Calculate top performing designs
    const topPerformingDesigns = Object.entries(designShareCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 10)
      .map(([design_id, shares]) => ({
        design_id,
        shares,
        platforms: Array.from(designPlatforms[design_id] || [])
      }));

    // Calculate viral score (0-100)
    const totalShares = shares.length;
    const platformDiversity = Object.keys(sharesByPlatform).length;
    const recentShares = shares.filter(share => {
      const shareDate = new Date(share.created_at || Date.now());
      const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
      return shareDate > dayAgo;
    }).length;

    const viralScore = Math.min(100, Math.round(
      (totalShares * 0.4) + 
      (platformDiversity * 10) + 
      (recentShares * 2)
    ));

    return {
      totalShares,
      sharesByPlatform,
      recentShares: shares.slice(0, 20),
      topPerformingDesigns,
      viralScore
    };
  }

  /**
   * Update design share count
   */
  private static async updateDesignShareCount(designId: string): Promise<void> {
    try {
      // Get current share count
      const { data: design } = await supabase
        .from('designs')
        .select('share_count')
        .eq('id', designId)
        .single();

      const currentCount = design?.share_count || 0;

      // Update share count
      const { error } = await supabase
        .from('designs')
        .update({ share_count: currentCount + 1 })
        .eq('id', designId);

      if (error) {
        console.error('Failed to update design share count:', error);
      }
    } catch (error) {
      console.error('Error updating design share count:', error);
    }
  }

  /**
   * Get default analytics when data is unavailable
   */
  private static getDefaultAnalytics(): ShareAnalytics {
    return {
      totalShares: 0,
      sharesByPlatform: {},
      recentShares: [],
      topPerformingDesigns: [],
      viralScore: 0
    };
  }

  /**
   * Get share suggestions based on performance
   */
  static async getShareSuggestions(designId?: string): Promise<{
    bestPlatform: string;
    bestTime: string;
    hashtagSuggestions: string[];
    messageSuggestions: string[];
  }> {
    try {
      const analytics = designId 
        ? await this.getDesignShareAnalytics(designId)
        : await this.getGlobalShareAnalytics();

      // Find best performing platform
      const bestPlatform = Object.entries(analytics.sharesByPlatform)
        .sort(([, a], [, b]) => b - a)[0]?.[0] || 'twitter';

      // Time-based suggestions (simplified)
      const hour = new Date().getHours();
      const bestTime = hour >= 9 && hour <= 17 
        ? 'Business hours (9 AM - 5 PM)' 
        : hour >= 18 && hour <= 21 
          ? 'Evening engagement (6 PM - 9 PM)'
          : 'Off-peak hours';

      // Hashtag suggestions
      const hashtagSuggestions = [
        '#AIArt',
        '#FashaiBrandForge',
        '#CreativeAI',
        '#PrintOnDemand',
        '#DesignInspiration',
        '#ArtificialIntelligence',
        '#CustomDesign',
        '#TechArt',
        '#CreativeProcess',
        '#DigitalArt'
      ];

      // Message suggestions
      const messageSuggestions = [
        "Just created this amazing design with AI! 🎨",
        "Check out what I made with artificial intelligence! ✨",
        "From prompt to product in minutes! 🚀",
        "AI-powered creativity at its finest! 🤖",
        "Turning ideas into reality with AI! 💡"
      ];

      return {
        bestPlatform,
        bestTime,
        hashtagSuggestions,
        messageSuggestions
      };
    } catch (error) {
      console.error('Error getting share suggestions:', error);
      return {
        bestPlatform: 'twitter',
        bestTime: 'Any time',
        hashtagSuggestions: ['#AIArt', '#FashaiBrandForge'],
        messageSuggestions: ['Check out my AI design!']
      };
    }
  }

  /**
   * Track design view (for calculating viral metrics)
   */
  static async trackDesignView(designId: string): Promise<void> {
    try {
      const { error } = await supabase
        .from('design_views')
        .insert({
          design_id: designId,
          viewed_at: new Date().toISOString()
        });

      if (error) {
        console.error('Failed to track design view:', error);
      }
    } catch (error) {
      console.error('Error tracking design view:', error);
    }
  }

  /**
   * Get trending designs based on share and view metrics
   */
  static async getTrendingDesigns(limit = 10): Promise<Array<{
    design_id: string;
    shares: number;
    views: number;
    trend_score: number;
  }>> {
    try {
      // This would typically be a more complex query
      // For now, we'll return top shared designs
      const analytics = await this.getGlobalShareAnalytics();
      
      return analytics.topPerformingDesigns
        .slice(0, limit)
        .map(design => ({
          design_id: design.design_id,
          shares: design.shares,
          views: design.shares * 10, // Estimate views
          trend_score: design.shares * design.platforms.length
        }));
    } catch (error) {
      console.error('Error getting trending designs:', error);
      return [];
    }
  }
}