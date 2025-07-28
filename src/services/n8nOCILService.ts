// n8n OCIL Service - Interface for n8n-powered OCIL workflows
import { toast } from 'sonner';

// Environment configuration
const N8N_BASE_URL = import.meta.env.VITE_N8N_WEBHOOK_URL || '';
const N8N_API_KEY = import.meta.env.VITE_N8N_API_KEY || '';

if (!N8N_BASE_URL || !N8N_API_KEY) {
  console.warn('⚠️ n8n configuration missing. Using fallback Edge Functions.');
}

// Interface definitions for n8n communication
export interface ConversationContext {
  designType?: 'logo' | 'graphic' | 'illustration' | 'pattern' | 'text' | 'general';
  businessType?: string;
  stylePreference?: 'minimalist' | 'detailed' | 'artistic' | 'corporate' | 'modern' | 'vintage';
  colorPreferences?: string[];
  useCase?: 'digital' | 'print' | 'both';
  urgency?: 'standard' | 'urgent';
  budget?: 'free' | 'standard' | 'premium';
  brandGuidelines?: string;
  targetAudience?: string;
  additionalNotes?: string;
  // Large print optimization fields
  printSize?: 'small' | 'medium' | 'large' | 'oversized';
  designComplexity?: 'simple' | 'moderate' | 'intricate' | 'highly-detailed';
  placement?: 'front-center' | 'back-large' | 'front-back' | 'all-over' | 'custom';
  printMethod?: 'screen-print' | 'dtg' | 'sublimation' | 'any';
}

export interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

// n8n Webhook Request/Response Interfaces
export interface N8NConversationRequest {
  conversationHistory: ConversationMessage[];
  currentContext: Partial<ConversationContext>;
  userId?: string;
  userTier: 'free' | 'premium';
  sessionId: string;
}

export interface N8NConversationResponse {
  success: boolean;
  readyToGenerate: boolean;
  response: string;
  contextUpdate?: Partial<ConversationContext>;
  confidence: number;
  reasoning?: string;
  // If ready to generate:
  optimizedPrompt?: string;
  enhancedPrompt?: string;
  finalContext?: ConversationContext;
  generationMetadata?: {
    modelRecommendation: 'dalle3' | 'sd3';
    estimatedCost: number;
    reasoning: string;
    qualityPrediction: number;
  };
}

export interface N8NGenerationRequest {
  optimizedPrompt: string;
  enhancedPrompt: string;
  finalContext: ConversationContext;
  generationMetadata: {
    modelRecommendation: 'dalle3' | 'sd3';
    userId?: string;
    userTier: 'free' | 'premium';
  };
  sessionId: string;
}

export interface N8NGenerationResponse {
  success: boolean;
  imageUrl?: string;
  transparentImageUrl?: string;
  metadata: {
    modelUsed: 'dalle3' | 'sd3';
    actualCost: number;
    processingTime: number;
    qualityScore: number;
    backgroundRemovalSuccess: boolean;
    assetDimensions: {
      width: number;
      height: number;
    };
  };
  error?: string;
  errorCode?: string;
}

// n8n Service Class
export class N8NOCILService {
  private baseUrl: string;
  private apiKey: string;
  private fallbackToEdgeFunctions: boolean;

  constructor() {
    this.baseUrl = N8N_BASE_URL;
    this.apiKey = N8N_API_KEY;
    this.fallbackToEdgeFunctions = !N8N_BASE_URL || !N8N_API_KEY;
    
    if (this.fallbackToEdgeFunctions) {
      console.log('🔄 n8n not configured, using Edge Function fallback');
    } else {
      console.log('🤖 n8n OCIL Service initialized:', this.baseUrl);
    }
  }

  // Conversation analysis and prompt construction
  async processConversation(request: N8NConversationRequest): Promise<N8NConversationResponse> {
    if (this.fallbackToEdgeFunctions) {
      return this.fallbackToEdgeFunction(request);
    }

    try {
      console.log('🤖 Calling n8n conversation workflow:', {
        messages: request.conversationHistory.length,
        context: Object.keys(request.currentContext).length,
        userId: request.userId,
        sessionId: request.sessionId
      });

      const response = await fetch(`${this.baseUrl}/webhook/ocil-conversation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'X-Session-ID': request.sessionId
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`n8n conversation workflow failed: ${response.status} ${response.statusText}`);
      }

      const data: N8NConversationResponse = await response.json();
      
      console.log('✅ n8n conversation response:', {
        success: data.success,
        readyToGenerate: data.readyToGenerate,
        confidence: data.confidence,
        modelRecommendation: data.generationMetadata?.modelRecommendation
      });

      return data;

    } catch (error) {
      console.error('❌ n8n conversation workflow error:', error);
      toast.error('Conversation service temporarily unavailable');
      
      // Fallback to Edge Function
      return this.fallbackToEdgeFunction(request);
    }
  }

  // Asset generation and processing
  async processGeneration(request: N8NGenerationRequest): Promise<N8NGenerationResponse> {
    if (this.fallbackToEdgeFunctions) {
      return this.fallbackToGenerationEdgeFunction(request);
    }

    try {
      console.log('🎨 Calling n8n generation workflow:', {
        model: request.generationMetadata.modelRecommendation,
        userId: request.generationMetadata.userId,
        sessionId: request.sessionId
      });

      const response = await fetch(`${this.baseUrl}/webhook/ocil-generation`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`,
          'X-Session-ID': request.sessionId
        },
        body: JSON.stringify(request)
      });

      if (!response.ok) {
        throw new Error(`n8n generation workflow failed: ${response.status} ${response.statusText}`);
      }

      const data: N8NGenerationResponse = await response.json();
      
      console.log('✅ n8n generation response:', {
        success: data.success,
        modelUsed: data.metadata?.modelUsed,
        cost: data.metadata?.actualCost,
        qualityScore: data.metadata?.qualityScore,
        backgroundRemovalSuccess: data.metadata?.backgroundRemovalSuccess
      });

      return data;

    } catch (error) {
      console.error('❌ n8n generation workflow error:', error);
      toast.error('Generation service temporarily unavailable');
      
      // Fallback to Edge Function
      return this.fallbackToGenerationEdgeFunction(request);
    }
  }

  // Fallback to existing Edge Functions if n8n unavailable
  private async fallbackToEdgeFunction(request: N8NConversationRequest): Promise<N8NConversationResponse> {
    console.log('🔄 Falling back to Edge Function for conversation');
    
    try {
      // Use existing conversational-design-agent Edge Function
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        import.meta.env.VITE_SUPABASE_URL!,
        import.meta.env.VITE_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase.functions.invoke('conversational-design-agent', {
        body: {
          conversationHistory: request.conversationHistory,
          currentContext: request.currentContext,
          userId: request.userId,
          userTier: request.userTier
        }
      });

      if (error) throw error;

      // Transform Edge Function response to n8n format
      return {
        success: true,
        readyToGenerate: data.readyToGenerate || false,
        response: data.response || "I understand. Let me ask you another question to perfect your design...",
        contextUpdate: data.contextUpdate,
        confidence: data.confidence || 0.5,
        reasoning: data.reasoning || 'Edge Function fallback',
        optimizedPrompt: data.finalPrompt,
        enhancedPrompt: data.enhancedPrompt,
        finalContext: data.finalContext,
        generationMetadata: data.readyToGenerate ? {
          modelRecommendation: 'dalle3',
          estimatedCost: 0.04,
          reasoning: 'Fallback routing',
          qualityPrediction: 0.8
        } : undefined
      };

    } catch (error) {
      console.error('❌ Edge Function fallback failed:', error);
      return {
        success: false,
        readyToGenerate: false,
        response: "I'm having a small technical hiccup. Could you tell me again what kind of design you'd like me to create?",
        confidence: 0,
        reasoning: `Fallback error: ${error instanceof Error ? error.message : 'Unknown error'}`
      };
    }
  }

  private async fallbackToGenerationEdgeFunction(request: N8NGenerationRequest): Promise<N8NGenerationResponse> {
    console.log('🔄 Falling back to Edge Function for generation');
    
    try {
      // Use existing quick-generate-ocil Edge Function
      const { createClient } = await import('@supabase/supabase-js');
      const supabase = createClient(
        import.meta.env.VITE_SUPABASE_URL!,
        import.meta.env.VITE_SUPABASE_ANON_KEY!
      );

      const { data, error } = await supabase.functions.invoke('quick-generate-ocil', {
        body: {
          prompt: request.enhancedPrompt,
          userId: request.generationMetadata.userId,
          userTier: request.generationMetadata.userTier,
          context: request.finalContext,
          enableOCIL: true
        }
      });

      if (error) throw error;

      // Transform Edge Function response to n8n format
      return {
        success: data.success || false,
        imageUrl: data.imageUrl,
        transparentImageUrl: data.imageUrl, // Edge function doesn't do background removal
        metadata: {
          modelUsed: data.service === 'huggingface-sd3' ? 'sd3' : 'dalle3',
          actualCost: data.cost || 0.04,
          processingTime: 30, // Estimated
          qualityScore: 0.8, // Estimated
          backgroundRemovalSuccess: false, // Not implemented in Edge Function
          assetDimensions: {
            width: 1024,
            height: 1024
          }
        },
        error: data.errorMessage
      };

    } catch (error) {
      console.error('❌ Generation Edge Function fallback failed:', error);
      return {
        success: false,
        metadata: {
          modelUsed: 'dalle3',
          actualCost: 0,
          processingTime: 0,
          qualityScore: 0,
          backgroundRemovalSuccess: false,
          assetDimensions: { width: 0, height: 0 }
        },
        error: `Generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        errorCode: 'FALLBACK_GENERATION_ERROR'
      };
    }
  }

  // Health check for n8n service
  async healthCheck(): Promise<{ available: boolean; latency?: number; error?: string }> {
    if (this.fallbackToEdgeFunctions) {
      return { available: false, error: 'n8n not configured' };
    }

    try {
      const startTime = Date.now();
      
      const response = await fetch(`${this.baseUrl}/webhook/health`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`
        }
      });

      const latency = Date.now() - startTime;

      if (response.ok) {
        return { available: true, latency };
      } else {
        return { available: false, error: `HTTP ${response.status}` };
      }

    } catch (error) {
      return { 
        available: false, 
        error: error instanceof Error ? error.message : 'Unknown error' 
      };
    }
  }
}

// Export singleton instance
export const n8nOCILService = new N8NOCILService();

// Helper function to generate session IDs
export function generateSessionId(): string {
  return `ocil_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

/**
 * n8n OCIL Service
 * 
 * This service provides the interface between the React frontend and n8n-powered
 * OCIL workflows. It handles:
 * 
 * 1. Conversation analysis and prompt construction via n8n workflows
 * 2. Asset generation and processing with automatic background removal
 * 3. Fallback to existing Edge Functions if n8n is unavailable
 * 4. Type-safe interfaces for all n8n communications
 * 
 * Configuration:
 * - NEXT_PUBLIC_N8N_WEBHOOK_URL: Base URL for n8n webhooks
 * - NEXT_PUBLIC_N8N_API_KEY: Authentication key for n8n access
 * 
 * Usage:
 * ```typescript
 * import { n8nOCILService } from '@/services/n8nOCILService';
 * 
 * const result = await n8nOCILService.processConversation({
 *   conversationHistory: messages,
 *   currentContext: context,
 *   userId: user?.id,
 *   userTier: 'premium',
 *   sessionId: generateSessionId()
 * });
 * ```
 */