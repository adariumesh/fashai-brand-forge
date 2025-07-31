-- Temporarily disable RLS to populate catalog
-- Run this in Supabase SQL Editor to allow catalog population

-- Disable RLS temporarily  
ALTER TABLE printify_product_cache DISABLE ROW LEVEL SECURITY;

-- After running the catalog updater, re-enable RLS by running:
-- ALTER TABLE printify_product_cache ENABLE ROW LEVEL SECURITY;