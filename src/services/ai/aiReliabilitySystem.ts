/**
 * AI Reliability System - Enterprise-Grade Agentic Intelligence
 * 
 * Features:
 * - Intelligent retry logic with exponential backoff
 * - Circuit breakers for AI service health monitoring
 * - Adaptive model routing based on availability and performance
 * - Self-healing systems that automatically recover from failures
 * - Real-time health monitoring and performance analytics
 */

import { ChatOpenAI } from '@langchain/openai';
import { HumanMessage } from '@langchain/core/messages';
import { logger } from '@/utils/logger';

interface AIProvider {
  name: string;
  model: string;
  priority: number; // 1 = highest priority
  costPerToken: number;
  avgResponseTime: number;
  successRate: number;
  lastFailure?: Date;
  isHealthy: boolean;
}

interface RetryConfig {
  maxRetries: number;
  baseDelay: number; // milliseconds
  maxDelay: number;
  backoffMultiplier: number;
  retryableErrors: string[];
}

interface CircuitBreakerState {
  provider: string;
  state: 'closed' | 'open' | 'half-open';
  failureCount: number;
  successCount: number;
  lastFailureTime?: Date;
  nextAttemptTime?: Date;
  failureThreshold: number;
  recoveryTimeout: number; // milliseconds
}

interface AIRequest {
  prompt: string;
  context?: any;
  maxTokens?: number;
  temperature?: number;
  priority?: 'low' | 'normal' | 'high' | 'critical';
  requiresVision?: boolean;
  costSensitive?: boolean;
}

interface AIResponse {
  content: string;
  provider: string;
  model: string;
  cost: number;
  responseTime: number;
  confidence: number;
  fromCache?: boolean;
  retryCount?: number;
}

export class AIReliabilitySystem {
  private providers: Map<string, AIProvider> = new Map();
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private retryConfig: RetryConfig;
  private healthCheckInterval?: NodeJS.Timeout;
  private performanceMetrics: Map<string, any[]> = new Map();

  constructor() {
    this.retryConfig = {
      maxRetries: 3,
      baseDelay: 1000, // 1 second
      maxDelay: 30000, // 30 seconds
      backoffMultiplier: 2,
      retryableErrors: [
        'timeout',
        'network',
        'rate_limit',
        'temporary_unavailable',
        'server_error'
      ]
    };

    this.initializeProviders();
    this.startHealthMonitoring();
  }

  private initializeProviders(): void {
    // Primary providers in order of preference
    const providerConfigs: Omit<AIProvider, 'isHealthy' | 'successRate' | 'avgResponseTime'>[] = [
      {
        name: 'openai-gpt4',
        model: 'gpt-4-1106-preview',
        priority: 1,
        costPerToken: 0.00003,
      },
      {
        name: 'openai-gpt4-vision',
        model: 'gpt-4-vision-preview',
        priority: 2,
        costPerToken: 0.00005,
      },
      {
        name: 'openai-gpt35',
        model: 'gpt-3.5-turbo',
        priority: 3,
        costPerToken: 0.000002,
      }
    ];

    providerConfigs.forEach(config => {
      const provider: AIProvider = {
        ...config,
        isHealthy: true,
        successRate: 1.0,
        avgResponseTime: 0
      };

      this.providers.set(config.name, provider);

      // Initialize circuit breaker
      this.circuitBreakers.set(config.name, {
        provider: config.name,
        state: 'closed',
        failureCount: 0,
        successCount: 0,
        failureThreshold: 5,
        recoveryTimeout: 60000 // 1 minute
      });
    });

    logger.info('🛡️ AI Reliability System initialized', {
      providersCount: this.providers.size,
      circuitBreakersCount: this.circuitBreakers.size
    });
  }

  async makeReliableAIRequest(request: AIRequest): Promise<AIResponse> {
    const startTime = Date.now();
    let lastError: Error | null = null;
    let retryCount = 0;

    // Get available providers in priority order
    const availableProviders = this.getAvailableProviders(request);
    
    if (availableProviders.length === 0) {
      throw new Error('All AI providers are currently unavailable. Please try again later.');
    }

    // Try each provider with retry logic
    for (const provider of availableProviders) {
      try {
        logger.info('🤖 Attempting AI request', {
          provider: provider.name,
          priority: request.priority,
          retryCount
        });

        const response = await this.makeRequestWithRetry(provider, request, retryCount);
        
        // Record success
        this.recordSuccess(provider.name, Date.now() - startTime);
        
        return {
          ...response,
          provider: provider.name,
          model: provider.model,
          responseTime: Date.now() - startTime,
          retryCount
        };

      } catch (error) {
        lastError = error as Error;
        retryCount++;
        
        // Record failure
        this.recordFailure(provider.name, lastError);
        
        logger.warn('🚨 AI provider failed, trying next', {
          provider: provider.name,
          error: lastError.message,
          retryCount
        });

        // If this was the last provider, break out
        if (provider === availableProviders[availableProviders.length - 1]) {
          break;
        }

        // Wait before trying next provider
        await this.delay(this.calculateDelay(retryCount));
      }
    }

    // All providers failed
    logger.error('💥 All AI providers failed', {
      providersAttempted: availableProviders.length,
      totalRetries: retryCount,
      lastError: lastError?.message
    });

    throw new Error(`All AI providers are currently experiencing issues. Last error: ${lastError?.message || 'Unknown error'}`);
  }

  private async makeRequestWithRetry(
    provider: AIProvider,
    request: AIRequest,
    globalRetryCount: number
  ): Promise<Omit<AIResponse, 'provider' | 'model' | 'responseTime' | 'retryCount'>> {
    const circuitBreaker = this.circuitBreakers.get(provider.name)!;
    
    // Check circuit breaker
    if (circuitBreaker.state === 'open') {
      if (Date.now() < (circuitBreaker.nextAttemptTime || 0)) {
        throw new Error(`Circuit breaker open for ${provider.name}`);
      } else {
        // Transition to half-open
        circuitBreaker.state = 'half-open';
        logger.info('🔄 Circuit breaker transitioning to half-open', { provider: provider.name });
      }
    }

    let lastError: Error | null = null;
    
    for (let attempt = 0; attempt <= this.retryConfig.maxRetries; attempt++) {
      try {
        // Use Supabase Edge Function instead of direct OpenAI API call
        const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
        const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
        
        if (!supabaseUrl || !supabaseKey) {
          throw new Error('Supabase configuration missing');
        }

        const startTime = Date.now();
        const response = await fetch(`${supabaseUrl}/functions/v1/ai-chat-request`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${supabaseKey}`
          },
          body: JSON.stringify({
            model: provider.model,
            prompt: request.prompt,
            maxTokens: request.maxTokens || 2000,
            temperature: request.temperature || 0.3,
            provider: provider.name
          })
        });

        if (!response.ok) {
          throw new Error(`AI request failed: ${response.status} ${response.statusText}`);
        }

        const data = await response.json();
        
        if (!data.success) {
          throw new Error(data.error || 'AI request failed');
        }

        const responseTime = Date.now() - startTime;

        // Estimate cost (simplified)
        const estimatedCost = (request.prompt.length + data.content.length) * provider.costPerToken;

        // Calculate confidence based on response quality
        const confidence = this.calculateResponseConfidence(data.content, request);

        return {
          content: data.content,
          cost: estimatedCost,
          confidence,
          responseTime
        };

      } catch (error) {
        lastError = error as Error;
        
        // Check if error is retryable
        if (!this.isRetryableError(lastError) || attempt === this.retryConfig.maxRetries) {
          break;
        }

        const delay = this.calculateDelay(attempt);
        logger.warn(`🔄 Retrying AI request (attempt ${attempt + 1}/${this.retryConfig.maxRetries + 1})`, {
          provider: provider.name,
          delay,
          error: lastError.message
        });

        await this.delay(delay);
      }
    }

    throw lastError || new Error('AI request failed after all retries');
  }

  private getAvailableProviders(request: AIRequest): AIProvider[] {
    let availableProviders = Array.from(this.providers.values())
      .filter(provider => {
        const circuitBreaker = this.circuitBreakers.get(provider.name)!;
        return circuitBreaker.state !== 'open' && provider.isHealthy;
      });

    // Filter by capabilities
    if (request.requiresVision) {
      availableProviders = availableProviders.filter(p => p.name.includes('vision'));
    }

    // Sort by priority and performance
    availableProviders.sort((a, b) => {
      // If cost sensitive, prefer cheaper models
      if (request.costSensitive) {
        return a.costPerToken - b.costPerToken;
      }
      
      // Otherwise, prefer by priority and success rate
      if (a.priority !== b.priority) {
        return a.priority - b.priority;
      }
      
      return b.successRate - a.successRate;
    });

    return availableProviders;
  }

  private recordSuccess(providerName: string, responseTime: number): void {
    const provider = this.providers.get(providerName)!;
    const circuitBreaker = this.circuitBreakers.get(providerName)!;

    // Update provider metrics
    provider.avgResponseTime = (provider.avgResponseTime + responseTime) / 2;
    provider.successRate = Math.min(1.0, provider.successRate + 0.01);
    provider.isHealthy = true;

    // Update circuit breaker
    circuitBreaker.successCount++;
    circuitBreaker.failureCount = Math.max(0, circuitBreaker.failureCount - 1);

    if (circuitBreaker.state === 'half-open' && circuitBreaker.successCount >= 3) {
      circuitBreaker.state = 'closed';
      logger.info('✅ Circuit breaker closed after successful recovery', { provider: providerName });
    }

    // Record performance metrics
    this.recordPerformanceMetric(providerName, {
      timestamp: Date.now(),
      success: true,
      responseTime,
      type: 'success'
    });
  }

  private recordFailure(providerName: string, error: Error): void {
    const provider = this.providers.get(providerName)!;
    const circuitBreaker = this.circuitBreakers.get(providerName)!;

    // Update provider metrics
    provider.successRate = Math.max(0.0, provider.successRate - 0.05);
    provider.lastFailure = new Date();

    // Update circuit breaker
    circuitBreaker.failureCount++;
    circuitBreaker.lastFailureTime = new Date();

    // Check if we should open the circuit breaker
    if (circuitBreaker.failureCount >= circuitBreaker.failureThreshold) {
      circuitBreaker.state = 'open';
      circuitBreaker.nextAttemptTime = new Date(Date.now() + circuitBreaker.recoveryTimeout);
      provider.isHealthy = false;
      
      logger.warn('🚨 Circuit breaker opened due to failures', {
        provider: providerName,
        failureCount: circuitBreaker.failureCount,
        nextAttempt: circuitBreaker.nextAttemptTime
      });
    }

    // Record performance metrics
    this.recordPerformanceMetric(providerName, {
      timestamp: Date.now(),
      success: false,
      error: error.message,
      type: 'failure'
    });
  }

  private recordPerformanceMetric(providerName: string, metric: any): void {
    if (!this.performanceMetrics.has(providerName)) {
      this.performanceMetrics.set(providerName, []);
    }

    const metrics = this.performanceMetrics.get(providerName)!;
    metrics.push(metric);

    // Keep only last 1000 metrics per provider
    if (metrics.length > 1000) {
      metrics.splice(0, metrics.length - 1000);
    }
  }

  private isRetryableError(error: Error): boolean {
    const errorMessage = error.message.toLowerCase();
    return this.retryConfig.retryableErrors.some(retryableError =>
      errorMessage.includes(retryableError)
    );
  }

  private calculateDelay(attempt: number): number {
    const delay = Math.min(
      this.retryConfig.baseDelay * Math.pow(this.retryConfig.backoffMultiplier, attempt),
      this.retryConfig.maxDelay
    );
    
    // Add jitter to prevent thundering herd
    return delay + Math.random() * 1000;
  }

  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  private calculateResponseConfidence(content: string, request: AIRequest): number {
    let confidence = 0.7; // Base confidence
    
    // Boost confidence based on response length and complexity
    if (content.length > 200) confidence += 0.1;
    if (content.includes('{') && content.includes('}')) confidence += 0.05; // JSON response
    if (request.context) confidence += 0.05; // Had context
    
    // Reduce confidence for very short responses
    if (content.length < 50) confidence -= 0.2;
    
    return Math.max(0.1, Math.min(1.0, confidence));
  }

  private startHealthMonitoring(): void {
    // Skip health monitoring in browser environments to avoid Node.js-specific issues
    if (typeof window !== 'undefined') {
      logger.info('🔍 AI health monitoring skipped in browser environment');
      return;
    }
    
    this.healthCheckInterval = setInterval(() => {
      this.performHealthChecks();
    }, 30000); // Check every 30 seconds

    logger.info('🔍 AI health monitoring started');
  }

  private async performHealthChecks(): Promise<void> {
    const healthCheckPromises = Array.from(this.providers.keys()).map(providerName =>
      this.checkProviderHealth(providerName)
    );

    await Promise.allSettled(healthCheckPromises);
  }

  private async checkProviderHealth(providerName: string): Promise<void> {
    try {
      const provider = this.providers.get(providerName)!;
      const circuitBreaker = this.circuitBreakers.get(providerName)!;

      // Skip if circuit breaker is open and not ready for retry
      if (circuitBreaker.state === 'open' && Date.now() < (circuitBreaker.nextAttemptTime || 0)) {
        return;
      }

      // Simple health check with minimal request
      const healthCheckRequest: AIRequest = {
        prompt: 'Respond with "OK" if you are functioning properly.',
        maxTokens: 10,
        temperature: 0
      };

      await this.makeRequestWithRetry(provider, healthCheckRequest, 0);
      
      logger.debug('✅ Health check passed', { provider: providerName });

    } catch (error) {
      logger.warn('❌ Health check failed', {
        provider: providerName,
        error: (error as Error).message
      });
    }
  }

  // Public API methods

  getSystemHealth(): {
    overallHealth: 'healthy' | 'degraded' | 'unhealthy';
    providers: Array<{
      name: string;
      isHealthy: boolean;
      successRate: number;
      avgResponseTime: number;
      circuitBreakerState: string;
    }>;
    metrics: {
      totalRequests: number;
      successfulRequests: number;
      failedRequests: number;
      avgResponseTime: number;
    };
  } {
    const providerHealth = Array.from(this.providers.entries()).map(([name, provider]) => ({
      name,
      isHealthy: provider.isHealthy,
      successRate: provider.successRate,
      avgResponseTime: provider.avgResponseTime,
      circuitBreakerState: this.circuitBreakers.get(name)!.state
    }));

    const healthyProviders = providerHealth.filter(p => p.isHealthy).length;
    const totalProviders = providerHealth.length;

    let overallHealth: 'healthy' | 'degraded' | 'unhealthy';
    if (healthyProviders === totalProviders) {
      overallHealth = 'healthy';
    } else if (healthyProviders > 0) {
      overallHealth = 'degraded';
    } else {
      overallHealth = 'unhealthy';
    }

    // Calculate overall metrics
    const allMetrics = Array.from(this.performanceMetrics.values()).flat();
    const totalRequests = allMetrics.length;
    const successfulRequests = allMetrics.filter(m => m.success).length;
    const failedRequests = totalRequests - successfulRequests;
    const avgResponseTime = allMetrics
      .filter(m => m.responseTime)
      .reduce((sum, m) => sum + m.responseTime, 0) / Math.max(1, totalRequests);

    return {
      overallHealth,
      providers: providerHealth,
      metrics: {
        totalRequests,
        successfulRequests,
        failedRequests,
        avgResponseTime
      }
    };
  }

  async shutdown(): Promise<void> {
    if (this.healthCheckInterval) {
      clearInterval(this.healthCheckInterval);
    }
    logger.info('🛡️ AI Reliability System shutdown');
  }

  // Test method for demonstrating reliability features
  async testReliabilityFeatures(): Promise<boolean> {
    try {
      logger.info('🧪 Testing AI reliability features');

      // Test 1: Normal request
      const normalRequest: AIRequest = {
        prompt: 'Test normal AI request functionality.',
        priority: 'normal'
      };

      const response1 = await this.makeReliableAIRequest(normalRequest);
      logger.info('✅ Normal request test passed', {
        provider: response1.provider,
        confidence: response1.confidence
      });

      // Test 2: High priority request
      const highPriorityRequest: AIRequest = {
        prompt: 'Test high priority AI request.',
        priority: 'high'
      };

      const response2 = await this.makeReliableAIRequest(highPriorityRequest);
      logger.info('✅ High priority request test passed', {
        provider: response2.provider,
        responseTime: response2.responseTime
      });

      // Test 3: Cost-sensitive request
      const costSensitiveRequest: AIRequest = {
        prompt: 'Test cost-sensitive request routing.',
        costSensitive: true
      };

      const response3 = await this.makeReliableAIRequest(costSensitiveRequest);
      logger.info('✅ Cost-sensitive request test passed', {
        provider: response3.provider,
        cost: response3.cost
      });

      // Show system health
      const health = this.getSystemHealth();
      logger.info('📊 Current system health', health);

      return true;

    } catch (error) {
      logger.error('❌ Reliability test failed', { error });
      return false;
    }
  }
}

// Export singleton instance
export const aiReliabilitySystem = new AIReliabilitySystem();
export default aiReliabilitySystem;