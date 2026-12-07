import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL?.trim();
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();

const isPlaceholderUrl =
  !supabaseUrl || supabaseUrl.includes('your-project-ref.supabase.co');
const isPlaceholderKey =
  !supabaseAnonKey || supabaseAnonKey === 'your-supabase-anon-key';

/**
 * True when real Supabase environment variables are configured.
 * When false, the frontend services automatically fall back to isolated mock data
 * in `src/mocks/mockData.js` so UI development can proceed independently.
 */
export const isSupabaseConfigured = !isPlaceholderUrl && !isPlaceholderKey;

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
      },
    })
  : null;
