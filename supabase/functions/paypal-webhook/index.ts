import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient, SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

// PayPal webhook event interface
interface PayPalWebhookEvent {
  id: string
  event_type: string
  resource_type: string
  resource: {
    id: string
    amount?: {
      value: string
      currency_code: string
    }
    status?: string
    custom_id?: string
    purchase_units?: Array<{
      custom_id: string
      amount: {
        value: string
        currency_code: string
      }
      payments?: {
        captures?: Array<{
          id: string
          status: string
          amount: {
            value: string
            currency_code: string
          }
        }>
      }
    }>
  }
  summary: string
  create_time: string
  resource_version: string
  event_version: string
  links: Array<{
    href: string
    rel: string
    method: string
  }>
}

// PayPal webhook signature verification
async function verifyPayPalSignature(params: {
  webhookSignature: string | null
  webhookId: string | null
  webhookTimestamp: string | null
  webhookEvent: string
}): Promise<boolean> {
  const { webhookSignature, webhookId, webhookTimestamp, webhookEvent } = params
  
  // Check if required headers are present
  if (!webhookSignature || !webhookId || !webhookTimestamp) {
    console.error('Missing required PayPal webhook headers')
    return false
  }
  
  // SECURITY: Never skip signature verification in any environment
  // This prevents webhook injection attacks
  // if (Deno.env.get('DENO_ENV') === 'development') {
  //   console.log('Development mode: skipping PayPal signature verification')
  //   return true
  // }
  
  // Get PayPal webhook verification credentials
  const paypalWebhookId = Deno.env.get('PAYPAL_WEBHOOK_ID')
  const paypalClientId = Deno.env.get('PAYPAL_CLIENT_ID')
  const paypalClientSecret = Deno.env.get('PAYPAL_CLIENT_SECRET')
  
  if (!paypalWebhookId || !paypalClientId || !paypalClientSecret) {
    console.error('PayPal webhook verification credentials not configured')
    return false
  }
  
  try {
    // Get PayPal access token
    const authResponse = await fetch('https://api.sandbox.paypal.com/v1/oauth2/token', {
      method: 'POST',
      headers: {
        'Accept': 'application/json',
        'Accept-Language': 'en_US',
        'Authorization': `Basic ${btoa(`${paypalClientId}:${paypalClientSecret}`)}`,
        'Content-Type': 'application/x-www-form-urlencoded'
      },
      body: 'grant_type=client_credentials'
    })
    
    if (!authResponse.ok) {
      console.error('Failed to get PayPal access token')
      return false
    }
    
    const authData = await authResponse.json()
    const accessToken = authData.access_token
    
    // Verify webhook signature
    const verifyResponse = await fetch('https://api.sandbox.paypal.com/v1/notifications/verify-webhook-signature', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        transmission_id: webhookId,
        transmission_time_stamp: webhookTimestamp,
        cert_id: webhookSignature.split('=')[1]?.split(',')[0], // Extract cert ID from signature
        auth_algo: 'SHA256withRSA',
        transmission_sig: webhookSignature,
        webhook_id: paypalWebhookId,
        webhook_event: JSON.parse(webhookEvent)
      })
    })
    
    if (!verifyResponse.ok) {
      console.error('PayPal webhook signature verification failed')
      return false
    }
    
    const verifyData = await verifyResponse.json()
    return verifyData.verification_status === 'SUCCESS'
    
  } catch (error) {
    console.error('Error verifying PayPal webhook signature:', error)
    return false
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Only accept POST requests
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { 
        status: 405, 
        headers: corsHeaders 
      })
    }

    // Get webhook payload and signature
    const webhookSignature = req.headers.get('PAYPAL-TRANSMISSION-SIG')
    const webhookId = req.headers.get('PAYPAL-TRANSMISSION-ID')
    const webhookTimestamp = req.headers.get('PAYPAL-TRANSMISSION-TIME')
    const webhookEvent: PayPalWebhookEvent = await req.json()

    console.log('PayPal webhook received:', {
      eventType: webhookEvent.event_type,
      resourceType: webhookEvent.resource_type,
      resourceId: webhookEvent.resource.id,
      webhookId,
      webhookTimestamp
    })

    // Verify webhook signature (critical for security)
    const isSignatureValid = await verifyPayPalSignature({
      webhookSignature,
      webhookId,
      webhookTimestamp,
      webhookEvent: JSON.stringify(webhookEvent)
    })
    
    if (!isSignatureValid) {
      console.error('PayPal webhook signature verification failed')
      return new Response('Unauthorized', { 
        status: 401, 
        headers: corsHeaders 
      })
    }

    // Create Supabase client
    const supabase = createSupabaseClient(req)

    // Handle different PayPal events
    switch (webhookEvent.event_type) {
      case 'CHECKOUT.ORDER.APPROVED':
        await handleOrderApproved(supabase, webhookEvent)
        break
      
      case 'CHECKOUT.ORDER.COMPLETED':
      case 'PAYMENT.CAPTURE.COMPLETED':
        await handlePaymentCompleted(supabase, webhookEvent)
        break
      
      case 'PAYMENT.CAPTURE.DENIED':
      case 'PAYMENT.CAPTURE.DECLINED':
        await handlePaymentFailed(supabase, webhookEvent)
        break
      
      case 'PAYMENT.CAPTURE.REFUNDED':
        await handlePaymentRefunded(supabase, webhookEvent)
        break
      
      default:
        console.log('Unhandled PayPal event type:', webhookEvent.event_type)
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        message: 'Webhook processed successfully',
        eventType: webhookEvent.event_type
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('PayPal webhook error:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Webhook processing failed',
        details: error.message
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})

async function handleOrderApproved(supabase: SupabaseClient, event: PayPalWebhookEvent) {
  console.log('Processing order approval:', event.resource.id)
  
  // Update order status to approved
  const { error } = await supabase
    .from('orders')
    .update({
      status: 'approved',
      paypal_order_id: event.resource.id,
      updated_at: new Date().toISOString()
    })
    .eq('paypal_order_id', event.resource.id)

  if (error) {
    console.error('Failed to update order status:', error)
  }
}

async function handlePaymentCompleted(supabase: SupabaseClient, event: PayPalWebhookEvent) {
  console.log('Processing payment completion:', event.resource.id)
  
  try {
    // Extract order information from custom_id
    let orderMetadata: Record<string, unknown> = {}
    const customId = event.resource.custom_id || event.resource.purchase_units?.[0]?.custom_id
    
    if (customId) {
      try {
        orderMetadata = JSON.parse(customId)
      } catch (e) {
        console.warn('Could not parse custom_id:', customId)
      }
    }

    // Get payment amount
    const amount = event.resource.amount?.value || event.resource.purchase_units?.[0]?.amount?.value || '0'
    const currency = event.resource.amount?.currency_code || event.resource.purchase_units?.[0]?.amount?.currency_code || 'USD'

    // Update order status to completed
    const { error } = await supabase
      .from('orders')
      .update({
        status: 'completed',
        payment_status: 'paid',
        paypal_payment_id: event.resource.id,
        total_amount: parseFloat(amount),
        currency: currency,
        payment_completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      })
      .eq('paypal_order_id', event.resource.id)

    if (error) {
      console.error('Failed to update order payment status:', error)
      return
    }

    // If this is a marketplace purchase, process creator payout
    if (orderMetadata && orderMetadata.orderType === 'marketplace_purchase') {
      await processCreatorPayout(supabase, {
        orderId: event.resource.id,
        creatorId: orderMetadata.creatorId,
        designId: orderMetadata.designId,
        amount: parseFloat(amount),
        currency: currency
      })
    }

  } catch (error) {
    console.error('Error processing payment completion:', error)
  }
}

async function handlePaymentFailed(supabase: SupabaseClient, event: PayPalWebhookEvent) {
  console.log('Processing payment failure:', event.resource.id)
  
  // Update order status to failed
  const { error } = await supabase
    .from('orders')
    .update({
      status: 'failed',
      payment_status: 'failed',
      paypal_payment_id: event.resource.id,
      updated_at: new Date().toISOString()
    })
    .eq('paypal_order_id', event.resource.id)

  if (error) {
    console.error('Failed to update order failure status:', error)
  }
}

async function handlePaymentRefunded(supabase: SupabaseClient, event: PayPalWebhookEvent) {
  console.log('Processing payment refund:', event.resource.id)
  
  // Update order status to refunded
  const { error } = await supabase
    .from('orders')
    .update({
      status: 'refunded',
      payment_status: 'refunded',
      refund_amount: parseFloat(event.resource.amount?.value || '0'),
      refunded_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    })
    .eq('paypal_payment_id', event.resource.id)

  if (error) {
    console.error('Failed to update refund status:', error)
  }
}

async function processCreatorPayout(supabase: SupabaseClient, paymentData: {
  orderId: string
  creatorId: string
  designId: string
  amount: number
  currency: string
}) {
  console.log('Processing creator payout:', paymentData)
  
  try {
    // Calculate creator earnings (75% of total, 25% platform fee)
    const platformFeeRate = 0.25
    const creatorEarnings = paymentData.amount * (1 - platformFeeRate)
    
    // Get creator information
    const { data: creator, error: creatorError } = await supabase
      .from('profiles')
      .select('email, paypal_email')
      .eq('id', paymentData.creatorId)
      .single()

    if (creatorError || !creator) {
      console.error('Creator not found:', paymentData.creatorId)
      return
    }

    // Record the payout in database
    const { error: payoutError } = await supabase
      .from('creator_payouts')
      .insert({
        creator_id: paymentData.creatorId,
        order_id: paymentData.orderId,
        design_id: paymentData.designId,
        amount: Math.round(creatorEarnings * 100), // Store in cents
        currency: paymentData.currency,
        platform_fee: Math.round(paymentData.amount * platformFeeRate * 100),
        status: 'pending',
        payout_email: creator.paypal_email || creator.email,
        created_at: new Date().toISOString()
      })

    if (payoutError) {
      console.error('Failed to record creator payout:', payoutError)
    } else {
      console.log('Creator payout recorded successfully')
    }

    // TODO: Implement actual PayPal Mass Payments API call
    // This would be done via the PayPal provider's payoutToCreator method
    
  } catch (error) {
    console.error('Error processing creator payout:', error)
  }
}