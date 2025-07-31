#!/usr/bin/env node

/**
 * Minimal Database Population
 * Uses only the basic required fields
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

async function populateMinimal() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🚀 Minimal database population...');

  try {
    // Load JSON data
    const rawData = fs.readFileSync(CONFIG.JSON_CACHE_FILE, 'utf8');
    const jsonData = JSON.parse(rawData);
    
    console.log(`📦 Found ${Object.keys(jsonData.blueprints).length} blueprints`);

    // Let's first check what columns exist by trying to read the table structure
    const { data: existing, error: readError } = await supabase
      .from('printify_product_cache')
      .select('*')
      .limit(1);

    if (readError) {
      console.error('❌ Cannot read table:', readError);
      return;
    }

    console.log('✅ Table is accessible');

    // Try inserting with minimal fields
    let successCount = 0;
    let errorCount = 0;

    for (const [blueprintId, blueprint] of Object.entries(jsonData.blueprints)) {
      for (const [providerId, template] of Object.entries(blueprint.templates)) {
        
        // Try with absolute minimal fields
        const product = {
          product_id: blueprint.id,
          title: blueprint.title,
          print_areas: template.printAreas || [],
          images: template.mockupPath ? [template.mockupPath] : [],
          metadata: {
            category: blueprint.category,
            provider: template.provider?.title
          }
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

    console.log(`\n📊 Population complete:`);
    console.log(`  ✅ Success: ${successCount} products`);
    console.log(`  ❌ Errors: ${errorCount} products`);

    // Verify final count
    const { count } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true });

    console.log(`📊 Total products in database: ${count || 0}`);

    // Show all products
    const { data: allProducts } = await supabase
      .from('printify_product_cache')
      .select('product_id, title, metadata')
      .limit(10);

    if (allProducts && allProducts.length > 0) {
      console.log(`\n📦 Products in database:`);
      allProducts.forEach((product, index) => {
        console.log(`  ${index + 1}. ${product.title} [${product.product_id}] - ${product.metadata?.category}`);
      });
    }

  } catch (error) {
    console.error('❌ Population failed:', error);
  }
}

populateMinimal();