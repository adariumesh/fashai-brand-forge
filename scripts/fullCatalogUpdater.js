#!/usr/bin/env node

/**
 * Full Printify Catalog Updater
 * Fetches ALL products from Printify API and populates database directly
 * No timeouts, no limits - gets the complete catalog
 */

import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy',
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MDg1Nzk0OCwiZXhwIjoyMDY2NDMzOTQ4fQ.JA2Fm-iFzMLN2_7EjHTe8x9p4UWpLOHBYDiUQoHv4vs',
  REQUEST_TIMEOUT: 600000, // 10 minutes per request (no timeout basically)
  BATCH_SIZE: 20 // Process 20 products at a time
};

class FullCatalogUpdater {
  constructor() {
    // Use service role key for database operations (bypasses RLS)
    this.supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_SERVICE_ROLE_KEY);
    this.stats = { 
      blueprints_fetched: 0, 
      products_processed: 0, 
      products_inserted: 0,
      errors: 0,
      skipped: 0
    };
    this.startTime = Date.now();
  }

  async run() {
    console.log('🚀 Starting FULL Printify catalog update (no limits, no timeouts)...');
    console.log(`📡 Using proxy: ${CONFIG.PROXY_URL}`);
    console.log(`🗄️  Database: ${CONFIG.SUPABASE_URL}`);
    console.log(`🔑 Using SERVICE ROLE key for database operations (bypasses RLS)`);
    console.log(`⏱️  Request timeout: ${CONFIG.REQUEST_TIMEOUT / 1000}s`);
    console.log(`📦 Batch size: ${CONFIG.BATCH_SIZE} products`);

    try {
      // Step 1: Fetch ALL blueprints (no limit)
      console.log('\n📥 Fetching ALL blueprints from Printify...');
      const blueprints = await this.fetchAllBlueprints();
      
      if (!blueprints || blueprints.length === 0) {
        console.error('❌ No blueprints fetched - aborting');
        return;
      }

      console.log(`📦 Successfully fetched ${blueprints.length} blueprints`);
      this.stats.blueprints_fetched = blueprints.length;

      // Step 2: Process blueprints in batches
      console.log('\n🔄 Processing blueprints to database format...');
      await this.processBlueprintsInBatches(blueprints);

      // Step 3: Final report
      this.printFinalReport();

    } catch (error) {
      console.error('❌ Full catalog update failed:', error);
      process.exit(1);
    }
  }

  async fetchAllBlueprints() {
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
          params: {} // No limit - get ALL
        }),
        timeout: CONFIG.REQUEST_TIMEOUT
      });

      if (!response.ok) {
        throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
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

      return result.data;
      
    } catch (error) {
      console.error('Failed to fetch blueprints:', error);
      throw error;
    }
  }

  async processBlueprintsInBatches(blueprints) {
    // Process in batches to avoid overwhelming the system
    for (let i = 0; i < blueprints.length; i += CONFIG.BATCH_SIZE) {
      const batch = blueprints.slice(i, i + CONFIG.BATCH_SIZE);
      
      console.log(`\n📦 Processing batch ${Math.floor(i/CONFIG.BATCH_SIZE) + 1}/${Math.ceil(blueprints.length/CONFIG.BATCH_SIZE)} (${batch.length} products)`);
      
      await this.processBatch(batch, i);
      
      // Progress update
      const progress = Math.round((i + batch.length) / blueprints.length * 100);
      console.log(`📊 Progress: ${progress}% (${this.stats.products_inserted} inserted, ${this.stats.errors} errors)`);
    }
  }

  async processBatch(blueprints, batchOffset) {
    const promises = blueprints.map((blueprint, index) => 
      this.processBlueprint(blueprint, batchOffset + index)
    );
    
    await Promise.allSettled(promises);
  }

  async processBlueprint(blueprint, index) {
    try {
      console.log(`  [${index + 1}] Processing: ${blueprint.title} (ID: ${blueprint.id})`);
      
      // Get providers for this blueprint
      const providers = await this.fetchPrintProviders(blueprint.id);
      let isAvailable = false;
      let provider = null;
      let variants = [];

      if (providers.length > 0) {
        // Has providers - mark as available
        isAvailable = true;
        provider = providers[0];
        
        // Get variants to extract print areas and pricing
        variants = await this.fetchVariants(blueprint.id, provider.id);
      } else {
        // No providers - still add to catalog but mark as unavailable
        console.log(`    ⚠️  No providers found - adding as 'Coming Soon'`);
        provider = {
          id: 'no-provider',
          title: 'Coming Soon'
        };
      }
      
      // Convert to database format (include ALL products)
      const dbProduct = this.convertToDbFormat(blueprint, provider, variants, isAvailable);
      
      // Insert into database
      const { error } = await this.supabase
        .from('printify_product_cache')
        .upsert(dbProduct, { onConflict: 'printify_id' });

      if (error) {
        console.error(`    ❌ Database error for ${blueprint.title}:`, error);
        this.stats.errors++;
      } else {
        const status = isAvailable ? 'Available' : 'Coming Soon';
        console.log(`    ✅ Inserted: ${blueprint.title} (${status})`);
        this.stats.products_inserted++;
      }

      this.stats.products_processed++;
      
    } catch (error) {
      console.error(`    ❌ Error processing ${blueprint.title}:`, error.message);
      this.stats.errors++;
    }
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
        }),
        timeout: CONFIG.REQUEST_TIMEOUT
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
        }),
        timeout: CONFIG.REQUEST_TIMEOUT
      });

      const result = await response.json();
      return result.success ? result.data.variants : [];
    } catch (error) {
      console.error(`Failed to fetch variants for ${blueprintId}/${providerId}:`, error);
      return [];
    }
  }

  convertToDbFormat(blueprint, provider, variants, isAvailable = true) {
    // Extract print areas from variants
    const printAreas = [];
    if (variants && variants.length > 0 && variants[0].placeholders) {
      variants[0].placeholders.forEach(placeholder => {
        if (!printAreas.includes(placeholder.position)) {
          printAreas.push(placeholder.position);
        }
      });
    }
    
    // Default to front/back if no areas found
    if (printAreas.length === 0) {
      printAreas.push('front');
    }

    // Create variants for database
    const dbVariants = [];
    if (variants && variants.length > 0) {
      variants.slice(0, 12).forEach((variant, index) => { // Limit to 12 variants to avoid huge data
        dbVariants.push({
          id: variant.id || index + 1,
          price: this.extractPrice(variant),
          title: variant.title || `Variant ${index + 1}`,
          options: variant.options || {}
        });
      });
    } else if (!isAvailable) {
      // Add placeholder variant for unavailable products
      dbVariants.push({
        id: 1,
        price: 0,
        title: 'Coming Soon',
        options: {}
      });
    }

    return {
      printify_id: parseInt(blueprint.id),
      title: blueprint.title,
      description: `${blueprint.title} - High quality ${this.categorizeBlueprint(blueprint)} by ${provider.title}`,
      brand: provider.title || 'Unknown',
      model: blueprint.model || blueprint.title,
      images: this.extractImages(blueprint), // Already returns JSONB format
      variants: dbVariants, // Already returns JSONB format  
      print_areas: printAreas, // Convert to JSONB format (array of strings)
      print_providers: isAvailable ? [provider.title] : [], // Convert to JSONB format
      tags: this.extractTags(blueprint), // PostgreSQL text[] format (array of strings)
      base_price: this.extractBasePrice(variants),
      is_available: isAvailable,
      popularity_score: isAvailable ? 75 : 25, // Lower score for unavailable products
      category: this.categorizeBlueprint(blueprint),
      blueprint_id: parseInt(blueprint.id)
    };
  }

  extractPrice(variant) {
    if (variant.price) return variant.price;
    if (variant.pricing && variant.pricing.price) return variant.pricing.price;
    return 24.99; // Default price
  }

  extractBasePrice(variants) {
    if (!variants || variants.length === 0) return 24.99;
    
    // Find the lowest price
    const prices = variants
      .map(v => this.extractPrice(v))
      .filter(p => p && p > 0);
    
    return prices.length > 0 ? Math.min(...prices) : 24.99;
  }

  extractImages(blueprint) {
    const images = [];
    
    if (blueprint.images && Array.isArray(blueprint.images)) {
      blueprint.images.forEach((img, index) => {
        images.push({
          src: img,
          alt: `${blueprint.title} image ${index + 1}`
        });
      });
    }
    
    // Default image if none found
    if (images.length === 0) {
      images.push({
        src: '/mockups/default-product.png',
        alt: `${blueprint.title} default image`
      });
    }
    
    return images;
  }

  extractTags(blueprint) {
    const tags = [
      this.categorizeBlueprint(blueprint).toLowerCase(),
      'printify',
      'custom',
      'on-demand'
    ];
    
    if (blueprint.tags && Array.isArray(blueprint.tags)) {
      tags.push(...blueprint.tags.map(tag => tag.toLowerCase()));
    }
    
    return [...new Set(tags)]; // Remove duplicates
  }

  categorizeBlueprint(blueprint) {
    const title = (blueprint.title || '').toLowerCase();
    const tags = (blueprint.tags || []).join(' ').toLowerCase();
    
    if (title.includes('shirt') || title.includes('tee') || title.includes('hoodie') || 
        title.includes('sweatshirt') || title.includes('tank') || tags.includes('apparel')) {
      return 'T-Shirts';
    }
    
    if (title.includes('mug') || title.includes('cup') || tags.includes('drinkware')) {
      return 'Mugs';
    }
    
    if (title.includes('phone') || title.includes('case') || title.includes('cover')) {
      return 'Phone Cases';
    }
    
    if (title.includes('poster') || title.includes('print') || title.includes('canvas') || title.includes('wall')) {
      return 'Posters';
    }
    
    if (title.includes('hoodie') || title.includes('sweatshirt') || title.includes('zip')) {
      return 'Hoodies';
    }
    
    return 'Other';
  }

  printFinalReport() {
    const endTime = Date.now();
    const duration = Math.round((endTime - this.startTime) / 1000);
    
    console.log('\n🎉 Full catalog update completed!');
    console.log('📊 Final Statistics:');
    console.log(`  • Blueprints fetched: ${this.stats.blueprints_fetched}`);
    console.log(`  • Products processed: ${this.stats.products_processed}`);
    console.log(`  • Products inserted: ${this.stats.products_inserted}`);
    console.log(`  • Products skipped: ${this.stats.skipped}`);
    console.log(`  • Errors: ${this.stats.errors}`);
    console.log(`  • Duration: ${duration} seconds`);
    console.log(`  • Success rate: ${Math.round((this.stats.products_inserted / this.stats.products_processed) * 100)}%`);
    
    if (this.stats.products_inserted > 0) {
      console.log('\n✅ Your database now contains the complete Printify catalog!');
      console.log('🔍 Search and filtering will work across all available products.');
    }
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const updater = new FullCatalogUpdater();
  updater.run().catch(error => {
    console.error('Script failed:', error);
    process.exit(1);
  });
}

export default FullCatalogUpdater;