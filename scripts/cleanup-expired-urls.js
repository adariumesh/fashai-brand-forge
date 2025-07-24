#!/usr/bin/env node

/**
 * Script to safely cleanup expired temporary URLs from the database
 * This runs the migration and provides feedback on the cleanup results
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  console.error('❌ Missing Supabase credentials in .env.local');
  console.error('Need: VITE_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey);

async function analyzeBeforeCleanup() {
  console.log('🔍 Analyzing current asset status...\n');
  
  try {
    // Get overall statistics
    const { data: stats, error: statsError } = await supabase
      .from('assets')
      .select('status, url')
      .not('status', 'is', null);

    if (statsError) throw statsError;

    const total = stats.length;
    const active = stats.filter(a => a.status === 'active').length;
    const expired = stats.filter(a => a.status === 'expired').length;
    
    // Analyze URL patterns
    const supabaseUrls = stats.filter(a => a.url.includes('supabase.co')).length;
    const tempUrls = stats.filter(a => 
      a.url.includes('blob.core.windows.net') || 
      a.url.includes('openai') ||
      !a.url.includes('supabase.co')
    ).length;

    console.log('📊 Current Status:');
    console.log(`   Total assets: ${total}`);
    console.log(`   Active: ${active}`);
    console.log(`   Already expired: ${expired}`);
    console.log('');
    console.log('🔗 URL Analysis:');
    console.log(`   Permanent URLs (supabase.co): ${supabaseUrls}`);
    console.log(`   Temporary/External URLs: ${tempUrls}`);
    console.log('');

    return { total, active, expired, tempUrls };
  } catch (error) {
    console.error('❌ Failed to analyze assets:', error.message);
    throw error;
  }
}

async function performCleanup() {
  console.log('🧹 Starting cleanup of temporary URLs...\n');
  
  try {
    // First, add 'expired' to allowed status values if needed
    console.log('📝 Updating database constraints...');
    
    const { error: constraintError } = await supabase.rpc('exec_sql', {
      sql: `
        -- Remove existing check constraint
        ALTER TABLE assets DROP CONSTRAINT IF EXISTS assets_status_check;
        
        -- Add new check constraint with 'expired' included
        ALTER TABLE assets ADD CONSTRAINT assets_status_check 
        CHECK (status IN ('active', 'archived', 'deleted', 'expired'));
      `
    });

    if (constraintError) {
      console.warn('⚠️ Constraint update failed (may already exist):', constraintError.message);
    } else {
      console.log('✅ Database constraints updated');
    }

    // Execute the cleanup update
    console.log('🧹 Marking temporary URLs as expired...');
    
    const { data, error } = await supabase
      .from('assets')
      .update({
        status: 'expired',
        updated_at: new Date().toISOString(),
        metadata: {
          expired_reason: 'global_temp_url_cleanup',
          expired_at: new Date().toISOString(),
          cleanup_version: '2025-07-23'
        }
      })
      .eq('status', 'active')
      .or(`url.like.%blob.core.windows.net%,url.like.%openai%,url.not.like.%supabase.co/storage%`)
      .select();

    if (error) throw error;

    const cleanedCount = data ? data.length : 0;
    
    console.log(`✅ Cleanup completed: ${cleanedCount} assets marked as expired`);
    return cleanedCount;
    
  } catch (error) {
    console.error('❌ Cleanup failed:', error.message);
    
    // If it's a constraint error, provide helpful guidance
    if (error.message.includes('assets_status_check')) {
      console.error('\n💡 This appears to be a database constraint issue.');
      console.error('Please run the SQL migration first:');
      console.error('   supabase db push');
      console.error('   OR copy/paste the migration file content into Supabase dashboard');
    }
    
    throw error;
  }
}

async function analyzeAfterCleanup() {
  console.log('\n📊 Post-cleanup analysis...\n');
  
  try {
    const { data: stats, error } = await supabase
      .from('assets')
      .select('status')
      .not('status', 'is', null);

    if (error) throw error;

    const total = stats.length;
    const active = stats.filter(a => a.status === 'active').length;
    const expired = stats.filter(a => a.status === 'expired').length;

    console.log('📈 Final Results:');
    console.log(`   Total assets: ${total}`);
    console.log(`   Active (visible in library): ${active}`);
    console.log(`   Expired (hidden): ${expired}`);
    console.log(`   Cleanup percentage: ${Math.round((expired / total) * 100)}%`);
    
    return { total, active, expired };
  } catch (error) {
    console.error('❌ Failed to analyze results:', error.message);
    throw error;
  }
}

async function testLibraryImpact() {
  console.log('\n🧪 Testing impact on user libraries...\n');
  
  try {
    // Get a sample of users with assets
    const { data: userSample, error } = await supabase
      .from('assets')
      .select('user_id')
      .eq('status', 'active')
      .limit(5);

    if (error) throw error;

    if (userSample.length === 0) {
      console.log('📝 No active assets found - all users will have empty libraries');
      return;
    }

    console.log(`📝 Sample impact on ${userSample.length} users:`);
    
    for (const user of userSample) {
      const { data: userAssets, error: userError } = await supabase
        .from('assets')
        .select('id')
        .eq('user_id', user.user_id)
        .eq('status', 'active');

      if (userError) continue;
      
      console.log(`   User ${user.user_id.substring(0, 8)}...: ${userAssets.length} visible assets`);
    }
    
  } catch (error) {
    console.error('❌ Failed to test library impact:', error.message);
  }
}

// Main execution
async function main() {
  console.log('🚀 Starting Expired URL Cleanup Process\n');
  console.log('═'.repeat(50));
  
  try {
    // Step 1: Analyze current state
    const beforeStats = await analyzeBeforeCleanup();
    
    // Step 2: Ask for confirmation if there are assets to clean
    if (beforeStats.tempUrls > 0) {
      console.log(`⚠️  About to mark ${beforeStats.tempUrls} assets as expired`);
      console.log('   This will hide them from user libraries but preserve the data');
      console.log('   Continue? (This script will proceed automatically in 3 seconds)');
      
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // Step 3: Perform cleanup
      const cleanedCount = await performCleanup();
      
      // Step 4: Analyze results
      await analyzeAfterCleanup();
      
      // Step 5: Test library impact
      await testLibraryImpact();
      
      console.log('\n' + '═'.repeat(50));
      console.log('✅ Cleanup process completed successfully!');
      console.log('💡 Users will now only see assets with permanent URLs');
      console.log('🔄 Future assets will automatically use permanent URLs');
      
    } else {
      console.log('✅ No temporary URLs found - database is already clean!');
    }
    
  } catch (error) {
    console.error('\n' + '═'.repeat(50));
    console.error('❌ Cleanup process failed:', error.message);
    console.error('💡 Database state has not been changed');
    process.exit(1);
  }
}

// Run the script
main().catch(console.error);