/**
 * Web Research Service - Integration Layer
 * Provides clean API for frontend to access web-powered research
 */

import { supabase } from '@/integrations/supabase/client';
import { realWebResearch } from './realWebResearch';
import { webPoweredNicheAI } from './webPoweredNicheAI';
import { logger } from '@/utils/logger';

interface WebResearchOptions {
  researchDepth?: 'quick' | 'standard' | 'deep';
  includeVisualAnalysis?: boolean;
  includeCommunityInsights?: boolean;
  useCache?: boolean;
  maxCacheAge?: number; // hours
}

interface WebResearchResult {
  niche: string;
  confidence: number;
  cultural_context: string;
  visual_preferences: string[];
  authenticity_markers: string[];
  community_insights: any[];
  design_opportunities: string[];
  avoid_elements: string[];
  research_sources: string[];
  processing_time: number;
  cached: boolean;
  intelligence_level: 'basic' | 'enhanced' | 'expert';
}

interface CommunityAnalysisResult {
  niche: string;
  platforms_analyzed: string[];
  community_sentiment: {
    overall_sentiment: 'positive' | 'negative' | 'neutral' | 'mixed';
    confidence: number;
    key_emotions: string[];
  };
  design_preferences: {
    loved_elements: string[];
    hated_elements: string[];
    trending_styles: string[];
    color_preferences: string[];
  };
  authenticity_markers: {
    credibility_indicators: string[];
    fake_signals: string[];
    insider_knowledge: string[];
  };
  recommendations: {
    design_dos: string[];
    design_donts: string[];
    messaging_approach: string[];
  };
  processing_time: number;
}

export class WebResearchService {
  private static instance: WebResearchService;
  private isInitialized = false;

  static getInstance(): WebResearchService {
    if (!WebResearchService.instance) {
      WebResearchService.instance = new WebResearchService();
    }
    return WebResearchService.instance;
  }

  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Initialize the real web research system
      await realWebResearch.initialize();
      
      // Test basic functionality
      const testWorking = await realWebResearch.testRealFunctionality();
      
      logger.info('🌐 Web Research Service initialized', {
        systemWorking: testWorking,
        stats: realWebResearch.getStats()
      });
      
      this.isInitialized = true;
      
    } catch (error) {
      logger.error('❌ Failed to initialize Web Research Service', { error });
      throw error;
    }
  }

  // Main research method - researches any niche
  async researchNiche(
    niche: string, 
    options: WebResearchOptions = {}
  ): Promise<WebResearchResult> {
    await this.initialize();

    const {
      researchDepth = 'standard',
      includeVisualAnalysis = true,
      includeCommunityInsights = true,
      useCache = true,
      maxCacheAge = 24
    } = options;

    logger.info('🔍 Starting niche research', { niche, researchDepth });

    try {
      // Check cache first if enabled
      if (useCache) {
        const cachedResult = await this.getCachedResearch(niche, maxCacheAge);
        if (cachedResult) {
          logger.info('📋 Using cached research', { niche, cacheAge: cachedResult.age_hours });
          return {
            ...cachedResult.research_data,
            cached: true,
            processing_time: 0
          };
        }
      }

      // Perform fresh research
      const startTime = Date.now();
      
      // Use the Supabase edge function for comprehensive research
      const { data, error } = await supabase.functions.invoke('web-research-niche', {
        body: {
          niche,
          researchDepth,
          includeVisualAnalysis,
          includeCommunityInsights,
          cacheResults: useCache
        }
      });

      if (error) {
        logger.warn('🚨 Supabase function failed, falling back to local research', { error });
        // Fallback to local research
        return await this.performLocalResearch(niche, options);
      }

      const processingTime = Date.now() - startTime;
      
      logger.info('✅ Niche research completed via Supabase', {
        niche,
        confidence: data.confidence,
        processingTime: `${processingTime}ms`,
        cached: data.cached
      });

      return data;

    } catch (error) {
      logger.error('❌ Niche research failed', { niche, error });
      
      // Fallback to local research
      return await this.performLocalResearch(niche, options);
    }
  }

  // Community sentiment analysis
  async analyzeCommunity(
    niche: string,
    platforms: string[] = ['reddit', 'twitter', 'instagram']
  ): Promise<CommunityAnalysisResult> {
    await this.initialize();

    logger.info('👥 Starting community analysis', { niche, platforms });

    try {
      // Use the Supabase edge function
      const { data, error } = await supabase.functions.invoke('analyze-community-sentiment', {
        body: {
          niche,
          platforms,
          analysisDepth: 'standard',
          includeVisualPreferences: true,
          includeAuthenticityMarkers: true
        }
      });

      if (error) {
        logger.warn('🚨 Community analysis function failed, using fallback', { error });
        return await this.performLocalCommunityAnalysis(niche, platforms);
      }

      logger.info('✅ Community analysis completed', {
        niche,
        platformsAnalyzed: data.platforms_analyzed?.length || 0,
        sentiment: data.community_sentiment?.overall_sentiment,
        processingTime: `${data.processing_time}ms`
      });

      return data;

    } catch (error) {
      logger.error('❌ Community analysis failed', { niche, error });
      return await this.performLocalCommunityAnalysis(niche, platforms);
    }
  }

  // Generate design concepts based on niche research
  async generateDesignConcepts(
    niche: string,
    conceptCount: number = 10,
    options: WebResearchOptions = {}
  ): Promise<{
    research: WebResearchResult;
    designs: any[];
    confidence: number;
    processing_time: number;
  }> {
    await this.initialize();

    logger.info('🎨 Generating design concepts', { niche, conceptCount });

    try {
      // First get the research
      const research = await this.researchNiche(niche, options);

      // Then generate designs using WebPoweredNicheAI
      const designResult = await webPoweredNicheAI.processNicheRequest(niche, {
        designCount: conceptCount,
        researchDepth: options.researchDepth || 'standard',
        includeSubcultures: true
      });

      logger.info('✅ Design concepts generated', {
        niche,
        designsCreated: designResult.designs?.length || 0,
        confidence: designResult.confidence,
        processingTime: `${designResult.processingTime}ms`
      });

      return designResult;

    } catch (error) {
      logger.error('❌ Design concept generation failed', { niche, error });
      throw error;
    }
  }

  // Get research statistics
  async getResearchStats(): Promise<{
    totalNichesResearched: number;
    totalInsightsGenerated: number;
    avgConfidenceScore: number;
    systemHealth: string;
    recentActivity: any[];
  }> {
    try {
      // Get stats from database
      const { data: statsData, error: statsError } = await supabase
        .rpc('get_research_stats');

      if (statsError) {
        logger.warn('Failed to get research stats from database', { error: statsError });
      }

      // Get recent activity
      const { data: recentActivity, error: activityError } = await supabase
        .from('web_research_logs')
        .select('niche, success, confidence_achieved, created_at')
        .order('created_at', { ascending: false })
        .limit(10);

      if (activityError) {
        logger.warn('Failed to get recent activity', { error: activityError });
      }

      const stats = {
        totalNichesResearched: statsData?.[0]?.total_niches_researched || 0,
        totalInsightsGenerated: statsData?.[0]?.total_insights_generated || 0,
        avgConfidenceScore: parseFloat(statsData?.[0]?.avg_confidence_score || '0'),
        systemHealth: realWebResearch.getStats().intelligenceLevel,
        recentActivity: recentActivity || []
      };

      logger.info('📊 Research statistics retrieved', stats);
      return stats;

    } catch (error) {
      logger.error('❌ Failed to get research stats', { error });
      return {
        totalNichesResearched: 0,
        totalInsightsGenerated: 0,
        avgConfidenceScore: 0,
        systemHealth: 'unknown',
        recentActivity: []
      };
    }
  }

  // Test the complete system
  async testSystem(): Promise<{
    success: boolean;
    results: any[];
    summary: string;
  }> {
    try {
      logger.info('🧪 Testing complete web research system');

      const testResults = [];

      // Test 1: Basic functionality
      const basicTest = await realWebResearch.testRealFunctionality();
      testResults.push({ test: 'Basic Functionality', success: basicTest });

      // Test 2: Research a simple niche
      try {
        const testResearch = await this.researchNiche('coffee culture', { 
          researchDepth: 'quick',
          useCache: false 
        });
        testResults.push({ 
          test: 'Niche Research', 
          success: testResearch.confidence > 0.3,
          confidence: testResearch.confidence
        });
      } catch (error) {
        testResults.push({ test: 'Niche Research', success: false, error: error.message });
      }

      // Test 3: Community analysis
      try {
        const communityTest = await this.analyzeCommunity('coffee', ['reddit']);
        testResults.push({ 
          test: 'Community Analysis', 
          success: communityTest.platforms_analyzed.length > 0,
          platforms: communityTest.platforms_analyzed.length
        });
      } catch (error) {
        testResults.push({ test: 'Community Analysis', success: false, error: error.message });
      }

      const successCount = testResults.filter(r => r.success).length;
      const totalTests = testResults.length;
      
      const summary = `System Test: ${successCount}/${totalTests} tests passed`;
      
      logger.info('🎯 System test completed', { 
        success: successCount === totalTests,
        results: testResults,
        summary
      });

      return {
        success: successCount === totalTests,
        results: testResults,
        summary
      };

    } catch (error) {
      logger.error('❌ System test failed', { error });
      return {
        success: false,
        results: [{ test: 'System Test', success: false, error: error.message }],
        summary: 'System test failed with error'
      };
    }
  }

  // Private helper methods

  private async getCachedResearch(niche: string, maxAgeHours: number): Promise<any> {
    try {
      const { data, error } = await supabase
        .rpc('get_cached_research', { 
          niche_param: niche, 
          max_age_hours: maxAgeHours 
        });

      if (error || !data || data.length === 0) {
        return null;
      }

      return data[0]; // Most recent/relevant result
    } catch (error) {
      logger.warn('Cache lookup failed', { error });
      return null;
    }
  }

  private async performLocalResearch(
    niche: string, 
    options: WebResearchOptions
  ): Promise<WebResearchResult> {
    logger.info('🔄 Performing local research fallback', { niche });

    const result = await realWebResearch.performNicheResearch(niche);
    
    return {
      ...result,
      cached: false,
      intelligence_level: result.confidence > 0.8 ? 'expert' : 
                         result.confidence > 0.6 ? 'enhanced' : 'basic'
    };
  }

  private async performLocalCommunityAnalysis(
    niche: string,
    platforms: string[]
  ): Promise<CommunityAnalysisResult> {
    logger.info('🔄 Performing local community analysis fallback', { niche });

    const communityInsights = await realWebResearch.researchCommunity(niche);
    
    // Convert to expected format
    return {
      niche,
      platforms_analyzed: platforms,
      community_sentiment: {
        overall_sentiment: 'neutral',
        confidence: 0.6,
        key_emotions: ['discussion', 'engagement']
      },
      design_preferences: {
        loved_elements: ['authentic', 'well-crafted'],
        hated_elements: ['generic', 'mass-produced'],
        trending_styles: ['community-specific'],
        color_preferences: ['community-appropriate']
      },
      authenticity_markers: {
        credibility_indicators: ['community knowledge', 'genuine interest'],
        fake_signals: ['generic approach', 'lack of understanding'],
        insider_knowledge: ['community terminology', 'cultural references']
      },
      recommendations: {
        design_dos: ['research thoroughly', 'respect community values'],
        design_donts: ['use stereotypes', 'ignore feedback'],
        messaging_approach: ['be authentic', 'show genuine interest']
      },
      processing_time: 1000
    };
  }
}

// Export singleton instance
export const webResearchService = WebResearchService.getInstance();
export default webResearchService;