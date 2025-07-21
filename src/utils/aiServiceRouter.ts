import { supabase } from '@/integrations/supabase/client';
import { SupabaseErrorHandler } from './errorRecovery';
import { logger } from '@/utils/logger';

export interface AIServiceConfig {
  id: string;
  name: string;
  endpoint: string;
  costPerRequest: number;
  qualityScore: number;
  averageResponseTime: number;
  maxConcurrentRequests: number;
  specialties: AICapability[];
  isAvailable: boolean;
  lastHealthCheck: number;
}

export type AICapability = 
  | 'text-to-image'
  | 'image-enhancement' 
  | 'background-removal'
  | 'style-transfer'
  | 'image-upscaling'
  | 'multi-modal'
  | 'fast-generation'
  | 'high-quality';

export interface AIRequest {
  type: AICapability;
  complexity: 'simple' | 'medium' | 'complex';
  priority: 'low' | 'normal' | 'high';
  budget?: number;
  timeoutMs?: number;
  qualityRequirement?: number; // 1-10 scale
  userTier?: 'free' | 'pro' | 'enterprise';
}

export interface AIServiceResponse {
  serviceUsed: string;
  cost: number;
  processingTime: number;
  qualityScore: number;
  data: Record<string, unknown>;
  metadata: {
    fallbacksUsed: number;
    totalAttempts: number;
    optimization: string[];
  };
}

class AIServiceRouter {
  private services: Map<string, AIServiceConfig> = new Map();
  private requestQueue: Map<string, number> = new Map();
  private lastUsageCheck = 0;
  private readonly HEALTH_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    this.initializeServices();
  }

  private initializeServices() {
    // OpenAI DALL-E 3 - Premium service
    this.services.set('dalle3', {
      id: 'dalle3',
      name: 'DALL-E 3',
      endpoint: 'multi-modal-generate',
      costPerRequest: 0.08, // $0.08 per image
      qualityScore: 9.5,
      averageResponseTime: 25000, // 25 seconds
      maxConcurrentRequests: 5,
      specialties: ['text-to-image', 'high-quality', 'multi-modal'],
      isAvailable: true,
      lastHealthCheck: Date.now()
    });

    // Quick Generate - Fast but lower quality
    this.services.set('quick', {
      id: 'quick',
      name: 'Quick Generate',
      endpoint: 'quick-generate',
      costPerRequest: 0.02, // $0.02 per image
      qualityScore: 7.0,
      averageResponseTime: 8000, // 8 seconds
      maxConcurrentRequests: 10,
      specialties: ['text-to-image', 'fast-generation'],
      isAvailable: true,
      lastHealthCheck: Date.now()
    });

    // Background Removal Service
    this.services.set('bg-removal', {
      id: 'bg-removal',
      name: 'Enhanced Background Removal',
      endpoint: 'enhanced-background-removal',
      costPerRequest: 0.01, // $0.01 per image
      qualityScore: 8.5,
      averageResponseTime: 5000, // 5 seconds
      maxConcurrentRequests: 15,
      specialties: ['background-removal', 'image-enhancement'],
      isAvailable: true,
      lastHealthCheck: Date.now()
    });

    // Fallback Service (Local Processing)
    this.services.set('fallback', {
      id: 'fallback',
      name: 'Local Fallback',
      endpoint: 'local',
      costPerRequest: 0,
      qualityScore: 6.0,
      averageResponseTime: 2000, // 2 seconds
      maxConcurrentRequests: 50,
      specialties: ['text-to-image', 'fast-generation'],
      isAvailable: true,
      lastHealthCheck: Date.now()
    });
  }

  /**
   * Intelligently route AI request to best available service
   */
  async routeRequest(request: AIRequest): Promise<AIServiceResponse> {
    logger.info('🧠 Routing AI request:', request);

    // Update service health if needed
    await this.updateServiceHealth();

    // Get suitable services for this request
    const candidates = this.findSuitableServices(request);
    
    if (candidates.length === 0) {
      throw new Error('No suitable AI services available for this request');
    }

    // Select optimal service based on multiple factors
    const selectedService = this.selectOptimalService(candidates, request);
    
    logger.info(`🎯 Selected service: ${selectedService.name} (${selectedService.id})`);

    // Execute request with fallback chain
    return await this.executeWithFallback(selectedService, candidates, request);
  }

  /**
   * Find services that can handle the request type
   */
  private findSuitableServices(request: AIRequest): AIServiceConfig[] {
    const suitableServices: AIServiceConfig[] = [];

    for (const service of this.services.values()) {
      if (!service.isAvailable) continue;
      
      // Check if service supports the required capability
      if (!service.specialties.includes(request.type)) continue;
      
      // Check quality requirement
      if (request.qualityRequirement && service.qualityScore < request.qualityRequirement) continue;
      
      // Check current load
      const currentLoad = this.requestQueue.get(service.id) || 0;
      if (currentLoad >= service.maxConcurrentRequests) continue;
      
      // Check budget constraints
      if (request.budget && service.costPerRequest > request.budget) continue;

      suitableServices.push(service);
    }

    // Sort by priority factors
    return suitableServices.sort((a, b) => {
      // Priority-based scoring
      let scoreA = this.calculateServiceScore(a, request);
      let scoreB = this.calculateServiceScore(b, request);
      
      return scoreB - scoreA; // Higher score first
    });
  }

  /**
   * Calculate service score based on request requirements
   */
  private calculateServiceScore(service: AIServiceConfig, request: AIRequest): number {
    let score = 0;

    // Quality weight (0-40 points)
    score += (service.qualityScore / 10) * 40;

    // Speed weight (0-30 points) - inverse of response time
    const speedScore = Math.max(0, 30 - (service.averageResponseTime / 1000));
    score += speedScore;

    // Cost efficiency (0-20 points) - inverse of cost
    const costScore = Math.max(0, 20 - (service.costPerRequest * 100));
    score += costScore;

    // Availability weight (0-10 points)
    const currentLoad = this.requestQueue.get(service.id) || 0;
    const loadRatio = currentLoad / service.maxConcurrentRequests;
    score += (1 - loadRatio) * 10;

    // Priority adjustments
    if (request.priority === 'high') {
      // Favor faster services for high priority
      score += speedScore * 0.5;
    } else if (request.priority === 'low') {
      // Favor cheaper services for low priority
      score += costScore * 0.5;
    }

    // Complexity adjustments
    if (request.complexity === 'complex' && service.specialties.includes('high-quality')) {
      score += 15;
    } else if (request.complexity === 'simple' && service.specialties.includes('fast-generation')) {
      score += 10;
    }

    // User tier adjustments
    if (request.userTier === 'free' && service.costPerRequest === 0) {
      score += 20; // Strongly favor free services for free users
    } else if (request.userTier === 'enterprise' && service.specialties.includes('high-quality')) {
      score += 15; // Favor quality for enterprise users
    }

    return score;
  }

  /**
   * Select optimal service from candidates
   */
  private selectOptimalService(candidates: AIServiceConfig[], request: AIRequest): AIServiceConfig {
    // For high priority requests, always choose the best quality available service
    if (request.priority === 'high') {
      return candidates[0];
    }

    // For normal/low priority, consider load balancing
    const availableCandidates = candidates.filter(service => {
      const currentLoad = this.requestQueue.get(service.id) || 0;
      return currentLoad < service.maxConcurrentRequests * 0.8; // Keep some headroom
    });

    return availableCandidates.length > 0 ? availableCandidates[0] : candidates[0];
  }

  /**
   * Execute request with automatic fallback
   */
  private async executeWithFallback(
    primaryService: AIServiceConfig,
    fallbackServices: AIServiceConfig[],
    request: AIRequest
  ): Promise<AIServiceResponse> {
    const startTime = Date.now();
    let totalAttempts = 0;
    let fallbacksUsed = 0;
    const optimizations: string[] = [];

    // Track request load
    this.incrementRequestLoad(primaryService.id);

    try {
      // Try primary service first
      totalAttempts++;
      const result = await this.executeRequest(primaryService, request);
      
      return {
        serviceUsed: primaryService.name,
        cost: primaryService.costPerRequest,
        processingTime: Date.now() - startTime,
        qualityScore: primaryService.qualityScore,
        data: result,
        metadata: {
          fallbacksUsed,
          totalAttempts,
          optimization: optimizations
        }
      };

    } catch (primaryError) {
      logger.warn(`Primary service ${primaryService.name} failed:`, { error: primaryError });
      optimizations.push('primary-service-failed');
      
      // Try fallback services
      for (const fallbackService of fallbackServices.slice(1)) {
        if (fallbackService.id === primaryService.id) continue;
        
        fallbacksUsed++;
        totalAttempts++;
        
        try {
          logger.info(`🔄 Trying fallback service: ${fallbackService.name}`);
          this.incrementRequestLoad(fallbackService.id);
          
          const result = await this.executeRequest(fallbackService, request);
          optimizations.push(`fallback-to-${fallbackService.id}`);
          
          return {
            serviceUsed: fallbackService.name,
            cost: fallbackService.costPerRequest,
            processingTime: Date.now() - startTime,
            qualityScore: fallbackService.qualityScore,
            data: result,
            metadata: {
              fallbacksUsed,
              totalAttempts,
              optimization: optimizations
            }
          };

        } catch (fallbackError) {
          logger.warn(`Fallback service ${fallbackService.name} failed:`, { error: fallbackError });
        } finally {
          this.decrementRequestLoad(fallbackService.id);
        }
      }

      // If all services failed, try local fallback
      fallbacksUsed++;
      totalAttempts++;
      optimizations.push('all-services-failed-local-fallback');
      
      const fallbackResult = await this.executeLocalFallback(request);
      
      return {
        serviceUsed: 'Local Fallback',
        cost: 0,
        processingTime: Date.now() - startTime,
        qualityScore: 6.0,
        data: fallbackResult,
        metadata: {
          fallbacksUsed,
          totalAttempts,
          optimization: optimizations
        }
      };

    } finally {
      this.decrementRequestLoad(primaryService.id);
    }
  }

  /**
   * Execute request on specific service
   */
  private async executeRequest(service: AIServiceConfig, request: AIRequest): Promise<any> {
    if (service.endpoint === 'local') {
      return await this.executeLocalFallback(request);
    }

    const timeout = request.timeoutMs || service.averageResponseTime * 2;

    return await SupabaseErrorHandler.withSupabaseRetry(
      async () => {
        const { data, error } = await supabase.functions.invoke(service.endpoint, {
          body: this.buildRequestBody(request),
          headers: {
            'X-Service-Priority': request.priority,
            'X-Request-Timeout': timeout.toString()
          }
        });

        if (error) throw error;
        if (!data?.success) {
          throw new Error(data?.message || 'Service request failed');
        }

        return data;
      },
      `ai-service-${service.id}`,
      undefined
    );
  }

  /**
   * Build request body for service call
   */
  private buildRequestBody(request: AIRequest): any {
    const baseBody = {
      request_type: request.type,
      complexity: request.complexity,
      priority: request.priority,
      quality_requirement: request.qualityRequirement || 7,
      user_tier: request.userTier || 'free'
    };

    // Add specific parameters based on request type
    return baseBody;
  }

  /**
   * Execute local fallback processing
   */
  private async executeLocalFallback(request: AIRequest): Promise<any> {
    logger.info('🏠 Executing local fallback for request:', request.type);
    
    // Return appropriate fallback based on request type
    switch (request.type) {
      case 'text-to-image':
        return {
          success: true,
          asset_url: `https://source.unsplash.com/1024x1024/?design,${Date.now()}`,
          design_id: `local-${Date.now()}`,
          original_prompt: 'Local fallback design',
          enhanced_prompt: 'Generated locally while AI services are unavailable',
          analysis: {
            detected_elements: ['fallback-design'],
            applied_styles: ['modern'],
            color_palette: ['#4A90E2', '#FFFFFF'],
            composition_notes: 'Local fallback generation'
          },
          processing_info: {
            ai_service: 'local-fallback',
            processing_time_ms: 2000
          }
        };
      
      case 'background-removal':
        return {
          success: true,
          processed_image_url: request.originalUrl,
          processing_info: {
            service: 'local-fallback',
            background_removed: false,
            note: 'Background removal unavailable, returned original image'
          }
        };
      
      default:
        throw new Error(`Local fallback not implemented for request type: ${request.type}`);
    }
  }

  /**
   * Update service health status
   */
  private async updateServiceHealth(): Promise<void> {
    const now = Date.now();
    if (now - this.lastUsageCheck < this.HEALTH_CHECK_INTERVAL) {
      return;
    }

    this.lastUsageCheck = now;
    
    // Quick health check for each service
    for (const [serviceId, service] of this.services.entries()) {
      if (serviceId === 'fallback') continue; // Skip local fallback
      
      try {
        // Quick ping to check if service is responsive
        const startTime = Date.now();
        const { error } = await supabase.functions.invoke(service.endpoint, {
          body: { health_check: true },
          headers: { 'X-Health-Check': 'true' }
        });
        
        const responseTime = Date.now() - startTime;
        
        // Update service status
        service.isAvailable = !error;
        service.lastHealthCheck = now;
        
        // Update average response time (simple moving average)
        if (!error) {
          service.averageResponseTime = (service.averageResponseTime * 0.8) + (responseTime * 0.2);
        }
        
        logger.info(`🏥 Health check ${service.name}: ${service.isAvailable ? '✅' : '❌'} (${responseTime}ms)`);
        
      } catch (error) {
        service.isAvailable = false;
        logger.warn(`Health check failed for ${service.name}:`, { error });
      }
    }
  }

  /**
   * Track request load for load balancing
   */
  private incrementRequestLoad(serviceId: string): void {
    const current = this.requestQueue.get(serviceId) || 0;
    this.requestQueue.set(serviceId, current + 1);
  }

  private decrementRequestLoad(serviceId: string): void {
    const current = this.requestQueue.get(serviceId) || 0;
    this.requestQueue.set(serviceId, Math.max(0, current - 1));
  }

  /**
   * Get service statistics
   */
  getServiceStats(): Record<string, any> {
    const stats: Record<string, any> = {};
    
    for (const [serviceId, service] of this.services.entries()) {
      stats[serviceId] = {
        name: service.name,
        isAvailable: service.isAvailable,
        currentLoad: this.requestQueue.get(serviceId) || 0,
        maxLoad: service.maxConcurrentRequests,
        averageResponseTime: service.averageResponseTime,
        costPerRequest: service.costPerRequest,
        qualityScore: service.qualityScore,
        lastHealthCheck: new Date(service.lastHealthCheck).toISOString()
      };
    }
    
    return stats;
  }

  /**
   * Force refresh service availability
   */
  async refreshServices(): Promise<void> {
    this.lastUsageCheck = 0; // Force immediate health check
    await this.updateServiceHealth();
  }
}

// Export singleton instance
export const aiServiceRouter = new AIServiceRouter();

// Convenience functions for common use cases
export const AIServiceUtils = {
  /**
   * Generate image with smart routing
   */
  async generateImage(prompt: string, options: Partial<AIRequest> = {}): Promise<AIServiceResponse> {
    return await aiServiceRouter.routeRequest({
      type: 'text-to-image',
      complexity: 'medium',
      priority: 'normal',
      qualityRequirement: 7,
      ...options
    });
  },

  /**
   * Remove background with smart routing
   */
  async removeBackground(imageUrl: string, options: Partial<AIRequest> = {}): Promise<AIServiceResponse> {
    return await aiServiceRouter.routeRequest({
      type: 'background-removal',
      complexity: 'simple',
      priority: 'normal',
      ...options,
      originalUrl: imageUrl
    } as AIRequest & { originalUrl: string });
  },

  /**
   * Quick generation for previews
   */
  async quickGenerate(prompt: string, userTier: 'free' | 'pro' | 'enterprise' = 'free'): Promise<AIServiceResponse> {
    return await aiServiceRouter.routeRequest({
      type: 'text-to-image',
      complexity: 'simple',
      priority: 'normal',
      qualityRequirement: 6,
      userTier,
      budget: userTier === 'free' ? 0.02 : undefined
    });
  },

  /**
   * High-quality generation for final designs
   */
  async highQualityGenerate(prompt: string, userTier: 'pro' | 'enterprise' = 'pro'): Promise<AIServiceResponse> {
    return await aiServiceRouter.routeRequest({
      type: 'text-to-image',
      complexity: 'complex',
      priority: 'high',
      qualityRequirement: 9,
      userTier
    });
  }
};

export default aiServiceRouter;