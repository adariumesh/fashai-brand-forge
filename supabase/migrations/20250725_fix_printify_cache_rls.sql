-- Fix RLS policies for printify_product_cache to allow service role INSERT/UPDATE operations

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Public read access for product cache" ON printify_product_cache;
DROP POLICY IF EXISTS "Service role full access for product cache" ON printify_product_cache;

-- Create policy for public read access (products are public)
CREATE POLICY "Public read access for product cache" 
ON printify_product_cache FOR SELECT 
TO PUBLIC 
USING (true);

-- Create policy for service role to have full access (needed for catalog updates)
CREATE POLICY "Service role full access for product cache"
ON printify_product_cache FOR ALL
TO service_role
USING (true)
WITH CHECK (true);

-- Also grant explicit permissions to service role
GRANT ALL ON printify_product_cache TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO service_role;