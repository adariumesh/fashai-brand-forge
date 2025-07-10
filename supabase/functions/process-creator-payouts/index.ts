import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

// PayPal Mass Payments API interfaces
interface PayPalPayoutRequest {
  sender_batch_header: {
    sender_batch_id: string
    email_subject: string
    email_message: string
  }
  items: Array<{
    recipient_type: 'EMAIL'
    amount: {
      value: string
      currency: string
    }
    receiver: string
    note: string
    sender_item_id: string
  }>
}

interface PayPalPayoutResponse {
  batch_header: {
    payout_batch_id: string
    batch_status: string
    time_created: string
  }
  links: Array<{
    href: string
    rel: string
    method: string
  }>
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Get auth user (admin check)
    const supabase = createSupabaseClient(req)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check if user is admin (you should implement proper role checking)
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single()

    if (!profile || profile.role !== 'admin') {
      return new Response(
        JSON.stringify({ error: 'Admin access required' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get request parameters
    const { searchParams } = new URL(req.url)
    const processAll = searchParams.get('processAll') === 'true'
    const creatorId = searchParams.get('creatorId')
    const minAmount = parseFloat(searchParams.get('minAmount') || '1000') // $10.00 minimum

    console.log('Processing creator payouts:', { processAll, creatorId, minAmount })

    // Get pending payouts
    let payoutsQuery = supabase
      .from('creator_payouts')
      .select(`
        id,
        creator_id,
        design_id,
        order_id,
        amount,
        currency,
        payout_email,
        created_at,
        profiles:creator_id (
          full_name,
          email,
          paypal_email
        )
      `)
      .eq('status', 'pending')
      .gte('amount', minAmount)

    if (creatorId) {
      payoutsQuery = payoutsQuery.eq('creator_id', creatorId)
    }

    const { data: pendingPayouts, error: payoutsError } = await payoutsQuery

    if (payoutsError) {
      console.error('Error fetching pending payouts:', payoutsError)
      return new Response(
        JSON.stringify({ error: 'Failed to fetch pending payouts' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    if (!pendingPayouts || pendingPayouts.length === 0) {
      return new Response(
        JSON.stringify({ 
          success: true, 
          message: 'No pending payouts found',
          processedCount: 0
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Group payouts by creator to batch them
    const payoutsByCreator = new Map<string, typeof pendingPayouts>()
    
    pendingPayouts.forEach(payout => {
      const creatorId = payout.creator_id
      if (!payoutsByCreator.has(creatorId)) {
        payoutsByCreator.set(creatorId, [])
      }
      payoutsByCreator.get(creatorId)?.push(payout)
    })

    let totalProcessed = 0
    const processingResults = []

    // Process payouts for each creator
    for (const [creatorId, creatorPayouts] of payoutsByCreator) {
      try {
        const result = await processCreatorPayouts(supabase, creatorPayouts)
        processingResults.push(result)
        totalProcessed += result.itemsProcessed || 0
      } catch (error) {
        console.error(`Failed to process payouts for creator ${creatorId}:`, error)
        processingResults.push({
          creatorId,
          success: false,
          error: error.message,
          itemsProcessed: 0
        })
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        message: `Processed ${totalProcessed} payouts for ${payoutsByCreator.size} creators`,
        processedCount: totalProcessed,
        creatorsProcessed: payoutsByCreator.size,
        results: processingResults
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('Error in process-creator-payouts function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        details: error.message
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  }
})

async function processCreatorPayouts(supabase: SupabaseClient, creatorPayouts: Record<string, unknown>[]) {
  const creator = creatorPayouts[0]
  const creatorId = creator.creator_id
  const creatorProfile = creator.profiles

  console.log(`Processing ${creatorPayouts.length} payouts for creator ${creatorId}`)

  // Calculate total payout amount
  const totalAmount = creatorPayouts.reduce((sum, payout) => sum + payout.amount, 0)
  const payoutEmail = creatorProfile.paypal_email || creatorProfile.email

  if (!payoutEmail) {
    throw new Error(`No PayPal email found for creator ${creatorId}`)
  }

  // Create PayPal payout request
  const payoutRequest: PayPalPayoutRequest = {
    sender_batch_header: {
      sender_batch_id: `creator-payout-${creatorId}-${Date.now()}`,
      email_subject: `You've received a payment from Fashai Brand Forge`,
      email_message: `Congratulations! You've earned $${(totalAmount / 100).toFixed(2)} from your design sales on Fashai Brand Forge.`
    },
    items: [{
      recipient_type: 'EMAIL',
      amount: {
        value: (totalAmount / 100).toFixed(2), // Convert cents to dollars
        currency: creatorPayouts[0].currency || 'USD'
      },
      receiver: payoutEmail,
      note: `Fashai Brand Forge creator earnings for ${creatorPayouts.length} order(s)`,
      sender_item_id: `batch-${creatorId}-${Date.now()}`
    }]
  }

  // Send payout via PayPal API
  const paypalResult = await sendPayPalPayout(payoutRequest)

  if (!paypalResult.success) {
    throw new Error(paypalResult.error)
  }

  // Update payout records in database
  const payoutIds = creatorPayouts.map(p => p.id)
  const { error: updateError } = await supabase
    .from('creator_payouts')
    .update({
      status: 'processing',
      paypal_batch_id: paypalResult.batchId,
      processed_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .in('id', payoutIds)

  if (updateError) {
    console.error('Failed to update payout records:', updateError)
    throw new Error('Failed to update payout records')
  }

  return {
    creatorId,
    creatorName: creatorProfile.full_name,
    creatorEmail: payoutEmail,
    success: true,
    totalAmount: totalAmount / 100,
    currency: creatorPayouts[0].currency || 'USD',
    itemsProcessed: creatorPayouts.length,
    paypalBatchId: paypalResult.batchId
  }
}

async function sendPayPalPayout(payoutRequest: PayPalPayoutRequest): Promise<{
  success: boolean
  batchId?: string
  error?: string
}> {
  try {
    // Get PayPal access token
    const tokenResponse = await getPayPalAccessToken()
    if (!tokenResponse.success) {
      return { success: false, error: tokenResponse.error }
    }

    // Send payout request
    const response = await fetch(
      `${getPayPalBaseURL()}/v1/payments/payouts`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${tokenResponse.accessToken}`,
          'Content-Type': 'application/json',
          'PayPal-Request-Id': `payout-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
        },
        body: JSON.stringify(payoutRequest)
      }
    )

    if (!response.ok) {
      const errorData = await response.json()
      console.error('PayPal payout error:', errorData)
      return { 
        success: false, 
        error: `PayPal payout failed: ${errorData.message || response.statusText}` 
      }
    }

    const payoutResponse: PayPalPayoutResponse = await response.json()
    
    return {
      success: true,
      batchId: payoutResponse.batch_header.payout_batch_id
    }

  } catch (error) {
    console.error('PayPal payout request failed:', error)
    return { 
      success: false, 
      error: `PayPal payout request failed: ${error.message}` 
    }
  }
}

async function getPayPalAccessToken(): Promise<{
  success: boolean
  accessToken?: string
  error?: string
}> {
  try {
    const clientId = Deno.env.get('VITE_PAYPAL_CLIENT_ID')
    const clientSecret = Deno.env.get('VITE_PAYPAL_CLIENT_SECRET')

    if (!clientId || !clientSecret) {
      return { 
        success: false, 
        error: 'PayPal credentials not configured' 
      }
    }

    const response = await fetch(
      `${getPayPalBaseURL()}/v1/oauth2/token`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Basic ${btoa(`${clientId}:${clientSecret}`)}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: 'grant_type=client_credentials'
      }
    )

    if (!response.ok) {
      return { 
        success: false, 
        error: `PayPal auth failed: ${response.status}` 
      }
    }

    const data = await response.json()
    return { 
      success: true, 
      accessToken: data.access_token 
    }

  } catch (error) {
    return { 
      success: false, 
      error: `PayPal authentication failed: ${error.message}` 
    }
  }
}

function getPayPalBaseURL(): string {
  const environment = Deno.env.get('VITE_PAYPAL_ENVIRONMENT') || 'sandbox'
  return environment === 'production' 
    ? 'https://api-m.paypal.com' 
    : 'https://api-m.sandbox.paypal.com'
}