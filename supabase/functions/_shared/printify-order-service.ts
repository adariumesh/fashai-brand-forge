// Printify Order Processing Service
// Handles product creation, order processing, and fulfillment

export interface PrintifyOrderRequest {
  designImageId: string
  productId: string
  placements: Array<{
    placement: string
    printifyPlacementId: string
  }>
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
  lineItems: Array<{
    productId: string
    variantId: string
    quantity: number
  }>
}

export interface PrintifyOrderResponse {
  orderId: string
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled'
  trackingNumber?: string
  estimatedDelivery?: string
  totalCost: number
  items: Array<{
    productId: string
    title: string
    quantity: number
    cost: number
  }>
  shipping: {
    method: string
    cost: number
    estimatedDays: string
  }
  processing_info: {
    service_used: 'printify'
    processing_time: number
    created_at: string
  }
}

export interface PrintifyProduct {
  id: string
  title: string
  description: string
  blueprintId: number
  printProviderId: number
  variants: Array<{
    id: string
    title: string
    options: {
      color: string
      size: string
    }
    price: number
    isEnabled: boolean
  }>
  printAreas: Array<{
    variantIds: string[]
    placeholders: Array<{
      position: string
      height: number
      width: number
    }>
  }>
}

export class PrintifyOrderService {
  
  /**
   * Create a product in Printify store for order processing
   */
  static async createProduct(request: {
    title: string
    description: string
    blueprintId: number
    printProviderId: number
    designImageId: string
    placements: Array<{
      placement: string
      printifyPlacementId: string
    }>
  }): Promise<PrintifyProduct> {
    const startTime = Date.now()
    const apiKey = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!apiKey || !shopId) {
      throw new Error('Printify API key and Shop ID are required. Please set PRINTIFY_API_KEY and PRINTIFY_SHOP_ID environment variables.')
    }

    // Get blueprint variants
    const blueprint = await this.getBlueprint(request.blueprintId, apiKey)
    
    // Create print areas from placements
    const printAreas = request.placements.map(placement => ({
      position: placement.printifyPlacementId,
      images: [
        {
          id: request.designImageId,
          x: 0.5, // Center horizontally
          y: 0.5, // Center vertically
          scale: 1,
          angle: 0
        }
      ]
    }))

    const productPayload = {
      title: request.title,
      description: request.description,
      blueprint_id: request.blueprintId,
      print_provider_id: request.printProviderId,
      variants: blueprint.variants.map((variant: Record<string, unknown>) => ({
        id: variant.id,
        price: Math.round((variant.price + 10) * 100), // Add $10 markup, convert to cents
        is_enabled: true
      })),
      print_areas: printAreas
    }

    console.log('Creating Printify product:', productPayload)

    const response = await fetch(`https://api.printify.com/v1/shops/${shopId}/products.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(productPayload)
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Product creation failed: ${response.status} - ${error}`)
    }

    const productData = await response.json()
    const processingTime = Date.now() - startTime

    console.log(`✅ Printify product created: ${productData.id} (${processingTime}ms)`)

    return {
      id: productData.id,
      title: productData.title,
      description: productData.description,
      blueprintId: productData.blueprint_id,
      printProviderId: productData.print_provider_id,
      variants: productData.variants,
      printAreas: productData.print_areas
    }
  }

  /**
   * Create an order in Printify for fulfillment
   */
  static async createOrder(request: PrintifyOrderRequest): Promise<PrintifyOrderResponse> {
    const startTime = Date.now()
    const apiKey = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!apiKey || !shopId) {
      throw new Error('Printify API key and Shop ID are required')
    }

    const orderPayload = {
      external_id: `promptheos-${Date.now()}`,
      line_items: request.lineItems.map(item => ({
        product_id: item.productId,
        variant_id: item.variantId,
        quantity: item.quantity
      })),
      shipping_method: 1, // Standard shipping
      send_shipping_notification: true,
      address_to: {
        first_name: request.shippingAddress.firstName,
        last_name: request.shippingAddress.lastName,
        email: request.shippingAddress.email,
        phone: request.shippingAddress.phone || '',
        country: request.shippingAddress.country,
        region: request.shippingAddress.region,
        address1: request.shippingAddress.address1,
        address2: request.shippingAddress.address2 || '',
        city: request.shippingAddress.city,
        zip: request.shippingAddress.zip
      }
    }

    console.log('Creating Printify order:', orderPayload)

    const response = await fetch(`https://api.printify.com/v1/shops/${shopId}/orders.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(orderPayload)
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`Order creation failed: ${response.status} - ${error}`)
    }

    const orderData = await response.json()
    const processingTime = Date.now() - startTime

    console.log(`✅ Printify order created: ${orderData.id} (${processingTime}ms)`)

    return {
      orderId: orderData.id,
      status: orderData.status,
      trackingNumber: orderData.tracking_number,
      estimatedDelivery: orderData.estimated_shipping_date,
      totalCost: orderData.total_cost / 100, // Convert from cents
      items: orderData.line_items.map((item: Record<string, unknown>) => ({
        productId: item.product_id,
        title: item.product.title,
        quantity: item.quantity,
        cost: item.cost / 100
      })),
      shipping: {
        method: orderData.shipping_method.name,
        cost: orderData.shipping_cost / 100,
        estimatedDays: orderData.shipping_method.estimated_days
      },
      processing_info: {
        service_used: 'printify',
        processing_time: processingTime,
        created_at: new Date().toISOString()
      }
    }
  }

  /**
   * Get blueprint information for product creation
   */
  private static async getBlueprint(blueprintId: number, apiKey: string): Promise<Record<string, unknown>> {
    const response = await fetch(`https://api.printify.com/v1/catalog/blueprints/${blueprintId}.json`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch blueprint: ${response.status}`)
    }

    return await response.json()
  }

  /**
   * Get order status and tracking information
   */
  static async getOrderStatus(orderId: string): Promise<{
    status: string
    trackingNumber?: string
    trackingUrl?: string
    estimatedDelivery?: string
  }> {
    const apiKey = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!apiKey || !shopId) {
      throw new Error('Printify API key and Shop ID are required')
    }

    const response = await fetch(`https://api.printify.com/v1/shops/${shopId}/orders/${orderId}.json`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch order status: ${response.status}`)
    }

    const orderData = await response.json()

    return {
      status: orderData.status,
      trackingNumber: orderData.tracking_number,
      trackingUrl: orderData.tracking_url,
      estimatedDelivery: orderData.estimated_shipping_date
    }
  }

  /**
   * Cancel an order (if not yet in production)
   */
  static async cancelOrder(orderId: string): Promise<{ success: boolean; message: string }> {
    const apiKey = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!apiKey || !shopId) {
      throw new Error('Printify API key and Shop ID are required')
    }

    const response = await fetch(`https://api.printify.com/v1/shops/${shopId}/orders/${orderId}/cancel.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })

    if (!response.ok) {
      const error = await response.text()
      return {
        success: false,
        message: `Cancellation failed: ${error}`
      }
    }

    return {
      success: true,
      message: 'Order cancelled successfully'
    }
  }

  /**
   * Get shipping cost estimate
   */
  static async getShippingCost(request: {
    lineItems: Array<{
      productId: string
      variantId: string
      quantity: number
    }>
    destinationCountry: string
    destinationRegion?: string
  }): Promise<{
    shippingCost: number
    estimatedDays: string
    methods: Array<{
      id: number
      name: string
      cost: number
      estimatedDays: string
    }>
  }> {
    const apiKey = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!apiKey || !shopId) {
      throw new Error('Printify API key and Shop ID are required')
    }

    const payload = {
      line_items: request.lineItems,
      address_to: {
        country: request.destinationCountry,
        region: request.destinationRegion || ''
      }
    }

    const response = await fetch(`https://api.printify.com/v1/shops/${shopId}/orders/shipping.json`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(payload)
    })

    if (!response.ok) {
      throw new Error(`Shipping cost calculation failed: ${response.status}`)
    }

    const shippingData = await response.json()

    return {
      shippingCost: shippingData.standard / 100, // Convert from cents
      estimatedDays: '7-14 business days',
      methods: shippingData.map((method: Record<string, unknown>) => ({
        id: method.id,
        name: method.name,
        cost: method.cost / 100,
        estimatedDays: method.estimated_days
      }))
    }
  }

  /**
   * Check if Printify integration is properly configured
   */
  static isConfigured(): boolean {
    return !!(Deno.env.get('PRINTIFY_API_TOKEN') && Deno.env.get('PRINTIFY_SHOP_ID'))
  }

  /**
   * Validate Printify configuration and provide detailed feedback
   */
  static validateConfiguration(): {
    isValid: boolean
    issues: string[]
    status: 'production' | 'demo'
    message: string
  } {
    const apiToken = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    const issues = []
    
    if (!apiToken) {
      issues.push('PRINTIFY_API_TOKEN environment variable is missing')
    } else if (!apiToken.startsWith('pat_')) {
      issues.push('PRINTIFY_API_TOKEN appears to be invalid (should start with "pat_")')
    }
    
    if (!shopId) {
      issues.push('PRINTIFY_SHOP_ID environment variable is missing')
    } else if (!/^\d+$/.test(shopId)) {
      issues.push('PRINTIFY_SHOP_ID should be numeric')
    }
    
    return {
      isValid: issues.length === 0,
      issues,
      status: issues.length === 0 ? 'production' : 'demo',
      message: issues.length === 0 
        ? 'Printify integration ready for production orders'
        : `Demo mode active: ${issues.join(', ')}. See PRINTIFY_SETUP.md for configuration instructions.`
    }
  }

  /**
   * Get available products from store
   */
  static async getStoreProducts(): Promise<Record<string, unknown>[]> {
    const apiKey = Deno.env.get('PRINTIFY_API_TOKEN')
    const shopId = Deno.env.get('PRINTIFY_SHOP_ID')
    
    if (!apiKey || !shopId) {
      throw new Error('Printify API key and Shop ID are required')
    }

    const response = await fetch(`https://api.printify.com/v1/shops/${shopId}/products.json`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`
      }
    })

    if (!response.ok) {
      throw new Error(`Failed to fetch store products: ${response.status}`)
    }

    const data = await response.json()
    return data.data || []
  }
}