/**
 * KmLogSheet — bottom-sheet for logging travel/km on an individual shift.
 */
import { useMemo, useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { haptics } from '@/lib/haptics';
import { X, Car } from 'lucide-react';

export default function KmLogSheet({ open, onClose, shift, onSaved }) {
  const [form, setForm] = useState({
    km_start: shift?.km_start ?? '',
    km_end: shift?.km_end ?? '',
    km_route: shift?.km_route || '',
  });
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));
  const total = useMemo(() => {
    const s = Number(form.km_start), e = Number(form.km_end);
    if (!isFinite(s) || !isFinite(e) || e < s) return 0;
    return e - s;
  }, [form.km_start, form.km_end]);

  if (!open || !shift) return null;

  const save = async (e) => {
    e.preventDefault();
    setSaving(true); haptics.medium();
    const updated = await base44.entities.Shift.update(shift.id, {
      km_start: form.km_start === '' ? undefined : Number(form.km_start),
      km_end: form.km_end === '' ? undefined : Number(form.km_end),
      km_total: total,
      km_route: form.km_route || '',
    });
    haptics.success();
    setSaving(false);
    onSaved?.(updated);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-panel" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Car className="w-5 h-5 text-primary" />
            <h2 className="text-lg font-bold tracking-tight">Travel & KM</h2>
          </div>
          <button onClick={onClose} className="w-8 h-8 rounded-full hover:bg-muted flex items-center justify-center" aria-label="Close">
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="ios-footnote mb-3">
          {shift.carer_name} → {shift.participant_name}
        </p>

        <form onSubmit={save} className="space-y-3">
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Odometer Start (km)</span>
              <Input inputMode="decimal" value={form.km_start} onChange={e => set('km_start', e.target.value.replace(/[^0-9.]/g, ''))} />
            </label>
            <label className="block">
              <span className="text-xs font-semibold text-muted-foreground mb-1 block">Odometer End (km)</span>
              <Input inputMode="decimal" value={form.km_end} onChange={e => set('km_end', e.target.value.replace(/[^0-9.]/g, ''))} />
            </label>
          </div>

          <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted">
            <span className="text-xs font-semibold text-muted-foreground">Total distance</span>
            <span className="text-sm font-bold tabular text-foreground">{total.toFixed(1)} km</span>
          </div>

          <label className="block">
            <span className="text-xs font-semibold text-muted-foreground mb-1 block">Route / Notes</span>
            <textarea
              value={form.km_route}
              onChange={e => set('km_route', e.target.value)}
              rows={3}
              className="w-full px-3 py-2 rounded-md border border-input bg-background text-sm resize-none"
              placeholder="e.g. Home → community centre → home"
            />
          </label>

          <div className="flex gap-2 pt-1">
            <Button type="button" variant="outline" onClick={onClose} className="flex-1">Cancel</Button>
            <Button type="submit" disabled={saving} className="flex-1">
              {saving ? 'Saving…' : 'Save Travel Log'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}