/**
 * lib/shiftHandover.ts — Helper 7
 * Generates a plain-English shift handover summary from session records.
 * Surfaces as a "Generate summary" button on the worker shift-end screen.
 */

import { supabase } from '@/lib/supabase';

interface ShiftHandoverParams {
  userId: string;
  clientId: string;
  shiftStart: string;
  clientName?: string;
}

export interface ShiftHandoverResult {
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
  };
}
