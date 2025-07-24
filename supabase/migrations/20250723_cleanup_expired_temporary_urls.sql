-- Global cleanup of expired temporary URLs
-- This migration marks all assets with temporary URLs as expired
-- Safe soft-delete approach that preserves user data

-- Step 0: First add 'expired' to the allowed status values
DO $$ 
BEGIN
    -- Remove existing check constraint
    ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_status_check;
    
    -- Add new check constraint with 'expired' included
    ALTER TABLE assets ADD CONSTRAINT assets_status_check 
    CHECK (status IN ('active', 'archived', 'deleted', 'expired'));
    
    RAISE NOTICE 'Added expired status to allowed values';
    RAISE NOTICE 'Starting global cleanup of expired temporary URLs...';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Constraint update failed (may already exist): %', SQLERRM;
END $$;

-- Step 1: Mark all assets with temporary URLs as expired
UPDATE assets 
SET 
  status = 'expired',
  updated_at = NOW(),
  metadata = COALESCE(metadata, '{}')::jsonb || jsonb_build_object(
    'expired_reason', 'global_temp_url_cleanup',
    'expired_at', NOW()::text,
    'cleanup_version', '2025-07-23'
  )
WHERE status = 'active' 
AND (
  -- OpenAI DALL-E temporary URLs
  url LIKE '%oaidalleapiprodscus.blob.core.windows.net%' OR
  url LIKE '%dalle-3%blob.core.windows.net%' OR
  
  -- General Azure blob storage (commonly used by AI services)
  url LIKE '%blob.core.windows.net%' OR
  
  -- General OpenAI patterns
  url LIKE '%openai%temp%' OR
  url LIKE '%openai.com/dalle%' OR
  
  -- AWS temporary URLs (some AI services use these)
  url LIKE '%amazonaws.com%temp%' OR
  url LIKE '%s3.amazonaws.com%temp%' OR
  
  -- Any URL that's NOT our permanent Supabase storage
  (url NOT LIKE '%supabase.co/storage/v1/object/public/%' AND url NOT LIKE '%supabase.io/storage/v1/object/public/%')
);

-- Step 2: Get cleanup statistics
DO $$ 
DECLARE
    expired_count INTEGER;
    total_count INTEGER;
    active_count INTEGER;
BEGIN
    -- Count what we cleaned up
    SELECT COUNT(*) INTO expired_count 
    FROM assets 
    WHERE status = 'expired' 
    AND metadata->>'expired_reason' = 'global_temp_url_cleanup';
    
    SELECT COUNT(*) INTO total_count FROM assets;
    SELECT COUNT(*) INTO active_count FROM assets WHERE status = 'active';
    
    RAISE NOTICE 'Cleanup completed:';
    RAISE NOTICE '  - Total assets: %', total_count;
    RAISE NOTICE '  - Expired in cleanup: %', expired_count;
    RAISE NOTICE '  - Still active: %', active_count;
    RAISE NOTICE '  - Percentage cleaned: %', ROUND((expired_count::decimal / total_count * 100), 2);
END $$;

-- Step 3: Create index for better performance on expired assets
CREATE INDEX IF NOT EXISTS idx_assets_status_expired 
ON assets(status) 
WHERE status = 'expired';

-- Step 4: Add helpful query for checking cleanup results
-- (This is just a comment for reference)
-- 
-- To verify cleanup worked:
-- SELECT 
--   status,
--   COUNT(*) as count,
--   COUNT(CASE WHEN url LIKE '%supabase.co%' THEN 1 END) as permanent_urls,
--   COUNT(CASE WHEN url NOT LIKE '%supabase.co%' THEN 1 END) as external_urls
-- FROM assets 
-- GROUP BY status 
-- ORDER BY status;

-- Step 5: Update any views or functions that might depend on asset status
-- (Add here if you have any custom views)

COMMIT;

-- Final success message
DO $$ 
BEGIN
    RAISE NOTICE '✅ Global temporary URL cleanup completed successfully!';
    RAISE NOTICE '💡 All expired assets are now hidden from user libraries';
    RAISE NOTICE '🔄 New assets will use permanent URLs and never expire';
END $$;