/**
 * PractitionerDashboard — landing for the Practitioner role.
 * Adapts based on practitioner_type (Behaviour, Speech, OT, etc.).
 *
 * Access is gated by a participant reference number: a Practitioner who hasn't
 * presented a valid reference is shown a claim screen, NOT participant data.
 */
import { useEffect, useMemo, useState } from 'react';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import PractitionerLayout from '@/components/practitioner/PractitionerLayout';
import SubmissionSheet from '@/components/practitioner/SubmissionSheet';
import { validateReference, claimReference } from '@/lib/practitionerRefs';
import { haptics } from '@/lib/haptics';
import {
  FileText, Target, ClipboardList, AlertTriangle, Upload, NotebookPen, ShieldCheck, Loader2, KeyRound
} from 'lucide-react';

const TYPE_ROLE_BLURB = {
  behaviour_practitioner: 'Focus: Behaviour Support Plans, restrictive practice review, ABC incidents.',
  speech_pathologist: 'Focus: AAC strategies, swallowing/feeding plans, communication goals.',
  occupational_therapist: 'Focus: Functional capacity, sensory plans, assistive tech reviews.',
  psychologist: 'Focus: Mental health plans, therapy goals, risk assessments.',
  physiotherapist: 'Focus: Mobility plans, transfer protocols, exercise routines.',
  other: 'Focus: Allied-health interventions for your participant.',
};

// Practitioner type → recommended quick actions
const ACTIONS_BY_TYPE = {
  behaviour_practitioner: ['progress_note', 'incident', 'plan', 'goal', 'task', 'document'],
  speech_pathologist: ['progress_note', 'goal', 'plan', 'task', 'document'],
  occupational_therapist: ['progress_note', 'goal', 'plan', 'task', 'document'],
  psychologist: ['progress_note', 'goal', 'plan', 'incident', 'document'],
  physiotherapist: ['progress_note', 'goal', 'plan', 'task', 'document'],
  other: ['progress_note', 'goal', 'plan', 'task', 'document', 'incident'],
};

const ACTION_META = {
  progress_note: { label: 'Progress Note', icon: NotebookPen, hint: 'Add a clinical note' },
  goal: { label: 'New Goal', icon: Target, hint: 'NDIS goal & milestones' },
  plan: { label: 'New Plan', icon: FileText, hint: 'Therapy / BSP / Plan upload' },
  task: { label: 'Assign Task', icon: ClipboardList, hint: 'For the support worker' },
  incident: { label: 'Log Incident', icon: AlertTriangle, hint: 'Behaviour / occurrence' },
  document: { label: 'Upload Document', icon: Upload, hint: 'Reports & files' },
};

function fmtTime(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleString('en-AU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

export default function PractitionerDashboard() {
  const { user, profile } = useVocaAuth();
  const [reference, setReference] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [sheetType, setSheetType] = useState(null);

  // Claim-flow state
  const [codeInput, setCodeInput] = useState(sessionStorage.getItem('practitioner_reference') || '');
  const [claiming, setClaiming] = useState(false);
  const [claimError, setClaimError] = useState('');

  const practitionerType = profile?.practitioner_type || 'other';
  const actions = ACTIONS_BY_TYPE[practitionerType] || ACTIONS_BY_TYPE.other;

  // On mount — try to auto-validate the reference left by VocaLogin
  useEffect(() => {
    let cancelled = false;
    async function tryAuto() {
      const stored = sessionStorage.getItem('practitioner_reference');
      if (!stored) { setLoading(false); return; }
      const { ok, reference: row, reason } = await validateReference(stored, user?.id);
      if (cancelled) return;
      if (ok) {
        setReference(row);
        if (!row.claimed_by_practitioner_id) await claimReference(row.id, user?.id || 'guest-demo');
        loadSubmissions(row);
      } else {
        setClaimError(reason || '');
        setLoading(false);
      }
    }
    tryAuto();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function loadSubmissions(ref) {
    const rows = await base44.entities.PractitionerSubmission
      .filter({ reference_number: ref.code }, '-created_date', 200)
      .catch(() => []);
    setSubmissions(rows || []);
    setLoading(false);
  }

  const submitClaim = async (e) => {
    e.preventDefault();
    if (!codeInput.trim()) return;
    setClaiming(true); setClaimError(''); haptics.medium();
    const { ok, reference: row, reason } = await validateReference(codeInput.trim(), user?.id);
    if (!ok) { setClaimError(reason); setClaiming(false); haptics.error(); return; }
    sessionStorage.setItem('practitioner_reference', row.code);
    if (!row.claimed_by_practitioner_id) await claimReference(row.id, user?.id || 'guest-demo');
    setReference(row);
    haptics.success();
    setClaiming(false);
    loadSubmissions(row);
  };

  const counts = useMemo(() => {
    const c = { progress_note: 0, goal: 0, plan: 0, task: 0, incident: 0, document: 0 };
    submissions.forEach(s => { if (c[s.submission_type] != null) c[s.submission_type]++; });
    return c;
  }, [submissions]);

  // ──────── Reference claim screen ────────
  if (!reference) {
    return (
      <PractitionerLayout>
        <section className="mt-4 rounded-3xl overflow-hidden" style={{ background: 'rgba(28,28,32,0.55)', border: '0.5px solid rgba(255,255,255,0.1)' }}>
          <div className="px-5 py-6">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3" style={{ background: 'rgba(10,132,255,0.18)', color: '#0A84FF' }}>
              <KeyRound className="w-5 h-5" />
            </div>
            <h1 className="text-[22px] font-bold tracking-tight">Enter Reference Number</h1>
            <p className="text-[13px] text-white/60 mt-1">
              A Participant or their Parental Supervision must issue you a reference code before you can access their NDIS data.
            </p>

            <form onSubmit={submitClaim} className="mt-5 space-y-3">
              <input
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
                placeholder="e.g. CL-7K4P-29X"
                className="w-full h-12 rounded-xl px-4 text-[16px] font-mono tracking-wider outline-none"
                style={{ background: 'rgba(20,20,25,0.8)', border: '0.5px solid rgba(255,255,255,0.10)', color: '#fff' }}
                autoFocus
              />
              {claimError && (
                <p className="text-[12px] text-red-400 bg-red-500/10 rounded-lg px-3 py-2">{claimError}</p>
              )}
              <button
                type="submit"
                disabled={claiming || !codeInput.trim()}
                className="ios-press w-full h-12 rounded-2xl font-semibold flex items-center justify-center gap-2"
                style={{ background: 'rgba(118,118,128,0.30)', border: '0.5px solid rgba(255,255,255,0.10)', color: '#fff' }}
              >
                {claiming && <Loader2 className="w-4 h-4 animate-spin" />}
                {claiming ? 'Verifying…' : 'Verify & Continue'}
              </button>
            </form>
            <p className="text-[11px] text-white/45 mt-3 leading-relaxed">
              Privacy: practitioner access without a valid reference is rejected. The participant
              can revoke this code at any time.
            </p>
          </div>
        </section>
      </PractitionerLayout>
    );
  }

  // ──────── Dashboard ────────
  return (
    <PractitionerLayout participantName={reference.participant_name}>
      {/* Hero / context */}
      <section className="mt-3 rounded-3xl px-5 py-5" style={{ background: 'linear-gradient(135deg, rgba(10,132,255,0.18), rgba(255,255,255,0.04))', border: '0.5px solid rgba(255,255,255,0.08)' }}>
        <p className="text-[11px] uppercase tracking-wider font-bold text-white/60">Linked participant</p>
        <h1 className="text-[24px] font-bold tracking-tight mt-1">{reference.participant_name || 'Participant'}</h1>
        <p className="text-[13px] text-white/65 mt-0.5">NDIS {reference.participant_ndis}</p>
        <p className="text-[12px] text-white/55 mt-3">{TYPE_ROLE_BLURB[practitionerType]}</p>
        <div className="inline-flex items-center gap-1.5 mt-3 px-2 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider" style={{ background: 'rgba(48,209,88,0.15)', color: '#30D158' }}>
          <ShieldCheck className="w-3 h-3" /> Reference {reference.code}
        </div>
      </section>

      {/* Quick action grid — adapts by practitioner type */}
      <section className="mt-5">
        <h2 className="text-[12px] uppercase tracking-wider font-bold text-white/55 px-1 mb-2">Quick actions</h2>
        <div className="grid grid-cols-2 gap-2">
          {actions.map(key => {
            const meta = ACTION_META[key];
            const Icon = meta.icon;
            return (
              <button
                key={key}
                onClick={() => { haptics.selection(); setSheetType(key); }}
                className="ios-press text-left p-4 rounded-2xl"
                style={{ background: 'rgba(28,28,32,0.65)', border: '0.5px solid rgba(255,255,255,0.08)' }}
              >
                <div className="w-9 h-9 rounded-xl flex items-center justify-center mb-2" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <Icon className="w-4 h-4 text-white" strokeWidth={2} />
                </div>
                <p className="text-[14px] font-bold">{meta.label}</p>
                <p className="text-[11px] text-white/55 mt-0.5">{meta.hint}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Recent client progress notes */}
      <Section title="Recent progress notes" count={counts.progress_note}>
        {submissions.filter(s => s.submission_type === 'progress_note').slice(0, 6).map(s => (
          <Row key={s.id} title={s.title || 'Progress note'} subtitle={s.content} trailing={fmtTime(s.created_date)} />
        ))}
      </Section>

      {/* Goals & plans */}
      <Section title="Goals & plans" count={counts.goal + counts.plan}>
        {submissions.filter(s => s.submission_type === 'goal' || s.submission_type === 'plan').slice(0, 6).map(s => (
          <Row key={s.id} title={s.title || (s.submission_type === 'goal' ? 'Goal' : 'Plan')} subtitle={s.content || s.file_name} trailing={fmtTime(s.created_date)} />
        ))}
      </Section>

      {/* Tasks for support worker */}
      <Section title="Tasks for support worker" count={counts.task}>
        {submissions.filter(s => s.submission_type === 'task').slice(0, 6).map(s => (
          <Row key={s.id} title={s.title || 'Task'} subtitle={s.content} trailing={s.due_date ? `Due ${s.due_date}` : fmtTime(s.created_date)} />
        ))}
      </Section>

      {/* Incidents */}
      <Section title="Incidents & occurrences" count={counts.incident}>
        {submissions.filter(s => s.submission_type === 'incident').slice(0, 6).map(s => (
          <Row key={s.id} title={s.title || 'Incident'} subtitle={s.content} trailing={fmtTime(s.created_date)} accent="#FF453A" />
        ))}
      </Section>

      {/* Documents */}
      <Section title="Uploaded documents" count={counts.document}>
        {submissions.filter(s => s.submission_type === 'document').slice(0, 6).map(s => (
          <Row key={s.id} title={s.title || s.file_name || 'Document'} subtitle={s.file_name} trailing={fmtTime(s.created_date)} href={s.file_url} />
        ))}
      </Section>

      {loading && (
        <p className="text-center text-white/50 text-[12px] mt-6">Loading…</p>
      )}

      <SubmissionSheet
        open={!!sheetType}
        onClose={() => setSheetType(null)}
        submissionType={sheetType}
        reference={reference}
        practitioner={profile}
        onCreated={() => loadSubmissions(reference)}
      />
    </PractitionerLayout>
  );
}

// ─── Small local components ────────────────────────────────────────────────
function Section({ title, count, children }) {
  return (
    <section className="mt-5">
      <div className="flex items-center justify-between mb-2 px-1">
        <h2 className="text-[12px] uppercase tracking-wider font-bold text-white/55">{title}</h2>
        <span className="text-[10px] text-white/40 tabular">{count}</span>
      </div>
      <div className="rounded-2xl overflow-hidden" style={{ background: 'rgba(28,28,32,0.55)', border: '0.5px solid rgba(255,255,255,0.08)' }}>
        {count === 0
          ? <p className="text-[12px] text-white/45 text-center py-5">Nothing yet.</p>
          : children}
      </div>
    </section>
  );
}

function Row({ title, subtitle, trailing, accent, href }) {
  const inner = (
    <div className="flex items-center gap-3 px-4 py-3 border-t border-white/5 first:border-t-0">
      {accent && <span className="w-2 h-2 rounded-full shrink-0" style={{ background: accent }} />}
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold truncate">{title}</p>
        {subtitle && <p className="text-[11px] text-white/55 truncate mt-0.5">{subtitle}</p>}
      </div>
      {trailing && <span className="text-[11px] text-white/45 tabular shrink-0">{trailing}</span>}
    </div>
  );
  return href
    ? <a href={href} target="_blank" rel="noopener noreferrer" className="ios-press block">{inner}</a>
    : inner;
}