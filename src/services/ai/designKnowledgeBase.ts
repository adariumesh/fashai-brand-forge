/**
 * Design Knowledge Base - Vector Embeddings for Intelligent OCIL
 * Comprehensive design and production knowledge with semantic search
 */

import { OpenAIEmbeddings } from '@langchain/openai';
import { MemoryVectorStore } from 'langchain/vectorstores/memory';
import { Document } from '@langchain/core/documents';
import { KNOWLEDGE_CATEGORIES } from './langchainConfig';
import { logger } from '@/utils/logger';

interface DesignKnowledgeEntry {
  content: string;
  category: string;
  subcategory: string;
  tags: string[];
  confidence: number;
  source: string;
  lastUpdated: Date;
}

export class DesignKnowledgeBase {
  private vectorStore: MemoryVectorStore;
  private embeddings: OpenAIEmbeddings;
  private knowledgeEntries: DesignKnowledgeEntry[];
  
  constructor() {
    this.embeddings = new OpenAIEmbeddings({
      modelName: 'text-embedding-3-large',
      dimensions: 3072, // Maximum dimensions for better semantic understanding
    });
    
    this.knowledgeEntries = this.buildKnowledgeEntries();
  }

  async initialize(): Promise<void> {
    logger.info('Initializing design knowledge base with vector embeddings');
    
    const documents = this.knowledgeEntries.map(entry => new Document({
      pageContent: entry.content,
      metadata: {
        category: entry.category,
        subcategory: entry.subcategory,
        tags: entry.tags,
        confidence: entry.confidence,
        source: entry.source,
        lastUpdated: entry.lastUpdated.toISOString(),
      }
    }));

    this.vectorStore = await MemoryVectorStore.fromDocuments(
      documents,
      this.embeddings
    );

    logger.info(`Knowledge base initialized with ${documents.length} entries`);
  }

  private buildKnowledgeEntries(): DesignKnowledgeEntry[] {
    return [
      // PRINT PRODUCTION KNOWLEDGE
      {
        content: `Screen printing is optimal for designs with 1-4 spot colors, requires minimum 2mm stroke width, works best on cotton and cotton blends. 
        Advantages: Vibrant colors, durable finish, cost-effective for quantities over 50 pieces, excellent opacity on dark garments.
        Limitations: Color count restrictions, setup costs for small runs, difficulty with photorealistic images or gradients.
        Best for: Logos, text-based designs, simple graphics, bold artwork, vintage aesthetics.
        Technical requirements: Vector-based artwork preferred, 300 DPI minimum, Pantone color matching available.`,
        category: KNOWLEDGE_CATEGORIES.PRINT_METHODS,
        subcategory: 'screen_printing',
        tags: ['screen_print', 'spot_colors', 'bulk_printing', 'durability', 'cotton'],
        confidence: 0.95,
        source: 'print_production_manual_2024',
        lastUpdated: new Date(),
      },

      {
        content: `Direct-to-Garment (DTG) printing excels at full-color, photorealistic designs with unlimited color palette. 
        Best on 100% cotton or cotton-heavy blends (minimum 80% cotton). No setup costs, perfect for print-on-demand.
        Advantages: No color limitations, photorealistic quality, soft hand feel, no minimum quantities, quick turnaround.
        Limitations: Limited to light-colored cotton garments, higher per-piece cost, less durable than screen printing.
        Best for: Photographs, complex artwork, gradients, full-color illustrations, small batch runs.
        Technical requirements: RGB color space, 300 DPI resolution, avoid large solid color areas.`,
        category: KNOWLEDGE_CATEGORIES.PRINT_METHODS,
        subcategory: 'dtg_printing',
        tags: ['dtg', 'full_color', 'photorealistic', 'cotton', 'on_demand'],
        confidence: 0.95,
        source: 'dtg_best_practices_2024',
        lastUpdated: new Date(),
      },

      {
        content: `Sublimation printing creates vibrant, permanent designs by infusing dye into polyester fibers. 
        Works only on white or light-colored 100% polyester or poly-blend garments (minimum 65% polyester).
        Advantages: Unlimited colors, no hand feel, extremely durable, won't crack or peel, vivid colors.
        Limitations: Polyester-only compatibility, requires light-colored base, can only lighten fabric color.
        Best for: All-over prints, activewear, performance fabrics, vibrant designs, sportswear.
        Technical requirements: CMYK color space, 300 DPI, design must account for polyester base color.`,
        category: KNOWLEDGE_CATEGORIES.PRINT_METHODS,
        subcategory: 'sublimation',
        tags: ['sublimation', 'polyester', 'activewear', 'all_over_print', 'vibrant'],
        confidence: 0.9,
        source: 'sublimation_guide_2024',
        lastUpdated: new Date(),
      },

      // PLACEMENT SPECIFICATIONS
      {
        content: `Front chest placement (left chest) specifications: Maximum 4" wide x 6" tall, positioned 7-9" from collar center, 
        typically 3-4" from center seam. This prime real estate is perfect for logos, brand marks, and simple graphics.
        Visual impact: High visibility, professional appearance, suitable for corporate branding.
        Design considerations: Keep designs simple and readable, consider fabric stretch, account for body curves.
        Common uses: Company logos, brand identifiers, small decorative elements, monograms.
        Avoid: Complex details that won't reproduce well at small size, text smaller than 8pt, fine line work.`,
        category: KNOWLEDGE_CATEGORIES.PLACEMENT_SPECS,
        subcategory: 'front_chest',
        tags: ['front_chest', 'logo_placement', 'corporate', 'visibility', 'professional'],
        confidence: 0.98,
        source: 'garment_decoration_standards',
        lastUpdated: new Date(),
      },

      {
        content: `Back full placement specifications: Maximum 10" wide x 14" tall, positioned 2" below collar seam.
        This large canvas area is ideal for statement designs, detailed artwork, and maximum visual impact.
        Design considerations: Account for shoulder blade curvature, consider fabric stretch across back, ensure readability.
        Common uses: Band merch, statement graphics, detailed illustrations, brand messaging, artistic designs.
        Print method suitability: Excellent for DTG full-color designs, screen printing up to 4 colors, sublimation all-over prints.
        Typography guidelines: Minimum 12pt text, bold fonts preferred, high contrast essential.`,
        category: KNOWLEDGE_CATEGORIES.PLACEMENT_SPECS,
        subcategory: 'back_full',
        tags: ['back_placement', 'large_format', 'statement_design', 'detailed_artwork'],
        confidence: 0.95,
        source: 'placement_optimization_guide',
        lastUpdated: new Date(),
      },

      // DESIGN STYLE KNOWLEDGE
      {
        content: `Minimalist design philosophy emphasizes simplicity, functionality, and clarity. Core principles include:
        Color palette: Maximum 2-3 colors, often monochromatic or high contrast black/white combinations.
        Typography: Clean, sans-serif fonts, ample white space, limited font families (1-2 max).
        Composition: Generous white space, simple geometric shapes, asymmetrical balance, focus on essential elements.
        Visual hierarchy: Clear information prioritization, subtle emphasis techniques, avoid decorative elements.
        Cultural context: Associated with Scandinavian design, tech industry, luxury brands, modern lifestyle.
        Target audience: Design-conscious consumers, professionals, tech enthusiasts, environmentally conscious buyers.`,
        category: KNOWLEDGE_CATEGORIES.DESIGN_STYLES,
        subcategory: 'minimalist',
        tags: ['minimalist', 'simple', 'clean', 'modern', 'white_space', 'geometric'],
        confidence: 0.92,
        source: 'design_principles_handbook',
        lastUpdated: new Date(),
      },

      {
        content: `Vintage design aesthetic draws from historical periods (1920s-1980s) with nostalgic appeal. Characteristics include:
        Color palettes: Muted, desaturated colors, earth tones, faded appearance, sepia effects.
        Typography: Retro fonts, hand-lettered styles, decorative serifs, distressed textures.
        Visual elements: Aged textures, weathered effects, classic proportions, historical references.
        Common motifs: Band posters, automotive themes, travel imagery, retro logos, classic advertisements.
        Production techniques: Distressed printing, vintage color separations, intentional imperfections.
        Target audience: Music enthusiasts, collectors, nostalgia-driven consumers, alternative culture.`,
        category: KNOWLEDGE_CATEGORIES.DESIGN_STYLES,
        subcategory: 'vintage',
        tags: ['vintage', 'retro', 'aged', 'nostalgic', 'distressed', 'historical'],
        confidence: 0.88,
        source: 'vintage_design_trends_2024',
        lastUpdated: new Date(),
      },

      {
        content: `Streetwear design culture emphasizes authenticity, exclusivity, and cultural relevance. Key elements:
        Visual style: Bold graphics, oversized proportions, layered compositions, high contrast.
        Typography: Impact fonts, stencil styles, graffiti influences, mixed case, deconstructed layouts.
        Cultural references: Hip-hop, skateboarding, urban art, social commentary, brand collaborations.
        Color approach: High contrast combinations, neon accents, monochromatic schemes, bold primaries.
        Design philosophy: Anti-establishment, DIY aesthetic, limited edition mentality, artist collaborations.
        Target audience: Youth culture, urban demographics, fashion-forward consumers, collectors.`,
        category: KNOWLEDGE_CATEGORIES.DESIGN_STYLES,
        subcategory: 'streetwear',
        tags: ['streetwear', 'urban', 'bold', 'cultural', 'exclusive', 'youth'],
        confidence: 0.9,
        source: 'streetwear_culture_analysis',
        lastUpdated: new Date(),
      },

      // COLOR THEORY AND MANAGEMENT
      {
        content: `Screen printing color theory and separation principles for optimal results:
        Spot color printing: Each color requires separate screen, maximum 4-6 colors economically viable.
        Color mixing: Avoid complex gradients, use halftones sparingly, consider ink opacity and bleed.
        Pantone matching: Specify PMS colors for brand consistency, understand ink limitations on fabric.
        Registration: Account for slight misalignment, avoid thin outlines between colors, use trapping techniques.
        Substrate interaction: Light shirts show true colors, dark shirts require underbase or lighter inks.
        Durability factors: Water-based inks offer soft hand, plastisol provides vibrant opacity and durability.`,
        category: KNOWLEDGE_CATEGORIES.COLOR_THEORY,
        subcategory: 'screen_printing_colors',
        tags: ['color_separation', 'pantone', 'spot_colors', 'registration', 'ink_types'],
        confidence: 0.94,
        source: 'screen_printing_color_guide',
        lastUpdated: new Date(),
      },

      // TARGET AUDIENCE INSIGHTS
      {
        content: `Corporate apparel design considerations for professional environments:
        Brand alignment: Subtle branding, professional color schemes, quality materials, conservative designs.
        Color psychology: Navy conveys trust, gray suggests sophistication, white implies cleanliness.
        Typography: Clean sans-serif fonts, readable sizes, proper hierarchy, avoid decorative elements.
        Placement strategy: Left chest for logos, back optional for company messaging, avoid trendy placements.
        Quality expectations: Premium materials, durable printing methods, professional finishing.
        Compliance considerations: Company guidelines, industry regulations, dress code requirements.
        Target demographics: All age groups, diverse backgrounds, various job functions, brand ambassadors.`,
        category: KNOWLEDGE_CATEGORIES.TARGET_AUDIENCES,
        subcategory: 'corporate',
        tags: ['corporate', 'professional', 'branding', 'conservative', 'quality', 'compliance'],
        confidence: 0.93,
        source: 'corporate_apparel_guidelines',
        lastUpdated: new Date(),
      },

      {
        content: `Music merchandise design principles for band and artist apparel:
        Authenticity: Reflect artist's aesthetic, maintain brand consistency, avoid generic templates.
        Fan connection: Include tour dates, album artwork, lyrics, exclusive designs for loyalty.
        Typography: Bold, readable fonts, hierarchical information, consider viewing distance at venues.
        Color schemes: High contrast for visibility, consider venue lighting, match album/brand colors.
        Cultural relevance: Understand music genre conventions, respect fan culture, avoid cultural appropriation.
        Collector value: Limited editions, tour-specific designs, high-quality materials for longevity.
        Size considerations: Readable from distance, consider fan demographics and sizing preferences.`,
        category: KNOWLEDGE_CATEGORIES.TARGET_AUDIENCES,
        subcategory: 'music_merchandise',
        tags: ['music_merch', 'band_apparel', 'fan_culture', 'concert', 'collector', 'authenticity'],
        confidence: 0.91,
        source: 'music_merchandise_trends',
        lastUpdated: new Date(),
      },

      // TECHNICAL PRODUCTION REQUIREMENTS
      {
        content: `Resolution and file format requirements for professional print production:
        Vector formats: AI, EPS, PDF preferred for logos and text-based designs, infinitely scalable.
        Raster formats: PNG, TIFF, PSD for photographic content, minimum 300 DPI at print size.
        Color modes: CMYK for DTG and digital printing, RGB for screen display, Pantone for spot colors.
        File preparation: Embed fonts, outline text, include bleed areas, provide color callouts.
        Quality control: Preflight files, check color profiles, verify dimensions, test print samples.
        Archive standards: Maintain original source files, document color specifications, version control.`,
        category: KNOWLEDGE_CATEGORIES.TECHNICAL_SPECS,
        subcategory: 'file_requirements',
        tags: ['resolution', 'file_formats', 'vector', 'raster', 'color_modes', 'quality_control'],
        confidence: 0.96,
        source: 'print_production_technical_standards',
        lastUpdated: new Date(),
      },

      // CULTURAL CONTEXT AND SENSITIVITY
      {
        content: `Cultural awareness in global apparel design to avoid appropriation and ensure respect:
        Research requirements: Understand cultural significance, historical context, sacred vs. secular elements.
        Appropriation indicators: Religious symbols, tribal patterns, ceremonial designs, language elements.
        Respectful inspiration: Collaborate with cultural representatives, give attribution, share benefits.
        Global considerations: Color meanings vary by culture, symbols have different interpretations.
        Legal implications: Trademark protections, cultural heritage laws, international regulations.
        Best practices: Consult cultural experts, test with diverse focus groups, document research sources.`,
        category: KNOWLEDGE_CATEGORIES.CULTURAL_CONTEXT,
        subcategory: 'cultural_sensitivity',
        tags: ['cultural_awareness', 'appropriation', 'respect', 'global_design', 'sensitivity'],
        confidence: 0.89,
        source: 'cultural_design_ethics_guide',
        lastUpdated: new Date(),
      },

      // TREND ANALYSIS AND FORECASTING
      {
        content: `2024-2025 apparel design trends and consumer preferences:
        Sustainability focus: Eco-friendly materials, minimal packaging, longevity-focused designs.
        Digital integration: QR codes, AR elements, NFC technology, smart fabric integration.
        Personalization: Custom elements, modular designs, user-generated content incorporation.
        Nostalgia cycles: Y2K revival, 90s minimalism, vintage sportswear, retro gaming references.
        Color trends: Digital lime, cyber yellow, hyperblue, earth tone palettes, monochromatic schemes.
        Typography: Variable fonts, kinetic type, handcrafted elements, mix of digital and analog.
        Cultural influences: Global music scenes, social media aesthetics, gaming culture, climate consciousness.`,
        category: KNOWLEDGE_CATEGORIES.TREND_ANALYSIS,
        subcategory: 'current_trends_2024',
        tags:['trends_2024', 'sustainability', 'digital', 'personalization', 'nostalgia', 'colors'],
        confidence: 0.85,
        source: 'fashion_trend_forecast_2024',
        lastUpdated: new Date(),
      },
    ];
  }

  async semanticSearch(
    query: string, 
    options: {
      maxResults?: number;
      minSimilarity?: number;
      categories?: string[];
      tags?: string[];
    } = {}
  ): Promise<{
    content: string;
    similarity: number;
    metadata: any;
  }[]> {
    const {
      maxResults = 5,
      minSimilarity = 0.7,
      categories = [],
      tags = [],
    } = options;

    logger.info('Performing semantic search on design knowledge base', {
      query: query.substring(0, 100),
      maxResults,
      minSimilarity,
      categories,
      tags,
    });

    const results = await this.vectorStore.similaritySearchWithScore(query, maxResults * 2);
    
    return results
      .filter(([doc, score]) => {
        // Filter by similarity threshold
        if (score < minSimilarity) return false;
        
        // Filter by categories if specified
        if (categories.length > 0 && !categories.includes(doc.metadata.category)) {
          return false;
        }
        
        // Filter by tags if specified
        if (tags.length > 0) {
          const docTags = doc.metadata.tags || [];
          const hasMatchingTag = tags.some(tag => docTags.includes(tag));
          if (!hasMatchingTag) return false;
        }
        
        return true;
      })
      .slice(0, maxResults)
      .map(([doc, score]) => ({
        content: doc.pageContent,
        similarity: score,
        metadata: doc.metadata,
      }));
  }

  async getKnowledgeByCategory(category: string, limit: number = 10): Promise<DesignKnowledgeEntry[]> {
    return this.knowledgeEntries
      .filter(entry => entry.category === category)
      .slice(0, limit);
  }

  async addKnowledge(entry: Omit<DesignKnowledgeEntry, 'lastUpdated'>): Promise<void> {
    const newEntry = {
      ...entry,
      lastUpdated: new Date(),
    };
    
    this.knowledgeEntries.push(newEntry);
    
    // Add to vector store
    const document = new Document({
      pageContent: newEntry.content,
      metadata: {
        category: newEntry.category,
        subcategory: newEntry.subcategory,
        tags: newEntry.tags,
        confidence: newEntry.confidence,
        source: newEntry.source,
        lastUpdated: newEntry.lastUpdated.toISOString(),
      }
    });
    
    await this.vectorStore.addDocuments([document]);
    
    logger.info('Added new knowledge entry', {
      category: newEntry.category,
      subcategory: newEntry.subcategory,
    });
  }

  async updateKnowledgeRelevance(query: string, feedback: 'helpful' | 'not_helpful', entryId: string): Promise<void> {
    // Implementation for learning feedback loop
    logger.info('Received knowledge relevance feedback', {
      query: query.substring(0, 50),
      feedback,
      entryId,
    });
    
    // This would update confidence scores and relevance metrics
    // Could integrate with a learning system to improve future results
  }

  getStats(): {
    totalEntries: number;
    categoryCounts: Record<string, number>;
    averageConfidence: number;
  } {
    const categoryCounts = this.knowledgeEntries.reduce((counts, entry) => {
      counts[entry.category] = (counts[entry.category] || 0) + 1;
      return counts;
    }, {} as Record<string, number>);

    const averageConfidence = this.knowledgeEntries
      .reduce((sum, entry) => sum + entry.confidence, 0) / this.knowledgeEntries.length;

    return {
      totalEntries: this.knowledgeEntries.length,
      categoryCounts,
      averageConfidence: Math.round(averageConfidence * 100) / 100,
    };
  }
}

// Export singleton instance
export const designKnowledgeBase = new DesignKnowledgeBase();
export default designKnowledgeBase;