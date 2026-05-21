/**
 * VocaShiftDetail — full-page shift workflow.
 *
 * Designed for adult support workers — professional, glassy, restrained.
 *   1. Care information disclosure rows (refined typography, generous spacing)
 *   2. Hold-to-Start  → status "in_progress"
 *   3. Sign on signature pad
 *   4. Hold-to-Complete (requires signature) → status "completed"
 *      → navigates to /shift-notes/:id
 */
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import Layout from '../components/vocalink/Layout';
import HoldButton from '../components/vocalink/HoldButton';
import SignaturePad from '../components/vocalink/SignaturePad';
import { base44 } from '@/api/base44Client';
import {
  ChevronLeft, ChevronDown, Clock, MapPin, User,
  FileText, ShieldAlert, Shield, AlertCircle, PenLine, Play, Square,
} from 'lucide-react';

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
function fmtDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });
}

/** Disclosure row — taller, hairline divider, refined typography. */
function DisclosureRow({ section, value, open, onToggle, isLast }) {
  const Icon = section.icon;
  const hasContent = value && value.trim?.().length > 0;
  return (
    <div>
      <button
        onClick={onToggle}
        className="ios-press w-full flex items-center gap-3 px-5 py-4 text-left"
        aria-expanded={open}
      >
        <span className="w-9 h-9 rounded-xl bg-foreground/[0.06] text-foreground/70 flex items-center justify-center shrink-0">
          <Icon className="w-4 h-4" strokeWidth={1.75} />
        </span>
        <div className="flex-1 min-w-0">
          <p className="ios-body font-semibold text-foreground">{section.label}</p>
          {!open && (
            <p className="ios-footnote text-muted-foreground truncate mt-0.5">
              {hasContent ? value : <span className="italic">{section.placeholder}</span>}
            </p>
          )}
        </div>
        <ChevronDown
          className={`w-4 h-4 text-muted-foreground/60 transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
          strokeWidth={2}
        />
      </button>
      {open && (
        <div className="px-5 pb-5 -mt-1">
          <div className="ml-12 ios-body text-foreground/85 whitespace-pre-wrap leading-relaxed">
            {hasContent
              ? value
              : <span className="text-muted-foreground italic">{section.placeholder}</span>}
          </div>
        </div>
      )}
      {!isLast && <div className="ml-[68px] mr-5 h-px bg-border/60" />}
    </div>
  );
}

export default function VocaShiftDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [shift, setShift] = useState(null);
  const [expanded, setExpanded] = useState(null);
  const [signature, setSignature] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setLoading(true);
      const all = await base44.entities.Shift.list('-start_time', 200);
      const s = all.find(x => x.id === id);
      if (s) {
        setShift(s);
        setSignature(s.signature_data || '');
      }
      setLoading(false);
    })();
  }, [id]);

  async function startShift() {
    const updated = await base44.entities.Shift.update(shift.id, {
      status: 'in_progress',
      clock_in_time: new Date().toISOString(),
    });
    setShift({ ...shift, ...updated });
  }

  async function completeShift() {
    const updated = await base44.entities.Shift.update(shift.id, {
      status: 'completed',
      clock_out_time: new Date().toISOString(),
      signature_data: signature,
    });
    setShift({ ...shift, ...updated });
    navigate(`/shift-notes/${shift.id}`);
  }

  if (loading || !shift) {
    return (
      <Layout>
        <div className="page-pad ios-body text-muted-foreground">Loading shift…</div>
      </Layout>
    );
  }

  const isActive = shift.status === 'in_progress';
  const isDone = shift.status === 'completed';

  // Refined graphite palette for the primary action — less "kid blue", more grown-up.
  const ACTION_BASE = 'hsl(220 16% 22%)';
  const ACTION_FILL = 'hsl(142 50% 38%)';

  return (
    <Layout>
      <div className="flex flex-col h-full overflow-hidden bg-background">
        {/* iOS nav bar — translucent, glass */}
        <div className="ios-blur hairline-b px-3 py-2 flex items-center gap-2 sticky top-0 z-10">
          <button
            onClick={() => navigate(-1)}
            className="ios-press inline-flex items-center gap-1 text-foreground/80 font-semibold pr-2 py-1.5"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2.5} /> Back
          </button>
          <div className="flex-1 text-center">
            <p className="ios-title-2 text-foreground truncate">Shift</p>
          </div>
          <div className="w-16" />
        </div>

        <div className="flex-1 overflow-y-auto">
          {/* Participant header — generous, restrained */}
          <header className="px-5 pt-6 pb-5">
            <p className="ios-caption uppercase tracking-wider">Participant</p>
            <h1 className="ios-large-title text-foreground mt-0.5 truncate">{shift.participant_name}</h1>
            <p className="ios-footnote text-muted-foreground mt-1">{fmtDate(shift.start_time)}</p>

            <div className="flex items-center flex-wrap gap-x-5 gap-y-1.5 mt-3">
              <span className="inline-flex items-center gap-1.5 ios-body text-foreground/80">
                <Clock className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
                {fmtTime(shift.start_time)} – {fmtTime(shift.end_time)}
              </span>
              {shift.location && (
                <span className="inline-flex items-center gap-1.5 ios-body text-foreground/80 truncate">
                  <MapPin className="w-4 h-4 text-muted-foreground" strokeWidth={1.75} />
                  <span className="truncate">{shift.location}</span>
                </span>
              )}
            </div>
          </header>

          {/* Care information — single glass card with hairline dividers */}
          <section className="px-4">
            <p className="ios-caption uppercase tracking-wider px-2 mb-2 text-muted-foreground">
              Care Information
            </p>
            <div
              className="rounded-2xl overflow-hidden"
              style={{
                background: 'hsl(var(--card) / 0.7)',
                backdropFilter: 'saturate(180%) blur(22px)',
                WebkitBackdropFilter: 'saturate(180%) blur(22px)',
                border: '0.5px solid hsl(var(--border) / 0.7)',
                boxShadow: '0 1px 2px hsl(0 0% 0% / 0.04), 0 8px 24px hsl(0 0% 0% / 0.05)',
              }}
            >
              {SECTIONS.map((s, idx) => (
                <DisclosureRow
                  key={s.key}
                  section={s}
                  value={shift[s.key]}
                  open={expanded === s.key}
                  onToggle={() => setExpanded(expanded === s.key ? null : s.key)}
                  isLast={idx === SECTIONS.length - 1}
                />
              ))}
            </div>
          </section>

          {/* Signature — appears only while shift is active */}
          {isActive && (
            <section className="px-4 mt-6">
              <div className="flex items-center gap-2 mb-2 px-2">
                <PenLine className="w-4 h-4 text-foreground/70" strokeWidth={1.75} />
                <p className="ios-body font-semibold text-foreground">Carer Signature</p>
              </div>
              <SignaturePad onChange={setSignature} />
              {!signature && (
                <p className="ios-caption mt-1.5 px-2 text-muted-foreground">
                  Required before completing the shift.
                </p>
              )}
            </section>
          )}

          {/* Primary action — bottom-anchored, ergonomic */}
          <div className="px-4 mt-6 mb-8">
            {!isActive && !isDone && (
              <HoldButton
                label="Hold to Start Shift"
                holdingLabel="Keep holding…"
                completedLabel="Started"
                onComplete={startShift}
                baseColor={ACTION_BASE}
                fillColor={ACTION_FILL}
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
                baseColor={ACTION_BASE}
                fillColor={ACTION_FILL}
                icon={<Square className="w-4 h-4" fill="currentColor" />}
              />
            )}
            {isDone && (
              <button
                onClick={() => navigate(`/shift-notes/${shift.id}`)}
                className="ios-press w-full h-14 rounded-2xl font-semibold text-[17px] text-white"
                style={{
                  background: ACTION_BASE,
                  boxShadow: '0 4px 16px hsl(220 16% 0% / 0.18)',
                }}
              >
                Open Shift Notes
              </button>
            )}
          </div>
        </div>
      </div>
    </Layout>
  );
}