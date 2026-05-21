/**
 * BusinessShiftCard — owner-side card with KM log + stop-series action.
 */
import { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Car, Repeat, MapPin, Clock, Square } from 'lucide-react';
import KmLogSheet from './KmLogSheet';
import { haptics } from '@/lib/haptics';

function fmtTime(iso) {
  return new Date(iso).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit' });
}

export default function BusinessShiftCard({ shift, onUpdated }) {
  const [kmOpen, setKmOpen] = useState(false);
  const hours = ((new Date(shift.end_time) - new Date(shift.start_time)) / 3600000).toFixed(1);
  const isRecurring = !!shift.recurrence_id;
  const stopped = !!shift.recurrence_rule?.stopped_at;

  const stopSeries = async (e) => {
    e.stopPropagation();
    if (!confirm('Stop this recurring series? Future shifts in the series will be cancelled.')) return;
    haptics.warning?.() || haptics.medium();

    // Cancel future shifts in the series and stamp the master
    const all = await base44.entities.Shift.filter({ recurrence_id: shift.recurrence_id }, '-start_time', 500);
    const now = new Date();
    await Promise.all((all || []).map(s => {
      if (new Date(s.start_time) > now && s.status !== 'cancelled') {
        return base44.entities.Shift.update(s.id, {
          status: 'cancelled',
          recurrence_rule: { ...(s.recurrence_rule || {}), stopped_at: now.toISOString() },
        });
      }
      return null;
    }));
    haptics.success();
    onUpdated?.();
  };

  return (
    <>
      <div className="ios-card px-4 py-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold text-foreground truncate">{shift.participant_name}</p>
            <p className="ios-caption mt-0.5">
              {shift.carer_name || 'Unassigned'} · {shift.service_type?.replace('_', ' ')}
            </p>
          </div>
          <div className="text-right">
            <p className="text-[12px] font-bold tabular text-foreground">{fmtTime(shift.start_time)} – {fmtTime(shift.end_time)}</p>
            <p className="text-[11px] text-muted-foreground tabular">{hours}h</p>
          </div>
        </div>

        {shift.location && (
          <p className="text-[11px] text-muted-foreground mt-1.5 flex items-center gap-1">
            <MapPin className="w-3 h-3" /> {shift.location}
          </p>
        )}

        {(shift.km_total || shift.km_route) && (
          <div className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1">
            <Car className="w-3 h-3" />
            {shift.km_total ? `${Number(shift.km_total).toFixed(1)} km` : 'Travel'}
            {shift.km_route ? ` · ${shift.km_route}` : ''}
          </div>
        )}

        <div className="flex items-center gap-2 mt-3 flex-wrap">
          <button
            onClick={() => setKmOpen(true)}
            className="ios-press h-8 px-3 rounded-full bg-muted text-foreground text-[12px] font-semibold inline-flex items-center gap-1.5"
          >
            <Car className="w-3.5 h-3.5" /> {shift.km_total ? 'Edit KM' : 'Log KM'}
          </button>

          {isRecurring && (
            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-primary/10 text-primary">
              <Repeat className="w-3 h-3" /> Recurring
              {stopped && ' · Stopped'}
            </span>
          )}

          {isRecurring && !stopped && new Date(shift.start_time) > new Date() && (
            <button
              onClick={stopSeries}
              className="ios-press h-8 px-3 rounded-full bg-destructive/10 text-destructive text-[12px] font-semibold inline-flex items-center gap-1.5"
            >
              <Square className="w-3.5 h-3.5" /> Stop Series
            </button>
          )}

          {shift.status === 'cancelled' && (
            <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-muted text-muted-foreground">Cancelled</span>
          )}
        </div>
      </div>

      <KmLogSheet open={kmOpen} onClose={() => setKmOpen(false)} shift={shift} onSaved={() => onUpdated?.()} />
    </>
  );
}