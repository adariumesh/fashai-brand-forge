-- Enable pg_cron extension for scheduled product cache updates
-- This allows us to refresh Printify product catalog automatically

-- Enable pg_cron extension (requires Supabase Pro plan)
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Grant necessary permissions
GRANT USAGE ON SCHEMA cron TO postgres;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA cron TO postgres;

-- Create enhanced printify product cache table with better indexing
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
  cache_source TEXT NOT NULL DEFAULT 'api', -- 'api', 'fallback', 'manual'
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
CREATE INDEX IF NOT EXISTS idx_printify_cache_source ON printify_product_cache(cache_source);
CREATE INDEX IF NOT EXISTS idx_printify_cache_updated ON printify_product_cache(updated_at);

-- Row Level Security (RLS)
ALTER TABLE printify_product_cache ENABLE ROW LEVEL SECURITY;

-- Policy: Everyone can read cached products (they're public data)
CREATE POLICY "Anyone can read product cache" ON printify_product_cache
  FOR SELECT USING (true);

-- Policy: Only authenticated users can manage cache (for admin functions)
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

CREATE TRIGGER update_printify_cache_timestamp
  BEFORE UPDATE ON printify_product_cache
  FOR EACH ROW EXECUTE PROCEDURE update_printify_cache_timestamp();

-- Database function to refresh product cache
CREATE OR REPLACE FUNCTION refresh_printify_product_cache()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _result jsonb;
  _product jsonb;
  _count integer := 0;
BEGIN
  -- Log cache refresh start
  INSERT INTO public.system_logs (event_type, message, metadata)
  VALUES ('cache_refresh', 'Starting Printify product cache refresh', 
          jsonb_build_object('timestamp', NOW()));

  -- Call the edge function to get fresh data
  -- Note: This requires the edge function to be updated to return data in the right format
  SELECT content::jsonb INTO _result 
  FROM http(('POST', 
             current_setting('app.edge_function_url', true) || '/get-product-catalog',
             ARRAY[http_header('apikey', current_setting('app.anon_key', true))],
             'application/json',
             '{}')::http_request);

  -- Process each product from the API response
  IF _result ? 'products' AND jsonb_typeof(_result->'products') = 'array' THEN
    FOR _product IN SELECT jsonb_array_elements(_result->'products')
    LOOP
      -- Upsert product into cache
      INSERT INTO printify_product_cache (
        product_id,
        blueprint_id,
        title,
        brand,
        model,
        description,
        pricing,
        variants,
        print_areas,
        images,
        metadata,
        cached_at,
        expires_at,
        cache_source
      ) VALUES (
        (_product->>'id'),
        COALESCE((_product->>'blueprint_id')::integer, 0),
        COALESCE(_product->>'title', 'Unknown Product'),
        COALESCE(_product->>'brand', 'Unknown Brand'),
        COALESCE(_product->>'model', 'Unknown Model'),
        COALESCE(_product->>'description', ''),
        COALESCE(_product->'pricing', '{}'),
        COALESCE(_product->'variants', '[]'),
        COALESCE(_product->'print_areas', '[]'),
        COALESCE(_product->'images', '[]'),
        _product,
        NOW(),
        NOW() + INTERVAL '1 hour',
        CASE WHEN _product->>'source' = 'professional-fallback' THEN 'fallback' ELSE 'api' END
      )
      ON CONFLICT (product_id) DO UPDATE SET
        title = EXCLUDED.title,
        brand = EXCLUDED.brand,
        model = EXCLUDED.model,
        description = EXCLUDED.description,
        pricing = EXCLUDED.pricing,
        variants = EXCLUDED.variants,
        print_areas = EXCLUDED.print_areas,
        images = EXCLUDED.images,
        metadata = EXCLUDED.metadata,
        cached_at = NOW(),
        expires_at = NOW() + INTERVAL '1 hour',
        cache_source = EXCLUDED.cache_source,
        updated_at = NOW();
      
      _count := _count + 1;
    END LOOP;
  END IF;

  -- Clean up expired cache entries
  DELETE FROM printify_product_cache 
  WHERE expires_at < NOW() - INTERVAL '24 hours';

  -- Log completion
  INSERT INTO public.system_logs (event_type, message, metadata)
  VALUES ('cache_refresh', 'Completed Printify product cache refresh', 
          jsonb_build_object('products_updated', _count, 'timestamp', NOW()));

EXCEPTION WHEN OTHERS THEN
  -- Log error
  INSERT INTO public.system_logs (event_type, message, metadata)
  VALUES ('cache_refresh_error', 'Printify cache refresh failed', 
          jsonb_build_object('error', SQLERRM, 'timestamp', NOW()));
END;
$$;

-- Create system logs table if it doesn't exist
CREATE TABLE IF NOT EXISTS system_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  event_type TEXT NOT NULL,
  message TEXT NOT NULL,
  metadata JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_system_logs_event_type ON system_logs(event_type);
CREATE INDEX IF NOT EXISTS idx_system_logs_created_at ON system_logs(created_at);

-- Schedule the cache refresh every 30 minutes
-- This will keep products fresh without overwhelming the API
SELECT cron.schedule(
  'refresh-printify-cache',
  '*/30 * * * *', -- Every 30 minutes
  'SELECT refresh_printify_product_cache();'
);

-- Also run an initial refresh
SELECT refresh_printify_product_cache();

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
  cached_at timestamp with time zone,
  cache_source text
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
    pc.cached_at,
    pc.cache_source
  FROM printify_product_cache pc
  WHERE pc.is_active = true
    AND pc.expires_at > NOW()
  ORDER BY pc.cached_at DESC;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION refresh_printify_product_cache() TO postgres;
GRANT EXECUTE ON FUNCTION get_cached_printify_products() TO anon, authenticated;

COMMENT ON TABLE printify_product_cache IS 'Cached Printify product catalog data to avoid repeated API calls';
COMMENT ON FUNCTION refresh_printify_product_cache() IS 'Scheduled function to refresh Printify product cache from API';
COMMENT ON FUNCTION get_cached_printify_products() IS 'Get fresh cached products for client applications';