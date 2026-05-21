// Account-deletion request flow with a 30-day grace period.
//
// App Store guideline 5.1.1(v) requires every iOS app that supports account
// creation to also offer in-app account deletion. NDIS Privacy Act obligations
// require us to confirm the deletion within 48 hours and complete it within
// 30 days, while giving the user a window to cancel.
//
// Implementation:
//   * The client inserts an `account_deletion_requests` row (or upserts the
//     existing one). RLS limits each user to their own request.
//   * An Edge Function `account-delete-request` records the request server-side.
//     Email is not claimed unless a verified provider is wired to the function.
//   * The Edge Function `account-delete-finalize` is intended for a trusted daily
//     scheduled invocation and hard-deletes the auth user after the grace period.
//   * The user can call `cancelAccountDeletion()` to remove the request at
//     any time before the scheduled hard-delete date.

import { supabase } from './supabase';

export interface AccountDeletionRequest {
  id: string;
  user_id: string;
  reason: string | null;
  scheduled_for: string; // ISO timestamp
  status: 'pending' | 'cancelled' | 'completed';
  created_at: string;
  confirmation_email_sent?: boolean;
}

export const GRACE_PERIOD_DAYS = 30;

export async function requestAccountDeletion(reason?: string): Promise<{
  data: AccountDeletionRequest | null;
  error: Error | null;
}> {
  const { data: { user }, error: userErr } = await supabase.auth.getUser();
  if (userErr || !user) {
    return { data: null, error: userErr ?? new Error('Not signed in') };
  }
  const scheduledFor = new Date();
  scheduledFor.setDate(scheduledFor.getDate() + GRACE_PERIOD_DAYS);

  const payload = {
    user_id: user.id,
    reason: reason?.trim() || null,
    scheduled_for: scheduledFor.toISOString(),
    status: 'pending' as const,
  };

  // Try Edge Function (emails confirmation) first, fall back to direct upsert.
  const { data: edgeData, error: edgeErr } = await supabase.functions.invoke(
    'account-delete-request',
    { body: payload },
  );

  if (!edgeErr && edgeData) return { data: edgeData as AccountDeletionRequest, error: null };

  const { data, error } = await supabase
    .from('account_deletion_requests')
    .upsert(payload, { onConflict: 'user_id' })
    .select()
    .single();
  return {
    data: data ? ({ ...data, confirmation_email_sent: false } as AccountDeletionRequest) : null,
    error: error as Error | null,
  };
}

export async function cancelAccountDeletion(): Promise<{ error: Error | null }> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: new Error('Not signed in') };
  const { error } = await supabase
    .from('account_deletion_requests')
    .update({ status: 'cancelled' })
    .eq('user_id', user.id)
    .eq('status', 'pending');
  return { error: error as Error | null };
}

export async function getPendingDeletion(): Promise<AccountDeletionRequest | null> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase
    .from('account_deletion_requests')
    .select('*')
    .eq('user_id', user.id)
    .eq('status', 'pending')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  return (data ?? null) as AccountDeletionRequest | null;
}
