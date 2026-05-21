/**
 * TapTalk Web — Supabase Client
 * Points to the same project as the native (Expo) side.
 * Hardcoded publishable key — safe for client-side use.
 */
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL     = 'https://wxiiziibjfqupsfdqwgw.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_HaEwXgyLNUxgzgho4TP8Uw_IjPFJE88';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: true,
  },
  realtime: {
    params: { eventsPerSecond: 10 },
  },
});

export default supabase;
