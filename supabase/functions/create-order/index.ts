import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'
import { PrintifyOrderService, PrintifyOrderRequest } from '../_shared/printify-order-service.ts'
import { PrintifyImageUploadService } from '../_shared/printify-image-upload.ts'
import Stripe from 'https://esm.sh/stripe@14.12.0?target=deno'

const stripe = new Stripe(Deno.env.get('STRIPE_SECRET_KEY'), {
  apiVersion: '2023-10-16',
  httpClient: Stripe.createFetchHttpClient()
});

interface CreateOrderRequest {
  designId: string
  productSelection: {
    productId: string
    variants: Array<{
      size: string
      color: string
      quantity: number
    }>
  }
  customerInfo: {
    firstName: string
    lastName: string
    email: string
    phone?: string
  }
  shippingAddress: {
    firstName: string
    lastName: string
    email: string
    phone?: string
    country: string
    region: string
    address1: string
    address2?: string
    city: string
    zip: string
  }
  paymentInfo: {
    stripePaymentIntentId?: string
    paypalOrderId?: string
    paypalPaymentId?: string
    paymentMethod: 'stripe' | 'paypal' | 'test'
    totalAmount: number
  }
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Get auth user
    const supabase = createSupabaseClient(req)
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const requestBody: CreateOrderRequest = await req.json()
    const { 
      designId,
      productSelection,
      customerInfo,
      shippingAddress,
      paymentInfo
    } = requestBody

    // Validate required fields
    if (!designId || !productSelection || !customerInfo || !shippingAddress) {
      return new Response(
        JSON.stringify({ 
          error: 'Missing required fields: designId, productSelection, customerInfo, shippingAddress' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Check Printify configuration
    if (!PrintifyOrderService.isConfigured()) {
      return new Response(
        JSON.stringify({ 
          error: 'Printify integration not configured. Please set PRINTIFY_API_KEY and PRINTIFY_SHOP_ID environment variables.' 
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    console.log('Processing order for design:', designId)

    // Get design from database
    const { data: design, error: designError } = await supabase
      .from('designs')
      .select('*')
      .eq('id', designId)
      .eq('user_id', user.id)
      .single()

    if (designError || !design) {
      return new Response(
        JSON.stringify({ error: 'Design not found or access denied' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Step 1: Upload design image to Printify first
    console.log('📤 Uploading design to Printify...')
    let printifyImageId: string
    
    try {
      // Validate that asset_url is base64 image data
      if (!PrintifyImageUploadService.validateBase64Image(design.asset_url)) {
        throw new Error('Design asset is not a valid base64 image')
      }

      // Estimate file size for validation
      const estimatedSize = PrintifyImageUploadService.estimateFileSize(design.asset_url)
      if (estimatedSize > 20 * 1024 * 1024) { // 20MB limit
        throw new Error('Design image is too large for Printify (max 20MB)')
      }

      // Upload to Printify
      const uploadResult = await PrintifyImageUploadService.uploadDesignImage({
        base64Image: design.asset_url,
        fileName: `design-${designId}-${Date.now()}.png`
      })
      
      printifyImageId = uploadResult.id
      console.log(`✅ Design uploaded to Printify: ${printifyImageId}`)
      
    } catch (uploadError) {
      console.error('❌ Design upload to Printify failed:', uploadError.message)
      return new Response(
        JSON.stringify({ 
          error: 'Failed to upload design to print provider',
          details: uploadError.message,
          solution: 'Please try generating the design again or contact support'
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Step 2: Create product in Printify store
    console.log('🏭 Creating Printify product...')
    const productTitle = `${design.prompt?.slice(0, 50) || 'Custom Design'} - ${Date.now()}`
    const productDescription = `Custom t-shirt design created with AI. Original prompt: "${design.prompt}"`

    let printifyProduct
    try {
      printifyProduct = await PrintifyOrderService.createProduct({
        title: productTitle,
        description: productDescription,
        blueprintId: 5, // Gildan 18000 Unisex Heavy Cotton Tee
        printProviderId: 1, // STACKED Commerce
        designImageId: printifyImageId, // Now using real Printify image ID
        placements: design.placements?.map((placement: string) => ({
          placement,
          printifyPlacementId: placement.includes('back') ? 'back' : 'front'
        })) || [{ placement: 'front', printifyPlacementId: 'front' }]
      })
      
      console.log('Printify product created:', printifyProduct.id)
    } catch (productError) {
      console.error('Product creation failed:', productError.message)
      return new Response(
        JSON.stringify({ 
          error: 'Failed to create product in print provider',
          details: productError.message
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Calculate shipping cost
    let shippingCost = 0
    try {
      const shippingEstimate = await PrintifyOrderService.getShippingCost({
        lineItems: productSelection.variants.map(variant => ({
          productId: printifyProduct.id,
          variantId: variant.size, // This should map to actual Printify variant IDs
          quantity: variant.quantity
        })),
        destinationCountry: shippingAddress.country,
        destinationRegion: shippingAddress.region
      })
      
      shippingCost = shippingEstimate.shippingCost
      console.log('Shipping cost calculated:', shippingCost)
    } catch (shippingError) {
      console.warn('Shipping calculation failed:', shippingError.message)
      shippingCost = 5.99 // Fallback shipping cost
    }

    // Process payment (if not test mode)
    let paymentProcessed = false
    let paymentStatus = 'pending'

    if (paymentInfo.paymentMethod === 'stripe' && paymentInfo.stripePaymentIntentId) {
      try {
        const paymentIntent = await stripe.paymentIntents.retrieve(paymentInfo.stripePaymentIntentId)
        if (paymentIntent.status === 'succeeded') {
          paymentProcessed = true
          paymentStatus = 'paid'
          console.log('Stripe Payment Intent succeeded:', paymentIntent.id)
        } else {
          throw new Error(`Stripe Payment Intent status: ${paymentIntent.status}`)
        }
      } catch (error) {
        console.error('Stripe Payment Intent verification failed:', error)
        return new Response(
          JSON.stringify({ 
            error: 'Stripe Payment Intent verification failed',
            details: error.message
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    } else if (paymentInfo.paymentMethod === 'paypal' && paymentInfo.paypalOrderId) {
      // PayPal payment verification
      try {
        console.log('Verifying PayPal payment:', paymentInfo.paypalOrderId)
        // In a real implementation, verify the PayPal payment status here
        // For now, we'll assume it's valid if paypalOrderId is provided
        paymentProcessed = true
        paymentStatus = 'paid'
      } catch (error) {
        console.error('PayPal payment verification failed:', error)
        return new Response(
          JSON.stringify({ 
            error: 'PayPal payment verification failed',
            details: error.message
          }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        )
      }
    } else if (paymentInfo.paymentMethod === 'test') {
      paymentProcessed = true
      paymentStatus = 'paid'
      console.log('Test payment mode - skipping actual payment processing')
    }

    if (!paymentProcessed) {
      return new Response(
        JSON.stringify({ error: 'Payment processing failed' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Create order in Printify
    const orderRequest: PrintifyOrderRequest = {
      designImageId: design.asset_url,
      productId: printifyProduct.id,
      placements: design.placements?.map((placement: string) => ({
        placement,
        printifyPlacementId: placement.includes('back') ? 'back' : 'front'
      })) || [{ placement: 'front', printifyPlacementId: 'front' }],
      customerInfo,
      shippingAddress,
      lineItems: productSelection.variants.map(variant => ({
        productId: printifyProduct.id,
        variantId: variant.size, // This should map to actual Printify variant IDs
        quantity: variant.quantity
      }))
    }

    let orderResult
    try {
      orderResult = await PrintifyOrderService.createOrder(orderRequest)
      console.log('Order created successfully:', orderResult.orderId)
    } catch (orderError) {
      console.error('Order creation failed:', orderError.message)
      return new Response(
        JSON.stringify({ 
          error: 'Failed to create order with print provider',
          details: orderError.message
        }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Save order to database
    const { data: savedOrder, error: saveError } = await supabase
      .from('orders')
      .insert({
        user_id: user.id,
        design_id: designId,
        printify_order_id: orderResult.orderId,
        printify_product_id: printifyProduct.id,
        paypal_order_id: paymentInfo.paypalOrderId,
        paypal_payment_id: paymentInfo.paypalPaymentId,
        stripe_payment_intent_id: paymentInfo.stripePaymentIntentId,
        customer_info: customerInfo,
        shipping_address: shippingAddress,
        order_details: {
          productSelection,
          shippingCost,
          totalAmount: paymentInfo.totalAmount,
          paymentMethod: paymentInfo.paymentMethod
        },
        status: orderResult.status,
        payment_status: paymentStatus,
        tracking_number: orderResult.trackingNumber,
        estimated_delivery: orderResult.estimatedDelivery
      })
      .select()
      .single()

    if (saveError) {
      console.warn('Failed to save order to database:', saveError.message)
      // Order was created in Printify but not saved locally - this needs handling
    }

    const response = {
      orderId: savedOrder?.id || `printify-${orderResult.orderId}`,
      printifyOrderId: orderResult.orderId,
      printifyProductId: printifyProduct.id,
      status: orderResult.status,
      trackingNumber: orderResult.trackingNumber,
      estimatedDelivery: orderResult.estimatedDelivery,
      orderSummary: {
        design: {
          id: designId,
          prompt: design.prompt,
          assetUrl: design.asset_url
        },
        product: {
          title: productTitle,
          variants: productSelection.variants
        },
        costs: {
          subtotal: paymentInfo.totalAmount - shippingCost,
          shipping: shippingCost,
          total: paymentInfo.totalAmount
        },
        customer: customerInfo,
        shipping: shippingAddress
      },
      fulfillment: {
        provider: 'printify',
        estimatedShipping: orderResult.shipping.estimatedDays,
        processingTime: orderResult.processing_info.processing_time
      },
      nextSteps: {
        trackOrder: `Check order status with tracking number: ${orderResult.trackingNumber}`,
        support: 'Contact support for order modifications or issues',
        delivery: `Expected delivery: ${orderResult.estimatedDelivery}`
      },
      status: 'success',
      message: 'Order created successfully and sent for fulfillment'
    }

    console.log('Order processing complete:', {
      orderId: response.orderId,
      printifyOrderId: orderResult.orderId,
      totalCost: paymentInfo.totalAmount
    })

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in create-order function:', error)
    
    return new Response(
      JSON.stringify({ 
        error: 'Internal server error',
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