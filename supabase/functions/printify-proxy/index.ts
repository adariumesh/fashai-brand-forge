// Printify API Proxy - Supabase Edge Function
// Proxies requests to Printify API to bypass CORS restrictions

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'

// CORS headers for cross-origin requests
const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS'
}

interface PrintifyProxyRequest {
  endpoint: string;
  method?: string;
  params?: Record<string, string>;
}

interface PrintifyProxyResponse {
  success: boolean;
  data?: any;
  error?: string;
  cached?: boolean;
}

// Simple in-memory cache for blueprint data
const cache = new Map<string, { data: any; timestamp: number }>();
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour in milliseconds

serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    // Get Printify API token from environment
    const printifyToken = Deno.env.get('PRINTIFY_API_TOKEN');
    if (!printifyToken) {
      console.error('PRINTIFY_API_TOKEN not configured');
      return new Response(
        JSON.stringify({ 
          success: false, 
          error: 'Printify API not configured',
          data: getMockData('blueprints')
        }),
        { 
          status: 200, // Return 200 with mock data instead of error
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { endpoint, method = 'GET', params = {} } = await req.json() as PrintifyProxyRequest;

    // Construct Printify API URL
    const baseUrl = 'https://api.printify.com/v1';
    let apiUrl = `${baseUrl}${endpoint}`;

    // Add query parameters
    if (Object.keys(params).length > 0) {
      const queryString = new URLSearchParams(params).toString();
      apiUrl += `?${queryString}`;
    }

    // Check cache first
    const cacheKey = `${method}:${apiUrl}`;
    const cached = cache.get(cacheKey);
    if (cached && (Date.now() - cached.timestamp) < CACHE_DURATION) {
      console.log(`Cache hit for ${endpoint}`);
      return new Response(
        JSON.stringify({ 
          success: true, 
          data: cached.data,
          cached: true
        }),
        { 
          status: 200,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    // Make request to Printify API
    console.log(`Proxying request to: ${apiUrl}`);
    const response = await fetch(apiUrl, {
      method,
      headers: {
        'Authorization': `Bearer ${printifyToken}`,
        'Content-Type': 'application/json',
        'User-Agent': 'Promptheos-Proxy/1.0'
      }
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`Printify API error: ${response.status} - ${errorText}`);
      
      // Return mock data on API failure
      return new Response(
        JSON.stringify({ 
          success: false,
          error: `Printify API error: ${response.status}`,
          data: getMockData(endpoint.split('/').pop() || 'blueprints')
        }),
        { 
          status: 200, // Return 200 with mock data
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const data = await response.json();

    // Cache the response
    cache.set(cacheKey, { data, timestamp: Date.now() });

    // Clean up old cache entries periodically
    if (cache.size > 100) {
      const cutoff = Date.now() - CACHE_DURATION;
      for (const [key, value] of cache.entries()) {
        if (value.timestamp < cutoff) {
          cache.delete(key);
        }
      }
    }

    return new Response(
      JSON.stringify({ 
        success: true, 
        data,
        cached: false
      }),
      { 
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Proxy error:', error);
    
    // Return mock data on any error
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message,
        data: getMockData('blueprints')
      }),
      { 
        status: 200, // Return 200 with mock data
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

// Mock data fallback function
function getMockData(type: string) {
  switch (type) {
    case 'blueprints':
      return {
        current_page: 1,
        data: [
          {
            id: '3',
            title: 'Unisex Jersey Short Sleeve Tee',
            brand: 'Bella + Canvas',
            model: '3001',
            description: 'A comfortable, soft, and lightweight t-shirt perfect for everyday wear.',
            tags: ['t-shirt', 'unisex', 'cotton', 'basic'],
            category: 'apparel',
            images: [
              { src: '/mockups/tshirt-white-front.png', variant_ids: [1], position: 'front', is_default: true }
            ]
          },
          {
            id: '146',
            title: 'Unisex Heavy Blend Crewneck Sweatshirt',
            brand: 'Gildan',
            model: '18000',
            description: 'A classic crewneck sweatshirt with a comfortable fit and soft fleece interior.',
            tags: ['sweatshirt', 'unisex', 'cotton-blend', 'casual'],
            category: 'apparel',
            images: [
              { src: '/mockups/sweatshirt-white-front.png', variant_ids: [1], position: 'front', is_default: true }
            ]
          },
          {
            id: '380',
            title: '11oz White Mug',
            brand: 'Generic',
            model: 'MUG11OZ',
            description: 'A classic white ceramic mug perfect for coffee, tea, or any hot beverage.',
            tags: ['mug', 'ceramic', 'white', 'coffee'],
            category: 'accessories',
            images: [
              { src: '/mockups/mug-white.png', variant_ids: [1], position: 'wrap', is_default: true }
            ]
          }
        ],
        last_page: 1,
        total: 3
      };
    
    case 'providers':
    case 'print_providers':
      return [
        {
          id: 1,
          title: 'SWIFTPOD',
          location: {
            address1: '19749 Dearborn St',
            city: 'Chatsworth',
            country: 'US',
            region: 'CA',
            zip: '91311'
          }
        }
      ];
    
    case 'variants':
      return {
        title: 'Mock Product Variants',
        variants: [
          {
            id: 1,
            title: 'White / M',
            options: { color: 'White', size: 'M' },
            placeholders: [
              { position: 'front', height: 240, width: 200, x: 150, y: 120 },
              { position: 'back', height: 240, width: 200, x: 150, y: 120 }
            ],
            grams: 170,
            is_enabled: true,
            price: 1999
          }
        ]
      };
    
    default:
      return { message: 'Mock data not available for this endpoint' };
  }
}