#!/usr/bin/env node

/**
 * Simple Migration Script: JSON Cache to Database
 * Basic insertion without complex fields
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

async function simpleMigration() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🚀 Starting simple migration...');

  try {
    // Load JSON data
    const rawData = fs.readFileSync(CONFIG.JSON_CACHE_FILE, 'utf8');
    const jsonData = JSON.parse(rawData);
    
    console.log(`📦 Found ${Object.keys(jsonData.blueprints).length} blueprints`);

    // Check if table exists and what columns it has
    const { data: columns, error: schemaError } = await supabase
      .from('printify_product_cache')
      .select('*')
      .limit(1);

    if (schemaError) {
      console.error('Schema check failed:', schemaError);
      
      // Let's try a simpler approach - just insert the minimum required fields
      const products = [];
      
      Object.values(jsonData.blueprints).forEach((blueprint) => {
        Object.values(blueprint.templates).forEach((template) => {
          products.push({
            product_id: blueprint.id,
            blueprint_id: parseInt(blueprint.id),
            title: blueprint.title,
            description: blueprint.title,
            print_areas: template.printAreas || [],
            images: [template.mockupPath || '/mockups/default-product.png'],
            metadata: {
              category: blueprint.category,
              provider: template.provider?.title
            }
          });
        });
      });

      console.log(`📝 Prepared ${products.length} products`);

      // Try simple insert
      for (const product of products) {
        try {
          const { error } = await supabase
            .from('printify_product_cache')
            .insert({
              product_id: product.product_id,
              title: product.title,
              description: product.description,
              print_areas: product.print_areas,
              images: product.images,
              metadata: product.metadata
            });

          if (error) {
            console.error(`❌ Error inserting ${product.title}:`, error);
          } else {
            console.log(`✅ Inserted: ${product.title}`);
          }
        } catch (err) {
          console.error(`❌ Exception inserting ${product.title}:`, err);
        }
      }
      
    } else {
      console.log('✅ Table accessible');
    }

    // Test final count
    const { count } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true });

    console.log(`📊 Final count: ${count} products in database`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
  }
}

simpleMigration();