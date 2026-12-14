import { createClient } from '@supabase/supabase-js';

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const supabasePublishableKey = (import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || '').trim();

const hasValidUrl =
  /^https?:\/\/.+/.test(supabaseUrl) && !supabaseUrl.includes('MY_SUPABASE_URL');
const hasValidKey =
  Boolean(supabasePublishableKey) && !supabasePublishableKey.includes('REPLACE_WITH');

export const isSupabaseConfigured = hasValidUrl && hasValidKey;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;
