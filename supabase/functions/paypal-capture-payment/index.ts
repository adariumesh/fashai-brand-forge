// PayPal Payment Capture - Server-side only
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'

const PAYPAL_CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID')
const PAYPAL_CLIENT_SECRET = Deno.env.get('PAYPAL_CLIENT_SECRET')
const PAYPAL_ENVIRONMENT = Deno.env.get('PAYPAL_ENVIRONMENT') || 'sandbox'

const PAYPAL_BASE_URL = PAYPAL_ENVIRONMENT === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com'

async function getPayPalAccessToken(): Promise<string> {
  if (!PAYPAL_CLIENT_ID || !PAYPAL_CLIENT_SECRET) {
    throw new Error('PayPal credentials not configured')
  }

  const response = await fetch(`${PAYPAL_BASE_URL}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      'Authorization': `Basic ${btoa(`${PAYPAL_CLIENT_ID}:${PAYPAL_CLIENT_SECRET}`)}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials'
  })

  if (!response.ok) {
    throw new Error(`PayPal auth failed: ${response.status}`)
  }

  const data = await response.json()
  return data.access_token
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    if (req.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: corsHeaders })
    }

    const { orderId } = await req.json()
    
    if (!orderId) {
      return new Response(
        JSON.stringify({ error: 'Missing orderId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get PayPal access token
    const accessToken = await getPayPalAccessToken()

    console.log('Capturing PayPal payment for order:', orderId)

    const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders/${orderId}/capture`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'PayPal-Request-Id': `capture-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      }
    })

    const responseData = await response.json()

    if (!response.ok) {
      console.error('PayPal capture error:', responseData)
      throw new Error(`PayPal capture error: ${responseData.message || response.statusText}`)
    }

    console.log('PayPal payment captured successfully:', responseData)

    const purchase_unit = responseData.purchase_units?.[0]
    const capture = purchase_unit?.payments?.captures?.[0]

    if (capture?.status === 'COMPLETED') {
      // Parse custom metadata
      let metadata = {}
      try {
        metadata = JSON.parse(purchase_unit.custom_id || '{}')
      } catch (e) {
        console.warn('Could not parse custom metadata:', purchase_unit.custom_id)
      }

      return new Response(
        JSON.stringify({
          success: true,
          orderId: responseData.id,
          paymentId: capture.id,
          status: 'completed',
          amount: Math.round(parseFloat(capture.amount.value) * 100), // Convert to cents
          currency: capture.amount.currency_code,
          customerEmail: responseData.payer?.email_address,
          metadata,
          rawResponse: responseData
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    } else {
      return new Response(
        JSON.stringify({
          success: false,
          orderId: responseData.id,
          status: 'failed',
          amount: 0,
          currency: 'USD',
          errorMessage: `Payment capture failed: ${capture?.status || 'unknown'}`
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

  } catch (error) {
    console.error('PayPal capture error:', error)
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})