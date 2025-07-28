/**
 * OCIL Adapters - Bridge External Templates with Existing Infrastructure
 * 
 * These adapters allow seamless integration of OCIL templates with your 
 * existing ai-services.ts and openaiService.ts infrastructure.
 */

import { AIImageRequest, AIImageResponse } from './ai-services.ts';

// OCIL-specific interfaces that extend your existing ones
export interface OCILAnalysis {
  complexity: 'simple' | 'medium' | 'complex';
  style: 'photorealistic' | 'artistic' | 'vector' | 'cartoon';
  isPhotorealistic: boolean;
  recommendedService: string;
  costSavingsPercent: number;
  reasoning: string;
  confidence: number;
}

export interface OCILRoutingRequest extends AIImageRequest {
  userTier?: 'free' | 'premium' | 'enterprise';
  userId?: string;
  forceModel?: string;
  enableCostOptimization?: boolean;
}

export interface OCILResponse extends AIImageResponse {
  ocilMetadata: {
    analysisUsed: OCILAnalysis;
    actualCost: number; // in cents
    savingsVsDalle: number; // in cents  
    routingTime: number; // milliseconds
    fallbackUsed?: boolean;
    modelFailures?: string[];
  };
}

/**
 * OCIL Prompt Analyzer - Extends your existing prompt engineering
 * Compatible with your existing prompt-engineering.ts shared service
 */
export class OCILAnalyzer {
  
  /**
   * Analyze prompt for intelligent routing
   * Uses templates from OCIL guide, compatible with your existing interfaces
   */
  static analyzePrompt(prompt: string, userTier: string = 'free'): OCILAnalysis {
    const lowerPrompt = prompt.toLowerCase();
    
    // Complexity analysis based on prompt characteristics
    let complexity: 'simple' | 'medium' | 'complex' = 'simple';
    if (prompt.length > 100) complexity = 'complex';
    else if (prompt.length > 50) complexity = 'medium';
    
    // Advanced complexity indicators
    const complexityIndicators = [
      'hyperdetailed', 'intricate', 'complex composition', 'multiple characters',
      'detailed background', 'cinematic lighting', 'multiple elements'
    ];
    if (complexityIndicators.some(indicator => lowerPrompt.includes(indicator))) {
      complexity = 'complex';
    }
    
    // Style detection
    const photoRealisticKeywords = [
      'photo', 'realistic', 'photorealistic', 'real person', 'photograph', 
      'portrait', 'candid', 'documentary', 'professional photography'
    ];
    const isPhotorealistic = photoRealisticKeywords.some(keyword => lowerPrompt.includes(keyword));
    
    const artisticKeywords = ['cartoon', 'anime', 'illustration', 'drawing', 'sketch', 'art style'];
    const vectorKeywords = ['logo', 'icon', 'simple', 'minimal', 'clean', 'geometric'];
    
    let style: 'photorealistic' | 'artistic' | 'vector' | 'cartoon' = 'artistic';
    if (isPhotorealistic) style = 'photorealistic';
    else if (vectorKeywords.some(kw => lowerPrompt.includes(kw))) style = 'vector';
    else if (lowerPrompt.includes('cartoon') || lowerPrompt.includes('anime')) style = 'cartoon';
    
    // OCIL routing decision logic
    let recommendedService = 'openai-dalle3'; // Default to your existing service
    let costSavingsPercent = 0;
    let reasoning = 'Default DALL-E 3 routing (maintains existing functionality)';
    let confidence = 0.8;
    
    // Route to SD3 for photorealistic content (premium users only)
    if (isPhotorealistic && userTier !== 'free') {
      recommendedService = 'huggingface-sd3';
      costSavingsPercent = 50;
      reasoning = 'SD3 selected for photorealistic content - superior quality + 50% cost reduction';
      confidence = 0.9;
    }
    // Route to SD3 for cost optimization on simple prompts (premium users)
    else if (complexity === 'simple' && userTier === 'premium') {
      recommendedService = 'huggingface-sd3';
      costSavingsPercent = 50;
      reasoning = 'SD3 selected for cost optimization - equivalent quality at 50% cost for simple prompts';
      confidence = 0.8;
    }
    // Keep complex artistic prompts on DALL-E 3 (its strength)
    else if (complexity === 'complex' && style === 'artistic') {
      recommendedService = 'openai-dalle3';
      reasoning = 'DALL-E 3 selected for complex artistic prompts - superior creative interpretation';
      confidence = 0.9;
    }
    
    return {
      complexity,
      style,
      isPhotorealistic,
      recommendedService,
      costSavingsPercent,
      reasoning,
      confidence
    };
  }
  
  /**
   * Get cost information for different services
   * Compatible with your existing OpenAIService cost tracking
   */
  static getCostInfo(service: string) {
    const costs = {
      'openai-dalle3': 4, // 4 cents (your current cost)
      'huggingface-sd3': 2, // 2 cents (50% savings)
      'stability-ai': 4, // 4 cents
      'replicate-flux': 15, // 15 cents (premium)
    };
    
    const costPerImage = costs[service as keyof typeof costs] || 4;
    const savingsVsDalle = costs['openai-dalle3'] - costPerImage;
    
    return {
      service,
      costPerImage,
      savingsVsDalle,
      savingsPercent: Math.round((savingsVsDalle / costs['openai-dalle3']) * 100)
    };
  }
}

/**
 * OCIL Service Router - Extends your existing ai-services.ts
 * This can be integrated into your existing generateImageWithConfig method
 */
export class OCILRouter {
  
  /**
   * Smart service selection with OCIL intelligence
   * Designed to replace/extend your existing service selection logic
   */
  static selectOptimalService(request: OCILRoutingRequest): string {
    // If user forces a specific model, respect it
    if (request.forceModel) {
      return request.forceModel;
    }
    
    // Use OCIL analysis for intelligent routing
    const analysis = OCILAnalyzer.analyzePrompt(request.prompt, request.userTier);
    
    // Apply business rules
    if (request.userTier === 'free' && analysis.recommendedService !== 'openai-dalle3') {
      // Free users always get DALL-E 3 (your existing free tier)
      return 'openai-dalle3';
    }
    
    return analysis.recommendedService;
  }
  
  /**
   * Enhanced routing with fallback support
   * Integrates with your existing service fallback array
   */
  static getServicePriorityOrder(request: OCILRoutingRequest): string[] {
    const optimalService = this.selectOptimalService(request);
    
    // Create priority order with optimal service first, then your existing fallbacks
    const fallbackOrder = ['openai-dalle3', 'stability-ai', 'replicate-flux'];
    
    // Put optimal service first, remove duplicates
    const priorityOrder = [
      optimalService,
      ...fallbackOrder.filter(service => service !== optimalService)
    ];
    
    return priorityOrder;
  }
}

/**
 * OCIL Response Adapter - Converts responses to your existing format
 * Ensures all OCIL enhancements work with your existing storage pipeline
 */
export class OCILResponseAdapter {
  
  /**
   * Convert OCIL response to your existing AIImageResponse format
   * Maintains compatibility with your existing storage and UI
   */
  static adaptResponse(
    response: any, 
    service: string, 
    analysis: OCILAnalysis,
    requestTime: number
  ): OCILResponse {
    
    // Handle different response formats from different services
    let imageUrl: string;
    
    if (service === 'huggingface-sd3') {
      // SD3 returns binary data, convert to data URL
      if (response instanceof ArrayBuffer) {
        const base64 = btoa(String.fromCharCode(...new Uint8Array(response)));
        imageUrl = `data:image/png;base64,${base64}`;
      } else if (response.url) {
        imageUrl = response.url;
      } else {
        throw new Error('Invalid SD3 response format');
      }
    } else {
      // OpenAI and other services return URL directly
      imageUrl = response.data?.[0]?.url || response.url;
    }
    
    if (!imageUrl) {
      throw new Error(`No image URL in response from ${service}`);
    }
    
    const costInfo = OCILAnalyzer.getCostInfo(service);
    
    // Return in your existing AIImageResponse format with OCIL metadata
    return {
      url: imageUrl,
      width: 1024, // Standard size for now
      height: 1024,
      format: 'png',
      service: service,
      requestId: `ocil_${Date.now()}`,
      ocilMetadata: {
        analysisUsed: analysis,
        actualCost: costInfo.costPerImage,
        savingsVsDalle: costInfo.savingsVsDalle,
        routingTime: Date.now() - requestTime,
        fallbackUsed: false // Set to true if fallback was used
      }
    };
  }
  
  /**
   * Convert OCIL cost data to your existing GenerationResult format
   * Maintains compatibility with your OpenAIService usage tracking
   */
  static adaptToGenerationResult(
    ocilResponse: OCILResponse,
    userId: string,
    remainingRequests: number,
    remainingBudget: number,
    usageInfo: any
  ) {
    return {
      success: true,
      imageUrl: ocilResponse.url,
      cost: ocilResponse.ocilMetadata.actualCost,
      remainingRequests,
      remainingBudget,
      usageInfo,
      // Additional OCIL metadata
      ocilMetadata: ocilResponse.ocilMetadata
    };
  }
}

/**
 * OCIL Integration Helper - Main entry point for OCIL functionality
 * Designed to be called from your existing generateImageWithConfig method
 */
export class OCILIntegration {
  
  /**
   * Main OCIL generation method - integrates with your existing pipeline
   * Can be called from your ai-services.ts generateImageWithConfig method
   */
  static async generateWithOCIL(request: OCILRoutingRequest): Promise<OCILResponse> {
    const startTime = Date.now();
    
    console.log('🎯 OCIL Generation Started:', {
      prompt: request.prompt.substring(0, 50) + '...',
      userTier: request.userTier,
      timestamp: new Date().toISOString()
    });
    
    // Step 1: Analyze prompt for optimal routing
    const analysis = OCILAnalyzer.analyzePrompt(request.prompt, request.userTier);
    
    console.log('🧠 OCIL Analysis:', {
      recommendedService: analysis.recommendedService,
      costSavings: analysis.costSavingsPercent + '%',
      reasoning: analysis.reasoning
    });
    
    // Step 2: Get service priority order with intelligent routing
    const servicePriority = OCILRouter.getServicePriorityOrder(request);
    
    console.log('🔄 Service Priority Order:', servicePriority);
    
    // Step 3: Try services in priority order (using your existing fallback logic)
    let lastError: Error | null = null;
    let serviceUsed = '';
    let response: any = null;
    
    for (const service of servicePriority) {
      try {
        console.log(`🚀 Attempting generation with ${service}...`);
        
        // This would call your existing service methods
        if (service === 'openai-dalle3') {
          // Call your existing OpenAI method
          response = await this.callExistingOpenAIService(request);
        } else if (service === 'huggingface-sd3') {
          // Call SD3 using template (to be implemented)
          response = await this.callSD3Service(request);
        } else {
          // Call other existing services
          response = await this.callExistingService(service, request);
        }
        
        serviceUsed = service;
        console.log(`✅ Generation successful with ${service}`);
        break;
        
      } catch (error) {
        console.warn(`❌ ${service} failed:`, error.message);
        lastError = error as Error;
        continue;
      }
    }
    
    if (!response || !serviceUsed) {
      throw new Error(`All services failed. Last error: ${lastError?.message}`);
    }
    
    // Step 4: Adapt response to your existing format
    const adaptedResponse = OCILResponseAdapter.adaptResponse(
      response, 
      serviceUsed, 
      analysis, 
      startTime
    );
    
    console.log('✅ OCIL Generation Complete:', {
      service: serviceUsed,
      cost: adaptedResponse.ocilMetadata.actualCost + '¢',
      savings: adaptedResponse.ocilMetadata.savingsVsDalle + '¢',
      time: adaptedResponse.ocilMetadata.routingTime + 'ms'
    });
    
    return adaptedResponse;
  }
  
  // Placeholder methods - these would integrate with your existing services
  private static async callExistingOpenAIService(request: OCILRoutingRequest) {
    // This would call your existing AIImageService.generateWithOpenAI
    throw new Error('Integration with existing OpenAI service needed');
  }
  
  private static async callSD3Service(request: OCILRoutingRequest) {
    // This would call the SD3 method we'll add to your ai-services.ts
    throw new Error('SD3 service integration needed');
  }
  
  private static async callExistingService(service: string, request: OCILRoutingRequest) {
    // This would call your existing service methods
    throw new Error(`Integration with existing ${service} service needed`);
  }
}

/**
 * Usage Example - How to integrate with your existing code:
 * 
 * // In your ai-services.ts, enhance generateImageWithConfig:
 * static async generateImageWithOCILRouting(request: AIImageRequest, userTier?: string): Promise<AIImageResponse> {
 *   const ocilRequest: OCILRoutingRequest = { ...request, userTier };
 *   const ocilResponse = await OCILIntegration.generateWithOCIL(ocilRequest);
 *   return ocilResponse; // Compatible with existing AIImageResponse
 * }
 * 
 * // In your openaiService.ts, enhance generateImage:
 * async generateImage(request: GenerationRequest): Promise<GenerationResult> {
 *   const ocilRequest: OCILRoutingRequest = { 
 *     prompt: request.prompt, 
 *     userTier: 'premium' // Determine from user data
 *   };
 *   const ocilResponse = await OCILIntegration.generateWithOCIL(ocilRequest);
 *   return OCILResponseAdapter.adaptToGenerationResult(ocilResponse, userId, remainingRequests, remainingBudget, usageInfo);
 * }
 */