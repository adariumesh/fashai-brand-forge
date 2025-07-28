#!/usr/bin/env node

/**
 * Debug the proxy response to see what's happening
 */

const CONFIG = {
  SUPABASE_ANON_KEY: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA',
  PROXY_URL: 'https://nfqvhexieeqbrounrswl.supabase.co/functions/v1/printify-proxy'
};

async function debugProxy() {
  console.log('🔍 Debugging proxy response...');
  
  try {
    const response = await fetch(CONFIG.PROXY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${CONFIG.SUPABASE_ANON_KEY}`,
        'apikey': CONFIG.SUPABASE_ANON_KEY
      },
      body: JSON.stringify({
        endpoint: '/catalog/blueprints.json',
        method: 'GET',
        params: { limit: '5' }
      })
    });

    console.log('Response status:', response.status);
    console.log('Response headers:', Object.fromEntries(response.headers.entries()));
    
    const result = await response.json();
    console.log('\\nFull response:', JSON.stringify(result, null, 2));
    
    if (result.success) {
      console.log('\\n✅ Proxy working correctly');
      console.log('Data type:', typeof result.data);
      console.log('Data length:', Array.isArray(result.data) ? result.data.length : 'Not array');
      
      if (result.data && typeof result.data === 'object') {
        console.log('Data keys:', Object.keys(result.data));
        if (result.data.data) {
          console.log('Nested data length:', result.data.data.length);
        }
      }
    } else {
      console.log('❌ Proxy returned error:', result.error);
    }

  } catch (error) {
    console.error('❌ Error calling proxy:', error.message);
  }
}

debugProxy();