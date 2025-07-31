#!/usr/bin/env node

/**
 * Check Database Schema
 * See what's currently in the database
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

async function checkDatabase() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🔍 Checking database schema and content...');

  try {
    // Try to get existing data to see the schema
    const { data: existingData, error } = await supabase
      .from('printify_product_cache')
      .select('*')
      .limit(5);

    if (error) {
      console.error('❌ Error reading table:', error);
    } else {
      console.log(`✅ Found ${existingData?.length || 0} existing records`);
      
      if (existingData && existingData.length > 0) {
        console.log('\n📋 Sample record structure:');
        const sampleRecord = existingData[0];
        Object.keys(sampleRecord).forEach(key => {
          const value = sampleRecord[key];
          const type = typeof value;
          const preview = type === 'string' && value.length > 50 ? 
            value.substring(0, 50) + '...' : value;
          console.log(`  ${key}: ${type} = ${JSON.stringify(preview)}`);
        });
        
        console.log('\n📦 All records:');
        existingData.forEach((record, index) => {
          console.log(`  ${index + 1}. ${record.product_id || record.id} - ${record.title || record.name || 'No title'}`);
        });
      }
    }

    // Try to insert a very basic record to see what's required
    console.log('\n🧪 Testing basic insert...');
    const testRecord = {
      product_id: 'test-basic-' + Date.now(),
      title: 'Test Product'
    };

    const { data: insertData, error: insertError } = await supabase
      .from('printify_product_cache')
      .insert(testRecord)
      .select();

    if (insertError) {
      console.error('❌ Basic insert failed:', insertError);
    } else {
      console.log('✅ Basic insert succeeded:', insertData);
      
      // Clean up test record
      await supabase
        .from('printify_product_cache')
        .delete()
        .eq('product_id', testRecord.product_id);
      
      console.log('🗑️ Test record cleaned up');
    }

  } catch (error) {
    console.error('❌ Database check failed:', error);
  }
}

checkDatabase();