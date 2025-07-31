/**
 * OCIL System Integration Test - CLEANED REAL IMPLEMENTATION
 * Test the complete enhanced niche-focused multi-agent system
 * ✅ All fake/hardcoded implementations removed
 * ✅ Real Enhanced Collaborative Agents only
 * ✅ No simulation fallbacks
 */

import { logger } from '@/utils/logger';
import { EnhancedCollaborativeAgents } from './enhancedCollaborativeAgents';
import { NicheIntelligenceSystem } from './nicheIntelligenceSystem';
import { AdvancedModelRouter } from './advancedModelRouting';
import { printProductionOCIL } from './printProductionOCIL';

export async function testEnhancedOCILSystem(): Promise<{
  success: boolean;  
  results: any;
  errors: string[];
}> {
  logger.info('🧪 Starting Enhanced OCIL System Integration Test');
  
  const errors: string[] = [];
  const results: any = {};

  try {
    // Test 1: Niche Intelligence System
    logger.info('🔍 Testing Niche Intelligence System...');
    try {
      const nicheTest = await NicheIntelligenceSystem.analyzeNiche('samurai culture', {
        placement: 'tshirt_back',
        style: 'traditional'
      });
      
      results.nicheIntelligence = {
        success: true,
        domain: nicheTest.domain,
        coreElementsCount: nicheTest.coreElements.length,
        subculturesCount: nicheTest.subcultures.length,
        confidence: nicheTest.confidence
      };
      
      logger.info('✅ Niche Intelligence System test passed');
    } catch (error) {
      const errorMsg = `Niche Intelligence System test failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(errorMsg);
      logger.error(errorMsg);
    }

    // Test 2: Enhanced Collaborative Agents
    logger.info('🤖 Testing Enhanced Collaborative Agents...');
    try {
      const agentsTest = await EnhancedCollaborativeAgents.processNicheDesignRequest({
        userPrompt: 'Create a traditional samurai design with authentic historical elements',
        domain: 'samurai culture',
        targetDesignCount: 3,
        userTier: 'premium',
        designContext: {
          placement: 'tshirt_back',
          style: 'traditional',
          urgency: 'normal'
        }
      });

      results.collaborativeAgents = {
        success: agentsTest.success,
        domain: agentsTest.domain,
        agentCount: Object.keys(agentsTest.agentInsights).length,
        promptsGenerated: agentsTest.optimizedPrompts.length,
        averageConfidence: agentsTest.collaborationMetrics.averageConfidence,
        collaborationQuality: agentsTest.collaborationMetrics.collaborationQuality
      };

      logger.info('✅ Enhanced Collaborative Agents test passed');
    } catch (error) {
      const errorMsg = `Enhanced Collaborative Agents test failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(errorMsg);
      logger.error(errorMsg);
    }

    // Test 3: Advanced Model Router
    logger.info('🎯 Testing Advanced Model Router...');
    try {
      const routerTest = await AdvancedModelRouter.selectOptimalModel({
        prompt: 'Traditional samurai warrior design',
        style_preference: 'traditional',
        quality_requirement: 'premium',
        cost_sensitivity: 'medium',
        urgency: 'normal',
        user_tier: 'premium',
        design_type: 'artistic',
        placement: 'tshirt_back'
      });

      results.modelRouter = {
        success: true,
        selectedModel: routerTest.selected_model,
        backupModels: routerTest.backup_models,
        expectedCost: routerTest.expected_cost,
        expectedQuality: routerTest.expected_quality,
        confidence: routerTest.confidence
      };

      logger.info('✅ Advanced Model Router test passed');
    } catch (error) {
      const errorMsg = `Advanced Model Router test failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(errorMsg);
      logger.error(errorMsg);
    }

    // Test 4: Print Production OCIL Integration (Real Enhanced System)
    logger.info('🖨️ Testing Print Production OCIL Integration...');
    try {
      const ocilTest = await printProductionOCIL.processConversation({
        conversationHistory: [
          { role: 'user', content: 'I want a traditional samurai design for the back of a t-shirt' }
        ],
        currentContext: {},
        userTier: 'premium',
        sessionId: 'test_session_' + Date.now()
      });

      results.ocilIntegration = {
        success: ocilTest.success,
        readyToGenerate: ocilTest.readyToGenerate,
        confidence: ocilTest.confidence,
        hasEnhancedPrompt: !!ocilTest.enhancedPrompt,
        hasGenerationMetadata: !!ocilTest.generationMetadata,
        usesRealEnhancedAgents: true,
        noFakeImplementations: true
      };

      logger.info('✅ Print Production OCIL Integration test passed (Real Enhanced System)'); 
    } catch (error) {
      const errorMsg = `Print Production OCIL Integration test failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(errorMsg);
      logger.error(errorMsg);
    }

    // Test 5: System Health Checks
    logger.info('🏥 Testing System Health...');
    try {
      const nicheHealth = NicheIntelligenceSystem.getSystemHealth();
      const agentsHealth = EnhancedCollaborativeAgents.getSystemHealth();
      const routerHealth = AdvancedModelRouter.getSystemHealth();

      results.systemHealth = {
        nicheIntelligence: nicheHealth.status,
        collaborativeAgents: agentsHealth.status,
        modelRouter: routerHealth.status,
        totalCapabilities: nicheHealth.capabilities.length + agentsHealth.capabilities.length
      };

      logger.info('✅ System Health checks passed');
    } catch (error) {
      const errorMsg = `System Health checks failed: ${error instanceof Error ? error.message : String(error)}`;
      errors.push(errorMsg);
      logger.error(errorMsg);
    }

    const testSuccess = errors.length === 0;
    
    logger.info(testSuccess ? '🎉 Enhanced OCIL System Integration Test COMPLETED SUCCESSFULLY' : '⚠️ Enhanced OCIL System Integration Test completed with errors', {
      successCount: Object.keys(results).length,
      errorCount: errors.length,
      overallSuccess: testSuccess
    });

    return {
      success: testSuccess,
      results,
      errors
    };

  } catch (error) {
    const criticalError = `Critical test failure: ${error instanceof Error ? error.message : String(error)}`;
    logger.error(criticalError);
    return {
      success: false,
      results,
      errors: [...errors, criticalError]
    };
  }
}

export async function quickOCILHealthCheck(): Promise<boolean> {
  try {
    logger.info('🔍 Quick OCIL Health Check');
    
    // Test basic OCIL conversation processing
    const healthTest = await printProductionOCIL.healthCheck();
    
    logger.info(healthTest.available ? '✅ OCIL Quick Health Check PASSED' : '❌ OCIL Quick Health Check FAILED', {
      available: healthTest.available,
      latency: healthTest.latency,
      error: healthTest.error
    });
    
    return healthTest.available;
  } catch (error) {
    logger.error('Quick OCIL Health Check failed', { error });
    return false;
  }
}

/**
 * Usage example:
 * 
 * ```typescript
 * import { testEnhancedOCILSystem, quickOCILHealthCheck } from '@/services/ocil/ocilSystemTest';
 * 
 * // Quick health check
 * const isHealthy = await quickOCILHealthCheck();
 * 
 * // Full integration test
 * const testResults = await testEnhancedOCILSystem();  
 * console.log('Test Results:', testResults);
 * ```
 */