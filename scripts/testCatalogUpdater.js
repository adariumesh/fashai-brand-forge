#!/usr/bin/env node

/**
 * Test Catalog Updater - Debug version with just 10 products
 * Tests database insertion with detailed error logging
 */

import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy',
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  SUPABASE_SERVICE_ROLE_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MDg1Nzk0OCwiZXhwIjoyMDY2NDMzOTQ4fQ.JA2Fm-iFzMLN2_7EjHTe8x9p4UWpLOHBYDiUQoHv4vs',
  TEST_LIMIT: 10 // Only test with 10 products
};

class TestCatalogUpdater {
  constructor() {
    // Use service role key for database operations (bypasses RLS)
    this.supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_SERVICE_ROLE_KEY);
    this.stats = { 
      fetched: 0, 
      processed: 0, 
      inserted: 0,
      errors: 0,
      available: 0,
      unavailable: 0
    };
  }

  async run() {
    console.log('🧪 Starting TEST catalog update (10 products only)...');
    console.log(`📡 Using proxy: ${CONFIG.PROXY_URL}`);
    console.log(`🗄️  Database: ${CONFIG.SUPABASE_URL}`);
    console.log(`🔑 Using SERVICE ROLE key for database operations`);

    try {
      // Step 1: Fetch first 10 blueprints
      console.log('\\n📥 Fetching first 10 blueprints from Printify...');
      const blueprints = await this.fetchTestBlueprints();
      
      if (!blueprints || blueprints.length === 0) {
        console.error('❌ No blueprints fetched - aborting');
        return;
      }

      console.log(`📦 Successfully fetched ${blueprints.length} blueprints for testing`);
      this.stats.fetched = blueprints.length;

      // Step 2: Process each blueprint individually with detailed logging
      console.log('\\n🔄 Processing test blueprints...');
      for (let i = 0; i < blueprints.length; i++) {
        await this.processBlueprint(blueprints[i], i);
      }

      // Step 3: Final report
      this.printTestReport();

    } catch (error) {
      console.error('❌ Test catalog update failed:', error);
      process.exit(1);
    }
  }

  async fetchTestBlueprints() {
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
          params: { limit: CONFIG.TEST_LIMIT.toString() }
        })
      });

      if (!response.ok) {
        throw new Error(`Proxy request failed: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      
      if (!result.success) {
        console.error('API error details:', result);
        throw new Error(`API error: ${result.error}`);
      }

      return result.data || [];
      
    } catch (error) {
      console.error('Failed to fetch test blueprints:', error);
      throw error;
    }
  }

  async processBlueprint(blueprint, index) {
    try {
      console.log(`\\n  [${index + 1}/${CONFIG.TEST_LIMIT}] Processing: ${blueprint.title} (ID: ${blueprint.id})`);
      
      // Get providers for this blueprint
      const providers = await this.fetchPrintProviders(blueprint.id);
      let isAvailable = false;
      let provider = null;
      let variants = [];

      if (providers.length > 0) {
        // Has providers - mark as available
        isAvailable = true;
        provider = providers[0];
        console.log(`    ✅ Found ${providers.length} providers, using: ${provider.title}`);
        
        // Get variants to extract print areas and pricing
        variants = await this.fetchVariants(blueprint.id, provider.id);
        console.log(`    📦 Found ${variants.length} variants`);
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
      console.log(`    🔄 Converted to DB format: ${Object.keys(dbProduct).join(', ')}`);
      
      // Debug: Log the exact data being inserted
      console.log(`    📊 Data preview:`, {
        printify_id: dbProduct.printify_id,
        title: dbProduct.title,
        brand: dbProduct.brand,
        is_available: dbProduct.is_available,
        print_areas: dbProduct.print_areas,
        variants_count: dbProduct.variants?.length || 0
      });
      
      // Insert into database with detailed error handling
      const { data, error } = await this.supabase
        .from('printify_product_cache')
        .upsert(dbProduct, { onConflict: 'printify_id' })
        .select();

      if (error) {
        console.error(`    ❌ Database error for ${blueprint.title}:`);
        console.error(`       Error: ${error.message}`);
        console.error(`       Details:`, error.details);
        console.error(`       Hint:`, error.hint);
        this.stats.errors++;
      } else {
        const status = isAvailable ? 'Available' : 'Coming Soon';
        console.log(`    ✅ Successfully inserted: ${blueprint.title} (${status})`);
        this.stats.inserted++;
        if (isAvailable) {
          this.stats.available++;
        } else {
          this.stats.unavailable++;
        }
      }

      this.stats.processed++;
      
    } catch (error) {
      console.error(`    ❌ Error processing ${blueprint.title}:`, error.message);
      console.error(`       Stack:`, error.stack);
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
    
    // Default to front if no areas found
    if (printAreas.length === 0) {
      printAreas.push('front');
    }

    // Create variants for database
    const dbVariants = [];
    if (variants && variants.length > 0) {
      variants.slice(0, 5).forEach((variant, index) => { // Limit to 5 variants for testing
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
      images: this.extractImages(blueprint),
      variants: dbVariants,
      print_areas: printAreas, // Simple array of strings
      print_providers: isAvailable ? [provider.title] : [], // Simple array of strings
      tags: this.extractTags(blueprint),
      base_price: this.extractBasePrice(variants),
      is_available: isAvailable,
      popularity_score: isAvailable ? 75 : 25,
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

  printTestReport() {
    console.log('\\n🧪 Test catalog update completed!');
    console.log('📊 Test Statistics:');
    console.log(`  • Blueprints fetched: ${this.stats.fetched}`);
    console.log(`  • Products processed: ${this.stats.processed}`);
    console.log(`  • Products inserted: ${this.stats.inserted}`);
    console.log(`  • Available products: ${this.stats.available}`);
    console.log(`  • Unavailable products: ${this.stats.unavailable}`);
    console.log(`  • Errors: ${this.stats.errors}`);
    console.log(`  • Success rate: ${Math.round((this.stats.inserted / this.stats.processed) * 100)}%`);
    
    if (this.stats.inserted > 0) {
      console.log('\\n✅ Test successful! Database insertion is working.');
      console.log('🚀 Ready to run full catalog with all 1,151 products.');
    } else {
      console.log('\\n❌ Test failed! Need to debug database insertion issues.');
    }
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const updater = new TestCatalogUpdater();
  updater.run().catch(error => {
    console.error('Test script failed:', error);
    process.exit(1);
  });
}

export default TestCatalogUpdater;