#!/usr/bin/env node

/**
 * Proper Database Population
 * Uses the correct database schema discovered from existing records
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

function categorizeProduct(title, originalCategory) {
  const titleLower = title.toLowerCase();
  
  if (titleLower.includes('tee') || titleLower.includes('shirt') || titleLower.includes('hoodie') || titleLower.includes('sweatshirt')) {
    return 'T-Shirts';
  }
  
  if (titleLower.includes('mug')) {
    return 'Mugs';
  }
  
  if (titleLower.includes('phone') || titleLower.includes('case')) {
    return 'Phone Cases';
  }
  
  if (titleLower.includes('poster')) {
    return 'Posters';
  }
  
  return originalCategory || 'Other';
}

function extractPrintAreas(printAreasData) {
  if (!printAreasData || !Array.isArray(printAreasData)) {
    return ['front'];
  }
  
  return printAreasData.map(area => area.name || area.position || 'front');
}

function createVariants(title) {
  const sizes = ['S', 'M', 'L', 'XL'];
  const colors = ['Black', 'White', 'Navy'];
  const variants = [];
  let id = 1;
  
  for (const size of sizes) {
    for (const color of colors) {
      variants.push({
        id: id++,
        price: 22.99,
        title: `${size} / ${color}`,
        options: { size, color }
      });
    }
  }
  
  return variants;
}

async function properPopulate() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🚀 Proper database population with correct schema...');

  try {
    // Load JSON data
    const rawData = fs.readFileSync(CONFIG.JSON_CACHE_FILE, 'utf8');
    const jsonData = JSON.parse(rawData);
    
    console.log(`📦 Found ${Object.keys(jsonData.blueprints).length} blueprints`);

    // Clear existing non-system data (keep the 2 existing records for reference)
    console.log('🗑️  Clearing JSON-imported data...');
    const { error: deleteError } = await supabase
      .from('printify_product_cache')
      .delete()
      .lt('popularity_score', 100); // Only delete records with popularity_score < 100

    let successCount = 0;
    let errorCount = 0;

    for (const [blueprintId, blueprint] of Object.entries(jsonData.blueprints)) {
      for (const [providerId, template] of Object.entries(blueprint.templates)) {
        
        const product = {
          printify_id: parseInt(blueprint.id),
          title: blueprint.title,
          description: `${blueprint.title} - High quality ${blueprint.category} product by ${template.provider?.title || 'Professional Provider'}`,
          brand: template.provider?.title || 'Unknown',
          model: blueprint.id,
          images: template.mockupPath ? [{
            src: template.mockupPath,
            alt: `${blueprint.title} mockup`
          }] : [{
            src: '/mockups/default-product.png',
            alt: 'Default product image'
          }],
          variants: createVariants(blueprint.title),
          print_areas: extractPrintAreas(template.printAreas),
          print_providers: [template.provider?.title || 'Generic'],
          tags: [
            blueprint.category,
            'custom',
            'printify',
            template.provider?.title?.toLowerCase() || 'generic'
          ],
          base_price: 22.99,
          is_available: true,
          popularity_score: 50, // Lower than existing records so we can identify them
          category: categorizeProduct(blueprint.title, blueprint.category),
          blueprint_id: parseInt(blueprint.id)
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
      .select('*', { count: 'exact', head: true })
      .eq('is_available', true);

    console.log(`📊 Total active products in database: ${count || 0}`);

    // Show categories
    const { data: categoryData } = await supabase
      .from('printify_product_cache')
      .select('category')
      .eq('is_available', true);

    if (categoryData) {
      const categories = {};
      categoryData.forEach(item => {
        categories[item.category] = (categories[item.category] || 0) + 1;
      });
      
      console.log(`\n📂 Categories:`);
      Object.entries(categories).forEach(([category, count]) => {
        console.log(`  - ${category}: ${count} products`);
      });
    }

    // Test search
    const { data: searchResults } = await supabase
      .from('printify_product_cache')
      .select('printify_id, title, brand, category')
      .eq('is_available', true)
      .ilike('title', '%tee%')
      .limit(5);

    if (searchResults && searchResults.length > 0) {
      console.log(`\n🔍 Search test (products with "tee"):`);
      searchResults.forEach(result => {
        console.log(`  - ${result.title} by ${result.brand} [${result.printify_id}] (${result.category})`);
      });
    }

  } catch (error) {
    console.error('❌ Population failed:', error);
  }
}

properPopulate();