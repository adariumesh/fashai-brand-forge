/**
 * Simple Conversational AI Service
 * Just maintains chat history and calls OpenAI directly - no complex agents
 */

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: string;
}

export interface ConversationResponse {
  success: boolean;
  response: string;
  readyToGenerate: boolean;
  optimizedPrompt?: string;
  error?: string;
}

class SimpleConversationalAI {
  private supabaseUrl: string;
  private supabaseKey: string;

  constructor() {
    this.supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';
    this.supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || '';
  }

  async processConversation(messages: ChatMessage[]): Promise<ConversationResponse> {
    try {
      // Create the conversation with a system prompt to guide the AI
      const systemPrompt: ChatMessage = {
        role: 'system',
        content: `You are a helpful design assistant for creating print-on-demand designs. 
        
Your job is to:
1. Have a natural conversation with the user about their design needs
2. Ask clarifying questions if needed (style, colors, placement, theme, etc.)
3. Once you have enough information, say "Perfect! I have everything I need to create your design." and provide a detailed, optimized prompt for image generation.

Keep responses conversational and helpful. When ready to generate, provide a clear, detailed prompt that would work well with DALL-E.`
      };

      const conversationMessages = [systemPrompt, ...messages];

      // Call OpenAI through our Supabase Edge Function
      const response = await fetch(`${this.supabaseUrl}/functions/v1/ai-chat-request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.supabaseKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: conversationMessages,
          maxTokens: 500,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        throw new Error(`AI request failed: ${response.status}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'AI request failed');
      }

      const aiResponse = data.content;

      // Simple check if the AI thinks it's ready to generate
      const readyToGenerate = aiResponse.toLowerCase().includes('perfect! i have everything') || 
                              aiResponse.toLowerCase().includes('ready to create') ||
                              aiResponse.toLowerCase().includes('let me generate') ||
                              aiResponse.toLowerCase().includes('i\'ll create');

      return {
        success: true,
        response: aiResponse,
        readyToGenerate,
        optimizedPrompt: readyToGenerate ? this.extractPromptFromResponse(aiResponse) : undefined
      };

    } catch (error) {
      console.error('Conversational AI error:', error);
      return {
        success: false,
        response: "I'm having trouble processing your request right now. Could you try describing your design idea in a different way?",
        readyToGenerate: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  private extractPromptFromResponse(response: string): string {
    // Try to extract a prompt from the AI response
    // Look for common patterns that indicate a generation prompt
    const lines = response.split('\n');
    
    // Look for lines that seem like prompts
    for (const line of lines) {
      const cleanLine = line.trim();
      
      // Skip short lines and common phrases
      if (cleanLine.length < 20) continue;
      if (cleanLine.toLowerCase().startsWith('perfect!')) continue;
      if (cleanLine.toLowerCase().startsWith('i have')) continue;
      if (cleanLine.toLowerCase().startsWith('let me')) continue;
      
      // This looks like it could be a prompt
      if (cleanLine.length > 30) {
        return cleanLine;
      }
    }
    
    // Fallback: return the whole response cleaned up
    return response.replace(/Perfect! I have everything.*?\./, '').trim();
  }

  // Simple method to generate the final design
  async generateDesign(prompt: string): Promise<{success: boolean, imageUrl?: string, error?: string}> {
    try {
      const response = await fetch(`${this.supabaseUrl}/functions/v1/quick-generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.supabaseKey}`
        },
        body: JSON.stringify({
          prompt: prompt,
          enhanced_mode: true
        })
      });

      const data = await response.json();

      if (data.success && data.asset_url) {
        return {
          success: true,
          imageUrl: data.asset_url
        };
      } else {
        throw new Error(data.error || 'Generation failed');
      }

    } catch (error) {
      console.error('Design generation error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }
}

export const simpleConversationalAI = new SimpleConversationalAI();
export default simpleConversationalAI;