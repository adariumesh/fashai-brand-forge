// Utility to help users identify and clean up broken/expired assets
import { supabase } from '@/integrations/supabase/client';

export interface BrokenAssetReport {
  totalAssets: number;
  brokenAssets: number;
  workingAssets: number;
  brokenAssetIds: string[];
}

/**
 * Check which assets have broken/expired URLs
 */
export async function checkAssetHealth(userId: string): Promise<BrokenAssetReport> {
  try {
    // Get all user assets
    const { data: assets, error } = await supabase
      .from('assets')
      .select('id, url, name')
      .eq('user_id', userId)
      .eq('status', 'active');

    if (error) throw error;

    if (!assets || assets.length === 0) {
      return {
        totalAssets: 0,
        brokenAssets: 0,
        workingAssets: 0,
        brokenAssetIds: []
      };
    }

    console.log(`🔍 Checking health of ${assets.length} assets...`);
    
    const brokenAssetIds: string[] = [];
    
    // Check each asset URL (using Promise.allSettled to handle failures gracefully)
    const healthChecks = assets.map(async (asset) => {
      try {
        const response = await fetch(asset.url, { 
          method: 'HEAD', // Just check if URL exists, don't download
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });
        
        if (!response.ok) {
          brokenAssetIds.push(asset.id);
          console.log(`❌ Broken: ${asset.name} (${response.status})`);
          return false;
        }
        
        console.log(`✅ Working: ${asset.name}`);
        return true;
      } catch (error) {
        brokenAssetIds.push(asset.id);
        console.log(`❌ Broken: ${asset.name} (${error instanceof Error ? error.message : 'Unknown error'})`);
        return false;
      }
    });

    const results = await Promise.allSettled(healthChecks);
    const workingCount = results.filter(r => r.status === 'fulfilled' && r.value === true).length;

    return {
      totalAssets: assets.length,
      brokenAssets: brokenAssetIds.length,
      workingAssets: workingCount,
      brokenAssetIds
    };

  } catch (error) {
    console.error('Failed to check asset health:', error);
    throw error;
  }
}

/**
 * Mark broken assets as expired in the database
 */
export async function markBrokenAssetsAsExpired(brokenAssetIds: string[]): Promise<number> {
  if (brokenAssetIds.length === 0) return 0;

  try {
    const { error } = await supabase
      .from('assets')
      .update({ 
        status: 'expired',
        updated_at: new Date().toISOString()
      })
      .in('id', brokenAssetIds);

    if (error) throw error;

    console.log(`🗑️ Marked ${brokenAssetIds.length} broken assets as expired`);
    return brokenAssetIds.length;

  } catch (error) {
    console.error('Failed to mark broken assets as expired:', error);
    throw error;
  }
}

/**
 * Complete asset cleanup workflow
 */
export async function cleanupBrokenAssets(userId: string): Promise<BrokenAssetReport> {
  console.log('🧹 Starting asset cleanup process...');
  
  // Step 1: Check asset health
  const report = await checkAssetHealth(userId);
  
  console.log('📊 Asset Health Report:', {
    total: report.totalAssets,
    working: report.workingAssets,
    broken: report.brokenAssets,
    brokenIds: report.brokenAssetIds
  });

  // Step 2: Mark broken assets as expired (don't delete, just hide from library)
  if (report.brokenAssetIds.length > 0) {
    await markBrokenAssetsAsExpired(report.brokenAssetIds);
    console.log(`✅ Cleanup complete: ${report.brokenAssets} assets marked as expired`);
  } else {
    console.log('✅ No broken assets found - all URLs are working!');
  }

  return report;
}

/**
 * Get user-friendly cleanup summary
 */
export function getCleanupSummary(report: BrokenAssetReport): string {
  if (report.totalAssets === 0) {
    return "No assets found in your library.";
  }

  if (report.brokenAssets === 0) {
    return `Great! All ${report.totalAssets} assets are working perfectly.`;
  }

  const percentage = Math.round((report.brokenAssets / report.totalAssets) * 100);
  
  return `Found ${report.brokenAssets} expired assets out of ${report.totalAssets} total (${percentage}%). These have been hidden from your library. Generate new assets to replace them.`;
}

// Export for use in components
export default {
  checkAssetHealth,
  markBrokenAssetsAsExpired,
  cleanupBrokenAssets,
  getCleanupSummary
};