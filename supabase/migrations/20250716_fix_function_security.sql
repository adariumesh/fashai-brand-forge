-- Fix function security warnings by setting proper search paths
-- This addresses the 5 Supabase security warnings mentioned in the review

-- Fix update_publications_updated_at function
DROP FUNCTION IF EXISTS update_publications_updated_at();
CREATE OR REPLACE FUNCTION update_publications_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fix update_updated_at_column function
DROP FUNCTION IF EXISTS update_updated_at_column();
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    NEW.updated_at = timezone('utc'::text, now());
    RETURN NEW;
END;
$$;

-- Check for other timestamp update functions and fix them
DO $$
DECLARE
    func_name TEXT;
BEGIN
    -- Loop through all update timestamp functions
    FOR func_name IN
        SELECT routine_name 
        FROM information_schema.routines 
        WHERE routine_type = 'FUNCTION' 
        AND routine_schema = 'public'
        AND routine_name LIKE '%updated_at%'
    LOOP
        -- Set proper search path for each function
        EXECUTE format('ALTER FUNCTION %I SET search_path = public, extensions', func_name);
    END LOOP;
END;
$$;

-- Add security for any other trigger functions that might exist
DO $$
DECLARE
    func_name TEXT;
BEGIN
    -- Find all trigger functions
    FOR func_name IN
        SELECT routine_name 
        FROM information_schema.routines 
        WHERE routine_type = 'FUNCTION' 
        AND routine_schema = 'public'
        AND routine_name LIKE '%trigger%'
    LOOP
        -- Set proper search path for each function
        EXECUTE format('ALTER FUNCTION %I SET search_path = public, extensions', func_name);
    END LOOP;
END;
$$;

-- Create a secure function for handling design timestamps
CREATE OR REPLACE FUNCTION secure_update_design_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Create a secure function for handling order timestamps
CREATE OR REPLACE FUNCTION secure_update_order_timestamp()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, extensions
AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

-- Fix all marketplace table trigger functions
ALTER FUNCTION update_published_designs_updated_at() SET search_path = public, extensions;
ALTER FUNCTION update_design_reviews_updated_at() SET search_path = public, extensions;
ALTER FUNCTION update_cart_items_updated_at() SET search_path = public, extensions;
ALTER FUNCTION update_orders_updated_at() SET search_path = public, extensions;
ALTER FUNCTION generate_slug(TEXT) SET search_path = public, extensions;
ALTER FUNCTION set_published_design_slug() SET search_path = public, extensions;
ALTER FUNCTION update_design_stats() SET search_path = public, extensions;

-- Document the security fixes
COMMENT ON FUNCTION update_publications_updated_at() IS 'Security-hardened function for updating publication timestamps';
COMMENT ON FUNCTION update_updated_at_column() IS 'Security-hardened function for updating general timestamps';
COMMENT ON FUNCTION secure_update_design_timestamp() IS 'Security-hardened function for updating design timestamps';
COMMENT ON FUNCTION secure_update_order_timestamp() IS 'Security-hardened function for updating order timestamps';