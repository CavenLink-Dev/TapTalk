/**
 * Shift conflict + availability helpers used by the Roster.
 */

export function isWorkerOnLeave(worker, dateStr) {
  if (!worker?.leave_periods?.length) return null;
  const day = new Date(dateStr).toDateString();
  for (const l of worker.leave_periods) {
    if (!l.start_date || !l.end_date) continue;
    const s = new Date(l.start_date);
    const e = new Date(l.end_date);
    for (let d = new Date(s); d <= e; d.setDate(d.getDate() + 1)) {
      if (d.toDateString() === day) return l;
    }
  }
  return null;
}

export function isWithinAvailability(worker, dateStr, startStr, endStr) {
  const weekly = worker?.availability_weekly;
  if (!weekly) return true; // no schedule set = always bookable
  const dow = new Date(dateStr).getDay();
  const windows = weekly[String(dow)] || [];
  if (windows.length === 0) return false;
  return windows.some(w => w.start && w.end && startStr >= w.start && endStr <= w.end);
}

export function workerBookingConflicts(worker, shifts, newStart, newEnd, ignoreShiftId) {
  const ns = new Date(newStart).getTime();
  const ne = new Date(newEnd).getTime();
  return shifts.filter(s => {
    if (!s.carer_id || s.carer_id !== worker?.id) return false;
    if (ignoreShiftId && s.id === ignoreShiftId) return false;
    if (s.status === 'cancelled') return false;
    const ss = new Date(s.start_time).getTime();
    const se = new Date(s.end_time).getTime();
    return ss < ne && se > ns;
  });
}

const MANDATORY_CERTS = [
  { key: 'ndis_worker_screening_expiry', label: 'NDIS Worker Screening' },
  { key: 'first_aid_expiry', label: 'First Aid' },
];

export function workerExpiredCerts(worker) {
  if (!worker) return [];
  const today = new Date();
  return MANDATORY_CERTS
    .filter(c => worker[c.key] && new Date(worker[c.key]) < today)
    .map(c => c.label);
}

/**
 * Returns { errors: string[], warnings: string[] } for a candidate booking.
 */
export function evaluateShiftBooking({ worker, shifts, dateStr, startStr, endStr, ignoreShiftId }) {
  const errors = [];
  const warnings = [];
  if (!worker) return { errors, warnings };

  const expired = workerExpiredCerts(worker);
  if (expired.length) errors.push(`Expired: ${expired.join(', ')}`);

  const leave = isWorkerOnLeave(worker, dateStr);
  if (leave) errors.push(`On leave (${leave.reason || 'leave'}) on this day`);

  if (!isWithinAvailability(worker, dateStr, startStr, endStr)) {
    warnings.push('Outside worker’s stated availability for this weekday');
  }

  const startIso = `${dateStr}T${startStr}:00`;
  let endIso = `${dateStr}T${endStr}:00`;
  if (endStr <= startStr) {
    // overnight — push end to next day
    const d = new Date(dateStr);
    d.setDate(d.getDate() + 1);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    endIso = `${yyyy}-${mm}-${dd}T${endStr}:00`;
  }
  const overlaps = workerBookingConflicts(worker, shifts, startIso, endIso, ignoreShiftId);
  if (overlaps.length) {
    errors.push(`Double-booked with ${overlaps.length} existing shift${overlaps.length > 1 ? 's' : ''}`);
  }

  return { errors, warnings };
}