/**
 * CavenLink data access — single source of truth for reading Supabase tables
 * shared with the CavenLink (Expo) participant app.
 *
 * NDIS / APP-compliant rules:
 *  • Read-only from this dashboard for participant-generated content.
 *  • RLS in Supabase is the authoritative access layer.
 *  • Guardians can only see their dependent (matched by profile.linked_participant_id).
 *
 * Table name corrections (011_unified_platform migration):
 *  • goals        → ndis_goals
 *  • communications → communication_logs
 */
import supabase from '@/lib/supabaseClient';

/** Fetch profiles visible to the current user (owner-level query with fallback). */
export async function listProfiles({ search = '', role = 'all' } = {}) {
  let q = supabase
    .from('profiles')
    .select('id, full_name, display_name, email, role, user_role, user_type, ndis_number, dependent_name, business_name, organisation, created_at, updated_at')
    .order('created_at', { ascending: false })
    .limit(500);

  if (role !== 'all') q = q.or(`role.eq.${role},user_role.eq.${role},user_type.eq.${role}`);
  if (search.trim()) {
    const s = `%${search.trim()}%`;
    q = q.or(`full_name.ilike.${s},email.ilike.${s},ndis_number.ilike.${s}`);
  }

  const { data, error } = await q;
  if (error) return { data: [], error };
  return { data: data || [], error: null };
}

/** Safe table fetch — returns [] if the table doesn't exist or RLS denies. */
async function safeSelect(table, filterCol, filterVal, opts = {}) {
  const { order = 'created_at', ascending = false, limit = 200 } = opts;
  try {
    const { data, error } = await supabase
      .from(table)
      .select('*')
      .eq(filterCol, filterVal)
      .order(order, { ascending })
      .limit(limit);
    if (error) return [];
    return data || [];
  } catch {
    return [];
  }
}

/** All CavenLink content for a given participant userId. */
export async function fetchParticipantData(userId) {
  if (!userId) return { phrases: [], routines: [], goals: [], communications: [] };
  const [phrases, routines, goals, communications] = await Promise.all([
    safeSelect('phrases',           'user_id', userId, { order: 'created_at' }),
    safeSelect('routines',          'user_id', userId, { order: 'updated_at' }),
    safeSelect('ndis_goals',        'user_id', userId, { order: 'updated_at' }),
    safeSelect('communication_logs','user_id', userId, { order: 'timestamp' }),
  ]);
  return { phrases, routines, goals, communications };
}

/**
 * Subscribe to live CavenLink changes for one participant.
 * Returns the unsubscribe function.
 */
export function subscribeParticipant(userId, onChange) {
  if (!userId) return () => {};
  const channel = supabase
    .channel(`cavenlink-${userId}`)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'phrases',            filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'routines',           filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'ndis_goals',         filter: `user_id=eq.${userId}` }, onChange)
    .on('postgres_changes', { event: '*', schema: 'public', table: 'communication_logs', filter: `user_id=eq.${userId}` }, onChange)
    .subscribe();
  return () => supabase.removeChannel(channel);
}

/** Resolve which participant a viewer should see. */
export function resolveTargetUserId(profile, user) {
  if (!profile) return user?.id || null;
  if (profile.role === 'participant') return user?.id;
  // Guardians: profile.linked_participant_id is the authoritative column (set by migration 011)
  return (
    profile.linked_participant_id ||
    profile.dependent_id         ||
    profile.participant_id        ||
    null
  );
}
