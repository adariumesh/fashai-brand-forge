import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
}

interface PrintifyWebhookEvent {
  id: string
  type: string
  created_at: string
  resource: {
    id: string
    type: string
    data: any
  }
}

interface OrderStatusUpdate {
  order_id: string
  status: string
  tracking_number?: string
  tracking_url?: string
  estimated_delivery?: string
  fulfillment_details?: any
}

function createSupabaseClient(req: Request) {
  return createClient(
    Deno.env.get('SUPABASE_URL') ?? '',
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
    {
      global: {
        headers: { Authorization: req.headers.get('Authorization')! },
      },
    }
  )
}

async function handleOrderStatusUpdate(supabase: any, event: PrintifyWebhookEvent): Promise<void> {
  const orderData = event.resource.data
  
  console.log('Processing order status update:', {
    orderId: orderData.id,
    status: orderData.status,
    timestamp: event.created_at
  })

  // Update order status in database
  const { error: updateError } = await supabase
    .from('orders')
    .update({
      printify_status: orderData.status,
      tracking_number: orderData.tracking_number,
      tracking_url: orderData.tracking_url,
      estimated_delivery: orderData.estimated_delivery,
      fulfillment_details: orderData,
      updated_at: new Date().toISOString()
    })
    .eq('printify_order_id', orderData.id)

  if (updateError) {
    console.error('Failed to update order status:', updateError)
    throw updateError
  }

  // Send customer notification based on status
  await sendCustomerNotification(supabase, orderData)
}

async function sendCustomerNotification(supabase: any, orderData: any): Promise<void> {
  // Get customer email from order
  const { data: order, error } = await supabase
    .from('orders')
    .select('customer_email, customer_name')
    .eq('printify_order_id', orderData.id)
    .single()

  if (error || !order) {
    console.warn('Could not find order for notification:', orderData.id)
    return
  }

  // Determine notification type based on status
  let notificationType = ''
  let subject = ''
  let message = ''

  switch (orderData.status) {
    case 'processing':
      notificationType = 'order_processing'
      subject = 'Your t-shirt order is being prepared'
      message = `Hi ${order.customer_name}, your custom t-shirt order is now being prepared for shipping.`
      break
    
    case 'shipped':
      notificationType = 'order_shipped'
      subject = 'Your t-shirt is on the way!'
      message = `Hi ${order.customer_name}, your custom t-shirt has shipped! Track your package: ${orderData.tracking_url}`
      break
    
    case 'delivered':
      notificationType = 'order_delivered'
      subject = 'Your t-shirt has been delivered'
      message = `Hi ${order.customer_name}, your custom t-shirt has been delivered. We hope you love it!`
      break
    
    default:
      return // Don't send notification for other statuses
  }

  // Store notification for potential email sending
  const { error: notificationError } = await supabase
    .from('customer_notifications')
    .insert({
      order_id: orderData.id,
      customer_email: order.customer_email,
      notification_type: notificationType,
      subject,
      message,
      tracking_number: orderData.tracking_number,
      tracking_url: orderData.tracking_url,
      sent_at: new Date().toISOString()
    })

  if (notificationError) {
    console.error('Failed to store notification:', notificationError)
  }

  console.log(`Stored ${notificationType} notification for order ${orderData.id}`)
}

async function handleProductUpdate(supabase: any, event: PrintifyWebhookEvent): Promise<void> {
  const productData = event.resource.data
  
  console.log('Processing product update:', {
    productId: productData.id,
    timestamp: event.created_at
  })

  // Update product cache if this product exists
  const { error } = await supabase
    .from('printify_product_cache')
    .update({
      title: productData.title,
      description: productData.description,
      images: productData.images,
      variants: productData.variants,
      print_areas: productData.print_areas,
      is_available: productData.is_available,
      updated_at: new Date().toISOString()
    })
    .eq('printify_id', productData.id)

  if (error) {
    console.error('Failed to update product cache:', error)
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  try {
    // Verify webhook signature (in production, verify Printify signature)
    const signature = req.headers.get('X-Printify-Signature')
    if (!signature && Deno.env.get('ENVIRONMENT') === 'production') {
      return new Response('Unauthorized', { status: 401 })
    }

    const event: PrintifyWebhookEvent = await req.json()
    const supabase = createSupabaseClient(req)

    console.log('Received webhook event:', {
      id: event.id,
      type: event.type,
      resourceType: event.resource.type
    })

    // Route event to appropriate handler
    switch (event.type) {
      case 'order:created':
      case 'order:updated':
      case 'order:sent-to-production':
      case 'order:shipment:created':
      case 'order:shipment:delivered':
        await handleOrderStatusUpdate(supabase, event)
        break

      case 'product:updated':
      case 'product:deleted':
        await handleProductUpdate(supabase, event)
        break

      default:
        console.log(`Unhandled webhook event type: ${event.type}`)
    }

    // Log webhook event for debugging
    const { error: logError } = await supabase
      .from('webhook_logs')
      .insert({
        event_id: event.id,
        event_type: event.type,
        resource_type: event.resource.type,
        resource_id: event.resource.id,
        payload: event,
        processed_at: new Date().toISOString()
      })

    if (logError) {
      console.error('Failed to log webhook event:', logError)
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        event_id: event.id,
        message: 'Webhook processed successfully' 
      }),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )

  } catch (error) {
    console.error('Webhook processing error:', error)
    
    return new Response(
      JSON.stringify({ 
        success: false, 
        error: error.message,
        timestamp: new Date().toISOString()
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    )
  }
})