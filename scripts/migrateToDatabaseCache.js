#!/usr/bin/env node

/**
 * Migration Script: JSON Cache to Database
 * Populates the database with current JSON cache data
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createClient } from '@supabase/supabase-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  JSON_CACHE_FILE: path.join(__dirname, '../src/data/printifyTemplateCache.json')
};

class DatabaseMigrator {
  constructor() {
    this.supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
    this.stats = { migrated: 0, errors: 0 };
  }

  async run() {
    console.log('🚀 Starting JSON to Database migration...');
    console.log(`📄 JSON file: ${CONFIG.JSON_CACHE_FILE}`);
    console.log(`🗄️  Database: ${CONFIG.SUPABASE_URL}`);

    try {
      // Load JSON cache data
      const jsonData = this.loadJsonCache();
      console.log(`📦 Found ${Object.keys(jsonData.blueprints).length} blueprints in JSON cache`);

      // Migrate to database
      await this.migrateToDatabase(jsonData);

      // Verify migration
      await this.verifyMigration();

      console.log('✅ Migration completed successfully!');
      console.log(`📊 Stats: ${this.stats.migrated} migrated, ${this.stats.errors} errors`);

    } catch (error) {
      console.error('❌ Migration failed:', error);
      process.exit(1);
    }
  }

  loadJsonCache() {
    try {
      if (!fs.existsSync(CONFIG.JSON_CACHE_FILE)) {
        throw new Error(`JSON cache file not found: ${CONFIG.JSON_CACHE_FILE}`);
      }

      const rawData = fs.readFileSync(CONFIG.JSON_CACHE_FILE, 'utf8');
      return JSON.parse(rawData);
    } catch (error) {
      console.error('Failed to load JSON cache:', error);
      throw error;
    }
  }

  async migrateToDatabase(jsonData) {
    console.log('🔄 Converting JSON data to database format...');

    const products = [];

    Object.values(jsonData.blueprints).forEach((blueprint) => {
      Object.values(blueprint.templates).forEach((template) => {
        products.push({
          product_id: blueprint.id,
          blueprint_id: parseInt(blueprint.id),
          title: blueprint.title,
          brand: template.provider?.title || 'Unknown',
          model: blueprint.title,
          description: `${blueprint.title} - ${template.provider?.title || 'Unknown Provider'}`,
          pricing: { base_price: 22.99 },
          variants: [],
          print_areas: template.printAreas || [],
          images: [template.mockupPath || '/mockups/default-product.png'],
          metadata: {
            category: blueprint.category,
            original_template_id: template.id,
            source: 'json-migration',
            provider_id: template.printProviderId
          }
        });
      });
    });

    console.log(`📝 Prepared ${products.length} products for database insertion`);

    // Clear existing data
    console.log('🗑️  Clearing existing cache data...');
    const { error: clearError } = await this.supabase
      .from('printify_product_cache')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

    if (clearError) {
      console.warn('Warning: Failed to clear existing data:', clearError);
    }

    // Insert products
    console.log('💾 Inserting products into database...');
    for (const product of products) {
      try {
        const { error } = await this.supabase
          .from('printify_product_cache')
          .insert(product);

        if (error) {
          console.error(`❌ Failed to insert product ${product.product_id}:`, error);
          this.stats.errors++;
        } else {
          console.log(`  ✅ Migrated: ${product.title}`);
          this.stats.migrated++;
        }
      } catch (error) {
        console.error(`❌ Error inserting product ${product.product_id}:`, error);
        this.stats.errors++;
      }
    }
  }

  async verifyMigration() {
    console.log('🔍 Verifying migration...');

    try {
      const { count, error } = await this.supabase
        .from('printify_product_cache')
        .select('*', { count: 'exact', head: true })
        .eq('is_active', true);

      if (error) {
        console.error('Verification failed:', error);
        return;
      }

      console.log(`✅ Verification complete: ${count} products in database`);

      // Test search functionality
      const { data: searchResults, error: searchError } = await this.supabase
        .from('printify_product_cache')
        .select('product_id, title')
        .ilike('title', '%tee%')
        .limit(3);

      if (searchError) {
        console.error('Search test failed:', searchError);
      } else {
        console.log(`🔍 Search test passed: Found ${searchResults?.length || 0} products matching 'tee'`);
        if (searchResults?.length > 0) {
          searchResults.forEach(result => {
            console.log(`  - ${result.title} (${result.product_id})`);
          });
        }
      }

    } catch (error) {
      console.error('Verification error:', error);
    }
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  const migrator = new DatabaseMigrator();
  migrator.run().catch(error => {
    console.error('Script failed:', error);
    process.exit(1);
  });
}

export default DatabaseMigrator;