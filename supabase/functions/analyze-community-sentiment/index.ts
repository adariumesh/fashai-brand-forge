import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders } from '../_shared/cors.ts'

interface CommunityAnalysisRequest {
  niche: string;
  platforms?: string[];
  analysisDepth?: 'surface' | 'standard' | 'deep';
  includeVisualPreferences?: boolean;
  includeAuthenticityMarkers?: boolean;
}

interface CommunityAnalysisResult {
  niche: string;
  platforms_analyzed: string[];
  community_sentiment: {
    overall_sentiment: 'positive' | 'negative' | 'neutral' | 'mixed';
    confidence: number;
    key_emotions: string[];
  };
  design_preferences: {
    loved_elements: string[];
    hated_elements: string[];
    trending_styles: string[];
    color_preferences: string[];
  };
  authenticity_markers: {
    credibility_indicators: string[];
    fake_signals: string[];
    insider_knowledge: string[];
  };
  community_insights: {
    platform: string;
    key_discussions: string[];
    influencers: string[];
    common_complaints: string[];
    aspirations: string[];
  }[];
  recommendations: {
    design_dos: string[];
    design_donts: string[];
    messaging_approach: string[];
  };
  processing_time: number;
}

class CommunityAnalyzer {
  private openaiApiKey: string;
  private serpApiKey: string;

  constructor(openaiApiKey: string, serpApiKey: string) {
    this.openaiApiKey = openaiApiKey;
    this.serpApiKey = serpApiKey;
  }

  async searchCommunityDiscussions(niche: string, platform: string): Promise<any[]> {
    const queries = [
      `${niche} ${platform} discussion authentic`,
      `${niche} ${platform} community what I love hate`,
      `${niche} ${platform} real vs fake authentic`,
      `${niche} ${platform} best worst design`
    ];

    const allResults: any[] = [];

    for (const query of queries) {
      try {
        const url = `https://serpapi.com/search.json?engine=google&q=${encodeURIComponent(query)}&num=8&api_key=${this.serpApiKey}`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.organic_results) {
          const platformResults = data.organic_results
            .filter((result: any) => 
              result.link.includes(platform) || 
              result.title.toLowerCase().includes(platform)
            )
            .map((result: any) => ({
              title: result.title,
              link: result.link,
              snippet: result.snippet || '',
              platform,
              query
            }));

          allResults.push(...platformResults);
        }
      } catch (error) {
        console.warn(`Search failed for ${platform}/${query}:`, error);
      }
    }

    return allResults;
  }

  async analyzeCommunityContent(
    niche: string,
    communityData: any[]
  ): Promise<CommunityAnalysisResult> {
    const analysisPrompt = `You are an expert community analyst and cultural anthropologist. Analyze these community discussions about "${niche}" to extract deep insights:

COMMUNITY DISCUSSIONS:
${communityData.map(d => `
Platform: ${d.platform}
Title: ${d.title}
Content: ${d.snippet}
Source: ${d.link}
`).join('\n---\n')}

Provide a comprehensive community analysis as JSON:
{
  "niche": "${niche}",
  "platforms_analyzed": ["reddit", "twitter", "etc"],
  "community_sentiment": {
    "overall_sentiment": "positive|negative|neutral|mixed",
    "confidence": 0.85,
    "key_emotions": ["enthusiasm", "frustration", "pride", "etc"]
  },
  "design_preferences": {
    "loved_elements": ["what designs/styles they praise and celebrate"],
    "hated_elements": ["what designs they criticize or mock"],
    "trending_styles": ["current popular aesthetics in the community"],
    "color_preferences": ["specific colors or palettes they prefer"]
  },
  "authenticity_markers": {
    "credibility_indicators": ["what makes someone credible in this community"],
    "fake_signals": ["what immediately signals someone is an outsider/fake"],
    "insider_knowledge": ["specific terminology, references, or knowledge that insiders have"]
  },
  "community_insights": [
    {
      "platform": "reddit",
      "key_discussions": ["main topics of conversation"],
      "influencers": ["respected voices mentioned"],
      "common_complaints": ["what the community frequently complains about"],
      "aspirations": ["what they aspire to or admire"]
    }
  ],
  "recommendations": {
    "design_dos": ["specific design approaches that would resonate"],
    "design_donts": ["specific things to avoid that would anger the community"],
    "messaging_approach": ["how to communicate authentically with this community"]
  }
}`;

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.openaiApiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'gpt-4-1106-preview',
          messages: [{ role: 'user', content: analysisPrompt }],
          temperature: 0.2,
          max_tokens: 3000,
        }),
      });

      const data = await response.json();
      const content = data.choices[0].message.content;
      
      // Clean and parse JSON response
      const cleanedContent = content.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      const analysis = JSON.parse(cleanedContent);
      
      return {
        niche: analysis.niche || niche,
        platforms_analyzed: analysis.platforms_analyzed || [],
        community_sentiment: analysis.community_sentiment || {
          overall_sentiment: 'neutral',
          confidence: 0.5,
          key_emotions: []
        },
        design_preferences: analysis.design_preferences || {
          loved_elements: [],
          hated_elements: [],
          trending_styles: [],
          color_preferences: []
        },
        authenticity_markers: analysis.authenticity_markers || {
          credibility_indicators: [],
          fake_signals: [],
          insider_knowledge: []
        },
        community_insights: analysis.community_insights || [],
        recommendations: analysis.recommendations || {
          design_dos: [],
          design_donts: [],
          messaging_approach: []
        },
        processing_time: 0 // Will be set by caller
      };
      
    } catch (error) {
      console.error('Community analysis failed:', error);
      
      // Fallback analysis
      return {
        niche,
        platforms_analyzed: [...new Set(communityData.map(d => d.platform))],
        community_sentiment: {
          overall_sentiment: 'neutral',
          confidence: 0.4,
          key_emotions: ['engagement', 'discussion']
        },
        design_preferences: {
          loved_elements: ['authentic', 'well-crafted'],
          hated_elements: ['generic', 'mass-produced'],
          trending_styles: ['community-specific'],
          color_preferences: ['community-appropriate']
        },
        authenticity_markers: {
          credibility_indicators: ['community knowledge'],
          fake_signals: ['generic approaches'],
          insider_knowledge: ['community-specific terminology']
        },
        community_insights: communityData.slice(0, 3).map(d => ({
          platform: d.platform,
          key_discussions: [d.title],
          influencers: [],
          common_complaints: [],
          aspirations: []
        })),
        recommendations: {
          design_dos: ['research community thoroughly', 'respect community values'],
          design_donts: ['use generic stereotypes', 'ignore community feedback'],
          messaging_approach: ['be authentic', 'show genuine interest']
        },
        processing_time: 0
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
    const { 
      niche, 
      platforms = ['reddit', 'twitter', 'instagram'], 
      analysisDepth = 'standard',
      includeVisualPreferences = true,
      includeAuthenticityMarkers = true 
    }: CommunityAnalysisRequest = await req.json()

    if (!niche) {
      return new Response(
        JSON.stringify({ error: 'Niche parameter is required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      )
    }

    const startTime = Date.now();
    
    console.log(`👥 Starting community analysis for: ${niche} on platforms: ${platforms.join(', ')}`);

    // Get API keys
    const openaiApiKey = Deno.env.get('OPENAI_API_KEY');
    const serpApiKey = Deno.env.get('SERPAPI_KEY');

    if (!openaiApiKey || !serpApiKey) {
      throw new Error('Required API keys not configured');
    }

    const analyzer = new CommunityAnalyzer(openaiApiKey, serpApiKey);

    // Phase 1: Gather community discussions
    const allCommunityData: any[] = [];

    for (const platform of platforms) {
      console.log(`🔍 Searching ${platform} discussions for ${niche}`);
      const platformData = await analyzer.searchCommunityDiscussions(niche, platform);
      allCommunityData.push(...platformData);
    }

    console.log(`📊 Found ${allCommunityData.length} community discussions across ${platforms.length} platforms`);

    // Phase 2: AI analysis
    const analysis = await analyzer.analyzeCommunityContent(niche, allCommunityData);
    analysis.processing_time = Date.now() - startTime;

    // Phase 3: Store insights (optional caching)
    try {
      const supabaseClient = createClient(
        Deno.env.get('SUPABASE_URL') ?? '',
        Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
      )

      await supabaseClient
        .from('agent_insights')
        .insert({
          session_id: `community-analysis-${Date.now()}`,
          agent_type: 'community_analyst',
          insights: analysis,
          confidence_score: analysis.community_sentiment.confidence,
          processing_time: analysis.processing_time,
          cost: 0.02, // Estimated cost
          created_at: new Date().toISOString()
        });

      console.log(`💾 Stored community insights for: ${niche}`);
    } catch (storageError) {
      console.warn('Failed to store insights:', storageError);
    }

    console.log(`✅ Community analysis completed for: ${niche} (${analysis.processing_time}ms)`);

    return new Response(
      JSON.stringify(analysis),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Community analysis failed:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Community analysis failed', 
        details: error.message 
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    )
  }
})