
import { supabase } from '@/integrations/supabase/client';
import { imageProcessor, ImageProcessingUtils } from '@/utils/imageProcessing';
import { AIServiceUtils, aiServiceRouter } from '@/utils/aiServiceRouter';
import { PromptEngineering, PromptConfig } from '@/utils/promptEngineering';
import { aiPerformanceOptimizer } from '@/utils/aiPerformance';
import { aiCache } from '@/utils/aiCache';
import { logger } from '@/utils/logger';

export interface MultiModalRequest {
  textPrompt: string;
  images?: File[];
  styleModifiers?: string[];
  colorMood?: string;
  creativeCombination?: string;
}

export interface MultiModalResponse {
  success: boolean;
  design_id: string;
  asset_url: string;
  original_prompt: string;
  enhanced_prompt: string;
  analysis: {
    detected_elements: string[];
    applied_styles: string[];
    color_palette: string[];
    composition_notes: string;
  };
  processing_info: {
    ai_service: string;
    processing_time_ms: number;
    image_analysis_results?: ImageAnalysisResult[];
  };
}

interface ImageAnalysisResult {
  filename: string;
  detected_elements: string[];
  style_hints: string[];
  dominant_colors: string[];
  composition: string;
}

class MultiModalAIService {
  
  /**
   * Process multi-modal creative brief (text + images + styles)
   */
  async processCreativeBrief(request: MultiModalRequest): Promise<MultiModalResponse> {
    logger.info('🎨 Processing multi-modal creative brief with enhanced prompt engineering:', request);
    
    try {
      // Step 1: Enhanced prompt analysis and engineering
      const promptAnalysis = PromptEngineering.analyze(request.textPrompt);
      
      // Build comprehensive prompt configuration
      const promptConfig: PromptConfig = {
        userPrompt: request.textPrompt,
        style: promptAnalysis.style,
        category: promptAnalysis.category,
        mood: promptAnalysis.mood,
        colors: promptAnalysis.colors || (request.colorMood ? [request.colorMood] : undefined),
        complexity: promptAnalysis.complexity,
        printQuality: request.styleModifiers?.includes('premium') ? 'premium' : 'standard',
        targetAudience: promptAnalysis.targetAudience
      };

      // Add style modifiers to prompt
      if (request.styleModifiers && request.styleModifiers.length > 0) {
        promptConfig.userPrompt += `, ${request.styleModifiers.join(', ')} style`;
      }

      // Add creative combination
      if (request.creativeCombination) {
        promptConfig.userPrompt += `, ${request.creativeCombination}`;
      }

      // Generate enhanced prompt
      const enhancedPromptResult = PromptEngineering.enhance(promptConfig);
      
      logger.info('📝 Enhanced prompt engineering:', {
        complexity: enhancedPromptResult.estimatedComplexity,
        recommendedService: enhancedPromptResult.recommendedService,
        qualityModifiers: enhancedPromptResult.qualityModifiers
      });

      // Step 2: Get user information
      const userTier = await this.getUserTier();
      const aiRequestParams = PromptEngineering.buildAIRequest(promptConfig);
      const priority = promptConfig.printQuality === 'premium' ? 'high' : 'normal';

      // Step 3: Convert images to base64 if any
      let imageData: Array<{ data: string; filename: string }> = [];
      
      if (request.images && request.images.length > 0) {
        logger.info('📸 Converting images to base64...');
        imageData = await Promise.all(
          request.images.map(async (file) => ({
            data: await this.fileToBase64(file),
            filename: file.name
          }))
        );
        
        // Add image context to prompt
        enhancedPromptResult.enhancedPrompt += `\n\nINCORPORATE REFERENCE IMAGES: Drawing inspiration from ${imageData.length} uploaded reference image(s), maintain the original creative vision while integrating relevant visual elements.`;
      }
      
      // Step 4: Call the real AI service directly via Supabase Edge Functions
      const userId = await this.getUserId();
      const { data: aiResponse, error } = await supabase.functions.invoke('multi-modal-generate', {
        body: {
          text_prompt: enhancedPromptResult.enhancedPrompt,
          images: imageData,
          style_modifiers: request.styleModifiers,
          color_mood: request.colorMood,
          creative_combination: request.creativeCombination,
          user_id: userId
        }
      });

      if (error) {
        throw new Error(`AI service error: ${error.message}`);
      }

      if (!aiResponse || !aiResponse.success) {
        throw new Error(aiResponse?.message || 'AI generation failed');
      }

      logger.info(`✅ AI generation completed using ${aiResponse.processing_info.ai_service} (${aiResponse.processing_info.processing_time_ms}ms)`);

      // Step 5: Process the AI response into our standard format
      const data = aiResponse;
      
      logger.info('✅ Multi-modal processing completed:', data);
      
      // Post-process the generated image for optimization
      if (data.asset_url && data.success) {
        try {
          logger.info('🖼️ Post-processing generated image...');
          const processedResult = await imageProcessor.processImage(data.asset_url, {
            enhanceQuality: true,
            optimizeForWeb: true,
            generateThumbnail: true,
            removeBackground: false, // AI already handles transparency
            targetFormat: 'auto',
            quality: 90
          });
          
          // Update response with optimized URLs and enhanced prompt info
          data.asset_url = processedResult.optimizedUrl;
          data.enhanced_prompt = enhancedPromptResult.enhancedPrompt;
          data.processing_info = {
            ...data.processing_info,
            prompt_engineering: {
              estimated_complexity: typeof enhancedPromptResult.estimatedComplexity === 'string' ? enhancedPromptResult.estimatedComplexity : 'unknown',
              recommended_service: typeof enhancedPromptResult.recommendedService === 'string' ? enhancedPromptResult.recommendedService : 'fallback',
              quality_modifiers: Array.isArray(enhancedPromptResult.qualityModifiers) ? enhancedPromptResult.qualityModifiers : [],
              negative_prompt: typeof enhancedPromptResult.negativePrompt === 'string' ? enhancedPromptResult.negativePrompt : ''
            },
            optimized_image: processedResult.processedUrl,
            thumbnail_url: processedResult.thumbnailUrl,
            image_metadata: processedResult.metadata
          };
          
          logger.info('✨ Image post-processing completed');
        } catch (processingError) {
          logger.warn('⚠️ Image post-processing failed, using original:', { error: processingError });
          // Continue with original image if post-processing fails
        }
      }
      
      return data as MultiModalResponse;
      
    } catch (error) {
      logger.error('❌ Multi-modal processing failed:', { error });
      
      // Enhanced fallback system with optimization
      return await this.createOptimizedFallback(request, error, enhancedPromptResult);
    }
  }
  
  /**
   * Create fallback response when AI generation fails
   */
  private createFallbackResponse(request: MultiModalRequest, error: unknown): MultiModalResponse {
    logger.info('🔄 Creating fallback response for failed AI generation');
    
    const fallbackImageUrl = this.generateFallbackImage(request.textPrompt);
    
    return {
      success: true,
      design_id: `fallback-${Date.now()}`,
      asset_url: fallbackImageUrl,
      original_prompt: request.textPrompt,
      enhanced_prompt: `${request.textPrompt} (using fallback visualization)`,
      analysis: {
        detected_elements: ['text-based-design'],
        applied_styles: request.styleModifiers || ['modern'],
        color_palette: this.extractColorsFromMood(request.colorMood),
        composition_notes: 'Fallback design generated while AI service is unavailable'
      },
      processing_info: {
        ai_service: 'fallback-generator',
        processing_time_ms: 500
      }
    };
  }
  
  /**
   * Generate fallback image URL using text-to-image services with optimization
   */
  private generateFallbackImage(prompt: string): string {
    // Use multiple fallback image services with better quality
    const services = [
      `https://source.unsplash.com/1024x1024/?${encodeURIComponent(prompt.split(' ').slice(0, 3).join(' '))}`,
      `https://picsum.photos/1024/1024?random=${Math.floor(Math.random() * 1000)}`,
      `https://via.placeholder.com/1024x1024/4A90E2/FFFFFF?text=${encodeURIComponent(prompt.slice(0, 30))}`
    ];
    
    // Return a random service for variety
    return services[Math.floor(Math.random() * services.length)];
  }

  /**
   * Enhanced fallback with optimized image processing
   */
  private async createOptimizedFallback(request: MultiModalRequest, error: unknown, enhancedPromptResult?: Record<string, unknown>): Promise<MultiModalResponse> {
    logger.info('🔄 Creating optimized fallback response');
    
    const fallbackImageUrl = this.generateFallbackImage(request.textPrompt);
    
    try {
      // Try to optimize the fallback image
      const processedResult = await imageProcessor.processImage(fallbackImageUrl, {
        enhanceQuality: true,
        optimizeForWeb: true,
        generateThumbnail: true,
        targetDimensions: { width: 1024, height: 1024 },
        quality: 85,
        fallbackToSimple: true
      });

      return {
        success: true,
        design_id: `fallback-${Date.now()}`,
        asset_url: processedResult.optimizedUrl,
        original_prompt: request.textPrompt,
        enhanced_prompt: `${request.textPrompt} (optimized fallback)`,
        analysis: {
          detected_elements: ['fallback-design'],
          applied_styles: request.styleModifiers || ['modern'],
          color_palette: this.extractColorsFromMood(request.colorMood),
          composition_notes: 'Optimized fallback design with enhanced quality'
        },
        processing_info: {
          ai_service: 'optimized-fallback',
          processing_time_ms: processedResult.metadata.processingTime,
          image_metadata: processedResult.metadata
        }
      };
    } catch (processingError) {
      logger.warn('Fallback optimization failed, using simple fallback', { error: processingError });
      return this.createFallbackResponse(request, error);
    }
  }
  
  /**
   * Extract color palette from mood description
   */
  private extractColorsFromMood(colorMood?: string): string[] {
    const moodColors: Record<string, string[]> = {
      'warm': ['#FF6B6B', '#FF8E53', '#FF6B9D'],
      'cool': ['#4ECDC4', '#45B7D1', '#96CEB4'],
      'vibrant': ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4'],
      'monochrome': ['#2C3E50', '#34495E', '#7F8C8D'],
      'pastel': ['#FFB6C1', '#E6E6FA', '#F0E68C', '#B0E0E6'],
      'dark': ['#2C3E50', '#34495E', '#1A252F'],
      'bright': ['#FF4757', '#2ED573', '#3742FA', '#FFA726']
    };
    
    const mood = colorMood?.toLowerCase() || 'vibrant';
    return moodColors[mood] || moodColors['vibrant'];
  }
  
  /**
   * Analyze request complexity for AI routing
   */
  private analyzeRequestComplexity(request: MultiModalRequest): 'simple' | 'medium' | 'complex' {
    let complexityScore = 0;
    
    // Text prompt complexity
    if (request.textPrompt.length > 100) complexityScore += 1;
    if (request.textPrompt.includes('detailed') || request.textPrompt.includes('intricate')) complexityScore += 1;
    
    // Image complexity
    if (request.images && request.images.length > 0) complexityScore += 1;
    if (request.images && request.images.length > 2) complexityScore += 1;
    
    // Style complexity
    if (request.styleModifiers && request.styleModifiers.length > 2) complexityScore += 1;
    if (request.styleModifiers?.includes('premium') || request.styleModifiers?.includes('professional')) complexityScore += 2;
    
    // Creative combination complexity
    if (request.creativeCombination) complexityScore += 1;
    
    if (complexityScore >= 4) return 'complex';
    if (complexityScore >= 2) return 'medium';
    return 'simple';
  }
  
  /**
   * Get user tier for AI service selection
   */
  private async getUserTier(): Promise<'free' | 'pro' | 'enterprise'> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return 'free';
      
      // Check user subscription or tier from profiles table
      const { data: profile } = await supabase
        .from('profiles')
        .select('subscription_tier')
        .eq('id', user.id)
        .single();
        
      return (profile?.subscription_tier as 'free' | 'pro' | 'enterprise') || 'free';
    } catch (error) {
      logger.warn('Failed to get user tier:', { error });
      return 'free';
    }
  }

  /**
   * Get current user ID
   */
  private async getUserId(): Promise<string | undefined> {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      return user?.id;
    } catch (error) {
      logger.warn('Failed to get user ID:', { error });
      return undefined;
    }
  }
  
  /**
   * Determine quality requirement based on request
   */
  private getQualityRequirement(request: MultiModalRequest): number {
    let quality = 7; // Default quality
    
    if (request.styleModifiers?.includes('premium')) quality = 9;
    else if (request.styleModifiers?.includes('professional')) quality = 8;
    else if (request.styleModifiers?.includes('quick')) quality = 6;
    
    return Math.min(10, Math.max(1, quality));
  }
  
  /**
   * Get budget for user tier
   */
  private getBudgetForUser(userTier: 'free' | 'pro' | 'enterprise'): number | undefined {
    switch (userTier) {
      case 'free': return 0.02; // Free users limited to cheap services
      case 'pro': return 0.08; // Pro users can use mid-tier services
      case 'enterprise': return undefined; // No budget limit for enterprise
      default: return 0.02;
    }
  }
  
  /**
   * Convert file to base64 string
   */
  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => {
        const result = reader.result as string;
        // Remove the data:mime/type;base64, prefix
        const base64 = result.split(',')[1];
        resolve(base64);
      };
      reader.onerror = error => {
        logger.error('Failed to convert file to base64:', { error });
        reject(new Error('Failed to process uploaded image. Please try a different image.'));
      };
    });
  }
}

// Export singleton instance
export const multiModalAI = new MultiModalAIService();
