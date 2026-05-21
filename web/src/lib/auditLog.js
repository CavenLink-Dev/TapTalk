import supabase from './supabaseClient';

export async function logAction({ action, entity, entityId, participantId, details, carerId, carerEmail }) {
  try {
    await supabase.from('audit_logs').insert({
      action,
      entity,
      entity_id: entityId,
      participant_id: participantId,
      details,
      carer_id: carerId,
      carer_email: carerEmail,
      created_at: new Date().toISOString(),
    });
  } catch {
    console.warn('Audit log failed:', action, entity);
  }
}