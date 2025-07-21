import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

export interface ReplicateModel {
  id: string;
  name: string;
  description: string;
  category: 'image-generation' | 'image-editing' | 'style-transfer' | 'logo-generation' | 'background-removal';
  inputSchema: Record<string, unknown>;
  examples: Array<{
    prompt: string;
    output: string;
  }>;
  pricing: {
    compute: number; // per second
    prediction: number; // per prediction
  };
}

export interface ReplicateGeneration {
  id: string;
  status: 'starting' | 'processing' | 'succeeded' | 'failed' | 'canceled';
  input: Record<string, any>;
  output?: string | string[];
  error?: string;
  logs?: string;
  created_at: string;
  completed_at?: string;
  urls: {
    get: string;
    cancel: string;
  };
}

export interface GenerationRequest {
  model: string;
  input: Record<string, any>;
  webhook?: string;
}

export class ReplicateService {
  // Server-side AI service via Edge Functions - no direct API access

  // Curated models for design generation
  private designModels: ReplicateModel[] = [
    {
      id: 'stability-ai/stable-diffusion:ac732df83cea7fff18b8472768c88ad041fa750ff7682a21affe81863cbe77e4',
      name: 'Stable Diffusion XL',
      description: 'High-quality image generation for any style',
      category: 'image-generation',
      inputSchema: {
        prompt: 'string',
        negative_prompt: 'string',
        width: 'number',
        height: 'number',
        num_inference_steps: 'number',
        guidance_scale: 'number',
        seed: 'number'
      },
      examples: [
        {
          prompt: 'a minimalist logo design for a tech startup, clean lines, modern',
          output: 'https://example.com/logo.jpg'
        }
      ],
      pricing: {
        compute: 0.0023,
        prediction: 0
      }
    },
    {
      id: 'tencentarc/gfpgan:9283608cc6b7be6b65a8e44983db012355fde4132009bf99d976b2f0896856a3',
      name: 'GFPGAN Face Restoration',
      description: 'Enhance and restore face quality in images',
      category: 'image-editing',
      inputSchema: {
        img: 'string',
        version: 'string',
        scale: 'number'
      },
      examples: [
        {
          prompt: 'enhance face quality in portrait photo',
          output: 'https://example.com/enhanced.jpg'
        }
      ],
      pricing: {
        compute: 0.0055,
        prediction: 0
      }
    },
    {
      id: 'cjwbw/rembg:fb8af171cfa1616ddcf1242c093f9c46bcada5ad4cf6f2fbe8b81b330ec5c003',
      name: 'Background Removal',
      description: 'Remove backgrounds from images automatically',
      category: 'background-removal',
      inputSchema: {
        image: 'string'
      },
      examples: [
        {
          prompt: 'remove background from product photo',
          output: 'https://example.com/no-bg.png'
        }
      ],
      pricing: {
        compute: 0.0023,
        prediction: 0
      }
    },
    {
      id: 'alaradirik/style-transfer:b2b89ca0e72b49c65e27877b5e3e89c62593fd1df5f9b3d9a1e607ff8b8b6de8',
      name: 'Neural Style Transfer',
      description: 'Apply artistic styles to any image',
      category: 'style-transfer',
      inputSchema: {
        content_image: 'string',
        style_image: 'string',
        alpha: 'number'
      },
      examples: [
        {
          prompt: 'apply Van Gogh style to product photo',
          output: 'https://example.com/styled.jpg'
        }
      ],
      pricing: {
        compute: 0.0076,
        prediction: 0
      }
    },
    {
      id: 'andreasjansson/clip-features:75b33f253f7714a281ad3e9b28f63e3232d583716ef6718f2e46641077ea040a',
      name: 'CLIP Features',
      description: 'Extract semantic features from images for similarity search',
      category: 'image-editing',
      inputSchema: {
        inputs: 'string'
      },
      examples: [
        {
          prompt: 'analyze image content and style',
          output: 'feature_vector.json'
        }
      ],
      pricing: {
        compute: 0.0023,
        prediction: 0
      }
    }
  ];

  constructor() {
    // Server-side API access handled by Edge Functions
    // No client-side API token needed
  }

  /**
   * Generate image using Stable Diffusion XL
   */
  async generateImage(params: {
    prompt: string;
    negativePrompt?: string;
    width?: number;
    height?: number;
    style?: 'photographic' | 'digital-art' | 'comic-book' | 'fantasy-art' | 'line-art' | 'neon-punk' | 'cinematic';
    aspectRatio?: '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
    seed?: number;
  }): Promise<ReplicateGeneration> {
    try {
      logger.info('🎨 Generating image with Replicate via Edge Function:', params.prompt);
      
      // Use Edge Function for server-side API access
      const { data, error } = await supabase.functions.invoke('multi-modal-generate', {
        body: {
          text_prompt: params.prompt,
          negative_prompt: params.negativePrompt,
          width: params.width || 1024,
          height: params.height || 1024,
          style: params.style || 'digital-art',
          aspect_ratio: params.aspectRatio || '1:1',
          seed: params.seed,
          service: 'replicate'
        }
      });
      
      if (error) {
        throw new Error(`Replicate Edge Function error: ${error.message}`);
      }
      
      if (!data?.success) {
        throw new Error(data?.message || 'Replicate generation failed');
      }
      
      // Convert Edge Function response to ReplicateGeneration format
      return {
        id: data.design_id,
        status: 'succeeded',
        input: params,
        output: data.asset_url,
        created_at: new Date().toISOString(),
        completed_at: new Date().toISOString(),
        urls: {
          get: data.asset_url,
          cancel: ''
        }
      };
    } catch (error) {
      logger.error('❌ Replicate generation failed:', { error });
      throw error;
    }

    const input = {
      prompt: params.prompt,
      negative_prompt: params.negativePrompt || 'blurry, low quality, distorted',
      width: params.width || 1024,
      height: params.height || 1024,
      num_inference_steps: 50,
      guidance_scale: 7.5,
      scheduler: 'K_EULER',
      seed: params.seed
    };

    // Add style prefix if specified
    if (params.style) {
      const stylePrompts = {
        'photographic': 'professional photography, high quality, detailed',
        'digital-art': 'digital art, concept art, detailed illustration',
        'comic-book': 'comic book style, cel shading, bold lines',
        'fantasy-art': 'fantasy art, magical, ethereal, detailed painting',
        'line-art': 'line art, minimalist, clean lines, black and white',
        'neon-punk': 'neon punk, cyberpunk, glowing, futuristic',
        'cinematic': 'cinematic lighting, dramatic, high quality'
      };
      
      input.prompt = `${stylePrompts[params.style]}, ${input.prompt}`;
    }

    // Adjust dimensions for aspect ratio
    if (params.aspectRatio) {
      const ratios = {
        '1:1': { width: 1024, height: 1024 },
        '16:9': { width: 1152, height: 648 },
        '9:16': { width: 648, height: 1152 },
        '4:3': { width: 1024, height: 768 },
        '3:4': { width: 768, height: 1024 }
      };
      
      const { width, height } = ratios[params.aspectRatio];
      input.width = width;
      input.height = height;
    }

    try {
      const prediction = await this.replicate.predictions.create({
        version: this.designModels[0].id.split(':')[1],
        input
      });

      return this.formatPrediction(prediction);
    } catch (error) {
      throw new Error(`Image generation failed: ${error.message}`);
    }
  }

  /**
   * Remove background from image
   */
  async removeBackground(imageUrl: string): Promise<ReplicateGeneration> {
    if (!this.replicate) {
      throw new Error('Replicate service not initialized');
    }

    try {
      const prediction = await this.replicate.predictions.create({
        version: this.designModels[2].id.split(':')[1],
        input: {
          image: imageUrl
        }
      });

      return this.formatPrediction(prediction);
    } catch (error) {
      throw new Error(`Background removal failed: ${error.message}`);
    }
  }

  /**
   * Apply style transfer to image
   */
  async applyStyleTransfer(params: {
    contentImage: string;
    styleImage: string;
    strength?: number;
  }): Promise<ReplicateGeneration> {
    if (!this.replicate) {
      throw new Error('Replicate service not initialized');
    }

    try {
      const prediction = await this.replicate.predictions.create({
        version: this.designModels[3].id.split(':')[1],
        input: {
          content_image: params.contentImage,
          style_image: params.styleImage,
          alpha: params.strength || 0.8
        }
      });

      return this.formatPrediction(prediction);
    } catch (error) {
      throw new Error(`Style transfer failed: ${error.message}`);
    }
  }

  /**
   * Enhance image quality
   */
  async enhanceImage(imageUrl: string, scale: number = 2): Promise<ReplicateGeneration> {
    if (!this.replicate) {
      throw new Error('Replicate service not initialized');
    }

    try {
      const prediction = await this.replicate.predictions.create({
        version: this.designModels[1].id.split(':')[1],
        input: {
          img: imageUrl,
          version: 'v1.4',
          scale: scale
        }
      });

      return this.formatPrediction(prediction);
    } catch (error) {
      throw new Error(`Image enhancement failed: ${error.message}`);
    }
  }

  /**
   * Generate logo variations
   */
  async generateLogo(params: {
    prompt: string;
    style?: 'minimalist' | 'vintage' | 'modern' | 'abstract' | 'geometric';
    colors?: string[];
    variations?: number;
  }): Promise<ReplicateGeneration[]> {
    const stylePrompts = {
      'minimalist': 'minimalist logo, clean, simple, modern',
      'vintage': 'vintage logo, retro, classic, traditional',
      'modern': 'modern logo, contemporary, sleek, professional',
      'abstract': 'abstract logo, creative, artistic, unique',
      'geometric': 'geometric logo, shapes, lines, structured'
    };

    let prompt = params.prompt;
    
    if (params.style) {
      prompt = `${stylePrompts[params.style]}, ${prompt}`;
    }

    if (params.colors && params.colors.length > 0) {
      prompt += `, colors: ${params.colors.join(', ')}`;
    }

    prompt += ', logo design, vector style, transparent background, high quality';

    const generations: Promise<ReplicateGeneration>[] = [];
    const numVariations = params.variations || 3;

    for (let i = 0; i < numVariations; i++) {
      const generation = this.generateImage({
        prompt,
        negativePrompt: 'photograph, photo, realistic, 3d, blurry, low quality',
        aspectRatio: '1:1',
        seed: Math.floor(Math.random() * 1000000) + i
      });
      generations.push(generation);
    }

    return Promise.all(generations);
  }

  /**
   * Get prediction status
   */
  async getPrediction(id: string): Promise<ReplicateGeneration> {
    if (!this.replicate) {
      throw new Error('Replicate service not initialized');
    }

    try {
      const prediction = await this.replicate.predictions.get(id);
      return this.formatPrediction(prediction);
    } catch (error) {
      throw new Error(`Failed to get prediction: ${error.message}`);
    }
  }

  /**
   * Cancel prediction
   */
  async cancelPrediction(id: string): Promise<void> {
    if (!this.replicate) {
      throw new Error('Replicate service not initialized');
    }

    try {
      await this.replicate.predictions.cancel(id);
    } catch (error) {
      throw new Error(`Failed to cancel prediction: ${error.message}`);
    }
  }

  /**
   * Get available models for design
   */
  getDesignModels(): ReplicateModel[] {
    return this.designModels;
  }

  /**
   * Get models by category
   */
  getModelsByCategory(category: ReplicateModel['category']): ReplicateModel[] {
    return this.designModels.filter(model => model.category === category);
  }

  /**
   * Estimate cost for generation
   */
  estimateCost(model: ReplicateModel, duration: number = 30): number {
    return (model.pricing.compute * duration) + model.pricing.prediction;
  }

  /**
   * Check if service is configured
   */
  isConfigured(): boolean {
    return !!this.apiToken && !!this.replicate;
  }

  /**
   * Get popular prompts for different design categories
   */
  getPopularPrompts(): Record<string, string[]> {
    return {
      'logos': [
        'modern tech startup logo, clean minimalist design',
        'vintage coffee shop logo, warm colors, traditional',
        'abstract creative agency logo, dynamic shapes',
        'geometric fitness brand logo, bold and strong',
        'elegant fashion brand logo, sophisticated typography'
      ],
      'backgrounds': [
        'abstract gradient background, modern and clean',
        'geometric pattern background, minimalist design',
        'watercolor texture background, soft and artistic',
        'dark cosmic background with stars and nebula',
        'organic flowing shapes background, natural colors'
      ],
      'illustrations': [
        'flat design illustration of a workspace, modern style',
        'isometric illustration of a mobile app, colorful',
        'hand-drawn illustration of nature scene, organic style',
        'digital art portrait in cyberpunk style, neon colors',
        'vector illustration of business concept, professional'
      ],
      'textures': [
        'marble texture, luxury and elegant',
        'wood grain texture, natural and warm',
        'fabric texture, soft and tactile',
        'concrete texture, industrial and modern',
        'paper texture, vintage and organic'
      ]
    };
  }

  /**
   * Generate design variations
   */
  async generateVariations(params: {
    basePrompt: string;
    category: 'logos' | 'backgrounds' | 'illustrations' | 'textures';
    count?: number;
    style?: string;
  }): Promise<ReplicateGeneration[]> {
    const variations: Promise<ReplicateGeneration>[] = [];
    const count = params.count || 4;

    const categoryPrompts = {
      'logos': 'logo design, vector style, clean, professional',
      'backgrounds': 'background design, seamless, high quality',
      'illustrations': 'illustration, detailed, artistic, high quality',
      'textures': 'texture, seamless, high resolution, detailed'
    };

    const basePrompt = `${params.basePrompt}, ${categoryPrompts[params.category]}`;

    for (let i = 0; i < count; i++) {
      const variation = this.generateImage({
        prompt: basePrompt,
        seed: Math.floor(Math.random() * 1000000) + i,
        aspectRatio: params.category === 'logos' ? '1:1' : '16:9'
      });
      variations.push(variation);
    }

    return Promise.all(variations);
  }

  /**
   * Process image with multiple AI models
   */
  async processImagePipeline(params: {
    imageUrl: string;
    operations: Array<'enhance' | 'remove-background' | 'style-transfer'>;
    styleImage?: string;
  }): Promise<ReplicateGeneration[]> {
    const results: ReplicateGeneration[] = [];
    let currentImageUrl = params.imageUrl;

    for (const operation of params.operations) {
      let result: ReplicateGeneration;

      switch (operation) {
        case 'enhance':
          result = await this.enhanceImage(currentImageUrl);
          break;
        case 'remove-background':
          result = await this.removeBackground(currentImageUrl);
          break;
        case 'style-transfer':
          if (!params.styleImage) {
            throw new Error('Style image required for style transfer');
          }
          result = await this.applyStyleTransfer({
            contentImage: currentImageUrl,
            styleImage: params.styleImage
          });
          break;
        default:
          throw new Error(`Unknown operation: ${operation}`);
      }

      // Wait for completion and update currentImageUrl for next operation
      const completedResult = await this.waitForCompletion(result.id);
      if (completedResult.output && typeof completedResult.output === 'string') {
        currentImageUrl = completedResult.output;
      }
      
      results.push(completedResult);
    }

    return results;
  }

  /**
   * Wait for prediction to complete
   */
  private async waitForCompletion(predictionId: string, maxAttempts: number = 60): Promise<ReplicateGeneration> {
    let attempts = 0;
    
    while (attempts < maxAttempts) {
      const prediction = await this.getPrediction(predictionId);
      
      if (prediction.status === 'succeeded' || prediction.status === 'failed') {
        return prediction;
      }
      
      // Wait 2 seconds before next check
      await new Promise(resolve => setTimeout(resolve, 2000));
      attempts++;
    }
    
    throw new Error('Prediction timed out');
  }

  /**
   * Format prediction response
   */
  private formatPrediction(prediction: Record<string, unknown>): ReplicateGeneration {
    return {
      id: typeof prediction.id === 'string' ? prediction.id : '',
      status: typeof prediction.status === 'string' ? prediction.status as any : 'failed',
      input: typeof prediction.input === 'object' && prediction.input !== null ? prediction.input : {},
      output: prediction.output,
      error: typeof prediction.error === 'string' ? prediction.error : undefined,
      logs: typeof prediction.logs === 'string' ? prediction.logs : undefined,
      created_at: typeof prediction.created_at === 'string' ? prediction.created_at : new Date().toISOString(),
      completed_at: typeof prediction.completed_at === 'string' ? prediction.completed_at : undefined,
      urls: typeof prediction.urls === 'object' && prediction.urls !== null ? prediction.urls as any : { get: '', cancel: '' }
    };
  }
}