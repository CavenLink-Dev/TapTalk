/**
 * WorkerAvailabilityEditor — weekly bookable windows + leave periods for a worker.
 * Roster reads these for conflict detection.
 */
import { useEffect, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';
import { Plus, Trash2, CheckCircle2 } from 'lucide-react';

const DAYS = [
  { dow: 1, label: 'Mon' }, { dow: 2, label: 'Tue' }, { dow: 3, label: 'Wed' },
  { dow: 4, label: 'Thu' }, { dow: 5, label: 'Fri' }, { dow: 6, label: 'Sat' },
  { dow: 0, label: 'Sun' },
];

export default function WorkerAvailabilityEditor({ worker, onSaved }) {
  const [weekly, setWeekly] = useState(worker.availability_weekly || {});
  const [leave, setLeave] = useState(worker.leave_periods || []);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    setWeekly(worker.availability_weekly || {});
    setLeave(worker.leave_periods || []);
  }, [worker.id]);

  const addWindow = (dow) => {
    setWeekly(w => ({ ...w, [dow]: [...(w[dow] || []), { start: '09:00', end: '17:00' }] }));
  };
  const setWindow = (dow, idx, key, val) => {
    setWeekly(w => ({
      ...w,
      [dow]: w[dow].map((win, i) => i === idx ? { ...win, [key]: val } : win),
    }));
  };
  const removeWindow = (dow, idx) => {
    setWeekly(w => ({ ...w, [dow]: w[dow].filter((_, i) => i !== idx) }));
  };

  const addLeave = () => setLeave(l => [...l, { start_date: '', end_date: '', reason: '' }]);
  const setLeaveField = (idx, key, val) => setLeave(l => l.map((p, i) => i === idx ? { ...p, [key]: val } : p));
  const removeLeave = (idx) => setLeave(l => l.filter((_, i) => i !== idx));

  const save = async () => {
    setSaving(true);
    haptics.medium();
    await base44.entities.Worker.update(worker.id, {
      availability_weekly: weekly,
      leave_periods: leave.filter(l => l.start_date && l.end_date),
    });
    setSaving(false);
    setSaved(true);
    haptics.success();
    setTimeout(() => setSaved(false), 1800);
    onSaved?.();
  };

  return (
    <div className="space-y-5">
      {/* Weekly availability */}
      <section className="ios-card overflow-hidden">
        <div className="px-4 py-3 hairline-b">
          <h3 className="text-[14px] font-bold text-foreground">Weekly Availability</h3>
          <p className="ios-caption mt-0.5">Tap a day to add bookable windows. Empty = unavailable.</p>
        </div>
        <div className="divide-y divide-border">
          {DAYS.map(d => {
            const windows = weekly[d.dow] || [];
            return (
              <div key={d.dow} className="px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[13px] font-bold text-foreground w-12">{d.label}</span>
                  <button
                    onClick={() => addWindow(d.dow)}
                    className="ios-press text-[12px] font-semibold text-primary inline-flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add window
                  </button>
                </div>
                {windows.length === 0 ? (
                  <p className="text-[11px] text-muted-foreground italic">Not available</p>
                ) : (
                  <div className="space-y-1.5">
                    {windows.map((w, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <Input type="time" value={w.start || ''} onChange={e => setWindow(d.dow, i, 'start', e.target.value)} className="h-9 flex-1" />
                        <span className="text-muted-foreground text-xs">–</span>
                        <Input type="time" value={w.end || ''} onChange={e => setWindow(d.dow, i, 'end', e.target.value)} className="h-9 flex-1" />
                        <button onClick={() => removeWindow(d.dow, i)} className="ios-press w-8 h-8 rounded-md hover:bg-destructive/10 text-destructive flex items-center justify-center">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Leave */}
      <section className="ios-card overflow-hidden">
        <div className="flex items-center justify-between px-4 py-3 hairline-b">
          <div>
            <h3 className="text-[14px] font-bold text-foreground">Leave Periods</h3>
            <p className="ios-caption mt-0.5">Block out planned leave so the roster won't book them.</p>
          </div>
          <button onClick={addLeave} className="ios-press text-[12px] font-semibold text-primary inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </div>
        <div className="divide-y divide-border">
          {leave.length === 0 ? (
            <p className="text-[12px] text-muted-foreground px-4 py-4 italic">No leave booked.</p>
          ) : leave.map((l, i) => (
            <div key={i} className="px-4 py-3 space-y-2">
              <div className="grid grid-cols-2 gap-2">
                <Input type="date" value={l.start_date || ''} onChange={e => setLeaveField(i, 'start_date', e.target.value)} className="h-9" />
                <Input type="date" value={l.end_date || ''} onChange={e => setLeaveField(i, 'end_date', e.target.value)} className="h-9" />
              </div>
              <div className="flex items-center gap-2">
                <Input value={l.reason || ''} onChange={e => setLeaveField(i, 'reason', e.target.value)} placeholder="Reason (annual leave, sick…)" className="h-9 flex-1" />
                <button onClick={() => removeLeave(i)} className="ios-press w-9 h-9 rounded-md hover:bg-destructive/10 text-destructive flex items-center justify-center">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <div className="flex justify-end">
        <Button onClick={save} disabled={saving} className="gap-2">
          {saved ? <><CheckCircle2 className="w-4 h-4" /> Saved</> : saving ? 'Saving…' : 'Save Availability'}
        </Button>
      </div>
    </div>
  );
}