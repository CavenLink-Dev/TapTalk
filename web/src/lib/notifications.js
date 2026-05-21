/**
 * Fan-out helper — when a practitioner submits anything, create one
 * Notification row per linked party (support worker, owner, guardian).
 * Realtime subscribers receive them via Supabase changefeed on Notification.
 */
import { base44 } from '@/api/base44Client';

const CATEGORY_FROM_TYPE = {
  progress_note: 'submission',
  goal: 'goal',
  plan: 'plan',
  task: 'task',
  document: 'document',
  incident: 'incident',
};

export async function notifyConnectedParties({ submission, reference, actor }) {
  const targets = (submission.visible_to_roles || ['support_worker', 'owner', 'guardian'])
    .filter(Boolean);

  const category = CATEGORY_FROM_TYPE[submission.submission_type] || 'submission';
  const title = submission.title || friendlyTitle(submission.submission_type);
  const body = `${actor?.full_name || 'Practitioner'} added a ${pretty(submission.submission_type)} for ${submission.participant_name || reference?.participant_name || 'a participant'}.`;

  const rows = targets.map(role => ({
    business_id: submission.business_id || reference?.business_id,
    target_role: role,
    target_email: role === 'guardian' ? reference?.issued_by_email : undefined,
    participant_ndis: submission.participant_ndis,
    participant_name: submission.participant_name,
    category,
    title,
    body,
    link: role === 'support_worker' ? '/therapist-submissions'
        : role === 'owner' ? '/business/therapist-submissions'
        : '/aap',
    submission_id: submission.id,
    actor_name: actor?.full_name || 'Practitioner',
    actor_role: 'practitioner',
    read: false,
  }));

  if (rows.length) {
    await base44.entities.Notification.bulkCreate(rows);
  }
}

function pretty(t) {
  return ({
    progress_note: 'progress note',
    goal: 'goal',
    plan: 'plan',
    task: 'task',
    document: 'document',
    incident: 'incident report',
  })[t] || 'submission';
}
function friendlyTitle(t) {
  return ({
    progress_note: 'New progress note',
    goal: 'New goal',
    plan: 'New plan',
    task: 'New task',
    document: 'New document uploaded',
    incident: 'Incident reported',
  })[t] || 'New submission';
}