-- Fix compatibility with existing printify_product_cache schema
-- Your table already has is_available column and uses printify_id (not product_id)

-- Ensure is_available column exists and has proper index
ALTER TABLE printify_product_cache 
ADD COLUMN IF NOT EXISTS is_available BOOLEAN NOT NULL DEFAULT true;

-- Add index for performance when filtering by availability
CREATE INDEX IF NOT EXISTS idx_printify_cache_availability ON printify_product_cache(is_available);

-- Update the helper function to match your actual schema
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
  ORDER BY pc.is_available DESC, pc.cached_at DESC; -- Available products first
$$;

-- Update refresh function to handle availability
CREATE OR REPLACE FUNCTION refresh_printify_product_cache()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  _result jsonb;
  _product jsonb;
  _count integer := 0;
  _available_count integer := 0;
  _unavailable_count integer := 0;
BEGIN
  -- Log cache refresh start
  INSERT INTO public.system_logs (event_type, message, metadata)
  VALUES ('cache_refresh', 'Starting Printify product cache refresh with availability indicators', 
          jsonb_build_object('timestamp', NOW()));

  -- Call the edge function to get fresh data with availability indicators
  -- The edge function will now return ALL products with is_available field
  SELECT content::jsonb INTO _result 
  FROM http(('POST', 
             current_setting('app.edge_function_url', true) || '/get-product-catalog',
             ARRAY[http_header('apikey', current_setting('app.anon_key', true))],
             'application/json',
             '{"include_unavailable": true}')::http_request);

  -- Process each product from the API response
  IF _result ? 'products' AND jsonb_typeof(_result->'products') = 'array' THEN
    FOR _product IN SELECT jsonb_array_elements(_result->'products')
    LOOP
      -- Extract availability status (defaults to true for backward compatibility)
      DECLARE
        _is_available boolean := COALESCE((_product->>'is_available')::boolean, true);
      BEGIN
        -- Upsert product into cache with availability status (using your schema)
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
          (_product->>'id')::integer,
          COALESCE((_product->>'blueprint_id')::integer, 0),
          COALESCE(_product->>'title', 'Unknown Product'),
          COALESCE(_product->>'brand', 'Unknown Brand'),
          COALESCE(_product->>'model', 'Unknown Model'),
          COALESCE(_product->>'description', ''),
          COALESCE(_product->'variants', '[]'),
          COALESCE(_product->'print_areas', '[]'),
          COALESCE(_product->'images', '[]'),
          ARRAY(SELECT jsonb_array_elements_text(COALESCE(_product->'tags', '[]'))),
          COALESCE((_product->'pricing'->>'base_price')::decimal, 19.99),
          NOW(),
          _is_available,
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
          category = EXCLUDED.category,
          updated_at = NOW();
        
        _count := _count + 1;
        
        -- Track availability statistics
        IF _is_available THEN
          _available_count := _available_count + 1;
        ELSE
          _unavailable_count := _unavailable_count + 1;
        END IF;
      END;
    END LOOP;
  END IF;

  -- Clean up old cache entries (older than 24 hours)
  DELETE FROM printify_product_cache 
  WHERE cached_at < NOW() - INTERVAL '24 hours';

  -- Log completion with availability stats
  INSERT INTO public.system_logs (event_type, message, metadata)
  VALUES ('cache_refresh', 'Completed Printify product cache refresh with availability indicators', 
          jsonb_build_object(
            'total_products_updated', _count, 
            'available_products', _available_count,
            'unavailable_products', _unavailable_count,
            'timestamp', NOW()
          ));

EXCEPTION WHEN OTHERS THEN
  -- Log error
  INSERT INTO public.system_logs (event_type, message, metadata)
  VALUES ('cache_refresh_error', 'Printify cache refresh failed', 
          jsonb_build_object('error', SQLERRM, 'timestamp', NOW()));
END;
$$;

-- Grant permissions for the updated functions
GRANT EXECUTE ON FUNCTION refresh_printify_product_cache() TO postgres;
GRANT EXECUTE ON FUNCTION get_cached_printify_products() TO anon, authenticated;

-- Add comment
COMMENT ON COLUMN printify_product_cache.is_available IS 'Indicates if product is available for order (true) or coming soon (false)';
COMMENT ON FUNCTION get_cached_printify_products() IS 'Get fresh cached products with availability indicators for client applications';
COMMENT ON FUNCTION refresh_printify_product_cache() IS 'Scheduled function to refresh Printify product cache with availability status';