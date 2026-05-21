/**
 * Practitioner reference number helpers.
 * A reference number is the ONLY way a Practitioner gains access to a
 * participant's record — it must be issued by the Participant or their
 * Parental Supervision (guardian) account.
 */
import { base44 } from '@/api/base44Client';

/** Generate a short, scannable, human-typable code. e.g. CL-7K4P-29X. */
export function generateReferenceCode() {
  const ALPHA = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I
  const pick = (n) => Array.from({ length: n }, () => ALPHA[Math.floor(Math.random() * ALPHA.length)]).join('');
  return `CL-${pick(4)}-${pick(3)}`;
}

/**
 * Validate a code typed by a practitioner. Returns the reference row or null.
 * If the row is expired / revoked / already claimed by a different practitioner,
 * it is rejected.
 */
export async function validateReference(code, practitionerId) {
  if (!code) return { ok: false, reason: 'Reference number is required.' };
  const cleaned = code.trim().toUpperCase();
  const rows = await base44.entities.ParticipantReference
    .filter({ code: cleaned }, '-created_date', 1)
    .catch(() => []);
  const row = rows?.[0];
  if (!row) return { ok: false, reason: 'No participant matches this reference.' };
  if (row.revoked) return { ok: false, reason: 'This reference has been revoked.' };
  if (row.expires_at && new Date(row.expires_at) < new Date()) {
    return { ok: false, reason: 'This reference has expired.' };
  }
  if (row.claimed_by_practitioner_id && practitionerId && row.claimed_by_practitioner_id !== practitionerId) {
    return { ok: false, reason: 'This reference is already linked to another practitioner.' };
  }
  return { ok: true, reference: row };
}

/** Claim a reference for a practitioner (idempotent). */
export async function claimReference(referenceId, practitionerId) {
  return base44.entities.ParticipantReference.update(referenceId, {
    claimed_by_practitioner_id: practitionerId,
    claimed_at: new Date().toISOString(),
  });
}