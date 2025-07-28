-- Smart Catalog Management System
-- Handles 1000+ products with business-intelligent cleanup

-- First, add essential columns for smart management
ALTER TABLE printify_product_cache 
ADD COLUMN IF NOT EXISTS sales_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS last_ordered_at TIMESTAMP WITH TIME ZONE,
ADD COLUMN IF NOT EXISTS popularity_score DECIMAL DEFAULT 0,
ADD COLUMN IF NOT EXISTS priority_tier TEXT DEFAULT 'standard' CHECK (priority_tier IN ('protected', 'high', 'standard', 'low'));

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_printify_cache_sales ON printify_product_cache(sales_count DESC);
CREATE INDEX IF NOT EXISTS idx_printify_cache_popularity ON printify_product_cache(popularity_score DESC);
CREATE INDEX IF NOT EXISTS idx_printify_cache_priority ON printify_product_cache(priority_tier);
CREATE INDEX IF NOT EXISTS idx_printify_cache_last_ordered ON printify_product_cache(last_ordered_at DESC);

-- Update the refresh function to handle all 1000+ products intelligently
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
  _batch_size integer := 100; -- Process in batches
  _total_batches integer := 0;
BEGIN
  -- Log cache refresh start
  RAISE NOTICE 'Starting smart Printify product cache refresh at %', NOW();

  -- Call the edge function multiple times to get ALL products
  FOR _batch_num IN 0..9 LOOP -- Up to 10 batches = 1000 products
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
            -- Smart upsert that preserves business data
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
              category,
              -- Preserve existing business metrics
              sales_count,
              last_ordered_at,
              popularity_score,
              priority_tier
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
              COALESCE(_product->>'category', 'Other'),
              -- Default business values for new products
              0, -- sales_count
              NULL, -- last_ordered_at
              0, -- popularity_score
              'standard' -- priority_tier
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
              category = EXCLUDED.category,
              -- PRESERVE existing business metrics
              sales_count = printify_product_cache.sales_count,
              last_ordered_at = printify_product_cache.last_ordered_at,
              popularity_score = printify_product_cache.popularity_score,
              priority_tier = printify_product_cache.priority_tier;
            
            _count := _count + 1;

          EXCEPTION WHEN OTHERS THEN
            RAISE NOTICE 'Failed to process product %: %', _product->>'id', SQLERRM;
            _errors := _errors + 1;
            CONTINUE;
          END;
        END LOOP;
        
        _total_batches := _total_batches + 1;
        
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
      EXIT;
    END;
  END LOOP;

  -- Log completion
  RAISE NOTICE 'Completed smart cache refresh: % products processed from % batches, % errors at %', 
    _count, _total_batches, _errors, NOW();

EXCEPTION WHEN OTHERS THEN
  -- Log error
  RAISE NOTICE 'Smart cache refresh failed: % at %', SQLERRM, NOW();
END;
$$;

-- Smart cleanup function that protects business-critical products
CREATE OR REPLACE FUNCTION smart_cleanup_printify_products()
RETURNS TABLE(
  deleted_count integer,
  protected_count integer,
  total_kept integer
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _deleted_count integer := 0;
  _protected_count integer := 0;
  _total_kept integer := 0;
BEGIN
  -- Step 1: NEVER delete protected or high-performing products
  UPDATE printify_product_cache 
  SET priority_tier = 'protected'
  WHERE (
    sales_count > 10 OR  -- Products with sales
    last_ordered_at > NOW() - INTERVAL '90 days' OR  -- Recently ordered
    popularity_score > 50 OR  -- High popularity
    priority_tier = 'protected'  -- Manually protected
  );
  
  GET DIAGNOSTICS _protected_count = ROW_COUNT;

  -- Step 2: Only delete products that meet ALL these criteria:
  -- - No sales in 6+ months (or never sold)
  -- - Not ordered recently
  -- - Low popularity
  -- - Not manually protected
  -- - Not available (discontinued by Printify)
  DELETE FROM printify_product_cache 
  WHERE priority_tier != 'protected'
    AND (sales_count = 0 OR sales_count IS NULL)
    AND (last_ordered_at IS NULL OR last_ordered_at < NOW() - INTERVAL '180 days')
    AND popularity_score < 10
    AND is_available = false
    AND cached_at < NOW() - INTERVAL '60 days'; -- Give it 60 days grace period
  
  GET DIAGNOSTICS _deleted_count = ROW_COUNT;

  -- Step 3: If catalog is still too large (>2000), remove only the least valuable
  -- but still keep bestsellers and recent products
  IF (SELECT COUNT(*) FROM printify_product_cache) > 2000 THEN
    DELETE FROM printify_product_cache 
    WHERE id NOT IN (
      SELECT id FROM printify_product_cache 
      WHERE priority_tier = 'protected'
        OR sales_count > 0
        OR last_ordered_at > NOW() - INTERVAL '365 days'
        OR is_available = true
      
      UNION ALL
      
      SELECT id FROM printify_product_cache 
      WHERE priority_tier != 'protected'
        AND sales_count = 0
        AND (last_ordered_at IS NULL OR last_ordered_at < NOW() - INTERVAL '365 days')
      ORDER BY 
        is_available DESC,
        cached_at DESC
      LIMIT 500  -- Keep 500 of the newest low-priority products
    );
  END IF;

  -- Get final count
  SELECT COUNT(*) INTO _total_kept FROM printify_product_cache;

  RETURN QUERY SELECT _deleted_count, _protected_count, _total_kept;
END;
$$;

-- Function to update product business metrics (call this when orders are placed)
CREATE OR REPLACE FUNCTION update_product_metrics(
  _printify_id integer,
  _sales_increment integer DEFAULT 1,
  _popularity_boost decimal DEFAULT 1.0
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE printify_product_cache 
  SET 
    sales_count = COALESCE(sales_count, 0) + _sales_increment,
    last_ordered_at = NOW(),
    popularity_score = COALESCE(popularity_score, 0) + _popularity_boost,
    priority_tier = CASE 
      WHEN COALESCE(sales_count, 0) + _sales_increment > 10 THEN 'protected'
      WHEN COALESCE(sales_count, 0) + _sales_increment > 5 THEN 'high'
      ELSE priority_tier
    END
  WHERE printify_id = _printify_id;
END;
$$;

-- Function to manually protect important products
CREATE OR REPLACE FUNCTION protect_product(_printify_id integer, _reason text DEFAULT 'manual')
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE printify_product_cache 
  SET priority_tier = 'protected'
  WHERE printify_id = _printify_id;
  
  RAISE NOTICE 'Product % protected: %', _printify_id, _reason;
END;
$$;

-- Updated get function that includes business intelligence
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
  blueprint_id integer,
  sales_count integer,
  popularity_score decimal,
  priority_tier text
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
    pc.blueprint_id,
    pc.sales_count,
    pc.popularity_score,
    pc.priority_tier
  FROM printify_product_cache pc
  ORDER BY 
    pc.priority_tier DESC,  -- Protected products first
    pc.is_available DESC,   -- Available products first
    pc.sales_count DESC,    -- Bestsellers first
    pc.popularity_score DESC,
    pc.cached_at DESC;
$$;

-- Update the scheduling to use smart functions
SELECT cron.unschedule('refresh-printify-cache');
SELECT cron.unschedule('cleanup-printify-cache');

-- Refresh every 2 hours (less frequent since we're handling more data)
SELECT cron.schedule(
  'smart-refresh-printify-cache',
  '0 */2 * * *', -- Every 2 hours
  'SELECT refresh_printify_product_cache();'
);

-- Smart cleanup weekly (Sundays at 3 AM)
SELECT cron.schedule(
  'smart-cleanup-printify-cache',
  '0 3 * * 0', -- Weekly on Sunday at 3 AM
  'SELECT smart_cleanup_printify_products();'
);

-- Grant permissions
GRANT EXECUTE ON FUNCTION refresh_printify_product_cache() TO postgres;
GRANT EXECUTE ON FUNCTION smart_cleanup_printify_products() TO postgres;
GRANT EXECUTE ON FUNCTION update_product_metrics(integer, integer, decimal) TO anon, authenticated;
GRANT EXECUTE ON FUNCTION protect_product(integer, text) TO authenticated;
GRANT EXECUTE ON FUNCTION get_cached_printify_products() TO anon, authenticated;

COMMENT ON FUNCTION refresh_printify_product_cache() IS 'Smart refresh that handles 1000+ products in batches';
COMMENT ON FUNCTION smart_cleanup_printify_products() IS 'Business-intelligent cleanup that protects bestsellers and recent orders';
COMMENT ON FUNCTION update_product_metrics(integer, integer, decimal) IS 'Update product sales and popularity metrics';
COMMENT ON FUNCTION protect_product(integer, text) IS 'Manually protect important products from cleanup';