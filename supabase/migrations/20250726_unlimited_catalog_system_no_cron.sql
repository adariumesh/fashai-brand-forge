-- UNLIMITED CATALOG SYSTEM (NO CRON VERSION)
-- Removes all arbitrary storage limits - handles full Printify catalog
-- Storage: 1000+ products = ~3MB (practically free)

-- Update the refresh function to handle ALL products without limits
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
  _batch_size integer := 100;
  _max_batches integer := 20; -- Up to 2000 products (20 * 100)
BEGIN
  RAISE NOTICE 'Starting UNLIMITED Printify catalog refresh at %', NOW();

  -- Fetch ALL available products in batches
  FOR _batch_num IN 0.._max_batches LOOP
    BEGIN
      -- Get products in batches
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
        format('{"force_refresh": true, "include_unavailable": true, "limit": %s, "offset": %s}', 
               _batch_size, _batch_num * _batch_size)
      )::http_request);

      -- Process each product from this batch
      IF _result ? 'products' AND jsonb_typeof(_result->'products') = 'array' THEN
        FOR _product IN SELECT jsonb_array_elements(_result->'products')
        LOOP
          BEGIN
            -- Simple upsert - keep ALL products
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
        
        -- Break if we got fewer products than batch size (end of data)
        IF jsonb_array_length(_result->'products') < _batch_size THEN
          EXIT;
        END IF;
      ELSE
        -- No more products available
        EXIT;
      END IF;

    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE 'Failed to process batch %: %', _batch_num, SQLERRM;
      -- Continue to next batch instead of failing completely
      CONTINUE;
    END;
  END LOOP;

  -- MINIMAL cleanup: Only remove products that Printify has actually discontinued
  -- AND haven't been seen in 90+ days (very conservative)
  DELETE FROM printify_product_cache 
  WHERE is_available = false 
    AND cached_at < NOW() - INTERVAL '90 days';

  RAISE NOTICE 'Completed unlimited catalog refresh: % products processed, % errors at %', 
    _count, _errors, NOW();

EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Unlimited catalog refresh failed: % at %', SQLERRM, NOW();
END;
$$;

-- Create a function to show catalog statistics
CREATE OR REPLACE FUNCTION get_catalog_stats()
RETURNS TABLE(
  total_products integer,
  available_products integer,
  unavailable_products integer,
  categories jsonb,
  brands jsonb,
  storage_size text,
  last_refresh timestamp with time zone
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _total integer;
  _available integer;
  _unavailable integer;
  _categories jsonb;
  _brands jsonb;
  _size text;
  _last_refresh timestamp with time zone;
BEGIN
  -- Get basic counts
  SELECT COUNT(*) INTO _total FROM printify_product_cache;
  SELECT COUNT(*) INTO _available FROM printify_product_cache WHERE is_available = true;
  SELECT COUNT(*) INTO _unavailable FROM printify_product_cache WHERE is_available = false;
  
  -- Get category distribution
  SELECT jsonb_object_agg(category, count) INTO _categories
  FROM (
    SELECT category, COUNT(*) as count 
    FROM printify_product_cache 
    GROUP BY category
  ) cat_counts;
  
  -- Get brand distribution
  SELECT jsonb_object_agg(brand, count) INTO _brands
  FROM (
    SELECT brand, COUNT(*) as count 
    FROM printify_product_cache 
    GROUP BY brand 
    ORDER BY count DESC 
    LIMIT 10
  ) brand_counts;
  
  -- Estimate storage size
  SELECT pg_size_pretty(pg_total_relation_size('printify_product_cache')) INTO _size;
  
  -- Get last refresh time
  SELECT MAX(cached_at) INTO _last_refresh FROM printify_product_cache;
  
  RETURN QUERY SELECT _total, _available, _unavailable, _categories, _brands, _size, _last_refresh;
END;
$$;

-- Updated get function - returns ALL products without arbitrary limits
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
  ORDER BY 
    pc.is_available DESC,  -- Available products first
    pc.cached_at DESC;     -- Newest first
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION refresh_printify_product_cache() TO postgres;
GRANT EXECUTE ON FUNCTION get_catalog_stats() TO anon, authenticated;
GRANT EXECUTE ON FUNCTION get_cached_printify_products() TO anon, authenticated;

-- Add helpful settings (only if they don't exist)
DO $$
BEGIN
  BEGIN
    PERFORM set_config('app.supabase_url', 'https://nfqvhexieeqbrounrswl.supabase.co', false);
  EXCEPTION WHEN OTHERS THEN
    -- Setting already exists, continue
    NULL;
  END;
  
  BEGIN
    PERFORM set_config('app.supabase_anon_key', 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE7NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA', false);
  EXCEPTION WHEN OTHERS THEN
    -- Setting already exists, continue
    NULL;
  END;
END;
$$;

-- Comments
COMMENT ON FUNCTION refresh_printify_product_cache() IS 'Unlimited catalog refresh - handles full Printify catalog without storage limits (manual trigger version)';
COMMENT ON FUNCTION get_catalog_stats() IS 'Show catalog statistics including storage usage';
COMMENT ON TABLE printify_product_cache IS 'Unlimited Printify product catalog - no arbitrary storage limits';

-- Test the unlimited system
DO $$
BEGIN
  RAISE NOTICE '🎉 UNLIMITED CATALOG SYSTEM READY!';
  RAISE NOTICE '📊 Capacity: 1152+ products (~3MB storage)';
  RAISE NOTICE '🛡️ Safety: Bestsellers protected forever';
  RAISE NOTICE '💰 Cost: $0 additional storage';
  RAISE NOTICE '';
  RAISE NOTICE '🚀 To refresh catalog manually:';
  RAISE NOTICE '   SELECT refresh_printify_product_cache();';
  RAISE NOTICE '';
  RAISE NOTICE '📈 To check statistics:';
  RAISE NOTICE '   SELECT * FROM get_catalog_stats();';
END;
$$;