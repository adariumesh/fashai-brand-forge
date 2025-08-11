/**
 * Web Research Integration Test
 * Tests the complete web-powered research pipeline
 */

import { realWebResearch } from './realWebResearch';
import { webPoweredNicheAI } from './webPoweredNicheAI';
import { logger } from '@/utils/logger';

interface TestResult {
  testName: string;
  success: boolean;
  duration: number;
  details: any;
  error?: string;
}

export class WebResearchIntegrationTest {
  
  async runCompleteTest(): Promise<{
    overallSuccess: boolean;
    results: TestResult[];
    summary: {
      totalTests: number;
      passed: number;
      failed: number;
      totalDuration: number;
    };
  }> {
    logger.info('🧪 Starting Web Research Integration Test Suite');
    
    const startTime = Date.now();
    const results: TestResult[] = [];
    
    // Test 1: Basic Google Search functionality
    results.push(await this.testGoogleSearch());
    
    // Test 2: Niche research pipeline
    results.push(await this.testNicheResearch());
    
    // Test 3: Community insights extraction
    results.push(await this.testCommunityResearch());
    
    // Test 4: Multi-source research synthesis
    results.push(await this.testResearchSynthesis());
    
    // Test 5: End-to-end workflow
    results.push(await this.testEndToEndWorkflow());
    
    const totalDuration = Date.now() - startTime;
    const passed = results.filter(r => r.success).length;
    const failed = results.length - passed;
    const overallSuccess = failed === 0;
    
    const summary = {
      totalTests: results.length,
      passed,
      failed,
      totalDuration
    };
    
    logger.info(`✅ Web Research Test Suite Complete`, {
      overallSuccess,
      passed,
      failed,
      duration: `${totalDuration}ms`
    });
    
    return {
      overallSuccess,
      results,
      summary
    };
  }
  
  private async testGoogleSearch(): Promise<TestResult> {
    const testName = 'Google Search API Integration';
    const startTime = Date.now();
    
    try {
      logger.info('🔍 Testing Google Search functionality');
      
      // Test basic search
      const searchResults = await realWebResearch.searchGoogle('motorcycle culture design', 5);
      
      const success = (
        Array.isArray(searchResults) &&
        searchResults.length > 0 &&
        searchResults[0].title &&
        searchResults[0].link &&
        searchResults[0].snippet
      );
      
      logger.info('📊 Google Search test results', {
        resultsCount: searchResults.length,
        hasRealData: searchResults[0]?.source !== 'google_simulated',
        firstResult: searchResults[0]?.title?.substring(0, 50)
      });
      
      return {
        testName,
        success,
        duration: Date.now() - startTime,
        details: {
          resultsCount: searchResults.length,
          hasRealData: searchResults[0]?.source !== 'google_simulated',
          sampleResult: searchResults[0]
        }
      };
      
    } catch (error) {
      logger.error('❌ Google Search test failed', { error });
      
      return {
        testName,
        success: false,
        duration: Date.now() - startTime,
        details: {},
        error: (error as Error).message
      };
    }
  }
  
  private async testNicheResearch(): Promise<TestResult> {
    const testName = 'Niche Research Pipeline';
    const startTime = Date.now();
    
    try {
      logger.info('🎯 Testing niche research pipeline');
      
      const nicheResult = await realWebResearch.performNicheResearch('vintage motorcycle culture');
      
      const success = (
        nicheResult &&
        nicheResult.niche === 'vintage motorcycle culture' &&
        nicheResult.confidence > 0.3 &&
        nicheResult.cultural_context &&
        Array.isArray(nicheResult.visual_preferences) &&
        Array.isArray(nicheResult.authenticity_markers) &&
        Array.isArray(nicheResult.research_sources)
      );
      
      logger.info('📈 Niche research test results', {
        confidence: nicheResult.confidence,
        contextLength: nicheResult.cultural_context?.length || 0,
        visualPreferences: nicheResult.visual_preferences?.length || 0,
        sourcesUsed: nicheResult.research_sources?.length || 0
      });
      
      return {
        testName,
        success,
        duration: Date.now() - startTime,
        details: {
          confidence: nicheResult.confidence,
          contextLength: nicheResult.cultural_context?.length || 0,
          preferencesCount: nicheResult.visual_preferences?.length || 0,
          sourcesCount: nicheResult.research_sources?.length || 0,
          samplePreferences: nicheResult.visual_preferences?.slice(0, 3)
        }
      };
      
    } catch (error) {
      logger.error('❌ Niche research test failed', { error });
      
      return {
        testName,
        success: false,
        duration: Date.now() - startTime,
        details: {},
        error: (error as Error).message
      };
    }
  }
  
  private async testCommunityResearch(): Promise<TestResult> {
    const testName = 'Community Insights Extraction';
    const startTime = Date.now();
    
    try {
      logger.info('👥 Testing community research');
      
      const communityInsights = await realWebResearch.researchCommunity('vintage motorcycle');
      
      const success = (
        Array.isArray(communityInsights) &&
        communityInsights.length > 0
      );
      
      if (success && communityInsights.length > 0) {
        const firstInsight = communityInsights[0];
        const hasValidStructure = (
          firstInsight.platform &&
          firstInsight.content &&
          typeof firstInsight.engagement === 'number' &&
          firstInsight.sentiment &&
          Array.isArray(firstInsight.authenticity_markers)
        );
        
        logger.info('🧠 Community insights test results', {
          insightsCount: communityInsights.length,
          hasValidStructure,
          platforms: communityInsights.map(i => i.platform).slice(0, 3),
          sampleContent: firstInsight.content?.substring(0, 100)
        });
        
        return {
          testName,
          success: hasValidStructure,
          duration: Date.now() - startTime,
          details: {
            insightsCount: communityInsights.length,
            platforms: [...new Set(communityInsights.map(i => i.platform))],
            avgEngagement: communityInsights.reduce((sum, i) => sum + i.engagement, 0) / communityInsights.length,
            sentiments: [...new Set(communityInsights.map(i => i.sentiment))]
          }
        };
      }
      
      return {
        testName,
        success,
        duration: Date.now() - startTime,
        details: { insightsCount: communityInsights.length }
      };
      
    } catch (error) {
      logger.error('❌ Community research test failed', { error });
      
      return {
        testName,
        success: false,
        duration: Date.now() - startTime,
        details: {},
        error: (error as Error).message
      };
    }
  }
  
  private async testResearchSynthesis(): Promise<TestResult> {
    const testName = 'Multi-Source Research Synthesis';
    const startTime = Date.now();
    
    try {
      logger.info('🔬 Testing research synthesis with WebPoweredNicheAI');
      
      // Test the full WebPoweredNicheAI pipeline
      const researchResult = await webPoweredNicheAI.researchNiche('skateboard culture');
      
      const success = (
        researchResult &&
        researchResult.niche === 'skateboard culture' &&
        Array.isArray(researchResult.subcultures) &&
        Array.isArray(researchResult.visualPatterns) &&
        Array.isArray(researchResult.communityInsights) &&
        Array.isArray(researchResult.authenticityMarkers)
      );
      
      logger.info('🎨 Research synthesis test results', {
        hasSubcultures: researchResult.subcultures?.length > 0,
        hasVisualPatterns: researchResult.visualPatterns?.length > 0,
        hasCommunityInsights: researchResult.communityInsights?.length > 0,
        hasAuthenticityMarkers: researchResult.authenticityMarkers?.length > 0
      });
      
      return {
        testName,
        success,
        duration: Date.now() - startTime,
        details: {
          subculturesCount: researchResult.subcultures?.length || 0,
          visualPatternsCount: researchResult.visualPatterns?.length || 0,
          communityInsightsCount: researchResult.communityInsights?.length || 0,
          authenticityMarkersCount: researchResult.authenticityMarkers?.length || 0
        }
      };
      
    } catch (error) {
      logger.error('❌ Research synthesis test failed', { error });
      
      return {
        testName,
        success: false,
        duration: Date.now() - startTime,
        details: {},
        error: (error as Error).message
      };
    }
  }
  
  private async testEndToEndWorkflow(): Promise<TestResult> {
    const testName = 'End-to-End Workflow';
    const startTime = Date.now();
    
    try {
      logger.info('🚀 Testing complete end-to-end workflow');
      
      // Test the complete workflow with design generation
      const workflowResult = await webPoweredNicheAI.processNicheRequest('coffee shop culture', {
        designCount: 5,
        researchDepth: 'standard',
        includeSubcultures: true
      });
      
      const success = (
        workflowResult &&
        workflowResult.research &&
        Array.isArray(workflowResult.designs) &&
        typeof workflowResult.confidence === 'number' &&
        workflowResult.confidence > 0.3 &&
        workflowResult.processingTime > 0
      );
      
      logger.info('🎯 End-to-end workflow test results', {
        hasResearch: !!workflowResult.research,
        designsGenerated: workflowResult.designs?.length || 0,
        confidence: workflowResult.confidence,
        processingTime: `${workflowResult.processingTime}ms`
      });
      
      return {
        testName,
        success,
        duration: Date.now() - startTime,
        details: {
          hasResearch: !!workflowResult.research,
          designsGenerated: workflowResult.designs?.length || 0,
          confidence: workflowResult.confidence,
          processingTimeMs: workflowResult.processingTime
        }
      };
      
    } catch (error) {
      logger.error('❌ End-to-end workflow test failed', { error });
      
      return {
        testName,
        success: false,
        duration: Date.now() - startTime,
        details: {},
        error: (error as Error).message
      };
    }
  }
  
  // Convenience method to run a quick functionality test
  async quickTest(): Promise<boolean> {
    try {
      logger.info('⚡ Running quick web research functionality test');
      
      // Quick test: search + basic analysis
      const searchResults = await realWebResearch.searchGoogle('craft beer culture', 3);
      const hasResults = Array.isArray(searchResults) && searchResults.length > 0;
      
      if (hasResults) {
        const nicheResult = await realWebResearch.performNicheResearch('craft beer');
        const hasAnalysis = nicheResult && nicheResult.confidence > 0.2;
        
        logger.info('⚡ Quick test results', {
          searchWorking: hasResults,
          analysisWorking: hasAnalysis,
          usingRealData: searchResults[0]?.source !== 'google_simulated'
        });
        
        return hasResults && hasAnalysis;
      }
      
      return false;
      
    } catch (error) {
      logger.error('❌ Quick test failed', { error });
      return false;
    }
  }
}

// Export test instance
export const webResearchTest = new WebResearchIntegrationTest();
export default webResearchTest;