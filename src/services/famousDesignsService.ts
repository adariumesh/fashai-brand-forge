/**
 * Famous Designs Service
 * Handles AI integration and style transfer for famous designs
 */

import { supabase } from '@/integrations/supabase/client';
import { FAMOUS_DESIGNS, type FamousDesign } from '@/data/famousDesigns';

export interface StyleTransferResult {
  success: boolean;
  imageUrl?: string;
  prompt?: string;
  error?: string;
}

export interface AIRecreationOptions {
  basePrompt: string;
  style: string;
  userContent?: string;
  aspectRatio?: string;
  quality?: 'standard' | 'high';
}

export class FamousDesignsService {
  
  /**
   * Recreate a famous design using AI with user's content
   */
  async recreateWithAI(design: FamousDesign, userContent?: string): Promise<StyleTransferResult> {
    try {
      const enhancedPrompt = userContent 
        ? `${userContent}, in the style of ${design.title} by ${design.artist}, ${design.aiPrompt}`
        : design.aiPrompt;

      const { data, error } = await supabase.functions.invoke('generate-ai-image', {
        body: {
          prompt: enhancedPrompt,
          style: design.movement,
          aspectRatio: '1:1',
          quality: 'high',
          negativePrompt: 'low quality, blurry, distorted',
          model: 'dall-e-3'
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      return {
        success: true,
        imageUrl: data.imageUrl,
        prompt: enhancedPrompt
      };

    } catch (error) {
      console.error('AI recreation failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'AI recreation failed'
      };
    }
  }

  /**
   * Apply style transfer from a famous design to user's image
   */
  async applyStyleTransfer(design: FamousDesign, userImageUrl: string): Promise<StyleTransferResult> {
    try {
      const { data, error } = await supabase.functions.invoke('style-transfer', {
        body: {
          sourceImageUrl: userImageUrl,
          styleDescription: `${design.movement} style, inspired by ${design.title} by ${design.artist}`,
          techniques: design.techniques,
          colors: design.colors,
          intensity: 0.8
        }
      });

      if (error) {
        throw new Error(error.message);
      }

      return {
        success: true,
        imageUrl: data.styledImageUrl,
        prompt: `Style transfer applied: ${design.movement} style`
      };

    } catch (error) {
      console.error('Style transfer failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Style transfer failed'
      };
    }
  }

  /**
   * Generate variations of a famous design
   */
  async generateVariations(design: FamousDesign, count: number = 3): Promise<StyleTransferResult[]> {
    const variations = [];
    const styleVariations = [
      'modern interpretation',
      'abstract version',
      'minimalist style',
      'watercolor technique',
      'digital art style'
    ];

    for (let i = 0; i < count; i++) {
      const variation = styleVariations[i % styleVariations.length];
      const enhancedPrompt = `${design.aiPrompt}, ${variation}`;

      try {
        const result = await this.recreateWithAI({
          ...design,
          aiPrompt: enhancedPrompt
        });
        variations.push(result);
      } catch (error) {
        variations.push({
          success: false,
          error: `Variation ${i + 1} failed`
        });
      }
    }

    return variations;
  }

  /**
   * Extract color palette from a famous design
   */
  extractColorPalette(design: FamousDesign): string[] {
    return design.colors;
  }

  /**
   * Get technical analysis of a famous design
   */
  getTechnicalAnalysis(design: FamousDesign) {
    return {
      techniques: design.techniques,
      colors: design.colors,
      style: design.style,
      movement: design.movement,
      difficulty: design.difficulty,
      recreationGuide: design.recreationGuide,
      context: design.context
    };
  }

  /**
   * Get similar designs based on movement or style
   */
  getSimilarDesigns(design: FamousDesign, limit: number = 5): FamousDesign[] {
    return FAMOUS_DESIGNS
      .filter(d => d.id !== design.id && (
        d.movement === design.movement || 
        d.style === design.style ||
        d.tags.some(tag => design.tags.includes(tag))
      ))
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, limit);
  }

  /**
   * Generate AI prompt for recreating design with user content
   */
  generateCustomPrompt(design: FamousDesign, userSubject: string): string {
    const baseElements = [
      userSubject,
      `in the style of ${design.movement}`,
      `inspired by ${design.title}`,
      design.techniques.slice(0, 2).join(', '),
      `${design.style} aesthetic`
    ];

    return baseElements.join(', ');
  }

  /**
   * Get educational content about the design
   */
  getEducationalContent(design: FamousDesign) {
    return {
      artistBio: design.context.biography,
      historicalContext: design.context.historicalContext,
      culturalImpact: design.context.impact,
      techniques: design.context.technique,
      movement: this.getMovementInfo(design.movement),
      recreationGuide: design.recreationGuide
    };
  }

  /**
   * Get information about an art movement
   */
  private getMovementInfo(movement: string) {
    const movementData: Record<string, any> = {
      'impressionism': {
        period: '1860s-1890s',
        characteristics: ['Light and shadow', 'Visible brushstrokes', 'Natural subjects'],
        keyArtists: ['Monet', 'Renoir', 'Degas', 'Pissarro']
      },
      'cubism': {
        period: '1907-1920s',
        characteristics: ['Geometric forms', 'Multiple perspectives', 'Abstract representation'],
        keyArtists: ['Picasso', 'Braque', 'Gris']
      },
      'pop-art': {
        period: '1950s-1960s',
        characteristics: ['Popular culture', 'Mass media imagery', 'Bold colors'],
        keyArtists: ['Warhol', 'Lichtenstein', 'Hockney']
      },
      'art-deco': {
        period: '1920s-1940s',
        characteristics: ['Geometric patterns', 'Luxury materials', 'Modern aesthetics'],
        keyArtists: ['Cassandre', 'Erte', 'Tamara de Lempicka']
      },
      'bauhaus': {
        period: '1919-1933',
        characteristics: ['Form follows function', 'Clean lines', 'Primary colors'],
        keyArtists: ['Gropius', 'Klee', 'Kandinsky']
      },
      'surrealism': {
        period: '1920s-1940s',
        characteristics: ['Dreams and unconscious', 'Impossible imagery', 'Symbolic content'],
        keyArtists: ['Dali', 'Magritte', 'Ernst']
      }
    };

    return movementData[movement] || {
      period: 'Various',
      characteristics: ['Unique artistic approach'],
      keyArtists: ['Various artists']
    };
  }

  /**
   * Save user's recreation attempt
   */
  async saveUserRecreation(designId: string, userImageUrl: string, prompt: string) {
    try {
      const { data, error } = await supabase
        .from('user_recreations')
        .insert({
          design_id: designId,
          user_image_url: userImageUrl,
          prompt_used: prompt,
          created_at: new Date().toISOString()
        });

      if (error) throw error;
      return { success: true, data };

    } catch (error) {
      console.error('Failed to save recreation:', error);
      return { success: false, error };
    }
  }

  /**
   * Get user's recreation history
   */
  async getUserRecreations(userId: string) {
    try {
      const { data, error } = await supabase
        .from('user_recreations')
        .select(`
          *,
          designs:design_id (
            title,
            artist,
            movement
          )
        `)
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;
      return { success: true, data };

    } catch (error) {
      console.error('Failed to get recreations:', error);
      return { success: false, error };
    }
  }
}

export const famousDesignsService = new FamousDesignsService();
export default famousDesignsService;