import { supabase } from '@/lib/supabase';

/**
 * Ensures public.profiles has a row for the authenticated user.
 *
 * Most accounts get this from the auth trigger, but old projects/accounts can
 * miss it. Many app tables FK to profiles(id), so saving boards, cells, and
 * phrases depends on this row existing.
 *
 * Strategy:
 *   1. Quick check - if a row already exists we're done.
 *   2. Call the SECURITY DEFINER RPC `public.ensure_profile()` (migration 007)
 *      which bypasses RLS and inserts the row server-side. This is the most
 *      reliable path and works on any account regardless of RLS quirks.
 *   3. As a fallback (if the RPC isn't deployed yet), attempt a direct
 *      `profiles` upsert relying on the `profiles_insert_own` RLS policy.
 */
export async function ensureProfileExists(userId: string): Promise<boolean> {
  // 1. Already exists?
  const { data: profile, error: fetchErr } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  if (profile?.id) return true;
  if (fetchErr) console.warn('[profiles] Could not check profile:', fetchErr.message);

  // 2. Preferred: SECURITY DEFINER RPC (bypasses RLS, reliable).
  const { error: rpcErr } = await supabase.rpc('ensure_profile');
  if (!rpcErr) {
    const { data: healed } = await supabase
      .from('profiles')
      .select('id')
      .eq('id', userId)
      .maybeSingle();
    if (healed?.id) return true;
  } else {
    // RPC missing or unauthorised - fall through to direct upsert.
    console.warn('[profiles] ensure_profile RPC unavailable, falling back to upsert:', rpcErr.message);
  }

  // 3. Fallback: direct upsert (requires migration 006 policy).
  const { error: upsertErr } = await supabase
    .from('profiles')
    .upsert({ id: userId }, { onConflict: 'id', ignoreDuplicates: true });

  if (upsertErr) {
    console.warn('[profiles] Could not create missing profile:', upsertErr.message);
    return false;
  }

  const { data: healed } = await supabase
    .from('profiles')
    .select('id')
    .eq('id', userId)
    .maybeSingle();

  return Boolean(healed?.id);
}
