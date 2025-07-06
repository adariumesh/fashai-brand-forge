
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
    image_analysis_results?: any[];
  };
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
        throw new Error(`Multi-modal processing failed: ${error.message}`);
      }
      
      if (!data || !data.success) {
        console.error('❌ Multi-modal processing failed:', data);
        throw new Error(data?.message || 'Multi-modal processing failed');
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
