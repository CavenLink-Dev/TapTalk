/**
 * Glassy iOS-style shift row.
 * Whole card is tappable — opens detail sheet via onTap.
 */
import { Clock, MapPin, ChevronRight, CheckCircle2 } from 'lucide-react';

function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true });
}
function hoursBetween(a, b) {
  if (!a || !b) return 0;
  const ms = new Date(b) - new Date(a);
  return Math.max(0, ms / 3600000);
}

const STATUS_META = {
  scheduled:   { label: 'Scheduled',   tint: 'hsl(175 35% 48%)' },
  in_progress: { label: 'In progress', tint: 'hsl(var(--success))' },
  completed:   { label: 'Completed',   tint: 'hsl(175 30% 42%)' },
  cancelled:   { label: 'Cancelled',   tint: 'hsl(var(--destructive))' },
};

export default function ShiftCard({ shift, onTap }) {
  const accent = shift.color || 'hsl(var(--primary))';
  const status = STATUS_META[shift.status] || STATUS_META.scheduled;
  const hours = hoursBetween(shift.start_time, shift.end_time).toFixed(1);
  const isDone = shift.status === 'completed';
  const isActive = shift.status === 'in_progress';

  return (
    <button
      onClick={() => onTap?.(shift)}
      className="ios-press relative w-full text-left rounded-2xl overflow-hidden"
      style={{
        background: 'hsl(var(--card) / 0.7)',
        backdropFilter: 'saturate(180%) blur(22px)',
        WebkitBackdropFilter: 'saturate(180%) blur(22px)',
        border: '0.5px solid hsl(var(--border) / 0.7)',
        boxShadow: '0 1px 2px hsl(0 0% 0% / 0.04), 0 6px 16px hsl(0 0% 0% / 0.04)',
      }}
    >
      {/* Left accent stripe */}
      <span
        aria-hidden
        className="absolute left-0 top-3 bottom-3 w-1 rounded-r-full"
        style={{ background: accent }}
      />

      <div className="pl-4 pr-3 py-3 flex items-center gap-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-0.5">
            <p className="ios-title-2 text-foreground truncate">{shift.participant_name}</p>
            <span
              className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-md"
              style={{ background: `${status.tint}1f`, color: status.tint }}
            >
              {status.label}
            </span>
          </div>

          <div className="flex items-center gap-3 ios-footnote">
            <span className="inline-flex items-center gap-1">
              <Clock className="w-3 h-3" strokeWidth={2} />
              {fmtTime(shift.start_time)} – {fmtTime(shift.end_time)}
            </span>
            <span className="tabular text-muted-foreground">{hours}h</span>
          </div>

          {shift.location && (
            <div className="flex items-center gap-1 mt-1 ios-caption truncate">
              <MapPin className="w-3 h-3" strokeWidth={2} />
              <span className="truncate">{shift.location}</span>
            </div>
          )}
        </div>

        {isDone ? (
          <div className="shrink-0 h-8 w-8 rounded-full bg-success/15 text-success flex items-center justify-center">
            <CheckCircle2 className="w-4 h-4" strokeWidth={2.2} />
          </div>
        ) : (
          <ChevronRight
            className={`w-5 h-5 shrink-0 ${isActive ? 'text-success' : 'text-muted-foreground'}`}
            strokeWidth={2}
          />
        )}
      </div>
    </button>
  );
}