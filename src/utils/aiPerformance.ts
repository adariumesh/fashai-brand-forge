import { aiCache } from './aiCache';
import { aiServiceRouter, AIRequest, AIServiceResponse } from './aiServiceRouter';
import { logger } from '@/utils/logger';

export interface PerformanceConfig {
  enableBatching: boolean;
  batchSize: number;
  batchTimeout: number;
  maxRetries: number;
  retryDelay: number;
  enablePreloading: boolean;
  concurrencyLimit: number;
}

export interface RequestMetrics {
  requestId: string;
  startTime: number;
  endTime?: number;
  duration?: number;
  cacheHit: boolean;
  serviceUsed: string;
  cost: number;
  retryCount: number;
  success: boolean;
  errorMessage?: string;
}

interface BatchedRequest {
  id: string;
  request: AIRequest & { prompt: string };
  resolve: (value: AIServiceResponse) => void;
  reject: (error: Error) => void;
  timestamp: number;
  retryCount: number;
}

export class AIPerformanceOptimizer {
  private config: PerformanceConfig;
  private requestQueue: BatchedRequest[] = [];
  private activeRequests = new Map<string, RequestMetrics>();
  private batchTimer: NodeJS.Timeout | null = null;
  private concurrentRequests = 0;
  private performanceMetrics = {
    totalRequests: 0,
    totalCacheHits: 0,
    totalCacheMisses: 0,
    averageResponseTime: 0,
    totalCostSaved: 0,
    failureRate: 0
  };

  constructor(config?: Partial<PerformanceConfig>) {
    this.config = {
      enableBatching: true,
      batchSize: 5,
      batchTimeout: 2000, // 2 seconds
      maxRetries: 3,
      retryDelay: 1000, // 1 second
      enablePreloading: true,
      concurrencyLimit: 10,
      ...config
    };
  }

  /**
   * Optimized AI request with caching, batching, and retry logic
   */
  async processRequest(prompt: string, params: AIRequest): Promise<AIServiceResponse> {
    const requestId = this.generateRequestId();
    const startTime = Date.now();

    // Initialize metrics
    const metrics: RequestMetrics = {
      requestId,
      startTime,
      cacheHit: false,
      serviceUsed: 'unknown',
      cost: 0,
      retryCount: 0,
      success: false
    };

    this.activeRequests.set(requestId, metrics);

    try {
      // Step 1: Check cache first
      const cachedResult = await aiCache.get(prompt, params);
      if (cachedResult) {
        metrics.cacheHit = true;
        metrics.serviceUsed = cachedResult.metadata.serviceUsed;
        metrics.cost = 0; // No cost for cached results
        metrics.success = true;
        metrics.endTime = Date.now();
        metrics.duration = metrics.endTime - startTime;

        this.performanceMetrics.totalCacheHits++;
        this.performanceMetrics.totalCostSaved += cachedResult.metadata.cost;

        logger.info('⚡ Cache hit - instant response:', {
          requestId,
          duration: metrics.duration,
          savedCost: cachedResult.metadata.cost
        });

        return {
          serviceUsed: cachedResult.metadata.serviceUsed,
          cost: 0,
          processingTime: metrics.duration,
          qualityScore: cachedResult.metadata.quality,
          data: cachedResult.result,
          metadata: {
            fallbacksUsed: 0,
            totalAttempts: 1,
            optimization: ['cache-hit']
          }
        };
      }

      this.performanceMetrics.totalCacheMisses++;

      // Step 2: Apply performance optimizations
      let result: AIServiceResponse;

      if (this.config.enableBatching && this.shouldBatch(params)) {
        result = await this.processWithBatching(prompt, params, metrics);
      } else {
        result = await this.processWithConcurrencyControl(prompt, params, metrics);
      }

      // Step 3: Cache the result
      await aiCache.set(prompt, params, result.data, {
        serviceUsed: result.serviceUsed,
        processingTime: result.processingTime,
        cost: result.cost
      });

      metrics.success = true;
      metrics.endTime = Date.now();
      metrics.duration = metrics.endTime - startTime;
      metrics.serviceUsed = result.serviceUsed;
      metrics.cost = result.cost;

      this.updatePerformanceMetrics(metrics);

      return result;

    } catch (error) {
      metrics.success = false;
      metrics.endTime = Date.now();
      metrics.duration = metrics.endTime - startTime;
      metrics.errorMessage = error instanceof Error ? error.message : 'Unknown error';

      this.updatePerformanceMetrics(metrics);
      throw error;

    } finally {
      this.activeRequests.delete(requestId);
    }
  }

  /**
   * Process request with batching optimization
   */
  private async processWithBatching(
    prompt: string, 
    params: AIRequest, 
    metrics: RequestMetrics
  ): Promise<AIServiceResponse> {
    return new Promise((resolve, reject) => {
      const batchedRequest: BatchedRequest = {
        id: metrics.requestId,
        request: { ...params, prompt },
        resolve,
        reject,
        timestamp: Date.now(),
        retryCount: 0
      };

      this.requestQueue.push(batchedRequest);

      // Process batch if it's full or timer expires
      if (this.requestQueue.length >= this.config.batchSize) {
        this.processBatch();
      } else if (!this.batchTimer) {
        this.batchTimer = setTimeout(() => {
          this.processBatch();
        }, this.config.batchTimeout);
      }
    });
  }

  /**
   * Process request with concurrency control
   */
  private async processWithConcurrencyControl(
    prompt: string, 
    params: AIRequest, 
    metrics: RequestMetrics
  ): Promise<AIServiceResponse> {
    // Wait for available slot if at concurrency limit
    while (this.concurrentRequests >= this.config.concurrencyLimit) {
      await this.delay(100);
    }

    this.concurrentRequests++;

    try {
      return await this.executeWithRetry(prompt, params, metrics);
    } finally {
      this.concurrentRequests--;
    }
  }

  /**
   * Execute request with retry logic
   */
  private async executeWithRetry(
    prompt: string, 
    params: AIRequest, 
    metrics: RequestMetrics
  ): Promise<AIServiceResponse> {
    let lastError: Error;

    for (let attempt = 0; attempt <= this.config.maxRetries; attempt++) {
      try {
        metrics.retryCount = attempt;
        
        if (attempt > 0) {
          logger.info(`🔄 Retry attempt ${attempt} for request ${metrics.requestId}`);
          await this.delay(this.config.retryDelay * Math.pow(2, attempt - 1)); // Exponential backoff
        }

        const result = await aiServiceRouter.routeRequest({
          ...params,
          prompt
        } as any);

        return result;

      } catch (error) {
        lastError = error instanceof Error ? error : new Error('Unknown error');
        
        // Don't retry on certain types of errors
        if (this.shouldNotRetry(lastError)) {
          throw lastError;
        }
      }
    }

    throw lastError!;
  }

  /**
   * Process a batch of requests
   */
  private async processBatch(): Promise<void> {
    if (this.batchTimer) {
      clearTimeout(this.batchTimer);
      this.batchTimer = null;
    }

    if (this.requestQueue.length === 0) return;

    const batch = this.requestQueue.splice(0, this.config.batchSize);
    
    logger.info(`🔄 Processing batch of ${batch.length} requests`);

    // Process requests in parallel with concurrency control
    const promises = batch.map(async (batchedRequest) => {
      try {
        const result = await this.processWithConcurrencyControl(
          batchedRequest.request.prompt,
          batchedRequest.request,
          { 
            requestId: batchedRequest.id,
            startTime: batchedRequest.timestamp,
            cacheHit: false,
            serviceUsed: 'unknown',
            cost: 0,
            retryCount: 0,
            success: false
          }
        );
        batchedRequest.resolve(result);
      } catch (error) {
        batchedRequest.reject(error instanceof Error ? error : new Error('Batch processing failed'));
      }
    });

    await Promise.all(promises);
  }

  /**
   * Check if request should be batched
   */
  private shouldBatch(params: AIRequest): boolean {
    return this.config.enableBatching && 
           params.priority !== 'high' && 
           params.complexity !== 'complex';
  }

  /**
   * Check if error should not be retried
   */
  private shouldNotRetry(error: Error): boolean {
    const noRetryMessages = [
      'API key not configured',
      'content policy violation',
      'invalid prompt',
      'authentication failed'
    ];

    return noRetryMessages.some(msg => 
      error.message.toLowerCase().includes(msg.toLowerCase())
    );
  }

  /**
   * Generate unique request ID
   */
  private generateRequestId(): string {
    return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Delay utility
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Update performance metrics
   */
  private updatePerformanceMetrics(metrics: RequestMetrics): void {
    this.performanceMetrics.totalRequests++;
    
    if (metrics.duration) {
      // Update average response time using moving average
      const alpha = 0.1; // Smoothing factor
      this.performanceMetrics.averageResponseTime = 
        (alpha * metrics.duration) + 
        ((1 - alpha) * this.performanceMetrics.averageResponseTime);
    }

    // Update failure rate
    const totalFailures = this.performanceMetrics.totalRequests - 
                         this.performanceMetrics.totalCacheHits - 
                         Array.from(this.activeRequests.values()).filter(m => m.success).length;
    
    this.performanceMetrics.failureRate = 
      (totalFailures / this.performanceMetrics.totalRequests) * 100;
  }

  /**
   * Get performance statistics
   */
  getPerformanceStats() {
    const cacheStats = aiCache.getStats();
    
    return {
      ...this.performanceMetrics,
      cacheHitRate: cacheStats.hitRate,
      activeRequests: this.activeRequests.size,
      queuedRequests: this.requestQueue.length,
      concurrentRequests: this.concurrentRequests,
      memoryUsage: aiCache.getMemoryUsage(),
      uptime: Date.now() - (this.performanceMetrics as any).startTime || Date.now()
    };
  }

  /**
   * Preload common prompts for better performance
   */
  async preloadCommonPrompts(prompts: string[]): Promise<void> {
    if (!this.config.enablePreloading) return;

    logger.info(`🚀 Preloading ${prompts.length} common prompts...`);

    const preloadPromises = prompts.map(async (prompt) => {
      const params: AIRequest = {
        type: 'text-to-image',
        complexity: 'simple',
        priority: 'low',
        qualityRequirement: 6
      };

      try {
        await this.processRequest(prompt, params);
        logger.info(`✅ Preloaded: ${prompt.substring(0, 30)}...`);
      } catch (error) {
        logger.warn(`❌ Failed to preload: ${prompt.substring(0, 30)}...`, { error });
      }
    });

    await Promise.all(preloadPromises);
    logger.info('✅ Preloading completed');
  }

  /**
   * Monitor and log performance metrics
   */
  startPerformanceMonitoring(): void {
    setInterval(() => {
      const stats = this.getPerformanceStats();
      
      logger.info('📊 AI Performance Stats:', {
        totalRequests: stats.totalRequests,
        cacheHitRate: `${stats.cacheHitRate.toFixed(1)}%`,
        averageResponseTime: `${stats.averageResponseTime.toFixed(0)}ms`,
        failureRate: `${stats.failureRate.toFixed(1)}%`,
        activeRequests: stats.activeRequests,
        costSaved: `$${stats.totalCostSaved.toFixed(2)}`
      });
    }, 30000); // Every 30 seconds
  }

  /**
   * Optimize configuration based on usage patterns
   */
  autoOptimizeConfig(): void {
    const stats = this.getPerformanceStats();
    
    // Adjust batch size based on queue patterns
    if (stats.queuedRequests > this.config.batchSize * 2) {
      this.config.batchSize = Math.min(10, this.config.batchSize + 1);
      logger.info(`📈 Increased batch size to ${this.config.batchSize}`);
    } else if (stats.queuedRequests === 0 && this.config.batchSize > 3) {
      this.config.batchSize = Math.max(3, this.config.batchSize - 1);
      logger.info(`📉 Decreased batch size to ${this.config.batchSize}`);
    }

    // Adjust concurrency based on performance
    if (stats.averageResponseTime > 30000 && this.config.concurrencyLimit > 5) {
      this.config.concurrencyLimit--;
      logger.info(`📉 Reduced concurrency limit to ${this.config.concurrencyLimit}`);
    } else if (stats.averageResponseTime < 15000 && this.config.concurrencyLimit < 15) {
      this.config.concurrencyLimit++;
      logger.info(`📈 Increased concurrency limit to ${this.config.concurrencyLimit}`);
    }
  }
}

// Export singleton instance
export const aiPerformanceOptimizer = new AIPerformanceOptimizer();

// Start monitoring
aiPerformanceOptimizer.startPerformanceMonitoring();

// Auto-optimize every 5 minutes
setInterval(() => {
  aiPerformanceOptimizer.autoOptimizeConfig();
}, 5 * 60 * 1000);

export default aiPerformanceOptimizer;