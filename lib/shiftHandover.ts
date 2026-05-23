/**
 * lib/shiftHandover.ts — Helper 7
<<<<<<< HEAD
 *
 * Generates a plain-English shift handover summary by reading session
 * records: medications, incidents, communication events, and completed
 * routine steps. Surfaces as a "Generate summary" button on the worker
 * shift-end screen.
 *
 * Usage (in worker shift-end screen):
 *   const summary = await generateShiftHandover({ userId, clientId, shiftStart });
 *   // summary is a plain text paragraph ready to paste into shift notes
=======
 * Generates a plain-English shift handover summary from session records.
 * Surfaces as a "Generate summary" button on the worker shift-end screen.
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
 */

import { supabase } from '@/lib/supabase';

interface ShiftHandoverParams {
<<<<<<< HEAD
  /** The support worker's user ID */
  userId: string;
  /** The participant/client user ID (for communication_logs lookup) */
  clientId: string;
  /** ISO timestamp — only records after this time are included */
  shiftStart: string;
  /** Optional: client display name for the summary text */
=======
  userId: string;
  clientId: string;
  shiftStart: string;
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
  clientName?: string;
}

export interface ShiftHandoverResult {
<<<<<<< HEAD
  /** Human-readable paragraph ready to paste into notes */
  summary: string;
  /** Raw counts for display in UI if needed */
  counts: {
    medications: number;
    incidents: number;
    communicationEvents: number;
    routineStepsCompleted: number;
  };
}

/**
 * Queries records created after `shiftStart` and builds a summary paragraph.
 */
export async function generateShiftHandover(
  params: ShiftHandoverParams,
): Promise<ShiftHandoverResult> {
  const { userId, clientId, shiftStart, clientName = 'the participant' } = params;

  // ── Medications ───────────────────────────────────────────────────────────
  const { data: meds } = await supabase
    .from('medications')
    .select('id')
    .eq('user_id', clientId)
    .gte('created_at', shiftStart);

  const medicationCount = meds?.length ?? 0;

  // ── Incidents ─────────────────────────────────────────────────────────────
  const { data: incidents } = await supabase
    .from('incidents')
    .select('id')
    .eq('user_id', clientId)
    .gte('created_at', shiftStart);

  const incidentCount = incidents?.length ?? 0;

  // ── Communication events ──────────────────────────────────────────────────
  const { data: comms } = await supabase
    .from('communication_logs')
    .select('id')
    .eq('user_id', clientId)
    .gte('timestamp', shiftStart);

  const commCount = comms?.length ?? 0;

  // ── Routine steps completed ───────────────────────────────────────────────
  const { data: steps } = await supabase
    .from('routine_steps')
    .select('id')
    .eq('user_id', clientId)
    .eq('is_done', true)
    .gte('updated_at', shiftStart);

  const stepCount = steps?.length ?? 0;

  // ── Build summary paragraph ───────────────────────────────────────────────
  const parts: string[] = [];

  parts.push(
    `During this shift, ${clientName} completed ${stepCount} routine step${stepCount !== 1 ? 's' : ''}.`,
  );

  if (medicationCount > 0) {
    parts.push(
      `${medicationCount} medication${medicationCount !== 1 ? 's were' : ' was'} recorded.`,
    );
  } else {
    parts.push('No medications were recorded during this shift.');
  }

  if (commCount > 0) {
    parts.push(
      `${clientName.charAt(0).toUpperCase() + clientName.slice(1)} communicated ${commCount} time${commCount !== 1 ? 's' : ''} using TapTalk.`,
    );
  }

  if (incidentCount > 0) {
    parts.push(
      `${incidentCount} incident${incidentCount !== 1 ? 's were' : ' was'} logged — see incident reports for details.`,
    );
  } else {
    parts.push('No incidents were recorded.');
  }

  return {
    summary: parts.join(' '),
    counts: {
      medications: medicationCount,
      incidents: incidentCount,
      communicationEvents: commCount,
      routineStepsCompleted: stepCount,
    },
=======
  summary: string;
  counts: { medications: number; incidents: number; communicationEvents: number; routineStepsCompleted: number };
}

export async function generateShiftHandover(params: ShiftHandoverParams): Promise<ShiftHandoverResult> {
  const { clientId, shiftStart, clientName = 'the participant' } = params;

  const [{ data: meds }, { data: incidents }, { data: comms }, { data: steps }] = await Promise.all([
    supabase.from('medications').select('id').eq('user_id', clientId).gte('created_at', shiftStart),
    supabase.from('incidents').select('id').eq('user_id', clientId).gte('created_at', shiftStart),
    supabase.from('communication_logs').select('id').eq('user_id', clientId).gte('timestamp', shiftStart),
    supabase.from('routine_steps').select('id').eq('user_id', clientId).eq('is_done', true).gte('updated_at', shiftStart),
  ]);

  const medicationCount = meds?.length ?? 0;
  const incidentCount = incidents?.length ?? 0;
  const commCount = comms?.length ?? 0;
  const stepCount = steps?.length ?? 0;

  const parts: string[] = [];
  parts.push(`During this shift, ${clientName} completed ${stepCount} routine step${stepCount !== 1 ? 's' : ''}.`);
  parts.push(medicationCount > 0
    ? `${medicationCount} medication${medicationCount !== 1 ? 's were' : ' was'} recorded.`
    : 'No medications were recorded during this shift.');
  if (commCount > 0)
    parts.push(`${clientName.charAt(0).toUpperCase() + clientName.slice(1)} communicated ${commCount} time${commCount !== 1 ? 's' : ''} using TapTalk.`);
  parts.push(incidentCount > 0
    ? `${incidentCount} incident${incidentCount !== 1 ? 's were' : ' was'} logged — see incident reports for details.`
    : 'No incidents were recorded.');

  return {
    summary: parts.join(' '),
    counts: { medications: medicationCount, incidents: incidentCount, communicationEvents: commCount, routineStepsCompleted: stepCount },
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
  };
}
