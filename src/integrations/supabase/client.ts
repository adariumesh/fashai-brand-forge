
import { createClient } from '@supabase/supabase-js'
import type { Database } from './types'
import { logger } from '@/utils/logger'

// Secure Supabase configuration using environment variables
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://nfqvhexieeqbrounrswl.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im5mcXZoZXhpZWVxYnJvdW5yc3dsIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTA4NTc5NDgsImV4cCI6MjA2NjQzMzk0OH0.mityf29pTAkrLkYmJrFBwols1t8_XhBbsa7bwI0DhrA'

// Validate environment configuration
if (!supabaseUrl || !supabaseAnonKey) {
  const error = 'Critical error: Supabase configuration missing';
  logger.security('Missing Supabase configuration', 'high', {
    hasUrl: !!supabaseUrl,
    hasKey: !!supabaseAnonKey,
    environment: import.meta.env.MODE
  });
  
  if (import.meta.env.DEV) {
    throw new Error(error + ' - Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY');
  }
}

// Validate URL format for security
const urlPattern = /^https:\/\/[a-zA-Z0-9-]+\.supabase\.co$/;
if (!urlPattern.test(supabaseUrl)) {
  logger.security('Invalid Supabase URL format', 'high', { url: supabaseUrl });
  throw new Error('Invalid Supabase URL format - security check failed');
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
  
  if (!isLovablePreview && import.meta.env.DEV) {
    supabase.from('designs').select('count', { count: 'exact' }).limit(0).then(
      () => logger.info('Supabase connection established'),
      (error) => logger.warn('Supabase connection issue', { 
        error: error.message,
        url: supabaseUrl.replace(/\/\/(.+?)\./, '//***.')  // Mask subdomain for security
      })
    );
  }
}
