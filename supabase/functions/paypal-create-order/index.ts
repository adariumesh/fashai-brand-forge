// PayPal Order Creation - Server-side only
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { corsHeaders } from '../_shared/cors.ts'

const PAYPAL_CLIENT_ID = Deno.env.get('PAYPAL_CLIENT_ID')
const PAYPAL_CLIENT_SECRET = Deno.env.get('PAYPAL_CLIENT_SECRET')
const PAYPAL_ENVIRONMENT = Deno.env.get('PAYPAL_ENVIRONMENT') || 'sandbox'

const PAYPAL_BASE_URL = PAYPAL_ENVIRONMENT === 'production' 
  ? 'https://api-m.paypal.com' 
  : 'https://api-m.sandbox.paypal.com'

interface PayPalOrderRequest {
  intent: 'CAPTURE'
  purchase_units: Array<{
    reference_id: string
    description: string
    amount: {
      currency_code: string
      value: string
      breakdown: {
        item_total: {
          currency_code: string
          value: string
        }
      }
    }
    items: Array<{
      name: string
      description: string
      unit_amount: {
        currency_code: string
        value: string
      }
      quantity: string
      category: 'DIGITAL_GOODS' | 'PHYSICAL_GOODS'
    }>
    custom_id: string
  }>
  payment_source?: {
    paypal?: {
      experience_context?: {
        brand_name: string
        shipping_preference: 'NO_SHIPPING' | 'SET_PROVIDED_ADDRESS'
        user_action: 'PAY_NOW' | 'CONTINUE'
        return_url: string
        cancel_url: string
      }
    }
  }
}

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

    const orderData = await req.json()
    
    // Validate required fields
    if (!orderData.amount || !orderData.items || !orderData.orderId) {
      return new Response(
        JSON.stringify({ error: 'Missing required fields: amount, items, orderId' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get PayPal access token
    const accessToken = await getPayPalAccessToken()

    // Create PayPal order
    const paypalOrder: PayPalOrderRequest = {
      intent: 'CAPTURE',
      purchase_units: [{
        reference_id: orderData.orderId,
        description: `Fashai Brand Forge - ${orderData.items[0]?.name || 'Custom Design'}`,
        amount: {
          currency_code: orderData.amount.currency,
          value: (orderData.amount.total / 100).toFixed(2),
          breakdown: {
            item_total: {
              currency_code: orderData.amount.currency,
              value: (orderData.amount.total / 100).toFixed(2)
            }
          }
        },
        items: orderData.items.map((item: any) => ({
          name: item.name.substring(0, 127),
          description: item.description?.substring(0, 127) || '',
          unit_amount: {
            currency_code: orderData.amount.currency,
            value: (item.unit_amount / 100).toFixed(2)
          },
          quantity: item.quantity.toString(),
          category: item.category || 'PHYSICAL_GOODS'
        })),
        custom_id: JSON.stringify({
          orderId: orderData.orderId,
          designId: orderData.metadata?.designId,
          userId: orderData.metadata?.userId,
          orderType: orderData.metadata?.orderType
        })
      }],
      payment_source: {
        paypal: {
          experience_context: {
            brand_name: 'Fashai Brand Forge',
            shipping_preference: 'NO_SHIPPING',
            user_action: 'PAY_NOW',
            return_url: `${orderData.returnUrl || 'https://localhost:3001'}/order-confirmation`,
            cancel_url: `${orderData.cancelUrl || 'https://localhost:3001'}/checkout`
          }
        }
      }
    }

    console.log('Creating PayPal order:', JSON.stringify(paypalOrder, null, 2))

    const response = await fetch(`${PAYPAL_BASE_URL}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'PayPal-Request-Id': `req-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      },
      body: JSON.stringify(paypalOrder)
    })

    const responseData = await response.json()

    if (!response.ok) {
      console.error('PayPal API error:', responseData)
      throw new Error(`PayPal API error: ${responseData.message || response.statusText}`)
    }

    console.log('PayPal order created successfully:', responseData)

    // Find approval URL
    const approvalUrl = responseData.links?.find((link: any) => link.rel === 'approve')?.href

    return new Response(
      JSON.stringify({
        success: true,
        orderId: responseData.id,
        approvalUrl
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )

  } catch (error) {
    console.error('PayPal order creation error:', error)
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