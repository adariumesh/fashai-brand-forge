
import { apiClient } from '@/lib/api';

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
      // Step 1: Analyze uploaded images if any
      let imageAnalysis: any[] = [];
      if (request.images && request.images.length > 0) {
        imageAnalysis = await this.analyzeImages(request.images);
      }
      
      // Step 2: Build enhanced prompt with all context
      const enhancedPrompt = this.buildEnhancedPrompt(
        request.textPrompt,
        imageAnalysis,
        request.styleModifiers,
        request.colorMood,
        request.creativeCombination
      );
      
      console.log('📝 Enhanced prompt:', enhancedPrompt);
      
      // Step 3: Generate design using enhanced prompt
      const result = await apiClient.quickGenerate(enhancedPrompt);
      
      // Step 4: Return enriched response
      return {
        success: true,
        design_id: result.design_id,
        asset_url: result.asset_url,
        original_prompt: request.textPrompt,
        enhanced_prompt: enhancedPrompt,
        analysis: {
          detected_elements: this.extractElements(imageAnalysis),
          applied_styles: request.styleModifiers || [],
          color_palette: this.extractColors(request.colorMood),
          composition_notes: this.generateCompositionNotes(request)
        },
        processing_info: {
          ai_service: result.ai_service || 'multi-modal-pipeline',
          processing_time_ms: Date.now(),
          image_analysis_results: imageAnalysis
        }
      };
      
    } catch (error) {
      console.error('❌ Multi-modal processing failed:', error);
      throw error;
    }
  }
  
  /**
   * Analyze uploaded images for content and style
   */
  private async analyzeImages(images: File[]): Promise<any[]> {
    const analyses = [];
    
    for (const image of images) {
      try {
        // Convert image to base64 for analysis
        const base64 = await this.fileToBase64(image);
        
        // Simple image analysis (in production, use vision AI)
        const analysis = {
          filename: image.name,
          size: image.size,
          type: image.type,
          dominant_colors: ['#placeholder'], // Would use color analysis
          detected_objects: ['placeholder'], // Would use object detection
          style_hints: ['uploaded_reference'], // Would use style classification
          composition: 'user_provided_reference'
        };
        
        analyses.push(analysis);
        
      } catch (error) {
        console.error('Image analysis failed:', error);
        analyses.push({
          filename: image.name,
          error: 'analysis_failed'
        });
      }
    }
    
    return analyses;
  }
  
  /**
   * Build comprehensive prompt from all inputs
   */
  private buildEnhancedPrompt(
    textPrompt: string,
    imageAnalysis: any[],
    styleModifiers?: string[],
    colorMood?: string,
    creativeCombination?: string
  ): string {
    let enhanced = textPrompt;
    
    // Add t-shirt design context
    enhanced = `Create a t-shirt design: ${enhanced}`;
    
    // Add style modifiers
    if (styleModifiers && styleModifiers.length > 0) {
      enhanced += `, incorporating ${styleModifiers.join(' and ')} aesthetic`;
    }
    
    // Add color mood
    if (colorMood) {
      const colorMap: Record<string, string> = {
        neon: 'bright neon colors, glowing effects',
        pastel: 'soft pastel colors, dreamy tones',
        monochrome: 'black and white, grayscale tones',
        vibrant: 'bold vibrant colors, high saturation',
        earth: 'natural earth tones, organic colors'
      };
      enhanced += `, using ${colorMap[colorMood] || colorMood} color palette`;
    }
    
    // Add image context
    if (imageAnalysis.length > 0) {
      enhanced += `, inspired by uploaded reference materials`;
      // In production, would add specific image analysis insights
    }
    
    // Add creative combination
    if (creativeCombination) {
      enhanced += `, ${creativeCombination}`;
    }
    
    // Add technical requirements
    enhanced += `, transparent background, high quality, print-ready design, vector-style illustration`;
    
    return enhanced;
  }
  
  /**
   * Extract detected elements from image analysis
   */
  private extractElements(imageAnalysis: any[]): string[] {
    const elements = [];
    
    for (const analysis of imageAnalysis) {
      if (analysis.detected_objects) {
        elements.push(...analysis.detected_objects);
      }
    }
    
    return [...new Set(elements)]; // Remove duplicates
  }
  
  /**
   * Get color palette from mood selection
   */
  private extractColors(colorMood?: string): string[] {
    const colorPalettes: Record<string, string[]> = {
      neon: ['#FF00FF', '#00FFFF', '#FFFF00', '#FF4500'],
      pastel: ['#FFB6C1', '#E6E6FA', '#98FB98', '#F0E68C'],
      monochrome: ['#000000', '#FFFFFF', '#808080', '#C0C0C0'],
      vibrant: ['#FF4500', '#32CD32', '#1E90FF', '#FFD700'],
      earth: ['#8B4513', '#DEB887', '#6B8E23', '#CD853F']
    };
    
    return colorMood ? colorPalettes[colorMood] || [] : [];
  }
  
  /**
   * Generate composition notes for the design
   */
  private generateCompositionNotes(request: MultiModalRequest): string {
    const notes = [];
    
    if (request.images && request.images.length > 0) {
      notes.push(`Incorporating ${request.images.length} reference image(s)`);
    }
    
    if (request.styleModifiers && request.styleModifiers.length > 0) {
      notes.push(`Applied ${request.styleModifiers.join(', ')} styling`);
    }
    
    if (request.colorMood) {
      notes.push(`Using ${request.colorMood} color mood`);
    }
    
    return notes.join('. ') || 'Clean design composition';
  }
  
  /**
   * Convert file to base64 string
   */
  private fileToBase64(file: File): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = error => reject(error);
    });
  }
}

// Export singleton instance
export const multiModalAI = new MultiModalAIService();
