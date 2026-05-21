/**
 * TapTalk — Worker Incidents Screen
 * 
 * Wraps the AAC incidents screen logic but scoped to a selected participant.
 * Workers can view all incidents for participants linked to their business.
 * Reuses the same Supabase `incidents` table — no duplication.
 */

// Re-export the shared incidents screen.
// The incidents screen in (aac) already uses `user_id` as the FK and
// the new cross-role RLS policies (migration 011) allow linked workers to read.
// This file exists so Expo Router registers the route inside (worker).

export { default } from '@/app/(aac)/incidents';
