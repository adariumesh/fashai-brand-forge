import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.50.2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    const supabase = createClient(supabaseUrl, supabaseKey)

    const { action } = await req.json()

    if (!['enable', 'disable', 'status'].includes(action)) {
      throw new Error('Invalid action. Use: enable, disable, or status')
    }

    let result: any = {}

    if (action === 'enable') {
      console.log('🔄 Enabling cache automation...')
      
      // Schedule the cache refresh every 30 minutes
      const { data, error } = await supabase.rpc('sql', {
        query: `
          SELECT cron.schedule(
            'refresh-printify-cache',
            '*/30 * * * *', -- Every 30 minutes
            'SELECT refresh_printify_product_cache();'
          );
        `
      })

      if (error) {
        console.error('❌ Failed to enable automation:', error)
        throw new Error(`Failed to enable automation: ${error.message}`)
      }

      result = {
        success: true,
        message: 'Cache automation enabled (every 30 minutes)',
        status: 'enabled',
        schedule: '*/30 * * * *'
      }

    } else if (action === 'disable') {
      console.log('⏹️ Disabling cache automation...')
      
      // Unschedule the cache refresh
      const { data, error } = await supabase.rpc('sql', {
        query: `SELECT cron.unschedule('refresh-printify-cache');`
      })

      if (error) {
        console.error('❌ Failed to disable automation:', error)
        throw new Error(`Failed to disable automation: ${error.message}`)
      }

      result = {
        success: true,
        message: 'Cache automation disabled',
        status: 'disabled',
        schedule: null
      }

    } else if (action === 'status') {
      console.log('📊 Checking cache automation status...')
      
      // Check if the cron job exists
      const { data, error } = await supabase.rpc('sql', {
        query: `
          SELECT 
            jobname,
            schedule,
            active,
            jobid
          FROM cron.job 
          WHERE jobname = 'refresh-printify-cache';
        `
      })

      if (error) {
        console.error('❌ Failed to get status:', error)
        throw new Error(`Failed to get status: ${error.message}`)
      }

      const isActive = data && data.length > 0 && data[0].active
      
      result = {
        success: true,
        status: isActive ? 'enabled' : 'disabled',
        schedule: isActive ? data[0].schedule : null,
        job_details: data?.[0] || null,
        message: isActive 
          ? `Cache automation is enabled (${data[0].schedule})`
          : 'Cache automation is disabled'
      }
    }

    console.log(`✅ Cache automation ${action} completed:`, result)

    return new Response(JSON.stringify(result), {
      status: 200,
      headers: { 
        ...corsHeaders, 
        'Content-Type': 'application/json'
      }
    })

  } catch (error) {
    console.error('💥 Error in cache automation management:', error)
    
    return new Response(JSON.stringify({
      success: false,
      error: 'Cache automation management failed',
      details: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})