import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'

interface OrderRequest {
  design_id: string
  product_id: number
  variant_id: number
  placement: string
  quantity: number
  customer_info: {
    email: string
    first_name: string
    last_name: string
    phone?: string
  }
  shipping_address: {
    first_name: string
    last_name: string
    email: string
    phone?: string
    country: string
    region: string
    address1: string
    address2?: string
    city: string
    zip: string
  }
  payment_method: 'test' | 'stripe' | 'printify'
  total_amount: number
}

interface OrderResponse {
  order_id: string
  printify_order_id: string
  status: 'created' | 'pending' | 'processing' | 'shipped' | 'delivered' | 'failed'
  total_cost: number
  estimated_delivery: string
  tracking_info?: {
    tracking_number?: string
    carrier?: string
    tracking_url?: string
  }
  next_steps: string[]
  message: string
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Get authenticated user
    const supabase = createSupabaseClient(req)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ 
          error: 'Authentication required',
          message: 'Please log in to place orders'
        }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const requestBody: OrderRequest = await req.json()
    const { 
      design_id, 
      product_id, 
      variant_id, 
      placement, 
      quantity,
      customer_info, 
      shipping_address, 
      payment_method,
      total_amount 
    } = requestBody

    console.log('🛒 PRINTIFY ORDER REQUEST:')
    console.log('User ID:', user.id)
    console.log('Design ID:', design_id)
    console.log('Product:', product_id, 'Variant:', variant_id)
    console.log('Quantity:', quantity)
    console.log('Payment method:', payment_method)
    console.log('Total amount:', total_amount)

    const PRINTIFY_API_TOKEN = Deno.env.get('PRINTIFY_API_TOKEN')
    const PRINTIFY_SHOP_ID = Deno.env.get('PRINTIFY_SHOP_ID') || 'default'
    
    if (!PRINTIFY_API_TOKEN) {
      return new Response(
        JSON.stringify({ 
          error: 'Printify API configuration missing',
          message: 'PRINTIFY_API_TOKEN environment variable not set'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Validate required fields
    if (!design_id || !product_id || !variant_id || !placement || !quantity || !customer_info || !shipping_address) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields',
          message: 'design_id, product_id, variant_id, placement, quantity, customer_info, and shipping_address are required'
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get the design from database to get asset_url
    const { data: design, error: designError } = await supabase
      .from('designs')
      .select('id, asset_url, prompt, user_id')
      .eq('id', design_id)
      .eq('user_id', user.id) // Ensure user owns the design
      .single()

    if (designError || !design) {
      return new Response(
        JSON.stringify({ 
          error: 'Design not found',
          message: 'The specified design does not exist or does not belong to you'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('✅ Design verified:', design.prompt?.slice(0, 50))

    // Create Printify order payload
    const printifyOrderPayload = {
      external_id: `promptheos_${design_id}_${Date.now()}`,
      label: `Promptheos Order - ${design.prompt?.slice(0, 30)}`,
      line_items: [
        {
          product_id: product_id,
          variant_id: variant_id,
          quantity: quantity,
          print_areas: {
            [placement]: design.asset_url
          }
        }
      ],
      shipping_address: {
        first_name: shipping_address.first_name,
        last_name: shipping_address.last_name,
        email: shipping_address.email,
        phone: shipping_address.phone || '',
        country: shipping_address.country,
        region: shipping_address.region,
        address1: shipping_address.address1,
        address2: shipping_address.address2 || '',
        city: shipping_address.city,
        zip: shipping_address.zip
      },
      address_to: {
        first_name: customer_info.first_name,
        last_name: customer_info.last_name,
        email: customer_info.email,
        phone: customer_info.phone || '',
        country: shipping_address.country,
        region: shipping_address.region,
        address1: shipping_address.address1,
        address2: shipping_address.address2 || '',
        city: shipping_address.city,
        zip: shipping_address.zip
      }
    }

    console.log('📦 Creating Printify order...')

    let printifyOrderId = ''
    let orderStatus = 'created'

    if (payment_method === 'test') {
      // Test mode - create a mock order
      printifyOrderId = `test_order_${Date.now()}`
      orderStatus = 'pending'
      
      console.log('🧪 Test mode - mock order created:', printifyOrderId)
    } else {
      // Real Printify order creation
      const orderResponse = await fetch(`https://api.printify.com/v1/shops/${PRINTIFY_SHOP_ID}/orders.json`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${PRINTIFY_API_TOKEN}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(printifyOrderPayload)
      })

      if (!orderResponse.ok) {
        const errorText = await orderResponse.text()
        console.error('❌ Printify order creation failed:', orderResponse.status, errorText)
        
        return new Response(
          JSON.stringify({ 
            error: 'Order creation failed',
            message: `Failed to create order with Printify: ${orderResponse.status}`,
            details: errorText
          }),
          { status: 502, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }

      const printifyOrderData = await orderResponse.json()
      printifyOrderId = printifyOrderData.id
      orderStatus = printifyOrderData.status || 'created'
      
      console.log('✅ Printify order created:', printifyOrderId, 'Status:', orderStatus)
    }

    // Save order to our database
    const { data: savedOrder, error: saveError } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        design_id: design_id,
        printify_order_id: printifyOrderId,
        status: orderStatus,
        total_amount: total_amount,
        customer_info: customer_info,
        shipping_address: shipping_address,
        product_info: {
          product_id,
          variant_id,
          placement,
          quantity
        },
        payment_method: payment_method
      })
      .select('id')
      .single()

    if (saveError) {
      console.error('⚠️ Failed to save order to database:', saveError)
      // Order was created in Printify but not saved locally - log for manual reconciliation
    }

    const orderId = savedOrder?.id || `local_error_${Date.now()}`

    // Calculate estimated delivery (7-14 business days)
    const estimatedDelivery = new Date()
    estimatedDelivery.setDate(estimatedDelivery.getDate() + 10)

    const response: OrderResponse = {
      order_id: orderId,
      printify_order_id: printifyOrderId,
      status: orderStatus as any,
      total_cost: total_amount,
      estimated_delivery: estimatedDelivery.toISOString().split('T')[0],
      next_steps: [
        'Order has been created and sent to production',
        'You will receive email updates as your order progresses',
        'Typical production time is 2-4 business days',
        'Shipping takes 3-7 business days depending on location',
        'Tracking information will be provided once shipped'
      ],
      message: payment_method === 'test' 
        ? 'Test order created successfully! This is a demonstration order.' 
        : 'Order placed successfully! Your custom design is now in production.'
    }

    console.log('📤 ORDER RESPONSE:', {
      order_id: response.order_id,
      printify_order_id: response.printify_order_id,
      status: response.status,
      total_cost: response.total_cost
    })

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('💥 Error in printify-orders function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
        message: 'Failed to process order',
        details: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )
  }
})