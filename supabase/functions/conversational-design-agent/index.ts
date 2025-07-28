import { serve } from "https://deno.land/std@0.168.0/http/server.ts"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
}

interface ConversationContext {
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

interface ConversationMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface AgentRequest {
  conversationHistory: ConversationMessage[];
  currentContext: Partial<ConversationContext>;
  userId?: string;
  userTier?: string;
}

interface AgentResponse {
  response: string;
  contextUpdate?: Partial<ConversationContext>;
  readyToGenerate: boolean;
  finalPrompt?: string;
  enhancedPrompt?: string;
  finalContext?: ConversationContext;
  confidence: number;
  reasoning?: string;
}

// Context completeness checker
function analyzeContextCompleteness(context: Partial<ConversationContext>): {
  completeness: number;
  missingFields: string[];
  requiredFields: string[];
} {
  const requiredFields = ['designType', 'stylePreference', 'useCase'];
  const optionalFields = ['businessType', 'colorPreferences', 'targetAudience'];
  
  const missingFields = requiredFields.filter(field => !context[field as keyof ConversationContext]);
  const completeness = (requiredFields.length - missingFields.length) / requiredFields.length;
  
  return {
    completeness,
    missingFields,
    requiredFields
  };
}

// Extract context from conversation
function extractContextFromMessage(message: string, currentContext: Partial<ConversationContext>): Partial<ConversationContext> {
  const updates: Partial<ConversationContext> = {};
  const lowerMessage = message.toLowerCase();
  
  // Design type detection
  if (!currentContext.designType) {
    if (lowerMessage.includes('logo')) {
      updates.designType = 'logo';
    } else if (lowerMessage.includes('t-shirt') || lowerMessage.includes('shirt') || lowerMessage.includes('graphic')) {
      updates.designType = 'graphic';
    } else if (lowerMessage.includes('illustration') || lowerMessage.includes('drawing')) {
      updates.designType = 'illustration';
    } else if (lowerMessage.includes('pattern') || lowerMessage.includes('texture')) {
      updates.designType = 'pattern';
    } else if (lowerMessage.includes('text') || lowerMessage.includes('typography') || lowerMessage.includes('quote')) {
      updates.designType = 'text';
    } else {
      updates.designType = 'general';
    }
  }
  
  // Style preference detection
  if (!currentContext.stylePreference) {
    if (lowerMessage.includes('minimal') || lowerMessage.includes('simple') || lowerMessage.includes('clean')) {
      updates.stylePreference = 'minimalist';
    } else if (lowerMessage.includes('detailed') || lowerMessage.includes('complex') || lowerMessage.includes('intricate')) {
      updates.stylePreference = 'detailed';
    } else if (lowerMessage.includes('artistic') || lowerMessage.includes('creative') || lowerMessage.includes('art')) {
      updates.stylePreference = 'artistic';
    } else if (lowerMessage.includes('corporate') || lowerMessage.includes('business') || lowerMessage.includes('professional')) {
      updates.stylePreference = 'corporate';
    } else if (lowerMessage.includes('modern') || lowerMessage.includes('contemporary')) {
      updates.stylePreference = 'modern';
    } else if (lowerMessage.includes('vintage') || lowerMessage.includes('retro') || lowerMessage.includes('classic')) {
      updates.stylePreference = 'vintage';
    }
  }
  
  // Use case detection
  if (!currentContext.useCase) {
    if (lowerMessage.includes('print') || lowerMessage.includes('physical') || lowerMessage.includes('poster')) {
      updates.useCase = 'print';
    } else if (lowerMessage.includes('digital') || lowerMessage.includes('website') || lowerMessage.includes('online')) {
      updates.useCase = 'digital';
    } else {
      updates.useCase = 'both';
    }
  }
  
  // Business type extraction
  if (!currentContext.businessType) {
    const businessKeywords = [
      'startup', 'restaurant', 'cafe', 'coffee', 'tech', 'fitness', 'gym', 
      'retail', 'fashion', 'beauty', 'consulting', 'law', 'medical', 'dental',
      'real estate', 'construction', 'education', 'nonprofit', 'gaming', 'music'
    ];
    
    for (const keyword of businessKeywords) {
      if (lowerMessage.includes(keyword)) {
        updates.businessType = keyword;
        break;
      }
    }
  }
  
  // Color preferences
  const colorKeywords = ['red', 'blue', 'green', 'yellow', 'purple', 'orange', 'pink', 'black', 'white', 'gold', 'silver'];
  const mentionedColors = colorKeywords.filter(color => lowerMessage.includes(color));
  if (mentionedColors.length > 0 && !currentContext.colorPreferences?.length) {
    updates.colorPreferences = mentionedColors;
  }
  
  // Target audience
  if (!currentContext.targetAudience) {
    const audienceKeywords = [
      'young adults', 'teenagers', 'children', 'professionals', 'executives', 
      'gamers', 'fitness enthusiasts', 'entrepreneurs', 'students', 'parents'
    ];
    
    for (const audience of audienceKeywords) {
      if (lowerMessage.includes(audience) || lowerMessage.includes(audience.split(' ')[0])) {
        updates.targetAudience = audience;
        break;
      }
    }
  }
  
  // Print size detection
  if (!currentContext.printSize) {
    if (lowerMessage.includes('oversized') || lowerMessage.includes('huge') || lowerMessage.includes('massive')) {
      updates.printSize = 'oversized';
    } else if (lowerMessage.includes('large') || lowerMessage.includes('big')) {
      updates.printSize = 'large';
    } else if (lowerMessage.includes('medium') || lowerMessage.includes('regular')) {
      updates.printSize = 'medium';
    } else if (lowerMessage.includes('small') || lowerMessage.includes('tiny')) {
      updates.printSize = 'small';
    }
  }
  
  // Design complexity detection
  if (!currentContext.designComplexity) {
    if (lowerMessage.includes('intricate') || lowerMessage.includes('detailed') || lowerMessage.includes('complex')) {
      updates.designComplexity = 'intricate';
    } else if (lowerMessage.includes('highly detailed') || lowerMessage.includes('very detailed')) {
      updates.designComplexity = 'highly-detailed';
    } else if (lowerMessage.includes('moderate') || lowerMessage.includes('medium detail')) {
      updates.designComplexity = 'moderate';
    } else if (lowerMessage.includes('simple') || lowerMessage.includes('clean')) {
      updates.designComplexity = 'simple';
    }
  }
  
  // Placement detection
  if (!currentContext.placement) {
    if (lowerMessage.includes('back') && (lowerMessage.includes('large') || lowerMessage.includes('big'))) {
      updates.placement = 'back-large';
    } else if (lowerMessage.includes('front') && lowerMessage.includes('center')) {
      updates.placement = 'front-center';
    } else if (lowerMessage.includes('front') && lowerMessage.includes('back')) {
      updates.placement = 'front-back';
    } else if (lowerMessage.includes('all over') || lowerMessage.includes('everywhere')) {
      updates.placement = 'all-over';
    }
  }
  
  // Print method detection
  if (!currentContext.printMethod) {
    if (lowerMessage.includes('screen print') || lowerMessage.includes('screenprint')) {
      updates.printMethod = 'screen-print';
    } else if (lowerMessage.includes('dtg') || lowerMessage.includes('direct to garment')) {
      updates.printMethod = 'dtg';
    } else if (lowerMessage.includes('sublimation')) {
      updates.printMethod = 'sublimation';
    }
  }
  
  return updates;
}

// Generate intelligent follow-up questions
function generateFollowUpQuestion(context: Partial<ConversationContext>, completeness: number): string {
  const { missingFields } = analyzeContextCompleteness(context);
  
  // Personalized questions based on what's missing
  if (missingFields.includes('designType') && !context.designType) {
    return "What type of design are you looking for? For example, a logo for your business, a graphic for merchandise, or an illustration for marketing?";
  }
  
  if (missingFields.includes('stylePreference') && !context.stylePreference) {
    const typeSpecific = context.designType === 'logo' 
      ? "For your logo, would you prefer a minimalist and clean look, or something more detailed and artistic?"
      : "What style appeals to you - minimalist and modern, or something more detailed and vintage?";
    return typeSpecific;
  }
  
  if (missingFields.includes('useCase') && !context.useCase) {
    return "Will this design be used primarily for digital purposes (websites, social media), print materials (business cards, posters), or both?";
  }
  
  // Large print specific questions
  if (!context.printSize) {
    return "What size print are you planning? A small chest logo, medium graphic, large statement piece, or oversized design that covers most of the garment?";
  }
  
  if (!context.placement) {
    return "Where will this design be placed? Front center, large back design, front and back combo, or all-over print?";
  }
  
  if (!context.designComplexity) {
    return "How detailed should the design be? Simple and clean, moderately detailed, intricate with lots of elements, or highly detailed with fine details that showcase in large format?";
  }
  
  if (!context.printMethod && context.printSize === 'large' || context.printSize === 'oversized') {
    return "What printing method will you use? Screen printing (best for bold designs), DTG (great for detailed graphics), or sublimation? This helps me optimize the design accordingly.";
  }
  
  // Context-specific deeper questions
  if (context.designType === 'graphic' && !context.targetAudience) {
    return "Who is your target audience for this graphic? This helps me create designs that resonate and work well at large sizes.";
  }
  
  if (!context.colorPreferences?.length) {
    return "Do you have any color preferences? For large prints, color choices are crucial for impact and printability.";
  }
  
  // If we have most context but could use refinement
  if (completeness > 0.7) {
    return "Perfect! I have the details I need. Any specific style, mood, or visual elements you want me to focus on for this large-format design?";
  }
  
  return "Tell me more about your vision for this design. What should it communicate to your audience?";
}

// Generate final enhanced prompt for AI generation
function generateEnhancedPrompt(context: ConversationContext, originalPrompt: string): string {
  let prompt = originalPrompt;
  
  // Add style modifiers
  const styleModifiers = {
    minimalist: 'clean minimalist design, simple lines, plenty of white space',
    detailed: 'detailed and intricate design, rich textures, complex patterns',
    artistic: 'artistic and creative style, expressive and unique',
    corporate: 'professional corporate style, trustworthy and reliable appearance',
    modern: 'modern contemporary design, sleek and current',
    vintage: 'vintage retro style, classic timeless appearance'
  };
  
  if (context.stylePreference && styleModifiers[context.stylePreference]) {
    prompt += `, ${styleModifiers[context.stylePreference]}`;
  }
  
  // Add design type specific enhancements optimized for large prints
  const typeEnhancements = {
    logo: 'professional logo design, scalable vector style, works at large sizes, brand identity',
    graphic: 'detailed graphic design, bold and impactful, large-format ready, high-resolution artwork',
    illustration: 'intricate illustration, rich in detail, professional artwork, large print optimized',
    pattern: 'complex pattern design, detailed elements, high-resolution, repeat-ready',
    text: 'bold typography design, large-format text, impactful lettering, print-optimized fonts'
  };
  
  if (context.designType && typeEnhancements[context.designType]) {
    prompt += `, ${typeEnhancements[context.designType]}`;
  }
  
  // Add print size specific enhancements
  if (context.printSize) {
    const sizeEnhancements = {
      'small': 'compact design, clear at small size, crisp details',
      'medium': 'balanced design scale, good detail level, medium format optimized',
      'large': 'large-format design, bold elements, impactful at size, detailed artwork',
      'oversized': 'oversized print design, maximum impact, intricate details visible, statement piece'
    };
    if (sizeEnhancements[context.printSize]) {
      prompt += `, ${sizeEnhancements[context.printSize]}`;
    }
  }
  
  // Add design complexity enhancements
  if (context.designComplexity) {
    const complexityEnhancements = {
      'simple': 'clean simple design, minimal elements, bold impact',
      'moderate': 'moderately detailed design, balanced complexity, clear focal points',
      'intricate': 'intricate detailed design, rich visual elements, complex composition',
      'highly-detailed': 'highly detailed artwork, fine intricate elements, professional illustration quality'
    };
    if (complexityEnhancements[context.designComplexity]) {
      prompt += `, ${complexityEnhancements[context.designComplexity]}`;
    }
  }
  
  // Add placement specific enhancements  
  if (context.placement) {
    const placementEnhancements = {
      'front-center': 'front-center placement, balanced composition, eye-level impact',
      'back-large': 'large back design, statement piece, maximum visual impact',
      'front-back': 'coordinated front and back design, cohesive visual story',
      'all-over': 'all-over print design, seamless pattern, edge-to-edge coverage',
      'custom': 'custom placement optimized, strategic positioning'
    };
    if (placementEnhancements[context.placement]) {
      prompt += `, ${placementEnhancements[context.placement]}`;
    }
  }
  
  // Add color preferences
  if (context.colorPreferences?.length) {
    prompt += `, using colors: ${context.colorPreferences.join(', ')}`;
  }
  
  // Add use case optimization
  if (context.useCase === 'print') {
    prompt += ', high resolution, print-ready quality';
  } else if (context.useCase === 'digital') {
    prompt += ', optimized for digital displays, web-friendly';
  }
  
  // Add business context if available
  if (context.businessType) {
    prompt += `, suitable for ${context.businessType} business`;
  }
  
  // Add target audience context
  if (context.targetAudience) {
    prompt += `, appealing to ${context.targetAudience}`;
  }
  
  // Add print method specific optimizations
  if (context.printMethod) {
    const printEnhancements = {
      'screen-print': 'screen print optimized, bold solid areas, limited color palette, high contrast',
      'dtg': 'direct-to-garment optimized, detailed gradients allowed, photorealistic capable',
      'sublimation': 'sublimation ready, full-color design, edge-to-edge capable, vibrant colors',
      'any': 'print-ready design, versatile for multiple print methods'
    };
    if (printEnhancements[context.printMethod]) {
      prompt += `, ${printEnhancements[context.printMethod]}`;
    }
  }
  
  // Add professional large-format optimization
  prompt += ', professional quality artwork, high-resolution design, large-format optimized, intricate details, bold visual impact, merchandise ready, transparent background';
  
  return prompt;
}

// Call GPT-4 for intelligent conversation
async function callGPT4ForConversation(
  conversationHistory: ConversationMessage[], 
  context: Partial<ConversationContext>
): Promise<{ response: string; reasoning: string }> {
  
  const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
  if (!openaiApiKey) {
    throw new Error('OpenAI API key not configured');
  }
  
  const contextString = Object.entries(context)
    .filter(([_, value]) => value !== undefined && value !== null)
    .map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(', ') : value}`)
    .join(', ');
  
  const systemPrompt = `You are OCIL, an expert design consultant AI specialized in creating professional, intricate designs perfect for large-format printing. Your goal is to gather context efficiently to create detailed, impactful designs optimized for screen printing, DTG, sublimation, and other print methods.

Current Context Gathered: ${contextString || 'None yet'}

Focus Areas for Large Print Design:
- Print size and placement (front, back, oversized, etc.)
- Design complexity level (simple, intricate, highly detailed)
- Print method considerations (screen print, DTG, sublimation)
- Visual impact and professional quality requirements
- Trend flexibility (let user define style, not you)

Guidelines:
1. Ask ONE focused question at a time about print-specific needs
2. Be conversational and enthusiastic about creating impactful large designs
3. Acknowledge their vision and build on it
4. Keep responses concise (2-3 sentences max)
5. Focus on design functionality for large prints, not trend speculation
6. Ask about placement, size, complexity, and print method when relevant

Conversation History:
${conversationHistory.map(msg => `${msg.role}: ${msg.content}`).join('\n')}

Respond naturally to continue this design conversation. Focus on gathering context for creating professional, detailed designs perfect for large-format printing.`;

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${openaiApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: 'Generate an appropriate response to continue this conversation and gather design context.' }
      ],
      temperature: 0.7,
      max_tokens: 200
    })
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(`GPT-4o Mini API error: ${error.error?.message || response.statusText}`);
  }

  const data = await response.json();
  const aiResponse = data.choices[0]?.message?.content || "I'd love to help you create an amazing design! Tell me more about what you have in mind.";
  
  return {
    response: aiResponse,
    reasoning: 'GPT-4o Mini powered conversation analysis'
  };
}

// Main conversation agent function
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const body: AgentRequest = await req.json();
    
    console.log('🤖 OCIL Conversation Agent called:', {
      historyLength: body.conversationHistory?.length || 0,
      currentContext: body.currentContext,
      userId: body.userId,
      userTier: body.userTier
    });

    // Extract the latest user message
    const latestUserMessage = body.conversationHistory
      .filter(msg => msg.role === 'user')
      .pop()?.content || '';

    // Update context based on the latest message
    const contextUpdates = extractContextFromMessage(latestUserMessage, body.currentContext);
    const updatedContext = { ...body.currentContext, ...contextUpdates };
    
    console.log('📊 Context Analysis:', {
      before: body.currentContext,
      extracted: contextUpdates,
      after: updatedContext
    });

    // Analyze completeness
    const completenessAnalysis = analyzeContextCompleteness(updatedContext);
    
    console.log('🎯 Completeness Analysis:', completenessAnalysis);

    // Determine if ready to generate
    const readyToGenerate = completenessAnalysis.completeness >= 0.8 && 
                           updatedContext.designType && 
                           updatedContext.stylePreference;

    let response: AgentResponse;

    if (readyToGenerate) {
      // Generate final prompts and prepare for generation
      const originalPrompt = body.conversationHistory
        .filter(msg => msg.role === 'user')
        .map(msg => msg.content)
        .join(' ');
        
      const enhancedPrompt = generateEnhancedPrompt(updatedContext as ConversationContext, originalPrompt);
      
      console.log('✅ Ready to generate:', {
        originalPrompt,
        enhancedPrompt,
        finalContext: updatedContext
      });

      response = {
        response: `Perfect! I have all the details I need to create your ${updatedContext.designType}. Let me generate this for you with optimal AI routing to save you money while delivering great results! 🎨💰`,
        contextUpdate: contextUpdates,
        readyToGenerate: true,
        finalPrompt: originalPrompt,
        enhancedPrompt: enhancedPrompt,
        finalContext: updatedContext as ConversationContext,
        confidence: completenessAnalysis.completeness,
        reasoning: 'Context gathering complete - ready for OCIL generation'
      };
    } else {
      // Use GPT-4o Mini for intelligent follow-up, fallback to rule-based if it fails
      let aiResponse: string;
      let reasoning: string;
      
      try {
        const gpt4Result = await callGPT4ForConversation(body.conversationHistory, updatedContext);
        aiResponse = gpt4Result.response;
        reasoning = gpt4Result.reasoning;
      } catch (gpt4Error) {
        console.warn('⚠️ GPT-4o Mini conversation failed, using fallback:', gpt4Error);
        aiResponse = generateFollowUpQuestion(updatedContext, completenessAnalysis.completeness);
        reasoning = 'Fallback question generation (GPT-4o Mini unavailable)';
      }

      response = {
        response: aiResponse,
        contextUpdate: contextUpdates,
        readyToGenerate: false,
        confidence: completenessAnalysis.completeness,
        reasoning
      };
    }

    console.log('🤖 OCIL Agent Response:', {
      readyToGenerate: response.readyToGenerate,
      confidence: response.confidence,
      contextUpdates: Object.keys(contextUpdates).length
    });

    return new Response(
      JSON.stringify(response),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('❌ OCIL Conversation Agent error:', error);
    
    const errorResponse: AgentResponse = {
      response: "I'm having a small technical hiccup. Could you tell me again what kind of design you'd like me to create?",
      readyToGenerate: false,
      confidence: 0,
      reasoning: `Error: ${error instanceof Error ? error.message : 'Unknown error'}`
    };

    return new Response(
      JSON.stringify(errorResponse),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

/**
 * OCIL Conversational Design Agent
 * 
 * This Edge Function powers the conversational interface for OCIL design generation.
 * It uses GPT-4o Mini for intelligent conversation flow and rule-based context extraction
 * to gather optimal design requirements before routing to the best AI model.
 * 
 * Features:
 * - GPT-4o Mini powered conversation with fallback to rule-based questions (85% cheaper than GPT-4)
 * - Intelligent context extraction from natural language
 * - Progressive information gathering with completeness analysis
 * - Context-aware follow-up questions
 * - Optimized prompt enhancement for better AI generation results
 * 
 * Cost Optimization:
 * - GPT-4o Mini: $0.15 per 1M input tokens, $0.60 per 1M output tokens
 * - Typical conversation cost: ~$0.002 (vs $0.020 with GPT-4)
 * - 90% reduction in conversation costs
 * 
 * Usage:
 * POST /functions/v1/conversational-design-agent
 * {
 *   "conversationHistory": [...],
 *   "currentContext": {...},
 *   "userId": "optional",
 *   "userTier": "free|premium"
 * }
 */