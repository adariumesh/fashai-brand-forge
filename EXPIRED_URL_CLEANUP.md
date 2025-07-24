# Expired URL Cleanup Guide

## Problem Solved
- **Issue**: OpenAI DALL-E URLs expire after 1-7 days, breaking user libraries
- **Solution**: Global cleanup + permanent URL system for future assets

## What This Does

### ✅ Safe Cleanup (Recommended)
- **Marks expired assets as inactive** (soft delete)
- **Preserves all user data** (prompts, metadata, names)  
- **Hides broken assets** from user libraries
- **Maintains database integrity** (no broken foreign keys)

## How to Run Cleanup

### Option 1A: Simple Migration (Recommended - No Constraint Issues)
```bash
# Apply the simple migration that uses existing 'deleted' status
# Copy content from: supabase/migrations/20250723_cleanup_expired_urls_simple.sql
# Run in Supabase SQL Editor
```

### Option 1B: Full Migration (Adds 'expired' status)
```bash
# Apply the full migration (requires constraint update)
supabase db push

# Or run migration manually in Supabase dashboard:
# Copy content from: supabase/migrations/20250723_cleanup_expired_temporary_urls.sql
```

### Option 2: Use Cleanup Script
```bash
# Install dependencies and run analysis
npm install
node scripts/cleanup-expired-urls.js
```

### Option 3: Manual SQL (Advanced Users)

#### Option 3A: Safe Manual SQL (No Constraint Issues)
```sql
-- Use existing 'deleted' status - works immediately
UPDATE assets 
SET 
  status = 'deleted',
  updated_at = NOW(),
  metadata = COALESCE(metadata, '{}')::jsonb || '{"deleted_reason": "expired_url_cleanup"}'::jsonb
WHERE status = 'active' 
AND url NOT LIKE '%supabase.co/storage/v1/object/public/%';
```

#### Option 3B: Full Manual SQL (Requires Constraint Update First)
```sql
-- First, update the constraint:
ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_status_check;
ALTER TABLE assets ADD CONSTRAINT assets_status_check 
CHECK (status IN ('active', 'archived', 'deleted', 'expired'));

-- Then run the cleanup:
UPDATE assets 
SET 
  status = 'expired',
  updated_at = NOW(),
  metadata = COALESCE(metadata, '{}')::jsonb || '{"expired_reason": "manual_cleanup"}'::jsonb
WHERE status = 'active' 
AND url NOT LIKE '%supabase.co/storage/v1/object/public/%';
```

## What Gets Cleaned Up

### URLs That Will Be Marked as Expired:
- ✅ `https://oaidalleapiprodscus.blob.core.windows.net/...` (OpenAI DALL-E)
- ✅ `https://dalle-3.blob.core.windows.net/...` (OpenAI variants)
- ✅ `https://amazonaws.com/.../temp/...` (AWS temporary)
- ✅ Any URL not matching permanent Supabase pattern

### URLs That Will Stay Active:
- ✅ `https://[project].supabase.co/storage/v1/object/public/...` (Permanent)

## Expected Results

### Before Cleanup:
```
Total assets: 150
Active: 150
Expired: 0
Broken images in library: ~80-90%
```

### After Cleanup:
```
Total assets: 150
Active: 25 (only permanent URLs)
Expired: 125 (hidden from library)
Broken images in library: 0%
```

## User Impact

### ✅ Positive Changes:
- **Clean library experience** - no more broken image placeholders
- **Fast loading** - no waiting for expired URLs to timeout
- **Professional appearance** - only working assets visible
- **Future-proof** - new assets automatically use permanent URLs

### 📋 What Users Will Notice:
- **Library looks smaller** - only assets with permanent URLs visible
- **All images load instantly** - no more broken placeholders
- **"Fix Broken" button works better** - fewer issues to fix

## Prevention (Already Implemented)

### For New Assets:
- ✅ **Automatic permanent URL conversion** in `Design.tsx`
- ✅ **Edge function optimization** for reliable storage
- ✅ **No more temporary URL saving** to database

### For Existing Workflow:
- ✅ **Library queries filter expired assets** automatically
- ✅ **Canvas overlay shows only working assets**
- ✅ **Error handling for broken selections**

## Rollback (If Needed)

### To Restore Assets (Emergency Only):
```sql
-- CAREFUL: This will bring back broken images
UPDATE assets 
SET status = 'active' 
WHERE metadata->>'expired_reason' = 'global_temp_url_cleanup';
```

## Monitoring

### Check Cleanup Success:
```sql
-- View cleanup results
SELECT 
  status,
  COUNT(*) as count,
  COUNT(CASE WHEN url LIKE '%supabase.co%' THEN 1 END) as permanent_urls
FROM assets 
GROUP BY status;
```

### Find Users Most Affected:
```sql
-- Users who lost the most assets
SELECT 
  user_id,
  COUNT(CASE WHEN status = 'expired' THEN 1 END) as expired_assets,
  COUNT(CASE WHEN status = 'active' THEN 1 END) as active_assets
FROM assets 
GROUP BY user_id 
ORDER BY expired_assets DESC 
LIMIT 10;
```

---

## Summary

This cleanup provides a **clean slate** for your application:
- ✅ **Problem solved**: No more expired URL issues
- ✅ **User experience**: Professional, fast-loading libraries  
- ✅ **Future-proof**: All new assets use permanent URLs
- ✅ **Data preservation**: Nothing lost, just organized better

**Result**: Your app now handles images like Instagram, Pinterest, and other professional platforms - no URL expiry tracking needed!