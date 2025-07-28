-- Fix catalog update system to work with current schema
-- This aligns the automated refresh with the actual database structure

-- Update the refresh function to use the correct schema
CREATE OR REPLACE FUNCTION refresh_printify_product_cache()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _result jsonb;
  _product jsonb;
  _count integer := 0;
  _errors integer := 0;
BEGIN
  -- Log cache refresh start
  RAISE NOTICE 'Starting Printify product cache refresh at %', NOW();

  -- Call the edge function to get fresh data
  BEGIN
    -- Use the get-product-catalog edge function with force refresh
    SELECT content::jsonb INTO _result 
    FROM http((
      'POST', 
      current_setting('app.supabase_url') || '/functions/v1/get-product-catalog',
      ARRAY[
        http_header('apikey', current_setting('app.supabase_anon_key')),
        http_header('authorization', 'Bearer ' || current_setting('app.supabase_anon_key')),
        http_header('content-type', 'application/json')
      ],
      'application/json',
      '{"force_refresh": true, "include_unavailable": true, "limit": 50}'
    )::http_request);

  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Failed to call edge function: %', SQLERRM;
    RETURN;
  END;

  -- Process each product from the API response
  IF _result ? 'products' AND jsonb_typeof(_result->'products') = 'array' THEN
    FOR _product IN SELECT jsonb_array_elements(_result->'products')
    LOOP
      BEGIN
        -- Upsert product into cache using correct schema
        INSERT INTO printify_product_cache (
          printify_id,
          blueprint_id,
          title,
          brand,
          model,
          description,
          variants,
          print_areas,
          images,
          tags,
          base_price,
          cached_at,
          is_available,
          category
        ) VALUES (
          COALESCE((_product->>'id')::integer, (_product->>'blueprint_id')::integer),
          COALESCE((_product->>'blueprint_id')::integer, (_product->>'id')::integer),
          COALESCE(_product->>'title', 'Unknown Product'),
          COALESCE(_product->>'brand', 'Unknown Brand'),
          COALESCE(_product->>'model', 'Unknown Model'),
          COALESCE(_product->>'description', ''),
          COALESCE(_product->'variants', '[]'::jsonb),
          COALESCE(_product->'print_areas', '[]'::jsonb),
          COALESCE(_product->'images', '[]'::jsonb),
          COALESCE(
            ARRAY(SELECT jsonb_array_elements_text(_product->'tags')), 
            ARRAY[]::text[]
          ),
          COALESCE((_product->'pricing'->>'base_price')::decimal, 19.99),
          NOW(),
          COALESCE((_product->>'is_available')::boolean, true),
          COALESCE(_product->>'category', 'Other')
        )
        ON CONFLICT (printify_id) DO UPDATE SET
          title = EXCLUDED.title,
          brand = EXCLUDED.brand,
          model = EXCLUDED.model,
          description = EXCLUDED.description,
          variants = EXCLUDED.variants,
          print_areas = EXCLUDED.print_areas,
          images = EXCLUDED.images,
          tags = EXCLUDED.tags,
          base_price = EXCLUDED.base_price,
          cached_at = NOW(),
          is_available = EXCLUDED.is_available,
          category = EXCLUDED.category;
        
        _count := _count + 1;

      EXCEPTION WHEN OTHERS THEN
        RAISE NOTICE 'Failed to process product %: %', _product->>'id', SQLERRM;
        _errors := _errors + 1;
        CONTINUE;
      END;
    END LOOP;
  END IF;

  -- Clean up products that haven't been seen in 7 days (they might be discontinued)
  DELETE FROM printify_product_cache 
  WHERE cached_at < NOW() - INTERVAL '7 days';

  -- Log completion
  RAISE NOTICE 'Completed Printify cache refresh: % products updated, % errors at %', 
    _count, _errors, NOW();

EXCEPTION WHEN OTHERS THEN
  -- Log error
  RAISE NOTICE 'Printify cache refresh failed: % at %', SQLERRM, NOW();
END;
$$;

-- Update the get_cached_printify_products function to match current schema expectation
CREATE OR REPLACE FUNCTION get_cached_printify_products()
RETURNS TABLE(
  id uuid,
  printify_id integer,
  title text,
  brand text,
  model text,
  description text,
  images jsonb,
  variants jsonb,
  print_areas jsonb,
  tags text[],
  base_price decimal,
  cached_at timestamp with time zone,
  is_available boolean,
  category text,
  blueprint_id integer
)
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT 
    pc.id,
    pc.printify_id,
    pc.title,
    pc.brand,
    pc.model,
    pc.description,
    pc.images,
    pc.variants,
    pc.print_areas,
    pc.tags,
    pc.base_price,
    pc.cached_at,
    pc.is_available,
    pc.category,
    pc.blueprint_id
  FROM printify_product_cache pc
  WHERE pc.cached_at > NOW() - INTERVAL '1 day'  -- Only return recent products
  ORDER BY pc.is_available DESC, pc.cached_at DESC;
$$;

-- Add a cleanup function to manage catalog size
CREATE OR REPLACE FUNCTION cleanup_old_printify_products()
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _deleted_count integer := 0;
BEGIN
  -- Remove products not seen in 30 days (likely discontinued)
  DELETE FROM printify_product_cache 
  WHERE cached_at < NOW() - INTERVAL '30 days';
  
  GET DIAGNOSTICS _deleted_count = ROW_COUNT;
  
  -- Keep only the most recent 200 products if catalog gets too large
  DELETE FROM printify_product_cache 
  WHERE id NOT IN (
    SELECT id FROM printify_product_cache 
    ORDER BY is_available DESC, cached_at DESC 
    LIMIT 200
  );
  
  RETURN _deleted_count;
END;
$$;

-- Schedule cleanup to run daily at 2 AM
SELECT cron.schedule(
  'cleanup-printify-cache',
  '0 2 * * *', -- Daily at 2 AM
  'SELECT cleanup_old_printify_products();'
);

-- Update the existing refresh schedule to use the corrected function
SELECT cron.unschedule('refresh-printify-cache');
SELECT cron.schedule(
  'refresh-printify-cache',
  '*/30 * * * *', -- Every 30 minutes
  'SELECT refresh_printify_product_cache();'
);

-- Grant permissions
GRANT EXECUTE ON FUNCTION refresh_printify_product_cache() TO postgres;
GRANT EXECUTE ON FUNCTION cleanup_old_printify_products() TO postgres;
GRANT EXECUTE ON FUNCTION get_cached_printify_products() TO anon, authenticated;

-- Add helpful settings for the edge function
ALTER DATABASE postgres SET app.supabase_url = 'https://nfqvhexieeqbrounrswl.supabase.co';
ALTER DATABASE postgres SET app.supabase_anon_key = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA';

COMMENT ON FUNCTION refresh_printify_product_cache() IS 'Fixed function to refresh Printify cache using correct schema';
COMMENT ON FUNCTION cleanup_old_printify_products() IS 'Cleans up old/discontinued products to manage catalog size';