
import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'

// Project-specific Supabase configuration
// These are the anon keys for this project and are safe to expose client-side
const supabaseUrl = 'https://nfqvhexieeqbrounrswl.supabase.co'
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'

// Validate environment
if (!supabaseUrl || !supabaseAnonKey) {
  if (process.env.NODE_ENV === 'development') {
    console.error('Supabase configuration missing');
  }
}

export const supabase = createClient<Database>(supabaseUrl, supabaseAnonKey, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true
  },
  global: {
    headers: {
      'X-Client-Info': 'promptheos-web'
    }
  }
})

// Test connection on initialization (for development)
if (typeof window !== 'undefined') {
  // Enhanced environment detection for preview environments
  const isLovablePreview = window.location.hostname.includes('lovable') || 
                          window.location.hostname.includes('preview') ||
                          window.location.hostname.includes('staging') ||
                          window.location.protocol === 'file:' ||
                          (window.location.hostname === 'localhost' && window.location.port !== '8080') ||
                          window.location.hostname.includes('netlify') ||
                          window.location.hostname.includes('vercel');
  
  if (!isLovablePreview && process.env.NODE_ENV === 'development') {
    supabase.from('designs').select('count', { count: 'exact' }).limit(0).then(
      () => console.log('✅ Supabase connected'),
      (error) => console.warn('⚠️ Supabase connection issue:', error.message)
    );
  }
}
