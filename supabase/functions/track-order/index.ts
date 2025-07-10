import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { corsHeaders, handleCors } from '../_shared/cors.ts'
import { createSupabaseClient } from '../_shared/supabase.ts'
import { PrintifyOrderService } from '../_shared/printify-order-service.ts'

interface TrackOrderRequest {
  orderId?: string
  printifyOrderId?: string
  trackingNumber?: string
}

serve(async (req) => {
  // Handle CORS preflight requests
  const corsResponse = handleCors(req)
  if (corsResponse) return corsResponse

  try {
    // Support both GET and POST requests
    let requestData: Record<string, unknown> = {}
    
    if (req.method === 'GET') {
      const url = new URL(req.url)
      requestData = {
        orderId: url.searchParams.get('orderId') || undefined,
        printifyOrderId: url.searchParams.get('printifyOrderId') || undefined,
        trackingNumber: url.searchParams.get('trackingNumber') || undefined
      }
    } else {
      requestData = await req.json()
    }

    const { orderId, printifyOrderId, trackingNumber } = requestData

    if (!orderId && !printifyOrderId && !trackingNumber) {
      return new Response(
        JSON.stringify({ 
          error: 'Please provide orderId, printifyOrderId, or trackingNumber to track the order' 
        }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    // Get auth user (optional for tracking)
    const supabase = createSupabaseClient(req)
    const { data: { user } } = await supabase.auth.getUser()

    let orderRecord: Record<string, unknown> | null = null

    // Find order in database
    if (orderId) {
      const query = supabase
        .from('orders')
        .select('*')
        .eq('id', orderId)

      // If user is authenticated, filter by user_id
      if (user) {
        query.eq('user_id', user.id)
      }

      const { data, error } = await query.single()
      if (!error && data) {
        orderRecord = data
      }
    } else if (printifyOrderId) {
      const query = supabase
        .from('orders')
        .select('*')
        .eq('printify_order_id', printifyOrderId)

      if (user) {
        query.eq('user_id', user.id)
      }

      const { data, error } = await query.single()
      if (!error && data) {
        orderRecord = data
      }
    } else if (trackingNumber) {
      const query = supabase
        .from('orders')
        .select('*')
        .eq('tracking_number', trackingNumber)

      if (user) {
        query.eq('user_id', user.id)
      }

      const { data, error } = await query.single()
      if (!error && data) {
        orderRecord = data
      }
    }

    // Get latest status from Printify if we have a Printify order ID
    let printifyStatus = null
    const targetPrintifyOrderId = orderRecord?.printify_order_id || printifyOrderId

    if (targetPrintifyOrderId && PrintifyOrderService.isConfigured()) {
      try {
        printifyStatus = await PrintifyOrderService.getOrderStatus(targetPrintifyOrderId)
        console.log('Printify status retrieved:', printifyStatus)

        // Update local database if we have the order record
        if (orderRecord && (
          orderRecord.status !== printifyStatus.status ||
          orderRecord.tracking_number !== printifyStatus.trackingNumber
        )) {
          const { error: updateError } = await supabase
            .from('orders')
            .update({
              status: printifyStatus.status,
              tracking_number: printifyStatus.trackingNumber,
              estimated_delivery: printifyStatus.estimatedDelivery
            })
            .eq('id', orderRecord.id)

          if (updateError) {
            console.warn('Failed to update order status:', updateError.message)
          } else {
            console.log('Order status updated in database')
          }
        }
      } catch (printifyError) {
        console.warn('Failed to get Printify status:', printifyError.message)
      }
    }

    // Prepare response
    const response = {
      order: orderRecord ? {
        id: orderRecord.id,
        created_at: orderRecord.created_at,
        status: printifyStatus?.status || orderRecord.status,
        tracking_number: printifyStatus?.trackingNumber || orderRecord.tracking_number,
        estimated_delivery: printifyStatus?.estimatedDelivery || orderRecord.estimated_delivery,
        customer_info: orderRecord.customer_info as Record<string, unknown>,
        shipping_address: orderRecord.shipping_address as Record<string, unknown>,
        order_details: orderRecord.order_details,
        printify_order_id: orderRecord.printify_order_id,
        printify_product_id: orderRecord.printify_product_id
      } : null,
      
      tracking: printifyStatus ? {
        status: printifyStatus.status,
        tracking_number: printifyStatus.trackingNumber,
        tracking_url: printifyStatus.trackingUrl,
        estimated_delivery: printifyStatus.estimatedDelivery,
        last_updated: new Date().toISOString()
      } : null,

      status_info: {
        found_in_database: !!orderRecord,
        printify_connected: !!printifyStatus,
        status_source: printifyStatus ? 'printify' : (orderRecord ? 'database' : 'not_found')
      },

      next_steps: printifyStatus?.status ? {
        'pending': 'Your order is being prepared for production',
        'processing': 'Your order is currently being printed and prepared',
        'shipped': `Your order has been shipped! Track it with: ${printifyStatus.trackingNumber}`,
        'delivered': 'Your order has been delivered! Enjoy your custom design!',
        'cancelled': 'This order has been cancelled. Contact support if you have questions.'
      }[printifyStatus.status] || 'Order status unknown' : 'Order not found or tracking unavailable',

      support: {
        message: 'Need help with your order?',
        contact: 'Contact our support team for assistance',
        email: 'support@promptheos.com'
      }
    }

    if (!orderRecord && !printifyStatus) {
      return new Response(
        JSON.stringify({
          ...response,
          error: 'Order not found',
          message: 'Please check your order ID, Printify order ID, or tracking number'
        }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    return new Response(
      JSON.stringify(response),
      { 
        status: 200, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Error in track-order function:', error)
    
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