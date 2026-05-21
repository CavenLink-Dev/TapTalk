/**
 * Stable, human-readable Business ID for a Business Owner workspace.
 * Format: VLC-XXXX-XXXX (uppercase, no ambiguous 0/O/I/1).
 *
 * Source of truth priority:
 *   1. profile.business_id  (written to DB at signup via handle_new_user trigger)
 *   2. Generate a new one and persist it to the profile immediately
 *   3. Demo/guest fallback
 */
import supabase from '@/lib/supabaseClient';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function generateBusinessId() {
  const block = (n) =>
    Array.from({ length: n }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join('');
  return `VLC-${block(4)}-${block(4)}`;
}

/**
 * Derive or create a stable Business ID for this owner.
 * If the profile doesn't yet have one, generates a new ID and writes it to
 * the profiles table so it persists across sessions.
 */
export function getOrInitBusinessId(profile) {
  // Already persisted in DB — use it
  if (profile?.business_id) return profile.business_id;

  // Demo / guest users always see the seeded demo workspace
  if (profile?.isGuest) return 'VLC-DEMO-9X4K';

  // No business_id on profile yet — generate one and persist asynchronously.
  // Return the value immediately (for this render) and write it in background.
  const key = `voca:business_id:${profile?.id || 'anon'}`;
  let id = sessionStorage.getItem(key);
  if (!id) {
    id = generateBusinessId();
    sessionStorage.setItem(key, id);
    // Persist to profiles table so subsequent sessions read from DB
    if (profile?.id) {
      supabase
        .from('profiles')
        .update({ business_id: id })
        .eq('id', profile.id)
        .then(() => {/* non-critical — profile will reload on next auth event */})
        .catch(() => {/* silently ignore */});
    }
  }
  return id;
}
