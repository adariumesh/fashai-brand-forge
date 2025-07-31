#!/usr/bin/env node

/**
 * Simple Printify Cache Updater
 * Fetches real blueprint data from Printify API via proxy and updates the cache
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const CONFIG = {
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  CACHE_FILE: path.join(__dirname, '../src/data/printifyTemplateCache.json'),
  MAX_BLUEPRINTS: null, // Get ALL available products (no limit)
  REQUEST_TIMEOUT: 300000, // 5 minutes per request
  BATCH_SIZE: 10 // Process 10 products at a time to avoid memory issues
};

class PrintifyCacheUpdater {
  constructor() {
    this.stats = { fetched: 0, processed: 0, errors: 0 };
  }

  async run() {
    console.log('🚀 Starting Printify cache update...');
    console.log(`📡 Using proxy: ${CONFIG.PROXY_URL}`);
    console.log(`💾 Cache file: ${CONFIG.CACHE_FILE}`);

    try {
      // Fetch all blueprints
      const blueprints = await this.fetchBlueprints();
      console.log(`📦 Fetched ${blueprints.length} blueprints`);

      // Process blueprints into cache format
      const cache = await this.processBlueprintsToCache(blueprints);
      
      // Save cache
      await this.saveCache(cache);
      
      console.log('✅ Cache update completed successfully!');
      console.log(`📊 Stats: ${this.stats.processed} processed, ${this.stats.errors} errors`);
      
    } catch (error) {
      console.error('❌ Cache update failed:', error);
      process.exit(1);
    }
  }

  async fetchBlueprints() {
    console.log('📥 Fetching blueprints from Printify...');
    
    try {
      const response = await fetch(CONFIG.PROXY_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          endpoint: '/catalog/blueprints.json',
          method: 'GET',
          params: CONFIG.MAX_BLUEPRINTS ? { limit: CONFIG.MAX_BLUEPRINTS.toString() } : {}
        })
      });

      if (!response.ok) {
        throw new Error(`Proxy request failed: ${response.status}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        console.error('API error details:', result);
        throw new Error(`API error: ${result.error}`);
      }

      if (!result.data || !Array.isArray(result.data)) {
        console.error('Unexpected response structure:', result);
        throw new Error('Invalid response format from API');
      }

      this.stats.fetched = result.data.length;
      return result.data; // Array of blueprints
      
    } catch (error) {
      console.error('Failed to fetch blueprints:', error);
      throw error;
    }
  }

  async processBlueprintsToCache(blueprints) {
    console.log('🔄 Processing blueprints...');
    
    const cache = {
      lastUpdated: new Date().toISOString(),
      version: '2.0.0',
      blueprints: {}
    };

    for (const blueprint of blueprints) {
      try {
        console.log(`  Processing: ${blueprint.title}`);
        
        // Get print providers for this blueprint
        const providers = await this.fetchPrintProviders(blueprint.id);
        if (providers.length === 0) {
          console.log(`    ⏭️  No providers found`);
          continue;
        }

        // Use first provider
        const provider = providers[0];
        
        // Get variants to extract print areas
        const variants = await this.fetchVariants(blueprint.id, provider.id);
        if (!variants || variants.length === 0) {
          console.log(`    ⏭️  No variants found`);
          continue;
        }

        // Process into cache format
        const printAreas = this.extractPrintAreas(variants[0]);
        
        cache.blueprints[blueprint.id] = {
          id: blueprint.id,
          title: blueprint.title,
          category: this.categorizeBlueprint(blueprint),
          templates: {
            [provider.id]: {
              id: `${blueprint.id}-${provider.id}`,
              blueprintId: blueprint.id,
              printProviderId: provider.id,
              title: blueprint.title,
              category: this.categorizeBlueprint(blueprint),
              templatePath: null,
              mockupPath: this.findMockupImage(blueprint),
              printAreas: printAreas,
              provider: {
                id: provider.id,
                title: provider.title
              },
              lastUpdated: new Date().toISOString()
            }
          }
        };

        this.stats.processed++;
        console.log(`    ✅ Processed with ${printAreas.length} print areas`);
        
      } catch (error) {
        console.error(`    ❌ Error processing ${blueprint.id}:`, error.message);
        this.stats.errors++;
      }
    }

    return cache;
  }

  async fetchPrintProviders(blueprintId) {
    try {
      const response = await fetch(CONFIG.PROXY_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          endpoint: `/catalog/blueprints/${blueprintId}/print_providers.json`,
          method: 'GET'
        })
      });

      const result = await response.json();
      return result.success ? result.data : [];
    } catch (error) {
      console.error(`Failed to fetch providers for ${blueprintId}:`, error);
      return [];
    }
  }

  async fetchVariants(blueprintId, providerId) {
    try {
      const response = await fetch(CONFIG.PROXY_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
          'apikey': CONFIG.SUPABASE_ANON_KEY
        },
        body: JSON.stringify({
          endpoint: `/catalog/blueprints/${blueprintId}/print_providers/${providerId}/variants.json`,
          method: 'GET'
        })
      });

      const result = await response.json();
      return result.success ? result.data.variants : [];
    } catch (error) {
      console.error(`Failed to fetch variants for ${blueprintId}/${providerId}:`, error);
      return [];
    }
  }

  extractPrintAreas(variant) {
    if (!variant.placeholders) return [];

    return variant.placeholders.map((placeholder, index) => ({
      id: `${variant.id}-${placeholder.position}-${index}`,
      name: placeholder.position,
      x: placeholder.x || 0,
      y: placeholder.y || 0,
      width: placeholder.width || 200,
      height: placeholder.height || 240,
      dpi: 300,
      safeZone: {
        x: (placeholder.x || 0) + 10,
        y: (placeholder.y || 0) + 10,
        width: (placeholder.width || 200) - 20,
        height: (placeholder.height || 240) - 20
      }
    }));
  }

  categorizeBlueprint(blueprint) {
    const tags = (blueprint.tags || []).join(' ').toLowerCase();
    const title = blueprint.title.toLowerCase();
    
    if (tags.includes('shirt') || tags.includes('hoodie') || tags.includes('tank') || 
        title.includes('tee') || title.includes('sweatshirt')) {
      return 'apparel';
    }
    
    if (tags.includes('mug') || tags.includes('phone') || tags.includes('bag') ||
        title.includes('case') || title.includes('bottle')) {
      return 'accessories';
    }
    
    if (tags.includes('poster') || tags.includes('canvas') || tags.includes('pillow') ||
        title.includes('print') || title.includes('wall')) {
      return 'home';
    }
    
    return 'other';
  }

  findMockupImage(blueprint) {
    if (!blueprint.images || blueprint.images.length === 0) {
      return '/mockups/default-product.png';
    }

    // Use the first image URL directly from Printify
    return blueprint.images[0];
  }

  async saveCache(cache) {
    try {
      // Ensure directory exists
      const dir = path.dirname(CONFIG.CACHE_FILE);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      // Write cache file
      fs.writeFileSync(CONFIG.CACHE_FILE, JSON.stringify(cache, null, 2));
      console.log('💾 Cache saved successfully');
    } catch (error) {
      console.error('❌ Failed to save cache:', error);
      throw error;
    }
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const updater = new PrintifyCacheUpdater();
  updater.run().catch(error => {
    console.error('Script failed:', error);
    process.exit(1);
  });
}

export default PrintifyCacheUpdater;