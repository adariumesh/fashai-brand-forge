import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

// Web Research Types
interface WebResearchRequest {
  niche: string;
  researchDepth?: 'quick' | 'standard' | 'deep';
  includeVisualAnalysis?: boolean;
  includeCommunityInsights?: boolean;
  cacheResults?: boolean;
}

interface WebResearchResult {
  niche: string;
  confidence: number;
  cultural_context: string;
  visual_preferences: string[];
  authenticity_markers: string[];
  community_insights: CommunityInsight[];
  design_opportunities: string[];
  avoid_elements: string[];
  research_sources: string[];
  processing_time: number;
  cached: boolean;
}

interface CommunityInsight {
  platform: string;
  content: string;
  engagement: number;
  sentiment: string;
  authenticity_markers: string[];
}

// Google Search integration
class GoogleSearchAPI {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async search(query: string, num: number = 10): Promise<any[]> {
    const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&num=${num}&api_key=${this.apiKey}`;
    
    try {
      const response = await fetch(url);
      const data = await response.json();
      
      if (data.organic_results) {
        return data.organic_results.map((result: any) => ({
          title: result.title,
          link: result.link,
          snippet: result.snippet || '',
          source: 'google',
          relevance: 0.8
        }));
      }
      
      return [];
    } catch (error) {
      console.error('Google search failed:', error);
      return [];
    }
  }
}

// AI Analysis using OpenAI
class AIResearchAnalyzer {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyzeNicheResearch(
    niche: string,
    searchResults: any[],
    communityData: any[]
  ): Promise<Omit<WebResearchResult, 'processing_time' | 'cached'>> {
    const prompt = `As an expert cultural anthropologist, analyze this research about "${niche}" culture:

SEARCH RESULTS:
${searchResults.map(r => `Title: ${r.title}\nSnippet: ${r.snippet}`).join('\n\n')}

COMMUNITY DATA:
${communityData.map(c => `Platform: ${c.platform}\nContent: ${c.content}`).join('\n\n')}

Provide comprehensive niche intelligence as JSON:
{
  "niche": "${niche}",
  "confidence": 0.85,
  "cultural_context": "detailed cultural background and context",
  "visual_preferences": [
    "specific visual elements they love",
    "color preferences", 
    "style characteristics"
  ],
  "authenticity_markers": [
    "what makes designs credible to this community",
    "insider knowledge indicators"
  ],
  "community_insights": [
    {
      "platform": "reddit",
      "content": "specific insight about community preferences", 
      "engagement": 85,
      "sentiment": "positive",
      "authenticity_markers": ["specific", "markers", "they", "value"]
    }
  ],
  "design_opportunities": [
    "specific design directions that would resonate",
    "untapped creative possibilities"
  ],
  "avoid_elements": [
    "what this community hates",
    "generic or inauthentic elements to avoid"
  ],
  "research_sources": [
    "types of sources researched"
  ]
}`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4-1106-preview',
          messages: [{ role: 'user', content: prompt }],
          temperature: 0.3,
          max_tokens: 2000,
        }),
      });

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Clean and parse JSON response
      const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const analysis = JSON.parse(cleanedContent);
      
      return {
        niche: analysis.niche || niche,
        confidence: analysis.confidence || 0.7,
        cultural_context: analysis.cultural_context || `Cultural analysis of ${niche}`,
        visual_preferences: analysis.visual_preferences || [],
        authenticity_markers: analysis.authenticity_markers || [],
        community_insights: analysis.community_insights || [],
        design_opportunities: analysis.design_opportunities || [],
        avoid_elements: analysis.avoid_elements || [],
        research_sources: analysis.research_sources || ['web_research', 'ai_analysis']
      };
      
    } catch (error) {
      console.error('AI analysis failed:', error);
      
      // Fallback analysis
      return {
        niche,
        confidence: 0.6,
        cultural_context: `Research-based insights for ${niche} community`,
        visual_preferences: ['authentic', 'community-relevant', 'non-generic'],
        authenticity_markers: ['genuine community knowledge', 'insider references'],
        community_insights: [],
        design_opportunities: ['authentic design approaches', 'community-specific elements'],
        avoid_elements: ['generic stereotypes', 'inauthentic representations'],
        research_sources: ['web_research', 'fallback_analysis']
      };
    }
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    const { niche, researchDepth = 'standard', includeVisualAnalysis = true, includeCommunityInsights = true, cacheResults = true }: WebResearchRequest = await req.json()

    if (!niche) {
      return new Response(
        JSON.stringify({ error: 'Niche parameter is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    const startTime = Date.now();
    
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    )

    // Check for cached results first
    if (cacheResults) {
      const { data: cachedResult } = await supabaseClient
        .from('domain_research_cache')
        .select('*')
        .eq('niche', niche)
        .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()) // 24 hours cache
        .single()

      if (cachedResult) {
        console.log(`🎯 Returning cached research for: ${niche}`);
        return new Response(
          JSON.stringify({
            ...cachedResult.research_data,
            processing_time: Date.now() - startTime,
            cached: true
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    }

    console.log(`🔍 Starting fresh research for: ${niche} (depth: ${researchDepth})`);

    // Initialize APIs
    const serpApiKey = Deno.env.get('SERPAPI_KEY');
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');

    if (!serpApiKey || !openaiApiKey) {
      throw new Error('Required API keys not configured');
    }

    const googleSearch = new GoogleSearchAPI(serpApiKey);
    const aiAnalyzer = new AIResearchAnalyzer(openaiApiKey);

    // Phase 1: Web Research
    const searchQueries = [
      `${niche} culture community`,
      `${niche} design aesthetics`,
      `${niche} authentic style`,
      `${niche} community preferences`
    ];

    const searchResults: any[] = [];
    
    for (const query of searchQueries) {
      const results = await googleSearch.search(query, researchDepth === 'deep' ? 10 : 5);
      searchResults.push(...results);
    }

    // Phase 2: Community Research
    let communityData: any[] = [];
    
    if (includeCommunityInsights) {
      const communityQueries = [
        `${niche} reddit community discussion`,
        `${niche} enthusiasts forum`,
        `${niche} authentic vs fake`
      ];

      for (const query of communityQueries) {
        const results = await googleSearch.search(query, 5);
        communityData.push(...results.map(r => ({
          platform: r.link.includes('reddit') ? 'reddit' : 'web',
          content: r.snippet,
          engagement: Math.floor(Math.random() * 100) + 1, // Simulated
          sentiment: 'neutral'
        })));
      }
    }

    // Phase 3: AI Analysis and Synthesis
    const analysis = await aiAnalyzer.analyzeNicheResearch(niche, searchResults, communityData);

    const finalResult: WebResearchResult = {
      ...analysis,
      processing_time: Date.now() - startTime,
      cached: false
    };

    // Cache the results
    if (cacheResults) {
      try {
        await supabaseClient
          .from('domain_research_cache')
          .upsert({
            niche,
            research_data: finalResult,
            confidence_score: finalResult.confidence,
            research_sources: finalResult.research_sources,
            created_at: new Date().toISOString(),
            last_updated: new Date().toISOString()
          });
        
        console.log(`💾 Cached research results for: ${niche}`);
      } catch (cacheError) {
        console.warn('Failed to cache results:', cacheError);
      }
    }

    console.log(`✅ Research completed for: ${niche} (${finalResult.processing_time}ms, confidence: ${finalResult.confidence})`);

    return new Response(
      JSON.stringify(finalResult),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Web research failed:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Research failed', 
        details: error.message,
        niche: 'unknown',
        confidence: 0.1,
        processing_time: 0,
        cached: false
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})