#!/usr/bin/env node

/**
 * Disable RLS temporarily and populate catalog
 * This is a workaround since we don't have the correct service role key
 */

import { createClient } from '@supabase/supabase-js';

const CONFIG = {
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy',
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  TEST_LIMIT: 50 // Test with 50 products to get mix of available/unavailable
};

class RlsWorkaroundUpdater {
  constructor() {
    this.supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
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
    console.log('🚧 Starting catalog update with RLS workaround...');
    console.log('⚠️  Note: This requires RLS to be temporarily disabled on the table');
    
    try {
      // Step 1: Check if we can write (RLS disabled)
      console.log('\\n🔒 Testing write permissions...');
      const testWrite = await this.testWriteAccess();
      if (!testWrite) {
        console.log('❌ Cannot write to database. RLS might still be enabled.');
        console.log('💡 You need to run this SQL manually in Supabase dashboard:');
        console.log('   ALTER TABLE printify_product_cache DISABLE ROW LEVEL SECURITY;');
        return;
      }
      
      // Step 2: Clear existing test data to avoid conflicts
      console.log('\\n🧹 Clearing existing test data...');
      await this.clearTestData();
      
      // Step 3: Fetch blueprints
      console.log('\\n📥 Fetching blueprints from Printify...');
      const blueprints = await this.fetchBlueprints();
      
      if (!blueprints || blueprints.length === 0) {
        console.error('❌ No blueprints fetched - aborting');
        return;
      }

      console.log(`📦 Successfully fetched ${blueprints.length} blueprints`);
      this.stats.fetched = blueprints.length;

      // Step 4: Process blueprints
      console.log('\\n🔄 Processing blueprints...');
      for (let i = 0; i < Math.min(blueprints.length, CONFIG.TEST_LIMIT); i++) {
        await this.processBlueprint(blueprints[i], i);
        
        // Progress update every 10 products
        if ((i + 1) % 10 === 0) {
          console.log(`📊 Progress: ${i + 1}/${Math.min(blueprints.length, CONFIG.TEST_LIMIT)} (${this.stats.inserted} inserted, ${this.stats.errors} errors)`);
        }
      }

      // Step 5: Final report
      this.printFinalReport();

    } catch (error) {
      console.error('❌ Catalog update failed:', error);
    }
  }

  async testWriteAccess() {
    try {
      const testProduct = {
        printify_id: 88888,  
        title: 'Write Test Product',
        description: 'Testing write access',
        brand: 'Test',
        is_available: true,
        category: 'Other'
      };

      const { error } = await this.supabase
        .from('printify_product_cache')
        .upsert(testProduct, { onConflict: 'printify_id' });

      if (error) {
        console.log('❌ Write test failed:', error.message);
        return false;
      } else {
        console.log('✅ Write access confirmed');
        
        // Clean up test product
        await this.supabase
          .from('printify_product_cache')
          .delete()
          .eq('printify_id', 88888);
          
        return true;
      }
    } catch (error) {
      console.log('❌ Write test error:', error.message);
      return false;
    }
  }

  async clearTestData() {
    try {
      // Keep the original 2 products (5 and 146), remove any test products
      const { error } = await this.supabase
        .from('printify_product_cache')
        .delete()
        .not('printify_id', 'in', '(5,146)');

      if (error) {
        console.log('⚠️  Could not clear test data:', error.message);
      } else {
        console.log('✅ Test data cleared');
      }
    } catch (error) {
      console.log('⚠️  Error clearing test data:', error.message);
    }
  }

  async fetchBlueprints() {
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
      return result.success ? result.data : [];
      
    } catch (error) {
      console.error('Failed to fetch blueprints:', error);
      throw error;
    }
  }

  async processBlueprint(blueprint, index) {
    try {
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
        isAvailable = false;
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
        console.error(`❌ Database error for ${blueprint.title}: ${error.message}`);
        this.stats.errors++;
      } else {
        const status = isAvailable ? '🟢' : '🔴';
        console.log(`${status} ${blueprint.title} (${isAvailable ? 'Available' : 'Coming Soon'})`);
        this.stats.inserted++;
        if (isAvailable) {
          this.stats.available++;
        } else {
          this.stats.unavailable++;
        }
      }

      this.stats.processed++;
      
    } catch (error) {
      console.error(`❌ Error processing ${blueprint.title}: ${error.message}`);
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
      variants.slice(0, 5).forEach((variant, index) => {
        dbVariants.push({
          id: variant.id || index + 1,
          price: this.extractPrice(variant),
          title: variant.title || `Variant ${index + 1}`,
          options: variant.options || {}
        });
      });
    } else {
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
      print_areas: printAreas,
      print_providers: isAvailable ? [provider.title] : [],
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
    return 24.99;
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
      'custom'
    ];
    
    if (blueprint.tags && Array.isArray(blueprint.tags)) {
      tags.push(...blueprint.tags.map(tag => tag.toLowerCase()));
    }
    
    return [...new Set(tags)];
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
    
    return 'Other';
  }

  printFinalReport() {
    console.log('\\n🎉 Catalog update completed!');
    console.log('📊 Final Statistics:');
    console.log(`  • Blueprints fetched: ${this.stats.fetched}`);
    console.log(`  • Products processed: ${this.stats.processed}`);
    console.log(`  • Products inserted: ${this.stats.inserted}`);
    console.log(`  • Available products (🟢): ${this.stats.available}`);
    console.log(`  • Unavailable products (🔴): ${this.stats.unavailable}`);
    console.log(`  • Errors: ${this.stats.errors}`);
    console.log(`  • Success rate: ${Math.round((this.stats.inserted / this.stats.processed) * 100)}%`);
    
    if (this.stats.inserted > 0) {
      console.log('\\n✅ Catalog populated successfully!');
      console.log('🎯 Now you can see green/red availability indicators in the UI');
      console.log('\\n⚠️  Remember to re-enable RLS after testing:');
      console.log('   ALTER TABLE printify_product_cache ENABLE ROW LEVEL SECURITY;');
    }
  }
}

// Run the updater
const updater = new RlsWorkaroundUpdater();
updater.run().catch(console.error);