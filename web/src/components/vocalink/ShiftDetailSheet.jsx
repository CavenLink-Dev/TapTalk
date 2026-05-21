/**
 * iOS bottom sheet for shift details.
 * - Tappable disclosure rows for care info (Plan, Behaviour, NDIS, Description, Allergies)
 * - Hold-to-start
 * - Signature required before Hold-to-complete
 * - Hold-to-complete navigates to /shift-notes/:id
 */
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  X, ChevronRight, Clock, MapPin, User,
  FileText, ShieldAlert, Shield, AlertCircle, PenLine, Play, Square
} from 'lucide-react';
import { base44 } from '@/api/base44Client';
import HoldButton from './HoldButton';
import SignaturePad from './SignaturePad';

const SECTIONS = [
  { key: 'care_plan', label: 'Care Plan', icon: FileText, placeholder: 'No care plan recorded.' },
  { key: 'behaviour_support', label: 'Behaviour Support', icon: ShieldAlert, placeholder: 'No behaviour preventative strategies recorded.' },
  { key: 'ndis_safety', label: 'NDIS Safety Rules', icon: Shield, placeholder: 'No NDIS safety rules recorded.' },
  { key: 'description', label: 'About the Participant', icon: User, placeholder: 'No description recorded.' },
  { key: 'allergies', label: 'Allergies', icon: AlertCircle, placeholder: 'No allergies recorded.' },
];

function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true });
}

export default function ShiftDetailSheet({ shift, onClose, onUpdated }) {
  const navigate = useNavigate();
  const [expanded, setExpanded] = useState(null);
  const [signature, setSignature] = useState(shift?.signature_data || '');
  const [current, setCurrent] = useState(shift);

  // Keep local state in sync if parent updates the shift prop
  useEffect(() => { setCurrent(shift); setSignature(shift?.signature_data || ''); }, [shift?.id]);

  if (!current) return null;

  const isActive = current.status === 'in_progress';
  const isDone = current.status === 'completed';

  async function startShift() {
    const updated = await base44.entities.Shift.update(current.id, {
      status: 'in_progress',
      clock_in_time: new Date().toISOString(),
    });
    setCurrent({ ...current, ...updated });
    onUpdated?.({ ...current, ...updated });
  }

  async function completeShift() {
    const updated = await base44.entities.Shift.update(current.id, {
      status: 'completed',
      clock_out_time: new Date().toISOString(),
      signature_data: signature,
    });
    setCurrent({ ...current, ...updated });
    onUpdated?.({ ...current, ...updated });
    onClose?.();
    navigate(`/shift-notes/${current.id}`);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center" role="dialog" aria-modal="true">
      {/* Dimmed scrim */}
      <button
        aria-label="Close"
        className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
        onClick={onClose}
      />

      {/* Sheet */}
      <div
        className="relative w-full sm:max-w-lg rounded-t-[28px] overflow-hidden animate-slide-up"
        style={{
          background: 'hsl(var(--card) / 0.96)',
          backdropFilter: 'saturate(180%) blur(28px)',
          WebkitBackdropFilter: 'saturate(180%) blur(28px)',
          maxHeight: '92vh',
          boxShadow: '0 -12px 40px hsl(0 0% 0% / 0.22)',
        }}
      >
        {/* Drag handle */}
        <div className="pt-2 pb-1 flex justify-center">
          <span className="block w-9 h-1 rounded-full bg-foreground/20" />
        </div>

        {/* Header */}
        <div className="px-5 pt-2 pb-3 flex items-start justify-between">
          <div className="min-w-0">
            <p className="ios-caption">Shift</p>
            <h2 className="ios-large-title text-foreground truncate">{current.participant_name}</h2>
            <div className="flex items-center gap-3 mt-1 ios-footnote">
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5" />
                {fmtTime(current.start_time)} – {fmtTime(current.end_time)}
              </span>
              {current.location && (
                <span className="inline-flex items-center gap-1 truncate">
                  <MapPin className="w-3.5 h-3.5" /> {current.location}
                </span>
              )}
            </div>
          </div>
          <button
            onClick={onClose}
            className="ios-press w-9 h-9 rounded-full bg-muted flex items-center justify-center text-muted-foreground"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="overflow-y-auto px-4 pb-6" style={{ maxHeight: 'calc(92vh - 140px)' }}>
          {/* Info disclosure list */}
          <div className="ios-list">
            {SECTIONS.map((s) => {
              const Icon = s.icon;
              const value = current[s.key];
              const open = expanded === s.key;
              return (
                <div key={s.key}>
                  <button
                    onClick={() => setExpanded(open ? null : s.key)}
                    className="w-full ios-list-row text-left"
                    aria-expanded={open}
                  >
                    <span className="w-7 h-7 rounded-md bg-primary/12 text-primary flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4" strokeWidth={2} />
                    </span>
                    <span className="flex-1 ios-body font-medium text-foreground">{s.label}</span>
                    <ChevronRight
                      className={`w-4 h-4 text-muted-foreground transition-transform ${open ? 'rotate-90' : ''}`}
                    />
                  </button>
                  {open && (
                    <div className="px-4 pb-3 -mt-1 ios-body text-foreground/85 whitespace-pre-wrap">
                      {value && value.trim().length > 0 ? value : (
                        <span className="text-muted-foreground italic">{s.placeholder}</span>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Signature (only when active, before completing) */}
          {isActive && (
            <div className="mt-5">
              <div className="flex items-center gap-2 mb-2 px-1">
                <PenLine className="w-4 h-4 text-primary" />
                <p className="ios-title-2 text-foreground">Carer signature</p>
              </div>
              <SignaturePad onChange={setSignature} />
              {!signature && (
                <p className="ios-caption mt-1 px-1">Required before completing the shift.</p>
              )}
            </div>
          )}

          {/* Primary action */}
          <div className="mt-5">
            {!isActive && !isDone && (
              <HoldButton
                label="Hold to Start Shift"
                holdingLabel="Keep holding…"
                completedLabel="Started"
                onComplete={startShift}
                icon={<Play className="w-4 h-4" fill="currentColor" />}
              />
            )}
            {isActive && (
              <HoldButton
                label="Hold to Complete Shift"
                holdingLabel="Keep holding…"
                completedLabel="Completing…"
                onComplete={completeShift}
                disabled={!signature}
                icon={<Square className="w-4 h-4" fill="currentColor" />}
              />
            )}
            {isDone && (
              <button
                onClick={() => navigate(`/shift-notes/${current.id}`)}
                className="ios-press w-full h-14 rounded-2xl bg-primary text-primary-foreground font-semibold text-[17px]"
              >
                Open Shift Notes
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}