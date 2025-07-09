
import { supabase } from '@/integrations/supabase/client';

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
    console.log('🎨 Processing multi-modal creative brief:', request);
    
    try {
      // Step 1: Convert images to base64 if any
      let imageData: Array<{ data: string; filename: string }> = [];
      
      if (request.images && request.images.length > 0) {
        console.log('📸 Converting images to base64...');
        imageData = await Promise.all(
          request.images.map(async (file) => ({
            data: await this.fileToBase64(file),
            filename: file.name
          }))
        );
      }
      
      // Step 2: Call the multi-modal-generate edge function
      const { data, error } = await supabase.functions.invoke('multi-modal-generate', {
        body: {
          text_prompt: request.textPrompt,
          images: imageData,
          style_modifiers: request.styleModifiers,
          color_mood: request.colorMood,
          creative_combination: request.creativeCombination,
          user_id: (await supabase.auth.getUser()).data.user?.id
        }
      });
      
      if (error) {
        console.error('❌ Edge function error:', error);
        
        // Provide user-friendly error messages based on error type
        if (error.message?.includes('network') || error.message?.includes('fetch')) {
          throw new Error('Network connection failed. Please check your internet connection and try again.');
        } else if (error.message?.includes('timeout')) {
          throw new Error('AI generation timed out. Please try with a simpler prompt or try again later.');
        } else if (error.message?.includes('rate limit') || error.message?.includes('quota')) {
          throw new Error('AI service is temporarily busy. Please try again in a few minutes.');
        } else {
          throw new Error(`AI generation failed: ${error.message || 'Unknown error'}`);
        }
      }
      
      if (!data || !data.success) {
        console.error('❌ Multi-modal processing failed:', data);
        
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
      return data as MultiModalResponse;
      
    } catch (error) {
      console.error('❌ Multi-modal processing failed:', error);
      throw error;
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
      reader.onerror = error => reject(error);
    });
  }
}

// Export singleton instance
export const multiModalAI = new MultiModalAIService();
