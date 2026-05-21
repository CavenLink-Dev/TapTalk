/**
 * AddShiftModal — owner schedules a shift.
 * • Two dropdowns: Worker + Client
 * • Date + start/end + service type + location + notes
 * • Conflict detection (double-booking, leave, expired certs, availability)
 * • Optional recurring: weekly/fortnightly, forever-until-stopped
 */
import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { X, AlertTriangle, AlertCircle, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';
import { evaluateShiftBooking } from '@/lib/shiftConflicts';
import { generateOccurrences, newRecurrenceId } from '@/lib/recurrence';

function toLocalIsoDate(d) {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}
function combineDateTime(dateStr, timeStr) { return new Date(`${dateStr}T${timeStr}:00`); }
function diffHours(start, end, dateStr) {
  if (!start || !end) return 0;
  const s = combineDateTime(dateStr, start);
  let e = combineDateTime(dateStr, end);
  if (e <= s) e = new Date(e.getTime() + 24 * 3600000);
  return Math.max(0, (e - s) / 3600000);
}

const DAY_NAMES = [
  { dow: 0, short: 'S' }, { dow: 1, short: 'M' }, { dow: 2, short: 'T' },
  { dow: 3, short: 'W' }, { dow: 4, short: 'T' }, { dow: 5, short: 'F' }, { dow: 6, short: 'S' },
];

export default function AddShiftModal({ open, onClose, workers = [], clients = [], shifts = [], businessId, defaultDate, onCreated }) {
  const initialDate = defaultDate ? toLocalIsoDate(defaultDate) : toLocalIsoDate(new Date());
  const initialDow = defaultDate ? defaultDate.getDay() : new Date().getDay();
  const [form, setForm] = useState({
    worker_id: '', client_id: '', date: initialDate,
    start_time: '09:00', end_time: '13:00',
    service_type: 'personal_care', location: '', notes: '',
  });
  const [recurring, setRecurring] = useState(false);
  const [recurrence, setRecurrence] = useState({
    frequency: 'weekly', days_of_week: [initialDow], forever: true, until: '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const worker = workers.find(w => w.id === form.worker_id);
  const hours = useMemo(() => diffHours(form.start_time, form.end_time, form.date), [form]);

  const evaluation = useMemo(() => {
    if (!worker) return { errors: [], warnings: [] };
    return evaluateShiftBooking({
      worker, shifts,
      dateStr: form.date, startStr: form.start_time, endStr: form.end_time,
    });
  }, [worker, shifts, form.date, form.start_time, form.end_time]);

  const toggleDow = (dow) => {
    setRecurrence(r => ({
      ...r,
      days_of_week: r.days_of_week.includes(dow)
        ? r.days_of_week.filter(d => d !== dow)
        : [...r.days_of_week, dow].sort(),
    }));
  };

  if (!open) return null;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.worker_id || !form.client_id) { haptics.error(); return; }
    if (evaluation.errors.length) { haptics.error(); return; }
    setSaving(true); haptics.medium();

    const client = clients.find(c => c.id === form.client_id);
    const baseShift = {
      business_id: businessId,
      participant_id: client?.id,
      participant_name: client?.full_name || 'Participant',
      carer_id: worker?.id,
      carer_name: worker?.full_name || 'Worker',
      location: form.location || '',
      service_type: form.service_type,
      status: 'scheduled',
      notes: form.notes || '',
      color: 'hsl(var(--primary))',
    };

    try {
      if (recurring && recurrence.days_of_week.length) {
        const rule = {
          frequency: recurrence.frequency,
          days_of_week: recurrence.days_of_week,
          ...(recurrence.forever ? {} : { until: recurrence.until || undefined }),
        };
        const recurrence_id = newRecurrenceId();
        const occurrences = generateOccurrences({
          rule, startDate: form.date, startTime: form.start_time, endTime: form.end_time,
        });
        if (occurrences.length === 0) { haptics.error(); setSaving(false); return; }
        const rows = occurrences.map((o, i) => ({
          ...baseShift,
          start_time: o.start_time,
          end_time: o.end_time,
          recurrence_id,
          recurrence_rule: rule,
          is_recurring_master: i === 0,
        }));
        await base44.entities.Shift.bulkCreate(rows);
        haptics.success();
        onCreated?.({ recurrence_id, count: rows.length });
      } else {
        const start = combineDateTime(form.date, form.start_time);
        let end = combineDateTime(form.date, form.end_time);
        if (end <= start) end = new Date(end.getTime() + 24 * 3600000);
        const created = await base44.entities.Shift.create({
          ...baseShift,
          start_time: start.toISOString(),
          end_time: end.toISOString(),
        });
        haptics.success();
        onCreated?.(created);
      }
      onClose();
    } finally {
      setSaving(false);
    }
  };

  const blocked = evaluation.errors.length > 0;

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold tracking-tight">Schedule Shift</h2>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={submit} className="space-y-3">
          {/* Worker */}
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Support Worker</span>
            <select value={form.worker_id} onChange={e => set('worker_id', e.target.value)} required
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
              <option value="">Select support worker…</option>
              {workers.map(w => <option key={w.id} value={w.id}>{w.full_name}{w.role_title ? ` — ${w.role_title}` : ''}</option>)}
            </select>
          </label>

          {/* Client */}
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Client / Participant</span>
            <select value={form.client_id} onChange={e => set('client_id', e.target.value)} required
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
              <option value="">Select participant…</option>
              {clients.map(c => <option key={c.id} value={c.id}>{c.full_name}{c.ndis_number ? ` · ${c.ndis_number}` : ''}</option>)}
            </select>
          </label>

          {/* Date */}
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Date</span>
            <Input type="date" value={form.date} onChange={e => set('date', e.target.value)} required />
          </label>

          {/* Times */}
          <div className="grid grid-cols-2 gap-3">
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Start</span>
              <Input type="time" value={form.start_time} onChange={e => set('start_time', e.target.value)} required />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">End</span>
              <Input type="time" value={form.end_time} onChange={e => set('end_time', e.target.value)} required />
            </label>
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted">
            <span className="text-xs font-semibold text-muted-foreground">Total hours</span>
            <span className="text-sm font-bold tabular text-foreground">{hours.toFixed(2)}h</span>
          </div>

          {/* Conflict feedback */}
          {worker && (evaluation.errors.length > 0 || evaluation.warnings.length > 0) && (
            <div className="space-y-1.5">
              {evaluation.errors.map((err, i) => (
                <div key={`e${i}`} className="flex items-start gap-2 px-3 py-2 rounded-lg bg-destructive/10 border border-destructive/30">
                  <AlertCircle className="w-4 h-4 text-destructive shrink-0 mt-0.5" />
                  <span className="text-[12px] font-semibold text-destructive">{err}</span>
                </div>
              ))}
              {evaluation.warnings.map((warn, i) => (
                <div key={`w${i}`} className="flex items-start gap-2 px-3 py-2 rounded-lg bg-warning/10 border border-warning/30">
                  <AlertTriangle className="w-4 h-4 text-warning shrink-0 mt-0.5" />
                  <span className="text-[12px] font-semibold text-warning">{warn}</span>
                </div>
              ))}
            </div>
          )}

          {/* Service */}
          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Service Type</span>
            <select value={form.service_type} onChange={e => set('service_type', e.target.value)}
              className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
              <option value="personal_care">Personal Care</option>
              <option value="community_access">Community Access</option>
              <option value="domestic">Domestic Assistance</option>
              <option value="transport">Transport</option>
              <option value="respite">Respite</option>
              <option value="therapy">Therapy</option>
              <option value="other">Other</option>
            </select>
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Location</span>
            <Input value={form.location} onChange={e => set('location', e.target.value)} placeholder="e.g. Client home, community centre" />
          </label>

          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Notes</span>
            <textarea value={form.notes} onChange={e => set('notes', e.target.value)} rows={2}
              className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
              placeholder="Any additional info for the worker…" />
          </label>

          {/* Recurring */}
          <div className="rounded-xl border border-border bg-card-elevated overflow-hidden">
            <label className="flex items-center gap-3 px-3 py-3 cursor-pointer">
              <input type="checkbox" checked={recurring} onChange={e => setRecurring(e.target.checked)} className="w-4 h-4 accent-primary" />
              <Repeat className="w-4 h-4 text-primary" />
              <span className="text-[13px] font-semibold text-foreground flex-1">Repeat this shift</span>
            </label>
            {recurring && (
              <div className="px-3 pb-3 space-y-3 border-t border-border pt-3">
                <div className="flex items-center gap-2">
                  {['weekly', 'fortnightly'].map(f => (
                    <button key={f} type="button"
                      onClick={() => setRecurrence(r => ({ ...r, frequency: f }))}
                      className={`flex-1 h-9 rounded-lg text-[12px] font-semibold capitalize ${recurrence.frequency === f ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                      {f}
                    </button>
                  ))}
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-muted-foreground mb-1.5">Days of week</p>
                  <div className="flex gap-1">
                    {DAY_NAMES.map(d => {
                      const on = recurrence.days_of_week.includes(d.dow);
                      return (
                        <button key={d.dow} type="button" onClick={() => toggleDow(d.dow)}
                          className={`flex-1 h-9 rounded-lg text-[12px] font-bold ${on ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'}`}>
                          {d.short}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input type="checkbox" checked={recurrence.forever} onChange={e => setRecurrence(r => ({ ...r, forever: e.target.checked }))} className="w-4 h-4 accent-primary" />
                  <span className="text-[12px] font-semibold text-foreground">Forever, until I stop it</span>
                </label>
                {!recurrence.forever && (
                  <label className="block">
                    <span className="text-xs font-semibold text-muted-foreground mb-1 block">End date</span>
                    <Input type="date" value={recurrence.until} onChange={e => setRecurrence(r => ({ ...r, until: e.target.value }))} />
                  </label>
                )}
                <p className="text-[11px] text-muted-foreground">
                  Schedules the next 12 weeks of occurrences. Use Stop on any future shift to end the series.
                </p>
              </div>
            )}
          </div>

          <div className="flex gap-2 pt-2">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={saving || blocked || !form.worker_id || !form.client_id} className="flex-1">
              {saving ? 'Saving…' : recurring ? 'Schedule Series' : 'Schedule Shift'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}