
import { supabase } from '@/integrations/supabase/client';
import { imageProcessor, ImageProcessingUtils } from '@/utils/imageProcessing';
import { AIServiceUtils, aiServiceRouter } from '@/utils/aiServiceRouter';
import { PromptEngineering, PromptConfig } from '@/utils/promptEngineering';
import { aiPerformanceOptimizer } from '@/utils/aiPerformance';
import { aiCache } from '@/utils/aiCache';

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
    console.log('🎨 Processing multi-modal creative brief with enhanced prompt engineering:', request);
    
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
      
      console.log('📝 Enhanced prompt engineering:', {
        complexity: enhancedPromptResult.estimatedComplexity,
        recommendedService: enhancedPromptResult.recommendedService,
        qualityModifiers: enhancedPromptResult.qualityModifiers
      });

      // Step 2: Determine optimal AI service based on enhanced analysis
      const userTier = await this.getUserTier();
      const aiRequestParams = PromptEngineering.buildAIRequest(promptConfig);
      const priority = promptConfig.printQuality === 'premium' ? 'high' : 'normal';

      // Step 3: Convert images to base64 if any
      let imageData: Array<{ data: string; filename: string }> = [];
      
      if (request.images && request.images.length > 0) {
        console.log('📸 Converting images to base64...');
        imageData = await Promise.all(
          request.images.map(async (file) => ({
            data: await this.fileToBase64(file),
            filename: file.name
          }))
        );
        
        // Add image context to prompt
        enhancedPromptResult.enhancedPrompt += `\n\nINCORPORATE REFERENCE IMAGES: Drawing inspiration from ${imageData.length} uploaded reference image(s), maintain the original creative vision while integrating relevant visual elements.`;
      }
      
      // Step 4: Use performance-optimized AI processing with caching
      const aiResponse = await aiPerformanceOptimizer.processRequest(
        enhancedPromptResult.enhancedPrompt,
        {
          ...aiRequestParams,
          priority: priority as 'low' | 'normal' | 'high',
          userTier,
          budget: this.getBudgetForUser(userTier),
          timeoutMs: 45000 // 45 second timeout
        }
      );

      console.log(`✅ AI generation completed using ${aiResponse.serviceUsed} (${aiResponse.processingTime}ms, $${aiResponse.cost})`);

      // Step 5: Process the AI response into our standard format
      const data = aiResponse.data;
      
      if (!aiResponse || !data) {
        throw new Error('AI service returned no data');
      }
      
      if (!data.success) {
        console.error('❌ AI generation failed:', data);
        
        // Handle specific failure cases
        if (data?.error === 'Generation failed') {
          throw new Error('AI generation failed. Your design might be too complex or violate content policies. Please try a different prompt.');
        } else if (data?.message?.includes('API key')) {
          throw new Error('AI service is temporarily unavailable. Using stock image instead. Your design will still work great!');
        } else {
          throw new Error(data?.message || 'AI generation failed. Please try again with a different prompt.');
        }
      }
      
      console.log('✅ Multi-modal processing completed:', data);
      
      // Post-process the generated image for optimization
      if (data.asset_url && data.success) {
        try {
          console.log('🖼️ Post-processing generated image...');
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
            ai_service: aiResponse.serviceUsed,
            processing_time_ms: aiResponse.processingTime,
            cost: aiResponse.cost,
            quality_score: aiResponse.qualityScore,
            prompt_engineering: {
              estimated_complexity: enhancedPromptResult.estimatedComplexity,
              recommended_service: enhancedPromptResult.recommendedService,
              quality_modifiers: enhancedPromptResult.qualityModifiers,
              negative_prompt: enhancedPromptResult.negativePrompt
            },
            optimized_image: processedResult.processedUrl,
            thumbnail_url: processedResult.thumbnailUrl,
            image_metadata: processedResult.metadata
          };
          
          console.log('✨ Image post-processing completed');
        } catch (processingError) {
          console.warn('⚠️ Image post-processing failed, using original:', processingError);
          // Continue with original image if post-processing fails
        }
      }
      
      return data as MultiModalResponse;
      
    } catch (error) {
      console.error('❌ Multi-modal processing failed:', error);
      
      // Enhanced fallback system with optimization
      return await this.createOptimizedFallback(request, error, enhancedPromptResult);
    }
  }
  
  /**
   * Create fallback response when AI generation fails
   */
  private createFallbackResponse(request: MultiModalRequest, error: unknown): MultiModalResponse {
    console.log('🔄 Creating fallback response for failed AI generation');
    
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
  private async createOptimizedFallback(request: MultiModalRequest, error: unknown, enhancedPromptResult?: any): Promise<MultiModalResponse> {
    console.log('🔄 Creating optimized fallback response');
    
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
      console.warn('Fallback optimization failed, using simple fallback');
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
      console.warn('Failed to get user tier:', error);
      return 'free';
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
        console.error('Failed to convert file to base64:', error);
        reject(new Error('Failed to process uploaded image. Please try a different image.'));
      };
    });
  }
}

// Export singleton instance
export const multiModalAI = new MultiModalAIService();
