import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

// CORS headers
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
  'Access-Control-Max-Age': '86400',
}

// Types
interface AgenticWorkflowRequest {
  userPrompt: string;
  domain: string;
  conversationHistory?: any[];
  userTier?: 'free' | 'premium';
  targetDesignCount?: number;
  designContext?: {
    placement?: string;
    style?: string;
    colors?: string[];
    mood?: string;
    specificElements?: string[];
    targetAudience?: string;
  };
}

interface DesignPrompt {
  id: string;
  prompt: string;
  negativePrompt?: string;
  culturalAuthenticity: number;
  confidence: number;
  marketViability: number;
  technicalSpecs: {
    printOptimized: boolean;
    podReady: boolean;
    aspectRatio: string;
  };
  metadata: {
    originalIdeaId: string;
    agentVersion: string;
    culturalMarkers: string[];
  };
}

// Real-Time Web-Powered Agentic System
class WebPoweredAgenticSystem {
  private openaiApiKey: string;
  private serpApiKey: string;
  private progress: Record<string, string>;

  constructor() {
    this.openaiApiKey = Deno.env.get('OPENAI_API_KEY') ?? '';
    this.serpApiKey = Deno.env.get('SERPAPI_KEY') ?? '';
    this.progress = {
      'web_research': 'pending',
      'cultural_analysis': 'pending', 
      'idea_generation': 'pending',
      'curation': 'pending',
      'enhancement': 'pending',
      'validation': 'pending',
      'orchestration': 'pending'
    };
  }

  async executeWorkflow(request: AgenticWorkflowRequest) {
    const startTime = Date.now();
    
    try {
      console.log(`🚀 Starting workflow for: ${request.domain}`);
      console.log(`🔑 API Key available: ${!!this.openaiApiKey}`);

      // AGENT 1: Cultural Intelligence Analysis
      this.updateProgress('cultural_analysis', 'in_progress');
      const culturalIntel = await this.analyzeCulturalContext(request);
      this.updateProgress('cultural_analysis', 'completed');

      // AGENT 2: Real-Time Web Research  
      this.updateProgress('web_research', 'in_progress');
      const realTimeData = await this.conductRealTimeResearch(request.domain);
      const visualTrends = await this.analyzeVisualTrends(request, culturalIntel, realTimeData);
      this.updateProgress('web_research', 'completed');

      // AGENT 3: Idea Generation
      this.updateProgress('idea_generation', 'in_progress');
      const rawIdeas = await this.generateIdeas(request, culturalIntel, visualTrends);
      this.updateProgress('idea_generation', 'completed');

      // AGENT 4: Curation
      this.updateProgress('curation', 'in_progress');
      const curatedIdeas = await this.curateIdeas(rawIdeas, culturalIntel);
      this.updateProgress('curation', 'completed');

      // AGENT 5: Enhancement
      this.updateProgress('enhancement', 'in_progress');
      const prompts = await this.enhanceToPrompts(curatedIdeas, culturalIntel, visualTrends);
      this.updateProgress('enhancement', 'completed');

      // AGENT 6: Validation
      this.updateProgress('validation', 'in_progress');
      const validatedPrompts = await this.validatePrompts(prompts, culturalIntel);
      this.updateProgress('validation', 'completed');

      // AGENT 7: Orchestration
      this.updateProgress('orchestration', 'completed');
      
      const processingTime = Date.now() - startTime;
      const overallConfidence = this.calculateOverallConfidence(validatedPrompts, culturalIntel);
      
      return {
        success: true,
        optimizedPrompts: validatedPrompts,
        culturalIntelligence: culturalIntel,
        confidence: overallConfidence,
        processingTime,
        agentProgress: { ...this.progress }
      };

    } catch (error) {
      console.error('❌ Workflow failed:', error);
      
      return {
        success: false,
        optimizedPrompts: [],
        confidence: 0,
        processingTime: Date.now() - startTime,
        agentProgress: { ...this.progress },
        error: error instanceof Error ? error.message : String(error)
      };
    }
  }

  private updateProgress(step: string, status: string) {
    this.progress[step] = status;
    console.log(`📊 Agent Progress: ${step} → ${status}`);
  }

  /**
   * AGENT 1: Cultural Intelligence - Real analysis of the domain
   */
  private async analyzeCulturalContext(request: AgenticWorkflowRequest) {
    if (!this.openaiApiKey) {
      return this.getFallbackCulturalIntel(request.domain);
    }

    try {
      const prompt = `You are a Cultural Intelligence specialist. Analyze the "${request.domain}" community and artistic domain.

User Request: "${request.userPrompt}"
Context: ${JSON.stringify(request.designContext || {})}

Provide deep cultural analysis as JSON:
{
  "niche": "${request.domain}",
  "coreValues": ["specific values this community genuinely cares about"],
  "authenticityMarkers": ["what makes designs credible to this community"],
  "avoidancePatterns": ["what this community would reject as inauthentic"],
  "insiderLanguage": ["terminology and phrases insiders use"],
  "visualPreferences": ["specific visual elements they gravitate toward"],
  "designImplications": ["practical design guidelines for this community"],
  "confidence": 0.85
}

Be specific to ${request.domain} - avoid generic responses.`;

      const response = await this.callOpenAI(prompt, 0.3);
      return this.parseJsonResponse(response, this.getFallbackCulturalIntel(request.domain));
    } catch (error) {
      console.error('Cultural analysis failed, using fallback:', error);
      return this.getFallbackCulturalIntel(request.domain);
    }
  }

  /**
   * AGENT 2A: Real-Time Web Research - Get current market data
   */
  private async conductRealTimeResearch(domain: string) {
    if (!this.serpApiKey) {
      console.log('🔄 No SerpAPI key, using domain knowledge');
      return null;
    }

    try {
      console.log(`🌐 Researching real-time trends for: ${domain}`);
      
      // Search for current trends
      const searchQueries = [
        `${domain} design trends 2024 2025`,
        `${domain} aesthetic pinterest instagram`,
        `${domain} visual style popular trending`,
        `${domain} color palette design inspiration`
      ];

      const searchResults = [];
      
      for (const query of searchQueries) {
        try {
          const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&num=5&api_key=${this.serpApiKey}`;
          const response = await fetch(url);
          const data = await response.json();
          
          if (data.organic_results) {
            searchResults.push(...data.organic_results.map((result: any) => ({
              title: result.title,
              snippet: result.snippet,
              link: result.link,
              query: query
            })));
          }
        } catch (searchError) {
          console.error(`Search failed for query: ${query}`, searchError);
        }
      }

      console.log(`🌐 Found ${searchResults.length} real-time results`);
      return {
        searchResults,
        researchDate: new Date().toISOString(),
        queries: searchQueries
      };
      
    } catch (error) {
      console.error('Real-time research failed:', error);
      return null;
    }
  }

  /**
   * AGENT 2B: Visual Trends Analysis - Combine real-time data with AI analysis
   */
  private async analyzeVisualTrends(request: AgenticWorkflowRequest, cultural: any, realTimeData: any) {
    if (!this.openaiApiKey) {
      return this.getFallbackVisualTrends(request.domain);
    }

    try {
      const realTimeContext = realTimeData ? 
        `REAL-TIME WEB RESEARCH (${realTimeData.researchDate}):
${realTimeData.searchResults.map((r: any) => `Title: ${r.title}\nSnippet: ${r.snippet}\nSource: ${r.link}`).join('\n\n')}

SEARCH QUERIES USED: ${realTimeData.queries.join(', ')}` 
        : 'No real-time data available - use your training knowledge';

      const prompt = `You are a Visual Trends analyst with access to real-time web research. Analyze current aesthetic trends in ${request.domain}.

${realTimeContext}

Cultural Context: ${JSON.stringify(cultural)}
User Request: "${request.userPrompt}"

Based on the real-time web research above AND cultural context, analyze current visual trends as JSON:
{
  "dominantStyles": ["styles found in real search results + cultural context"],
  "colorPalettes": [
    {"colors": ["#hex1", "#hex2", "#hex3"], "context": "based on current trends found"},
    {"colors": ["#hex4", "#hex5", "#hex6"], "context": "alternative palette from research"}
  ],
  "compositionPatterns": ["layouts trending in real search results"],
  "emergingTrends": ["new directions found in current web research"],
  "realTimeInsights": ["specific insights from web research that weren't in training"],
  "technicalSpecs": {
    "preferredAspectRatios": ["based on current platform trends"],
    "printOptimization": "current quality standards found",
    "podConsiderations": "current POD platform requirements"
  },
  "confidence": 0.9,
  "dataFreshness": "${realTimeData ? 'real-time' : 'training-data'}"
}

Prioritize insights from the real-time web research over training data when available.`;

      const response = await this.callOpenAI(prompt, 0.3);
      return this.parseJsonResponse(response, this.getFallbackVisualTrends(request.domain));
    } catch (error) {
      console.error('Visual trends analysis failed:', error);
      return this.getFallbackVisualTrends(request.domain);
    }
  }

  /**
   * AGENT 3: Idea Generation - Generate culturally authentic concepts
   */
  private async generateIdeas(request: AgenticWorkflowRequest, cultural: any, visual: any) {
    const targetCount = Math.min((request.targetDesignCount || 10) * 2, 30); // Generate 2x for curation

    if (!this.openaiApiKey) {
      return this.getFallbackIdeas(request, targetCount);
    }

    try {
      const prompt = `You are a Creative Concept Generator. Generate ${targetCount} authentic design concepts based on:

User Request: "${request.userPrompt}"
Cultural Intelligence: ${JSON.stringify(cultural)}
Visual Trends: ${JSON.stringify(visual)}

Generate diverse concepts as JSON array:
[
  {
    "id": "concept_1",
    "conceptCore": "specific design concept description",
    "culturalConnection": "how it authentically connects to community values",
    "emotionalApproach": "playful|serious|aspirational|nostalgic|rebellious|mysterious",
    "visualElements": ["specific visual components"],
    "marketPosition": "unique angle in competitive landscape",
    "authenticityLevel": "mainstream|authentic|insider",
    "confidence": 0.85
  }
]

Make each concept unique and genuinely connected to ${request.domain} culture.`;

      const response = await this.callOpenAI(prompt, 0.6);
      const parsed = this.parseJsonResponse(response, []);
      return Array.isArray(parsed) ? parsed : this.getFallbackIdeas(request, targetCount);
    } catch (error) {
      console.error('Idea generation failed:', error);
      return this.getFallbackIdeas(request, targetCount);
    }
  }

  /**
   * AGENT 4: Curation - Select best concepts
   */
  private async curateIdeas(ideas: any[], cultural: any) {
    const targetCount = Math.min(ideas.length, 15); // Reasonable curation target
    
    if (!this.openaiApiKey || ideas.length === 0) {
      return ideas.slice(0, targetCount);
    }

    try {
      const prompt = `You are an Intelligent Curator. Select the ${targetCount} best concepts from these ${ideas.length} ideas:

Ideas to curate: ${JSON.stringify(ideas)}
Cultural Guidelines: ${JSON.stringify(cultural)}

Selection criteria:
1. Cultural authenticity - Will the community accept as genuine?
2. Commercial viability - Likelihood of success in market?
3. Visual uniqueness - Stands out from generic designs?
4. Production feasibility - Can be executed well as print design?
5. Emotional resonance - Connects with target audience?

Return JSON array of the ${targetCount} best selected concepts with brief reasoning:
{
  "selectedConcepts": [selected concept objects with added "selectionReason": "why chosen"],
  "curationNotes": "overall curation strategy and insights"
}`;

      const response = await this.callOpenAI(prompt, 0.2);
      const result = this.parseJsonResponse(response, { selectedConcepts: ideas.slice(0, targetCount) });
      return result.selectedConcepts || ideas.slice(0, targetCount);
    } catch (error) {
      console.error('Curation failed:', error);
      return ideas.slice(0, targetCount);
    }
  }

  /**
   * AGENT 5: Enhancement - Convert concepts to detailed prompts
   */
  private async enhanceToPrompts(concepts: any[], cultural: any, visual: any): Promise<DesignPrompt[]> {
    if (!this.openaiApiKey || concepts.length === 0) {
      return this.convertConceptsToPrompts(concepts, cultural);
    }

    const prompts: DesignPrompt[] = [];

    for (const [index, concept] of concepts.entries()) {
      try {
        const enhancementPrompt = `Transform this design concept into a detailed AI image generation prompt:

Concept: ${JSON.stringify(concept)}
Cultural Context: ${JSON.stringify(cultural)}
Visual Trends: ${JSON.stringify(visual.dominantStyles || [])}

Create optimized prompt as JSON:
{
  "mainPrompt": "detailed, specific AI generation prompt with style, composition, mood, technical quality",
  "negativePrompt": "specific elements to avoid based on cultural context",
  "culturalAuthenticity": 0.9,
  "marketViability": 0.85,
  "technicalOptimization": "print-specific enhancements",
  "confidence": 0.88
}

Make it production-ready for high-quality print-on-demand.`;

        const response = await this.callOpenAI(enhancementPrompt, 0.3);
        const enhanced = this.parseJsonResponse(response, {});

        prompts.push({
          id: `enhanced_${index + 1}`,
          prompt: enhanced.mainPrompt || this.createFallbackPrompt(concept, cultural),
          negativePrompt: enhanced.negativePrompt || this.createNegativePrompt(cultural),
          culturalAuthenticity: enhanced.culturalAuthenticity || 0.8,
          confidence: enhanced.confidence || concept.confidence || 0.8,
          marketViability: enhanced.marketViability || 0.75,
          technicalSpecs: {
            printOptimized: true,
            podReady: true,
            aspectRatio: visual.technicalSpecs?.preferredAspectRatios?.[0] || '1:1'
          },
          metadata: {
            originalIdeaId: concept.id || `concept_${index + 1}`,
            agentVersion: '2.0',
            culturalMarkers: cultural.authenticityMarkers?.slice(0, 3) || ['authentic', 'creative']
          }
        });
      } catch (error) {
        console.error(`Enhancement failed for concept ${index}:`, error);
        prompts.push(this.createFallbackPromptFromConcept(concept, index, cultural, visual));
      }
    }

    return prompts;
  }

  /**
   * AGENT 6: Validation - Quality assurance
   */
  private async validatePrompts(prompts: DesignPrompt[], cultural: any): Promise<DesignPrompt[]> {
    if (!this.openaiApiKey || prompts.length === 0) {
      return prompts.filter(p => p.culturalAuthenticity > 0.6 && p.confidence > 0.6);
    }

    try {
      const validationPrompt = `You are a Quality Validation specialist. Review these design prompts for final quality assurance:

Prompts: ${JSON.stringify(prompts.map(p => ({ id: p.id, prompt: p.prompt, culturalAuthenticity: p.culturalAuthenticity })))}
Cultural Guidelines: ${JSON.stringify(cultural)}

Validate each prompt and return improved versions as JSON:
{
  "validatedPrompts": [
    {
      "id": "enhanced_1", 
      "prompt": "improved prompt if needed",
      "culturalAuthenticity": 0.92,
      "confidence": 0.89,
      "validationNotes": "what was improved or why it passed",
      "marketViability": 0.85
    }
  ],
  "qualityAssurance": "overall quality assessment and improvements made"
}

Only include prompts that meet high cultural authenticity (>0.7) and market viability standards.`;

      const response = await this.callOpenAI(validationPrompt, 0.1);
      const result = this.parseJsonResponse(response, { validatedPrompts: prompts });
      
      if (result.validatedPrompts && Array.isArray(result.validatedPrompts)) {
        // Merge validated data back into original prompt objects
        return prompts.map((original, index) => {
          const validated = result.validatedPrompts.find((v: any) => v.id === original.id) || result.validatedPrompts[index];
          if (validated) {
            return {
              ...original,
              prompt: validated.prompt || original.prompt,
              culturalAuthenticity: validated.culturalAuthenticity || original.culturalAuthenticity,
              confidence: validated.confidence || original.confidence,
              marketViability: validated.marketViability || original.marketViability
            };
          }
          return original;
        }).filter(p => p.culturalAuthenticity > 0.7);
      }
    } catch (error) {
      console.error('Validation failed:', error);
    }

    return prompts.filter(p => p.culturalAuthenticity > 0.6 && p.confidence > 0.6);
  }

  private calculateOverallConfidence(prompts: DesignPrompt[], cultural: any): number {
    if (prompts.length === 0) return 0;
    
    const avgPromptConfidence = prompts.reduce((sum, p) => sum + p.confidence, 0) / prompts.length;
    const avgAuthenticity = prompts.reduce((sum, p) => sum + p.culturalAuthenticity, 0) / prompts.length;
    const culturalConfidence = cultural.confidence || 0.7;
    
    return Math.round(((avgPromptConfidence + avgAuthenticity + culturalConfidence) / 3) * 100) / 100;
  }

  private async generatePrompts(request: AgenticWorkflowRequest): Promise<DesignPrompt[]> {
    const targetCount = request.targetDesignCount || (request.userTier === 'premium' ? 25 : 10);
    const prompts: DesignPrompt[] = [];

    // If we have OpenAI, use it. Otherwise use fallbacks.
    if (this.openaiApiKey) {
      console.log('🤖 Using OpenAI for prompt generation');
      try {
        const aiPrompts = await this.generateWithOpenAI(request, targetCount);
        prompts.push(...aiPrompts);
      } catch (error) {
        console.error('OpenAI failed, using fallbacks:', error);
        prompts.push(...this.generateFallbackPrompts(request, targetCount));
      }
    } else {
      console.log('🔄 No OpenAI key, using intelligent fallbacks');
      prompts.push(...this.generateFallbackPrompts(request, targetCount));
    }

    return prompts;
  }

  private async generateWithOpenAI(request: AgenticWorkflowRequest, count: number): Promise<DesignPrompt[]> {
    const contextInfo = request.designContext ? 
      `Style: ${request.designContext.style}, Colors: ${request.designContext.colors?.join(', ')}, Mood: ${request.designContext.mood}` : 
      '';

    const prompt = `Create ${count} detailed AI image generation prompts for "${request.userPrompt}" in the ${request.domain} domain. ${contextInfo}

Each prompt should be creative, specific, and optimized for high-quality image generation. Focus on visual details, artistic style, and composition.

Return as JSON array:
[
  {
    "prompt": "detailed prompt here",
    "style": "artistic style",
    "confidence": 0.8
  }
]`;

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.7,
        max_tokens: 2000,
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI error: ${response.status}`);
    }

    const data = await response.json();
    const content = data?.choices?.[0]?.message?.content;
    
    if (!content) {
      throw new Error('No content in OpenAI response');
    }

    // Parse JSON from response
    const cleaned = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
    const aiPrompts = JSON.parse(cleaned);

    return aiPrompts.map((item: any, index: number) => ({
      id: `ai_${index + 1}`,
      prompt: item.prompt || `${request.userPrompt} in ${request.domain} style`,
      negativePrompt: 'low quality, blurry, generic',
      culturalAuthenticity: 0.8,
      confidence: item.confidence || 0.8,
      marketViability: 0.8,
      technicalSpecs: {
        printOptimized: true,
        podReady: true,
        aspectRatio: '1:1'
      },
      metadata: {
        originalIdeaId: `idea_${index + 1}`,
        agentVersion: '1.0',
        culturalMarkers: ['authentic', 'creative']
      }
    }));
  }

  private generateFallbackPrompts(request: AgenticWorkflowRequest, count: number): DesignPrompt[] {
    const prompts: DesignPrompt[] = [];
    const basePrompt = `${request.userPrompt} in ${request.domain} style`;
    
    const variations = [
      'highly detailed, professional quality',
      'artistic, creative composition',
      'modern, clean design',
      'vintage, retro aesthetic',
      'bold, striking visual',
      'elegant, sophisticated style',
      'dynamic, energetic design',
      'minimalist, focused approach',
      'rich, textured artwork',
      'dramatic, eye-catching design'
    ];

    for (let i = 0; i < Math.min(count, variations.length); i++) {
      prompts.push({
        id: `fallback_${i + 1}`,
        prompt: `${basePrompt}, ${variations[i]}`,
        negativePrompt: 'low quality, blurry, generic, amateur',
        culturalAuthenticity: 0.7,
        confidence: 0.75,
        marketViability: 0.7,
        technicalSpecs: {
          printOptimized: true,
          podReady: true,
          aspectRatio: '1:1'
        },
        metadata: {
          originalIdeaId: `fallback_idea_${i + 1}`,
          agentVersion: '1.0',
          culturalMarkers: ['thoughtful', 'designed']
        }
      });
    }

    return prompts;
  }

  private parseJsonResponse(response: string, fallback: any = {}): any {
    try {
      const cleaned = response.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      return JSON.parse(cleaned);
    } catch (error) {
      console.warn('JSON parsing failed, using fallback:', error);
      return fallback;
    }
  }

  // Fallback methods for when OpenAI is unavailable
  private getFallbackCulturalIntel(domain: string) {
    const domainSpecific = this.getDomainSpecificIntel(domain);
    return {
      niche: domain,
      coreValues: domainSpecific.coreValues,
      authenticityMarkers: domainSpecific.authenticityMarkers,
      avoidancePatterns: domainSpecific.avoidancePatterns,
      insiderLanguage: domainSpecific.insiderLanguage,
      visualPreferences: domainSpecific.visualPreferences,
      designImplications: domainSpecific.designImplications,
      confidence: 0.7
    };
  }

  private getDomainSpecificIntel(domain: string) {
    const lowerDomain = domain.toLowerCase();
    
    if (lowerDomain.includes('gothic') || lowerDomain.includes('dark') || lowerDomain.includes('metal')) {
      return {
        coreValues: ['authenticity', 'darkness', 'rebellion', 'artistic depth', 'non-conformity'],
        authenticityMarkers: ['understanding of gothic literature', 'appreciation for darkness as beauty', 'rejection of mainstream aesthetics'],
        avoidancePatterns: ['overly commercial', 'bright colors', 'cheerful themes', 'generic skulls'],
        insiderLanguage: ['darkwave', 'romanticism', 'melancholia', 'gothic revival', 'dark academia'],
        visualPreferences: ['deep shadows', 'architectural elements', 'romantic symbolism', 'vintage typography'],
        designImplications: ['use muted color palettes', 'incorporate literary references', 'avoid cliche horror tropes']
      };
    }
    
    if (lowerDomain.includes('nature') || lowerDomain.includes('outdoor') || lowerDomain.includes('forest')) {
      return {
        coreValues: ['environmental stewardship', 'connection to earth', 'sustainability', 'wilderness preservation'],
        authenticityMarkers: ['genuine outdoor experience', 'understanding of ecosystems', 'respect for wildlife'],
        avoidancePatterns: ['fake wilderness imagery', 'overly romanticized nature', 'environmental destruction'],
        insiderLanguage: ['conservation', 'biodiversity', 'ecosystem', 'wilderness ethics', 'leave no trace'],
        visualPreferences: ['realistic wildlife', 'landscape photography style', 'earth tones', 'organic textures'],
        designImplications: ['use accurate species depictions', 'show natural behaviors', 'avoid Disney-style animals']
      };
    }

    // Generic fallback
    return {
      coreValues: ['authenticity', 'creativity', 'quality', 'respect'],
      authenticityMarkers: ['genuine understanding', 'cultural respect', 'artistic skill'],
      avoidancePatterns: ['generic templates', 'cultural appropriation', 'low effort designs'],
      insiderLanguage: ['community', 'authentic', 'genuine', 'respectful'],
      visualPreferences: ['high quality', 'thoughtful composition', 'appropriate aesthetics'],
      designImplications: ['research the community', 'avoid stereotypes', 'focus on quality']
    };
  }

  private getFallbackVisualTrends(domain: string) {
    return {
      dominantStyles: ['contemporary', 'artistic', 'authentic'],
      colorPalettes: [
        { colors: ['#2C3E50', '#E74C3C', '#F39C12'], context: 'bold and confident' },
        { colors: ['#34495E', '#95A5A6', '#BDC3C7'], context: 'subtle and sophisticated' }
      ],
      compositionPatterns: ['centered focus', 'rule of thirds', 'negative space'],
      emergingTrends: ['authentic representation', 'sustainable design', 'community focus'],
      technicalSpecs: {
        preferredAspectRatios: ['1:1', '4:3'],
        printOptimization: 'high contrast, 300 DPI minimum',
        podConsiderations: 'avoid fine details that dont print well'
      },
      confidence: 0.6
    };
  }

  private getFallbackIdeas(request: AgenticWorkflowRequest, count: number) {
    const ideas = [];
    const emotions = ['serious', 'playful', 'mysterious', 'aspirational', 'nostalgic'];
    
    for (let i = 0; i < count; i++) {
      ideas.push({
        id: `fallback_concept_${i + 1}`,
        conceptCore: `${request.userPrompt} with ${request.domain} aesthetic approach`,
        culturalConnection: `Respects the values and aesthetics of the ${request.domain} community`,
        emotionalApproach: emotions[i % emotions.length],
        visualElements: ['authentic styling', 'thoughtful composition', 'quality execution'],
        marketPosition: `Unique ${request.domain} perspective on the concept`,
        authenticityLevel: 'authentic',
        confidence: 0.75
      });
    }
    
    return ideas;
  }

  private convertConceptsToPrompts(concepts: any[], cultural: any): DesignPrompt[] {
    return concepts.map((concept, index) => ({
      id: `fallback_${index + 1}`,
      prompt: `${concept.conceptCore}, ${concept.visualElements?.join(', ')}, high quality, professional`,
      negativePrompt: this.createNegativePrompt(cultural),
      culturalAuthenticity: 0.7,
      confidence: concept.confidence || 0.75,
      marketViability: 0.7,
      technicalSpecs: {
        printOptimized: true,
        podReady: true,
        aspectRatio: '1:1'
      },
      metadata: {
        originalIdeaId: concept.id,
        agentVersion: '2.0',
        culturalMarkers: cultural.authenticityMarkers?.slice(0, 3) || ['thoughtful', 'authentic']
      }
    }));
  }

  private createFallbackPrompt(concept: any, cultural: any): string {
    return `${concept.conceptCore}, ${concept.visualElements?.join(', ')}, high quality, professional design, ${cultural.visualPreferences?.join(', ')}`;
  }

  private createNegativePrompt(cultural: any): string {
    const base = 'low quality, blurry, generic, amateur';
    const culturalAvoids = cultural.avoidancePatterns?.join(', ') || '';
    return culturalAvoids ? `${base}, ${culturalAvoids}` : base;
  }

  private createFallbackPromptFromConcept(concept: any, index: number, cultural: any, visual: any): DesignPrompt {
    return {
      id: `fallback_enhanced_${index + 1}`,
      prompt: this.createFallbackPrompt(concept, cultural),
      negativePrompt: this.createNegativePrompt(cultural),
      culturalAuthenticity: 0.7,
      confidence: concept.confidence || 0.75,
      marketViability: 0.7,
      technicalSpecs: {
        printOptimized: true,
        podReady: true,
        aspectRatio: visual.technicalSpecs?.preferredAspectRatios?.[0] || '1:1'
      },
      metadata: {
        originalIdeaId: concept.id || `concept_${index + 1}`,
        agentVersion: '2.0',
        culturalMarkers: cultural.authenticityMarkers?.slice(0, 3) || ['authentic', 'creative']
      }
    };
  }

  private async callOpenAI(prompt: string, temperature: number): Promise<string> {
    console.log('🔑 OpenAI API call:', {
      hasApiKey: !!this.openaiApiKey,
      keyLength: this.openaiApiKey?.length,
      promptLength: prompt.length
    });

    if (!this.openaiApiKey) {
      throw new Error('OPENAI_API_KEY environment variable not set');
    }

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${this.openaiApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        temperature,
        max_tokens: 3000,
      }),
    });

    console.log('🔑 OpenAI response status:', response.status);

    if (!response.ok) {
      const errorText = await response.text();
      console.error('🚨 OpenAI API failed:', errorText);
      throw new Error(`OpenAI API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    const content = data.choices[0]?.message?.content || '';
    console.log('🔑 OpenAI response length:', content.length);
    return content;
  }
}

// Main handler
serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    console.log('🚀 Agentic system starting...');
    const request: AgenticWorkflowRequest = await req.json()

    if (!request.userPrompt || !request.domain) {
      return new Response(
        JSON.stringify({ 
          success: false,
          error: 'userPrompt and domain are required',
          optimizedPrompts: [],
          confidence: 0,
          processingTime: 0,
          agentProgress: {}
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    console.log(`🎯 Processing: ${request.domain} - ${request.userPrompt}`);
    
    const system = new WebPoweredAgenticSystem()
    const result = await system.executeWorkflow(request)
    
    console.log(`✅ Completed: ${result.success} - ${result.optimizedPrompts.length} prompts`);

    return new Response(
      JSON.stringify(result),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('❌ System error:', error)
    
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : String(error),
        optimizedPrompts: [],
        confidence: 0,
        processingTime: 0,
        agentProgress: {}
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})