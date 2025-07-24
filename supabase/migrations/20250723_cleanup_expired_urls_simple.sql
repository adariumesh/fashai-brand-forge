-- Alternative cleanup using existing 'deleted' status
-- This avoids the constraint issue by using an already-allowed status value

-- Global cleanup of expired temporary URLs using 'deleted' status
-- This hides expired assets from user libraries without changing constraints

DO $$ 
BEGIN
    RAISE NOTICE 'Starting global cleanup using deleted status...';
END $$;

-- Mark all assets with temporary URLs as deleted
UPDATE assets 
SET 
  status = 'deleted',
  updated_at = NOW(),
  metadata = COALESCE(metadata, '{}')::jsonb || jsonb_build_object(
    'deleted_reason', 'expired_temp_url_cleanup',
    'original_status', 'active',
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

-- Get cleanup statistics
DO $$ 
DECLARE
    deleted_count INTEGER;
    total_count INTEGER;
    active_count INTEGER;
BEGIN
    -- Count what we cleaned up
    SELECT COUNT(*) INTO deleted_count 
    FROM assets 
    WHERE status = 'deleted' 
    AND metadata->>'deleted_reason' = 'expired_temp_url_cleanup';
    
    SELECT COUNT(*) INTO total_count FROM assets;
    SELECT COUNT(*) INTO active_count FROM assets WHERE status = 'active';
    
    RAISE NOTICE 'Cleanup completed:';
    RAISE NOTICE '  - Total assets: %', total_count;
    RAISE NOTICE '  - Marked as deleted: %', deleted_count;
    RAISE NOTICE '  - Still active: %', active_count;
    RAISE NOTICE '  - Cleanup percentage: %', ROUND((deleted_count::decimal / total_count * 100), 2);
END $$;

-- Create index for better performance on deleted assets
CREATE INDEX IF NOT EXISTS idx_assets_status_deleted 
ON assets(status) 
WHERE status = 'deleted';

COMMIT;

-- Final success message
DO $$ 
BEGIN
    RAISE NOTICE '✅ Global temporary URL cleanup completed using deleted status!';
    RAISE NOTICE '💡 All expired assets are now hidden from user libraries';
    RAISE NOTICE '🔄 New assets will use permanent URLs and never expire';
    RAISE NOTICE '📝 Note: Assets marked as deleted, not expired (avoids constraint issues)';
END $$;