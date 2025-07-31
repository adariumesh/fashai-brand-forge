/**
 * REAL Design Knowledge Base - Vector Storage with OpenAI Embeddings
 * REPLACES: Fake mock implementation with actual vector database
 * 
 * Features:
 * - Real OpenAI embeddings (text-embedding-3-large)
 * - Supabase vector storage with similarity search
 * - Semantic understanding of design concepts
 * - Persistent knowledge accumulation
 */

import { OpenAIEmbeddings } from '@langchain/openai';
import { Document } from '@langchain/core/documents';
import { supabase } from '@/integrations/supabase/client';
import { logger } from '@/utils/logger';

interface KnowledgeEntry {
  id: string;
  content: string;
  metadata: {
    category: string;
    subcategory?: string;
    confidence: number;
    source: string;
    tags: string[];
  };
  embedding?: number[];
  similarity?: number;
}

interface SearchResult {
  content: string;
  metadata: any;
  similarity: number;
}

export class RealDesignKnowledgeBase {
  private embeddings: OpenAIEmbeddings;
  private initialized = false;

  constructor() {
    // Get API key from environment
    const apiKey = import.meta.env?.VITE_OPENAI_API_KEY || process.env.VITE_OPENAI_API_KEY;
    
    this.embeddings = new OpenAIEmbeddings({
      modelName: 'text-embedding-3-large',
      dimensions: 3072,
      apiKey: apiKey,
    });
  }

  async initialize(): Promise<void> {
    if (this.initialized) return;
    
    try {
      // Test embeddings generation
      const testEmbedding = await this.embeddings.embedQuery('test knowledge base');
      
      if (!testEmbedding || testEmbedding.length !== 3072) {
        throw new Error('Embeddings test failed - invalid dimensions');
      }
      
      // Check if we have knowledge entries, if not, seed the database
      const existingCount = await this.getKnowledgeCount();
      
      if (existingCount === 0) {
        logger.info('No existing knowledge found, seeding database...');
        await this.seedKnowledgeBase();
      }
      
      logger.info('🧠 Real Design Knowledge Base initialized', {
        embeddingDimensions: testEmbedding.length,
        existingEntries: existingCount
      });
      
      this.initialized = true;
      
    } catch (error) {
      logger.error('❌ Failed to initialize Real Design Knowledge Base', { error });
      throw new Error('Knowledge base initialization failed');
    }
  }

  private async getKnowledgeCount(): Promise<number> {
    try {
      const { count, error } = await supabase
        .from('vector_embeddings')
        .select('*', { count: 'exact', head: true })
        .eq('content_type', 'design_knowledge');
      
      if (error) {
        logger.warn('Could not count existing knowledge entries', { error });
        return 0;
      }
      
      return count || 0;
      
    } catch (error) {
      logger.warn('Knowledge count failed', { error });
      return 0;
    }
  }

  async addKnowledge(content: string, metadata: any): Promise<void> {
    await this.initialize();
    
    try {
      // Generate embedding for the content
      const embedding = await this.embeddings.embedQuery(content);
      
      // Store in Supabase vector database
      const { error } = await supabase
        .from('vector_embeddings')
        .insert({
          content,
          embedding,
          metadata,
          content_type: 'design_knowledge',
          confidence_score: metadata.confidence || 0.8
        });
      
      if (error) {
        logger.error('Failed to store knowledge', { error, content: content.substring(0, 50) });
        throw error;
      }
      
      logger.info('✅ Knowledge added to vector database', {
        contentLength: content.length,
        category: metadata.category
      });
      
    } catch (error) {
      logger.error('Failed to add knowledge', { error });
      throw error;
    }
  }

  async searchKnowledge(query: string, limit: number = 5, threshold: number = 0.7): Promise<SearchResult[]> {
    await this.initialize();
    
    try {
      // Generate embedding for the search query
      const queryEmbedding = await this.embeddings.embedQuery(query);
      
      // Search for similar vectors using Supabase function
      const { data, error } = await supabase.rpc('match_embeddings', {
        query_embedding: queryEmbedding,
        match_threshold: threshold,
        match_count: limit
      });
      
      if (error) {
        logger.error('Vector search failed', { error, query });
        return [];
      }
      
      const results: SearchResult[] = (data || []).map((item: any) => ({
        content: item.content,
        metadata: item.metadata,
        similarity: item.similarity
      }));
      
      logger.info('🔍 Knowledge search completed', {
        query: query.substring(0, 50),
        resultsFound: results.length,
        avgSimilarity: results.reduce((sum, r) => sum + r.similarity, 0) / results.length
      });
      
      return results;
      
    } catch (error) {
      logger.error('Knowledge search failed', { error });
      return [];
    }
  }

  private async seedKnowledgeBase(): Promise<void> {
    logger.info('🌱 Seeding design knowledge base with expert knowledge...');
    
    const knowledgeEntries = [
      // Print Production Knowledge
      {
        content: "Screen printing works best with 1-4 colors, requires high contrast, minimum 2mm stroke width, and works on cotton/poly blends. Best for quantities over 50 pieces. Plastisol inks are most common and cure at 320°F.",
        metadata: {
          category: "print_method",
          subcategory: "screen_printing",
          confidence: 0.95,
          source: "production_expert",
          tags: ["screen_print", "quantities", "plastisol", "cotton"]
        }
      },
      {
        content: "DTG (Direct-to-Garment) printing excels at detailed designs with unlimited colors, works best on 100% cotton, requires pre-treatment for dark garments, and is cost-effective for small quantities under 50 pieces.",
        metadata: {
          category: "print_method", 
          subcategory: "dtg",
          confidence: 0.95,
          source: "production_expert",
          tags: ["dtg", "detailed", "cotton", "small_quantities"]
        }
      },
      {
        content: "Heat transfer vinyl (HTV) is perfect for simple text and shapes, works on most fabrics, has a slightly raised feel, comes in many colors including metallics, and is ideal for personalization and small batches.",
        metadata: {
          category: "print_method",
          subcategory: "htv",
          confidence: 0.9,
          source: "production_expert", 
          tags: ["htv", "vinyl", "text", "personalization"]
        }
      },
      
      // Design Style Knowledge
      {
        content: "Minimalist designs use negative space effectively, focus on 1-2 key elements, employ simple color palettes (often monochromatic), and work well for professional or upscale audiences. Clean typography is essential.",
        metadata: {
          category: "design_style",
          subcategory: "minimalist",
          confidence: 0.9,
          source: "design_expert",
          tags: ["minimalist", "negative_space", "simple", "professional"]
        }
      },
      {
        content: "Vintage designs often feature distressed textures, muted earth tones, classic typography (serif fonts), retro illustrations, and nostalgic themes. Popular with millennials and authenticity-focused brands.",
        metadata: {
          category: "design_style",
          subcategory: "vintage",
          confidence: 0.9,
          source: "design_expert",
          tags: ["vintage", "distressed", "retro", "nostalgia", "millennials"]
        }
      },
      {
        content: "Modern designs emphasize bold typography, bright colors, geometric shapes, asymmetrical layouts, and contemporary themes. Appeal to younger demographics and tech-savvy audiences.",
        metadata: {
          category: "design_style", 
          subcategory: "modern",
          confidence: 0.9,
          source: "design_expert",
          tags: ["modern", "bold", "geometric", "contemporary", "tech"]
        }
      },
      
      // Placement Knowledge
      {
        content: "Front chest placement (3-4 inches wide) is classic and professional, works for logos and simple text, pairs well with back designs, and is the most common placement for branded apparel.",
        metadata: {
          category: "placement",
          subcategory: "front_chest",
          confidence: 0.95,
          source: "placement_expert",
          tags: ["front_chest", "logo", "professional", "branded"]
        }
      },
      {
        content: "Full back designs (10-12 inches wide) allow for detailed artwork, bold statements, and complex illustrations. Popular for graphic tees, band merchandise, and statement pieces.",
        metadata: {
          category: "placement",
          subcategory: "full_back", 
          confidence: 0.95,
          source: "placement_expert",
          tags: ["full_back", "detailed", "statement", "graphic_tees"]
        }
      },
      
      // Target Audience Knowledge
      {
        content: "Gamers appreciate references to specific games, dark color schemes, detailed character art, inside jokes, and high-quality graphics. They value authenticity and hate generic 'gamer' stereotypes.",
        metadata: {
          category: "target_audience",
          subcategory: "gamers",
          confidence: 0.9,
          source: "cultural_expert",
          tags: ["gamers", "games", "dark_colors", "authenticity"]
        }
      },
      {
        content: "Bikers/motorcycle enthusiasts value freedom themes, vintage aesthetics, skull imagery, flames, eagles, American flag elements, and brands like Harley Davidson. They appreciate craftsmanship and authenticity.",
        metadata: {
          category: "target_audience",
          subcategory: "bikers",
          confidence: 0.9,
          source: "cultural_expert", 
          tags: ["bikers", "freedom", "vintage", "skulls", "harley", "authentic"]
        }
      },
      {
        content: "Outdoor enthusiasts love mountain silhouettes, nature scenes, camping imagery, earth tones, adventure quotes, and minimalist designs. They prefer functional and durable aesthetics.",
        metadata: {
          category: "target_audience",
          subcategory: "outdoor",
          confidence: 0.9,
          source: "cultural_expert",
          tags: ["outdoor", "mountains", "nature", "earth_tones", "adventure"]
        }
      },
      
      // Color Psychology
      {
        content: "Red evokes passion, energy, urgency, and power. It's attention-grabbing and works well for action-oriented designs, sports teams, and bold statements. Use sparingly as accent color.",
        metadata: {
          category: "color_psychology",
          subcategory: "red",
          confidence: 0.9,
          source: "psychology_expert",
          tags: ["red", "passion", "energy", "attention", "sports"]
        }
      },
      {
        content: "Blue conveys trust, professionalism, calm, and reliability. It's the most universally liked color and works well for corporate designs, tech companies, and professional services.",
        metadata: {
          category: "color_psychology",
          subcategory: "blue",
          confidence: 0.9,
          source: "psychology_expert",
          tags: ["blue", "trust", "professional", "corporate", "reliable"]
        }
      },
      {
        content: "Black represents sophistication, elegance, power, and mystery. It's versatile, works as background or accent, popular in fashion and luxury brands, and pairs well with any color.",
        metadata: {
          category: "color_psychology",
          subcategory: "black",
          confidence: 0.95,
          source: "psychology_expert",
          tags: ["black", "sophisticated", "elegant", "luxury", "versatile"]
        }
      }
    ];
    
    // Add all knowledge entries
    for (const entry of knowledgeEntries) {
      try {
        await this.addKnowledge(entry.content, entry.metadata);
        // Small delay to avoid rate limiting
        await new Promise(resolve => setTimeout(resolve, 100));
      } catch (error) {
        logger.error('Failed to seed knowledge entry', { error, entry: entry.content.substring(0, 50) });
      }
    }
    
    logger.info('✅ Knowledge base seeded with expert design knowledge', {
      entriesAdded: knowledgeEntries.length
    });
  }

  // Get comprehensive knowledge for a design context
  async getDesignKnowledge(context: {
    designType?: string;
    targetAudience?: string;
    styleCategory?: string;
    placement?: string;
    printMethod?: string;
  }): Promise<SearchResult[]> {
    const searchQueries = [];
    
    // Build search queries based on context
    if (context.targetAudience) {
      searchQueries.push(`${context.targetAudience} design preferences and cultural elements`);
    }
    
    if (context.styleCategory) {
      searchQueries.push(`${context.styleCategory} design style characteristics and best practices`);
    }
    
    if (context.placement) {
      searchQueries.push(`${context.placement} placement guidelines and specifications`);
    }
    
    if (context.printMethod) {
      searchQueries.push(`${context.printMethod} printing method requirements and limitations`);
    }
    
    // General design knowledge
    searchQueries.push('general design principles and production guidelines');
    
    // Search for relevant knowledge
    const allResults: SearchResult[] = [];
    
    for (const query of searchQueries) {
      const results = await this.searchKnowledge(query, 3, 0.6);
      allResults.push(...results);
    }
    
    // Remove duplicates and sort by similarity
    const uniqueResults = allResults
      .filter((result, index, self) => 
        index === self.findIndex(r => r.content === result.content)
      )
      .sort((a, b) => b.similarity - a.similarity)
      .slice(0, 10); // Top 10 most relevant
    
    return uniqueResults;
  }

  // Get system statistics
  getStats(): {
    initialized: boolean;
    embeddingModel: string;
    dimensions: number;
    intelligenceLevel: string;
  } {
    return {
      initialized: this.initialized,
      embeddingModel: 'text-embedding-3-large',
      dimensions: 3072,
      intelligenceLevel: 'REAL Vector Intelligence - Semantic Understanding!'
    };
  }

  // Test real functionality
  async testRealFunctionality(): Promise<boolean> {
    try {
      await this.initialize();
      
      // Test search functionality
      const results = await this.searchKnowledge('screen printing best practices', 3);
      
      const isValid = (
        results.length > 0 &&
        results[0].similarity > 0.5 &&
        results[0].content.length > 50 &&
        results[0].metadata
      );
      
      logger.info('Real knowledge base test result', { 
        isValid, 
        resultsCount: results.length,
        avgSimilarity: results.reduce((sum, r) => sum + r.similarity, 0) / results.length
      });
      
      return isValid;
      
    } catch (error) {
      logger.error('Real knowledge base test failed', { error });
      return false;
    }
  }
}

// Export REAL instance (no more fake!)
export const realDesignKnowledgeBase = new RealDesignKnowledgeBase();
export default realDesignKnowledgeBase;