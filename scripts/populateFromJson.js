#!/usr/bin/env node

/**
 * Populate Database from JSON
 * Simple script to populate database with JSON cache data using the right schema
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

async function populateDatabase() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🚀 Populating database from JSON cache...');

  try {
    // Load JSON data
    const rawData = fs.readFileSync(CONFIG.JSON_CACHE_FILE, 'utf8');
    const jsonData = JSON.parse(rawData);
    
    console.log(`📦 Found ${Object.keys(jsonData.blueprints).length} blueprints`);

    // Clear existing data
    console.log('🗑️  Clearing existing data...');
    const { error: deleteError } = await supabase
      .from('printify_product_cache')
      .delete()
      .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

    if (deleteError) {
      console.warn('Warning: Could not clear existing data:', deleteError);
    }

    // Convert and insert data
    let successCount = 0;
    let errorCount = 0;

    for (const [blueprintId, blueprint] of Object.entries(jsonData.blueprints)) {
      for (const [providerId, template] of Object.entries(blueprint.templates)) {
        
        const product = {
          product_id: blueprint.id,
          blueprint_id: parseInt(blueprint.id),
          title: blueprint.title,
          brand: template.provider?.title || 'Unknown',
          model: blueprint.title,
          description: `${blueprint.title} by ${template.provider?.title || 'Unknown'}`,
          pricing: { base_price: 22.99 },
          variants: [],
          print_areas: template.printAreas || [],
          images: template.mockupPath ? [template.mockupPath] : ['/mockups/default-product.png'],
          metadata: {
            category: blueprint.category,
            provider_id: providerId,
            original_template_id: template.id,
            source: 'json-cache'
          },
          expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // 24 hours
          is_active: true
        };

        try {
          const { error } = await supabase
            .from('printify_product_cache')
            .insert(product);

          if (error) {
            console.error(`❌ Failed to insert ${blueprint.title}:`, error);
            errorCount++;
          } else {
            console.log(`✅ Inserted: ${blueprint.title} (${blueprint.id})`);
            successCount++;
          }
        } catch (err) {
          console.error(`❌ Exception inserting ${blueprint.title}:`, err);
          errorCount++;
        }
      }
    }

    console.log(`\n📊 Migration complete:`);
    console.log(`  ✅ Success: ${successCount} products`);
    console.log(`  ❌ Errors: ${errorCount} products`);

    // Verify final count
    const { count } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true })
      .eq('is_active', true);

    console.log(`📊 Total products in database: ${count || 0}`);

    // Test search
    const { data: searchResults } = await supabase
      .from('printify_product_cache')
      .select('product_id, title, brand')
      .eq('is_active', true)
      .ilike('title', '%tee%')
      .limit(3);

    if (searchResults && searchResults.length > 0) {
      console.log(`\n🔍 Search test (products with "tee"):`);
      searchResults.forEach(result => {
        console.log(`  - ${result.title} by ${result.brand} [${result.product_id}]`);
      });
    }

  } catch (error) {
    console.error('❌ Population failed:', error);
  }
}

populateDatabase();