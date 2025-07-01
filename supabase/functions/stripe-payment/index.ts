import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

const STRIPE_SECRET_KEY = Deno.env.get('STRIPE_SECRET_KEY')

serve(async (req) => {
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    const { type, data } = await req.json()
    
    switch (type) {
      case 'create_payment_intent':
        return await createPaymentIntent(data)
      case 'process_cart_checkout':
        return await processCartCheckout(req, data)
      default:
        return new Response(JSON.stringify({ error: 'Invalid payment type' }), {
          status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        })
    }
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})

async function createPaymentIntent({ amount, currency = 'usd', metadata = {} }) {
  const response = await fetch('https://api.stripe.com/v1/payment_intents', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${STRIPE_SECRET_KEY}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      amount: Math.round(amount * 100).toString(),
      currency,
      'metadata[source]': 'promptheos_storefront',
      ...Object.entries(metadata).reduce((acc, [key, value]) => ({
        ...acc, [`metadata[${key}]`]: value
      }), {})
    }),
  })

  const paymentIntent = await response.json()
  
  return new Response(JSON.stringify({
    client_secret: paymentIntent.client_secret,
    payment_intent_id: paymentIntent.id
  }), {
    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}

async function processCartCheckout(req, { payment_intent_id, shipping_address, customer_info }) {
  const supabase = createSupabaseClient(req)
  const { data: { user } } = await supabase.auth.getUser()
  
  if (!user) {
    return new Response(JSON.stringify({ error: 'Authentication required' }), {
      status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  // Get cart items
  const { data: cartItems } = await supabase
    .from('cart_items')
    .select(`*, published_design:published_designs(*)`)
    .eq('user_id', user.id)

  if (!cartItems?.length) {
    return new Response(JSON.stringify({ error: 'Cart is empty' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  // Verify payment with Stripe
  const stripeResponse = await fetch(`https://api.stripe.com/v1/payment_intents/${payment_intent_id}`, {
    headers: { 'Authorization': `Bearer ${STRIPE_SECRET_KEY}` }
  })
  
  const paymentIntent = await stripeResponse.json()
  
  if (paymentIntent.status !== 'succeeded') {
    return new Response(JSON.stringify({ error: 'Payment not completed' }), {
      status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }

  // Create orders for each cart item
  const orders = []
  for (const item of cartItems) {
    const { data: order } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        design_id: item.published_design.design_id,
        customer_info,
        shipping_address,
        order_details: {
          published_design_id: item.published_design_id,
          product_id: item.product_id,
          variant_id: item.variant_id,
          quantity: item.quantity,
          unit_price: item.unit_price,
          total_price: item.total_price,
          payment_intent_id,
          payment_method: 'stripe'
        },
        status: 'pending'
      })
      .select()
      .single()

    // Create creator earnings record
    await supabase.from('creator_earnings').insert({
      creator_id: item.published_design.creator_id,
      published_design_id: item.published_design_id,
      order_id: order.id,
      sale_amount: item.total_price,
      creator_royalty_amount: item.total_price * (item.published_design.creator_royalty_percent / 100),
      platform_fee_amount: item.total_price * (item.published_design.platform_fee_percent / 100),
      creator_royalty_percent: item.published_design.creator_royalty_percent
    })

    orders.push(order)
  }

  // Clear cart
  await supabase.from('cart_items').delete().eq('user_id', user.id)

  return new Response(JSON.stringify({
    orders,
    payment_status: 'completed',
    message: 'Orders placed successfully'
  }), {
    status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  })
}