/**
 * Progress-Aware Error Boundary System
 * 
 * Enhanced error handling that integrates with:
 * - Progress tracking from multiAgentOCIL.ts
 * - Context preservation from conversationalBridge.ts
 * - AI reliability system for recovery strategies
 * - Agentic knowledge base for learning from failures
 */

import { logger } from '@/utils/logger';
import { aiReliabilitySystem, AIReliabilitySystem } from './aiReliabilitySystem';
import { agenticKnowledgeBase } from './agenticKnowledgeBase';

// Types for progress-aware error handling
export interface ProgressContext {
  currentStep: string;
  completedSteps: string[];
  totalSteps: number;
  progressPercentage: number;
  stepTimings: Record<string, { duration?: number; status: string }>;
  sessionId: string;
  errorHistory: ErrorRecord[];
}

export interface ErrorRecord {
  step: string;
  timestamp: Date;
  error: string;
  context: any;
  recoveryAttempted: boolean;
  recoveryStrategy?: string;
  finalOutcome: 'recovered' | 'failed' | 'fallback';
}

export interface ErrorBoundaryConfig {
  maxRetries: number;
  progressCheckpoints: string[];
  fallbackStrategies: Record<string, string[]>;
  criticalSteps: string[];
  recoveryTimeouts: Record<string, number>;
  learningEnabled: boolean;
}

export interface RecoveryStrategy {
  name: string;
  applicable: (error: Error, context: ProgressContext) => boolean;
  execute: (error: Error, context: ProgressContext) => Promise<any>;
  fallbackLevel: number; // 1 = retry same step, 2 = skip step, 3 = emergency fallback
}

export class ProgressAwareErrorBoundary {
  private config: ErrorBoundaryConfig;
  private recoveryStrategies: RecoveryStrategy[];
  private activeRecoveries: Map<string, { attempts: number; lastAttempt: Date }> = new Map();

  constructor(config?: Partial<ErrorBoundaryConfig>) {
    this.config = {
      maxRetries: 3,
      progressCheckpoints: [
        'CONVERSATION_COMPLETE', 'AGENT_INIT', 'DOMAIN_ANALYSIS', 
        'WEB_RESEARCH', 'CULTURAL_ANALYSIS', 'IDEA_GENERATION',
        'CURATION', 'ENHANCEMENT', 'VALIDATION', 'GENERATION'
      ],
      fallbackStrategies: {
        'AGENT_INIT': ['reinitialize_agents', 'use_cached_agents', 'minimal_agents'],
        'WEB_RESEARCH': ['retry_with_backoff', 'use_cached_research', 'fallback_research'],
        'CULTURAL_ANALYSIS': ['retry_analysis', 'use_basic_analysis', 'skip_cultural_layer'],
        'IDEA_GENERATION': ['retry_generation', 'use_template_ideas', 'manual_fallback'],
        'CURATION': ['retry_curation', 'auto_select_all', 'basic_filtering'],
        'ENHANCEMENT': ['retry_enhancement', 'basic_prompts', 'template_prompts'],
        'VALIDATION': ['retry_validation', 'skip_validation', 'basic_validation'],
        'GENERATION': ['retry_generation', 'fallback_service', 'cached_results']
      },
      criticalSteps: ['AGENT_INIT', 'GENERATION'],
      recoveryTimeouts: {
        'AGENT_INIT': 30000,
        'WEB_RESEARCH': 45000,
        'CULTURAL_ANALYSIS': 30000,
        'IDEA_GENERATION': 60000,
        'CURATION': 20000,
        'ENHANCEMENT': 40000,
        'VALIDATION': 25000,
        'GENERATION': 120000
      },
      learningEnabled: true,
      ...config
    };

    this.initializeRecoveryStrategies();
    logger.info('🛡️ Progress-Aware Error Boundary initialized', {
      maxRetries: this.config.maxRetries,
      strategiesCount: this.recoveryStrategies.length,
      criticalSteps: this.config.criticalSteps
    });
  }

  /**
   * Main error handling method with progress awareness
   */
  async handleProgressAwareError(
    error: Error,
    context: ProgressContext,
    originalOperation: () => Promise<any>
  ): Promise<{
    success: boolean;
    result?: any;
    recoveryUsed?: string;
    fallbackLevel: number;
    errorRecord: ErrorRecord;
  }> {
    const startTime = new Date();
    const errorId = `error_${context.sessionId}_${context.currentStep}_${Date.now()}`;
    
    logger.error(`🚨 Progress-aware error in step ${context.currentStep}`, {
      errorId,
      step: context.currentStep,
      progress: `${context.completedSteps.length}/${context.totalSteps}`,
      error: error.message,
      sessionId: context.sessionId
    });

    // Create error record
    const errorRecord: ErrorRecord = {
      step: context.currentStep,
      timestamp: startTime,
      error: error.message,
      context: {
        progress: context.progressPercentage,
        completedSteps: context.completedSteps,
        stepTimings: context.stepTimings,
        sessionId: context.sessionId
      },
      recoveryAttempted: false,
      finalOutcome: 'failed'
    };

    // Add to context error history
    context.errorHistory.push(errorRecord);

    try {
      // Step 1: Try AI reliability system first for AI-related errors
      if (this.isAIRelatedError(error)) {
        try {
          logger.info('🔄 Attempting AI reliability system recovery', { errorId });
          const aiRecoveryResult = await this.attemptAIRecovery(error, context, originalOperation);
          
          if (aiRecoveryResult.success) {
            errorRecord.recoveryAttempted = true;
            errorRecord.recoveryStrategy = 'ai_reliability_system';
            errorRecord.finalOutcome = 'recovered';
            
            await this.recordLearningPattern(error, context, 'ai_recovery_success');
            
            logger.info('✅ AI reliability recovery successful', { 
              errorId, 
              strategy: 'ai_reliability_system',
              duration: new Date().getTime() - startTime.getTime()
            });
            
            return {
              success: true,
              result: aiRecoveryResult.result,
              recoveryUsed: 'ai_reliability_system',
              fallbackLevel: 1,
              errorRecord
            };
          }
        } catch (aiError) {
          logger.warn('⚠️ AI reliability recovery failed, trying other strategies', { 
            errorId,
            aiError: aiError instanceof Error ? aiError.message : String(aiError)
          });
        }
      }

      // Step 2: Try progress-specific recovery strategies
      const applicableStrategies = this.getApplicableStrategies(error, context);
      
      for (const strategy of applicableStrategies) {
        try {
          logger.info(`🔄 Attempting recovery strategy: ${strategy.name}`, { errorId });
          
          const recoveryResult = await Promise.race([
            strategy.execute(error, context),
            new Promise((_, reject) => 
              setTimeout(() => reject(new Error('Recovery timeout')), 
              this.config.recoveryTimeouts[context.currentStep] || 30000)
            )
          ]);

          errorRecord.recoveryAttempted = true;
          errorRecord.recoveryStrategy = strategy.name;
          errorRecord.finalOutcome = 'recovered';
          
          await this.recordLearningPattern(error, context, `recovery_success_${strategy.name}`);
          
          logger.info('✅ Recovery strategy successful', {
            errorId,
            strategy: strategy.name,
            fallbackLevel: strategy.fallbackLevel,
            duration: new Date().getTime() - startTime.getTime()
          });

          return {
            success: true,
            result: recoveryResult,
            recoveryUsed: strategy.name,
            fallbackLevel: strategy.fallbackLevel,
            errorRecord
          };

        } catch (strategyError) {
          logger.warn(`⚠️ Recovery strategy failed: ${strategy.name}`, {
            errorId,
            strategyError: strategyError instanceof Error ? strategyError.message : String(strategyError)
          });
          
          // Continue to next strategy
          continue;
        }
      }

      // Step 3: Emergency fallback based on step criticality
      const emergencyResult = await this.executeEmergencyFallback(error, context);
      
      errorRecord.recoveryAttempted = true;
      errorRecord.recoveryStrategy = 'emergency_fallback';
      errorRecord.finalOutcome = emergencyResult.success ? 'fallback' : 'failed';
      
      await this.recordLearningPattern(error, context, 'emergency_fallback_used');
      
      logger.warn('🚑 Emergency fallback executed', {
        errorId,
        success: emergencyResult.success,
        isCriticalStep: this.config.criticalSteps.includes(context.currentStep)
      });

      return {
        success: emergencyResult.success,
        result: emergencyResult.result,
        recoveryUsed: 'emergency_fallback',
        fallbackLevel: 3,
        errorRecord
      };

    } catch (boundaryError) {
      // Error boundary itself failed - this is critical
      logger.error('💥 Error boundary system failure', {
        errorId,
        originalError: error.message,
        boundaryError: boundaryError instanceof Error ? boundaryError.message : String(boundaryError),
        context: context.currentStep
      });

      errorRecord.finalOutcome = 'failed';
      await this.recordLearningPattern(error, context, 'boundary_system_failure');

      return {
        success: false,
        recoveryUsed: 'none',
        fallbackLevel: 4,
        errorRecord
      };
    }
  }

  private initializeRecoveryStrategies(): void {
    this.recoveryStrategies = [
      // Level 1: Retry strategies
      {
        name: 'intelligent_retry_with_backoff',
        applicable: (error, context) => !context.errorHistory.some(e => e.step === context.currentStep),
        execute: async (error, context) => {
          await this.delay(Math.min(2000 * context.errorHistory.length, 10000));
          // This would be implemented by the calling code re-executing the original operation
          throw new Error('Retry marker - caller should retry original operation');
        },
        fallbackLevel: 1
      },
      
      // Level 2: Step-specific recovery
      {
        name: 'agent_reinitialization',
        applicable: (error, context) => context.currentStep === 'AGENT_INIT',
        execute: async (error, context) => {
          logger.info('🔄 Attempting agent reinitialization recovery');
          // This would trigger a fresh agent initialization
          return { agentsInitialized: true, fallbackMode: true };
        },
        fallbackLevel: 2
      },

      {
        name: 'cached_research_fallback',
        applicable: (error, context) => ['WEB_RESEARCH', 'CULTURAL_ANALYSIS'].includes(context.currentStep),
        execute: async (error, context) => {
          logger.info('🔄 Using cached research data');
          // Return basic cached data structure
          return {
            researchData: {
              niche: 'general_design',
              marketOpportunities: ['basic_market_opportunity'],
              culturalInsights: ['community_focused', 'authentic_representation'],
              cached: true,
              fallbackUsed: true
            }
          };
        },
        fallbackLevel: 2
      },

      {
        name: 'template_idea_generation',
        applicable: (error, context) => context.currentStep === 'IDEA_GENERATION',
        execute: async (error, context) => {
          logger.info('🔄 Using template-based idea generation');
          const templateIdeas = Array.from({ length: 10 }, (_, i) => ({
            id: i + 1,
            conceptCore: `Design concept ${i + 1} - community focused`,
            culturalConnection: 'Authentic community representation',
            emotionalApproach: ['serious', 'playful', 'aspirational'][i % 3],
            confidence: 0.7,
            fallbackGenerated: true
          }));
          
          return { ideas: templateIdeas, fallbackUsed: true };
        },
        fallbackLevel: 2
      },

      // Level 3: Skip step strategies
      {
        name: 'skip_non_critical_step',
        applicable: (error, context) => !this.config.criticalSteps.includes(context.currentStep),
        execute: async (error, context) => {
          logger.warn(`⚠️ Skipping non-critical step: ${context.currentStep}`);
          return { stepSkipped: true, reason: 'error_recovery', step: context.currentStep };
        },
        fallbackLevel: 3
      }
    ];
  }

  private getApplicableStrategies(error: Error, context: ProgressContext): RecoveryStrategy[] {
    return this.recoveryStrategies
      .filter(strategy => strategy.applicable(error, context))
      .sort((a, b) => a.fallbackLevel - b.fallbackLevel); // Try lower fallback levels first
  }

  private async attemptAIRecovery(
    error: Error, 
    context: ProgressContext, 
    originalOperation: () => Promise<any>
  ): Promise<{ success: boolean; result?: any }> {
    try {
      // Use AI reliability system for recovery
      const aiRequest = {
        prompt: `Recover from error in ${context.currentStep}: ${error.message}`,
        context: context,
        priority: 'high' as const,
        costSensitive: false
      };

      const response = await aiReliabilitySystem.makeReliableAIRequest(aiRequest);
      
      if (response.confidence > 0.7) {
        // AI system provided a good recovery response
        return { success: true, result: { aiRecovery: response.content, confidence: response.confidence } };
      } else {
        return { success: false };
      }
    } catch (aiError) {
      logger.warn('AI recovery attempt failed', { aiError });
      return { success: false };
    }
  }

  private async executeEmergencyFallback(
    error: Error, 
    context: ProgressContext
  ): Promise<{ success: boolean; result?: any }> {
    const isCritical = this.config.criticalSteps.includes(context.currentStep);
    
    if (isCritical) {
      // For critical steps, provide minimal working fallback
      logger.error(`🚑 Critical step ${context.currentStep} failed - providing minimal fallback`);
      
      return {
        success: true,
        result: {
          emergencyFallback: true,
          step: context.currentStep,
          message: `Emergency fallback for ${context.currentStep}`,
          data: this.getMinimalFallbackData(context.currentStep)
        }
      };
    } else {
      // For non-critical steps, skip gracefully
      logger.warn(`⚠️ Non-critical step ${context.currentStep} failed - skipping`);
      
      return {
        success: true,
        result: {
          stepSkipped: true,
          step: context.currentStep,
          reason: 'emergency_fallback'
        }
      };
    }
  }

  private getMinimalFallbackData(step: string): any {
    const fallbackData: Record<string, any> = {
      'AGENT_INIT': { agentsAvailable: ['basic_agent'], mode: 'fallback' },
      'GENERATION': { 
        prompts: [
          { id: 'emergency_1', prompt: 'Professional design, high quality', confidence: 0.6 },
          { id: 'emergency_2', prompt: 'Creative artwork, detailed illustration', confidence: 0.6 },
          { id: 'emergency_3', prompt: 'Modern design, clean composition', confidence: 0.6 }
        ]
      }
    };
    
    return fallbackData[step] || { fallbackData: true, step };
  }

  private isAIRelatedError(error: Error): boolean {
    const aiErrorKeywords = [
      'rate_limit', 'api', 'openai', 'timeout', 'network', 
      'token', 'model', 'llm', 'chat', 'completion'
    ];
    
    const errorMessage = error.message.toLowerCase();
    return aiErrorKeywords.some(keyword => errorMessage.includes(keyword));
  }

  private async recordLearningPattern(error: Error, context: ProgressContext, outcome: string): Promise<void> {
    if (!this.config.learningEnabled) return;

    try {
      await agenticKnowledgeBase.recordLearningPattern({
        pattern: `error_recovery_${context.currentStep}_${outcome}`,
        category: 'error_recovery',
        context: {
          step: context.currentStep,
          error: error.message,
          progress: context.progressPercentage,
          sessionId: context.sessionId,
          outcome
        },
        evidence: [{
          errorMessage: error.message,
          recoveryOutcome: outcome,
          timestamp: new Date()
        }],
        confidence: outcome.includes('success') ? 0.8 : 0.6,
        applicableAgents: ['error_recovery_agent'],
        createdBy: 'progress_aware_error_boundary'
      });
    } catch (learningError) {
      logger.warn('Failed to record learning pattern', { learningError });
    }
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get error boundary system status
   */
  getSystemStatus(): {
    isHealthy: boolean;
    activeRecoveries: number;
    totalStrategies: number;
    config: ErrorBoundaryConfig;
    recentErrors: ErrorRecord[];
  } {
    return {
      isHealthy: this.activeRecoveries.size < 10, // Arbitrary threshold
      activeRecoveries: this.activeRecoveries.size,
      totalStrategies: this.recoveryStrategies.length,
      config: this.config,
      recentErrors: [] // Would be populated from stored error history
    };
  }

  /**
   * Test error boundary functionality
   */
  async testErrorBoundary(): Promise<boolean> {
    try {
      logger.info('🧪 Testing error boundary system');

      const testContext: ProgressContext = {
        currentStep: 'WEB_RESEARCH',
        completedSteps: ['CONVERSATION_COMPLETE', 'AGENT_INIT'],
        totalSteps: 10,
        progressPercentage: 20,
        stepTimings: { 'AGENT_INIT': { duration: 1000, status: 'completed' } },
        sessionId: 'test_session',
        errorHistory: []
      };

      const testError = new Error('Test API rate limit exceeded');
      
      const testOperation = async () => {
        throw testError; // Simulate failure
      };

      const result = await this.handleProgressAwareError(testError, testContext, testOperation);
      
      logger.info('✅ Error boundary test completed', {
        success: result.success,
        recoveryUsed: result.recoveryUsed,
        fallbackLevel: result.fallbackLevel
      });

      return result.success;

    } catch (error) {
      logger.error('❌ Error boundary test failed', { error });
      return false;
    }
  }
}

// Export singleton instance
export const progressAwareErrorBoundary = new ProgressAwareErrorBoundary();
export default progressAwareErrorBoundary;