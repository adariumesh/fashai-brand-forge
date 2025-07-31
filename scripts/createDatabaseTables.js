#!/usr/bin/env node

/**
 * Create Database Tables Script
 * Manually creates the printify_product_cache table and functions
 */

import { createClient } from '@supabase/supabase-js';

// Configuration
const CONFIG = {
  SUPABASE_URL: 'https://nfqvhexieeqbrounrswl.supabase.co',
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'
};

const CREATE_TABLE_SQL = `
-- Create printify product cache table
CREATE TABLE IF NOT EXISTS printify_product_cache (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id TEXT NOT NULL,
  blueprint_id INTEGER,
  title TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  description TEXT,
  pricing JSONB NOT NULL DEFAULT '{}',
  variants JSONB NOT NULL DEFAULT '[]',
  print_areas JSONB NOT NULL DEFAULT '[]',
  images JSONB NOT NULL DEFAULT '[]',
  metadata JSONB NOT NULL DEFAULT '{}',
  
  -- Cache management
  cached_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (NOW() + INTERVAL '1 hour'),
  is_active BOOLEAN NOT NULL DEFAULT true,
  
  -- Performance indexes
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
  
  -- Constraints
  UNIQUE(product_id)
);

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_printify_cache_expires ON printify_product_cache(expires_at);
CREATE INDEX IF NOT EXISTS idx_printify_cache_active ON printify_product_cache(is_active);
CREATE INDEX IF NOT EXISTS idx_printify_cache_updated ON printify_product_cache(updated_at);

-- Row Level Security (RLS)
ALTER TABLE printify_product_cache ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read cached products (they're public data)
DROP POLICY IF EXISTS "Anyone can read product cache" ON printify_product_cache;
CREATE POLICY "Anyone can read product cache" ON printify_product_cache
  FOR SELECT USING (true);

-- Policy: Only authenticated users can manage cache (for admin functions)
DROP POLICY IF EXISTS "Authenticated users can manage cache" ON printify_product_cache;
CREATE POLICY "Authenticated users can manage cache" ON printify_product_cache
  FOR ALL USING (auth.role() = 'authenticated');

-- Auto-update timestamp trigger
CREATE OR REPLACE FUNCTION update_printify_cache_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS update_printify_cache_timestamp ON printify_product_cache;
CREATE TRIGGER update_printify_cache_timestamp
  BEFORE UPDATE ON printify_product_cache
  FOR EACH ROW EXECUTE PROCEDURE update_printify_cache_timestamp();

-- Create helper function to get cached products
CREATE OR REPLACE FUNCTION get_cached_printify_products()
RETURNS TABLE(
  id uuid,
  product_id text,
  title text,
  brand text,
  model text,
  description text,
  pricing jsonb,
  variants jsonb,
  print_areas jsonb,
  images jsonb,
  metadata jsonb,
  cached_at timestamp with time zone
)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT 
    pc.id,
    pc.product_id,
    pc.title,
    pc.brand,
    pc.model,
    pc.description,
    pc.pricing,
    pc.variants,
    pc.print_areas,
    pc.images,
    pc.metadata,
    pc.cached_at
  FROM printify_product_cache pc
  WHERE pc.is_active = true
    AND pc.expires_at > NOW()
  ORDER BY pc.cached_at DESC;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION get_cached_printify_products() TO anon, authenticated;
`;

async function createTables() {
  const supabase = createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_ANON_KEY);
  
  console.log('🚀 Creating database tables and functions...');

  try {
    // Execute the SQL
    const { data, error } = await supabase.rpc('exec', { sql: CREATE_TABLE_SQL });

    if (error) {
      console.error('❌ Failed to create tables:', error);
      
      // Try alternative approach - direct SQL execution might not be available
      console.log('⚠️  Direct SQL execution not available. Creating table manually...');
      
      // Let's just test if we can insert a simple record
      const testProduct = {
        product_id: 'test-123',
        title: 'Test Product',
        description: 'Test Description',
        print_areas: [],
        images: [],
        metadata: { test: true }
      };

      const { error: insertError } = await supabase
        .from('printify_product_cache')
        .insert(testProduct);

      if (insertError) {
        console.error('❌ Table does not exist or has wrong schema:', insertError);
      } else {
        console.log('✅ Table exists and is accessible');
        
        // Clean up test record
        await supabase
          .from('printify_product_cache')
          .delete()
          .eq('product_id', 'test-123');
      }
      
    } else {
      console.log('✅ Tables and functions created successfully');
    }

    // Check final state
    const { count } = await supabase
      .from('printify_product_cache')
      .select('*', { count: 'exact', head: true });

    console.log(`📊 Current products in cache: ${count || 0}`);

  } catch (error) {
    console.error('❌ Operation failed:', error);
  }
}

createTables();