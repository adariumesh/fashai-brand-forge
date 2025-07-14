// Fixed to use environment variables instead of hard-coded values
import { createClient } from '@supabase/supabase-js';
import type { Database } from './types';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

// Create Supabase client with fallback for missing environment variables
let supabaseUrl = SUPABASE_URL;
let supabaseKey = SUPABASE_ANON_KEY;

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.warn(
    '⚠️  Missing Supabase environment variables. Some features may not work.\n' +
    'Please check your .env file contains:\n' +
    '- VITE_SUPABASE_URL\n' +
    '- VITE_SUPABASE_ANON_KEY'
  );
  // Use placeholder values to prevent app crash in development
  supabaseUrl = 'https://placeholder.supabase.co';
  supabaseKey = 'placeholder-key';
}

// Import the supabase client like this:
// import { supabase } from "@/integrations/supabase/client";

export const supabase = createClient<Database>(supabaseUrl, supabaseKey);