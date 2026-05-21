/**
 * VocaDashboard — worker-first home screen.
 * Shows: greeting, next shift hero card, day timeline, FAB for quick actions.
 * Removed: stat grid (too admin-heavy for a carer opening the app under pressure).
 */
import { useEffect, useRef, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import supabase from '@/lib/supabaseClient';
import { useVocaAuth } from '@/context/AuthContext';
import { base44 } from '@/api/base44Client';
import Layout from '../components/vocalink/Layout';
import PageTransition from '../components/vocalink/PageTransition';
import PullToRefresh from '../components/vocalink/PullToRefresh';
import { SkeletonCard, SkeletonHero } from '../components/vocalink/Shimmer';
import AnimatedNumber from '../components/vocalink/AnimatedNumber';
import {
  AlertTriangle, Calendar, Clock, MapPin, ChevronRight,
  Plus, ClipboardList, X, User, ShieldCheck, FileText, UserCheck, Activity, Phone, Stethoscope
} from 'lucide-react';
import { Button } from '@/components/ui/button';

// ─── helpers ────────────────────────────────────────────────────────────────
function fmt(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleTimeString('en-AU', { hour: 'numeric', minute: '2-digit', hour12: true });
}
function duration(start, end) {
  if (!start || !end) return '';
  const m = Math.round((new Date(end) - new Date(start)) / 60000);
  return m >= 60 ? `${Math.floor(m / 60)}h ${m % 60 > 0 ? m % 60 + 'm' : ''}`.trim() : `${m}m`;
}
function isToday(iso) {
  const d = new Date(iso), t = new Date();
  return d.getDate() === t.getDate() && d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear();
}

const SERVICE_LABELS = {
  personal_care: 'Personal Care',
  community_access: 'Community Access',
  domestic: 'Domestic Assistance',
  transport: 'Transport',
  respite: 'Respite',
  therapy: 'Therapy',
  other: 'Support',
};

const STATUS_DOT = {
  scheduled: 'bg-white/30',
  in_progress: 'bg-white animate-pulse',
  completed: 'bg-white/60',
  cancelled: 'bg-white/20',
};

// ─── Next-shift hero ─────────────────────────────────────────────────────────
function NextShiftHero({ shift }) {
  if (!shift) return (
    <div className="ios-card px-5 py-8 text-center mb-4">
      <Calendar className="w-10 h-10 text-muted-foreground mx-auto mb-3" strokeWidth={1.5} />
      <p className="ios-title-2 text-foreground">No shifts today</p>
      <p className="ios-footnote mt-1">Enjoy your day off.</p>
    </div>
  );

  const isLive = shift.status === 'in_progress';

  return (
    <Link
      to={`/shifts/${shift.id}`}
      className="ios-press block rounded-3xl overflow-hidden mb-4"
      style={{
        background: isLive ? 'linear-gradient(135deg, rgba(255,255,255,0.08) 0%, rgba(255,255,255,0.05) 100%)' : 'linear-gradient(135deg, rgba(255,255,255,0.06) 0%, rgba(255,255,255,0.04) 100%)',
        border: '1px solid rgba(255,255,255,0.12)',
      }}
    >
      <div className="px-5 pt-5 pb-4">
        {/* Status pill */}
        <div className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 mb-3" style={{ background: 'rgba(255,255,255,0.08)', border: '0.5px solid rgba(255,255,255,0.12)' }}>
          <span className={`w-1.5 h-1.5 rounded-full ${isLive ? 'bg-white animate-pulse' : 'bg-white/60'}`} />
          <span className="text-white text-[11px] font-semibold uppercase tracking-wider">
            {isLive ? 'Shift in progress' : 'Next shift'}
          </span>
        </div>

        {/* Participant */}
        <p className="text-foreground text-[22px] font-bold leading-tight tracking-tight mb-0.5">
          {shift.participant_name}
        </p>
        <p className="text-muted-foreground/70 text-[13px] font-medium mb-4">
          {SERVICE_LABELS[shift.service_type] || 'Support'}
        </p>

        {/* Time + location */}
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-muted-foreground/60" />
            <span className="text-foreground text-[13px] font-semibold">
              {fmt(shift.start_time)} – {fmt(shift.end_time)}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-transparent" aria-hidden />
            <span className="text-muted-foreground/60 text-[13px]">{duration(shift.start_time, shift.end_time)}</span>
          </div>
        </div>

        {shift.location && (
          <div className="flex items-center gap-1.5 mt-1.5">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <span className="text-muted-foreground/70 text-[13px] truncate">{shift.location}</span>
          </div>
        )}
      </div>

      {/* Tap cue */}
      <div className="flex items-center justify-end px-5 pb-4">
        <span className="text-muted-foreground/50 text-[11px] font-semibold uppercase tracking-wider mr-1">Open shift</span>
        <ChevronRight className="w-3.5 h-3.5 text-muted-foreground/50" />
      </div>
    </Link>
  );
}

// ─── Timeline item ───────────────────────────────────────────────────────────
function TimelineItem({ shift, isLast }) {
  const isLive = shift.status === 'in_progress';
  const isDone = shift.status === 'completed';
  return (
    <Link to={`/shifts/${shift.id}`} className="ios-press flex gap-3 group">
      {/* spine */}
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full mt-1 shrink-0 ring-2 ring-background ${STATUS_DOT[shift.status] || 'bg-white'}`} />
        {!isLast && <div className="w-px flex-1 bg-white/10 mt-1" />}
      </div>
      {/* content */}
      <div className={`flex-1 pb-4 ${isLast ? '' : ''}`}>
        <div className="ios-card px-4 py-3 group-hover:border-primary/30 transition-colors">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className={`text-[14px] font-semibold truncate ${isDone ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                {shift.participant_name}
              </p>
              <p className="ios-footnote mt-0.5 truncate">{SERVICE_LABELS[shift.service_type] || 'Support'}</p>
            </div>
            <div className="text-right shrink-0">
              <p className={`text-[12px] font-semibold tabular ${isLive ? 'text-primary' : isDone ? 'text-muted-foreground' : 'text-foreground'}`}>
                {fmt(shift.start_time)}
              </p>
              <p className="ios-caption">{duration(shift.start_time, shift.end_time)}</p>
            </div>
          </div>
          {shift.location && (
            <div className="flex items-center gap-1 mt-1.5">
              <MapPin className="w-3 h-3 text-muted-foreground/50 shrink-0" />
              <p className="text-[11px] text-muted-foreground truncate">{shift.location}</p>
            </div>
          )}
        </div>
      </div>
    </Link>
  );
}

// ─── Compliance strip ────────────────────────────────────────────────────────
const COMPLIANCE_ITEMS = [
  { label: 'Incidents', icon: AlertTriangle, to: '/incidents', desc: 'Log & track' },
  { label: 'Behaviour', icon: ShieldCheck, to: '/incidents', desc: 'Support needs' },
  { label: 'ABC', icon: Activity, to: '/incidents', desc: 'ABC records' },
  { label: 'Supervisor', icon: Phone, to: 'tel:', desc: 'Call now', isCall: true },
];

function ComplianceStrip() {
  return (
    <div className="mb-5">
      <p className="ios-footnote text-muted-foreground uppercase tracking-wider font-semibold mb-2.5 px-1">
        Compliance
      </p>
      <div className="grid grid-cols-4 gap-2">
        {COMPLIANCE_ITEMS.map(({ label, icon: Icon, to, desc, isCall }) => (
          isCall ? (
            <a
              key={label}
              href={to}
              className="ios-press ios-card flex flex-col items-center justify-center gap-1 py-3 px-1 text-center"
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-0.5" style={{ background: 'rgba(48,209,88,0.12)', border: '0.5px solid rgba(48,209,88,0.20)' }}>
                <Icon className="w-4 h-4" style={{ color: '#30D158' }} strokeWidth={2} />
              </div>
              <p className="text-[11px] font-semibold text-foreground leading-tight">{label}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">{desc}</p>
            </a>
          ) : (
            <Link
              key={label}
              to={to}
              className="ios-press ios-card flex flex-col items-center justify-center gap-1 py-3 px-1 text-center"
            >
              <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-0.5" style={{ background: 'rgba(255,255,255,0.08)', border: '0.5px solid rgba(255,255,255,0.12)' }}>
                <Icon className="w-4 h-4 text-white" strokeWidth={2} />
              </div>
              <p className="text-[11px] font-semibold text-foreground leading-tight">{label}</p>
              <p className="text-[10px] text-muted-foreground leading-tight">{desc}</p>
            </Link>
          )
        ))}
      </div>
    </div>
  );
}

// ─── FAB ─────────────────────────────────────────────────────────────────────
const FAB_ACTIONS = [
  { label: 'Therapist Submissions', icon: Stethoscope, to: '/therapist-submissions', color: 'hsl(var(--primary))' },
  { label: 'Log Incident', icon: AlertTriangle, to: '/incidents', color: 'hsl(var(--destructive))' },
  { label: 'View Shifts', icon: Calendar, to: '/shifts', color: 'hsl(var(--primary))' },
  { label: 'Participants', icon: User, to: '/participants', color: 'hsl(var(--success))' },
  { label: 'Reports', icon: ClipboardList, to: '/reports', color: 'hsl(220 16% 40%)' },
];

function FloatingActionButton({ navigate }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  // close on outside tap
  useEffect(() => {
    if (!open) return;
    const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('pointerdown', handler);
    return () => document.removeEventListener('pointerdown', handler);
  }, [open]);

  return (
    <div ref={ref} className="fixed bottom-[calc(env(safe-area-inset-bottom,0px)+72px)] right-4 z-40 flex flex-col items-end gap-3 md:bottom-6">
      {/* Action items */}
      {open && (
        <div className="flex flex-col items-end gap-2 animate-ios-spring">
          {FAB_ACTIONS.map((a) => {
            const Icon = a.icon;
            const colorMap = {
              'hsl(var(--destructive))': '#FF453A',
              'hsl(var(--primary))': '#00D9B9',
              'hsl(var(--success))': '#30D158',
              'hsl(220 16% 40%)': '#5A6B7C',
            };
            const color = colorMap[a.color] || '#00D9B9';
            return (
              <button
                key={a.label}
                onClick={() => { setOpen(false); navigate(a.to); }}
                className="ios-press flex items-center gap-2.5 h-11 pl-4 pr-3 rounded-2xl"
                style={{ background: 'rgba(20,20,25,0.95)', border: '0.5px solid rgba(255,255,255,0.08)' }}
              >
                <span className="text-[13px] font-semibold text-foreground">{a.label}</span>
                <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0" style={{ background: 'rgba(255,255,255,0.08)' }}>
                  <Icon className="w-3.5 h-3.5 text-white" strokeWidth={2.25} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Main FAB */}
      <button
        onClick={() => setOpen(v => !v)}
        className="ios-press w-14 h-14 rounded-full flex items-center justify-center bg-primary text-primary-foreground"
        style={{ boxShadow: '0 6px 24px hsl(var(--primary) / 0.30)' }}
        aria-label={open ? 'Close menu' : 'Quick actions'}
      >
        {open
          ? <X className="w-5 h-5" strokeWidth={2.5} />
          : <Plus className="w-6 h-6" strokeWidth={2.5} />
        }
      </button>
    </div>
  );
}

// ─── Next schedule card ───────────────────────────────────────────────────────
function fmtFullDate(iso) {
  if (!iso) return '';
  return new Date(iso).toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}

function getInitials(name) {
  if (!name) return '?';
  return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
}

function NextScheduleCard({ shift }) {
  return (
    <div className="mt-5">
      <p className="ios-footnote text-muted-foreground uppercase tracking-wider font-semibold mb-3 px-1">
        Next schedule
      </p>
      <Link to={`/shifts/${shift.id}`} className="ios-press ios-card block px-4 py-4 group hover:border-primary/30 transition-colors">
        {/* Date header */}
        <p className="text-[11px] font-bold text-white uppercase tracking-wider mb-3">{fmtFullDate(shift.start_time)}</p>

        <div className="flex items-center gap-3">
          {/* Client avatar */}
          <div className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 font-bold text-[15px]" style={{ background: 'rgba(255,255,255,0.08)', color: 'white', border: '0.5px solid rgba(255,255,255,0.12)' }}>
            {getInitials(shift.participant_name)}
          </div>

          {/* Details */}
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-bold text-foreground truncate">{shift.participant_name}</p>
            <p className="ios-footnote mt-0.5">{SERVICE_LABELS[shift.service_type] || 'Support'}</p>
          </div>

          <ChevronRight className="w-4 h-4 text-muted-foreground/40 shrink-0" />
        </div>

        {/* Time row */}
        <div className="flex items-center gap-4 mt-3 pt-3" style={{ borderTop: '0.5px solid rgba(255,255,255,0.08)' }}>
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-muted-foreground/60 shrink-0" />
            <span className="text-[13px] font-semibold text-foreground tabular">{fmt(shift.start_time)}</span>
            <span className="text-muted-foreground/50 text-[13px]">–</span>
            <span className="text-[13px] font-semibold text-foreground tabular">{fmt(shift.end_time)}</span>
          </div>
          <div className="ml-auto flex items-center gap-1 rounded-lg px-2 py-0.5" style={{ background: 'rgba(255,255,255,0.08)' }}>
          <span className="text-[12px] font-semibold tabular text-white">{duration(shift.start_time, shift.end_time)}</span>
          </div>
        </div>
      </Link>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function VocaDashboard() {
  const { profile, user } = useVocaAuth();
  const navigate = useNavigate();
  const isGuest = user?.isGuest;
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [alerts, setAlerts] = useState([]);

  useEffect(() => {
    loadShifts();
    if (!isGuest) {
      const ch = supabase.channel('emergency-alerts')
        .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'emergency_alerts' },
          p => setAlerts(prev => [p.new, ...prev]))
        .subscribe();
      return () => supabase.removeChannel(ch);
    }
  }, []);

  async function loadShifts() {
    setLoading(true);
    const data = await base44.entities.Shift.list('-start_time', 50);
    setShifts(data || []);
    setLoading(false);
  }

  const todayShifts = useMemo(() =>
    shifts
      .filter(s => s.start_time && isToday(s.start_time))
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time)),
    [shifts]
  );

  const now = new Date();
  const nextShift = todayShifts.find(s =>
    s.status === 'in_progress' || new Date(s.start_time) >= now
  ) || todayShifts[0];

  const timelineShifts = todayShifts.filter(s => s.id !== nextShift?.id);

  // Next future shift (first shift after today)
  const nextFutureShift = useMemo(() =>
    shifts
      .filter(s => s.start_time && !isToday(s.start_time) && new Date(s.start_time) > now)
      .sort((a, b) => new Date(a.start_time) - new Date(b.start_time))[0],
    [shifts]
  );

  const hour = now.getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const firstName = profile?.full_name?.split(' ')[0] || 'there';
  const dateStr = now.toLocaleDateString('en-AU', { weekday: 'long', day: 'numeric', month: 'long' });

  const totalTodayHours = useMemo(() => {
    return todayShifts.reduce((sum, s) => {
      if (!s.start_time || !s.end_time) return sum;
      return sum + (new Date(s.end_time) - new Date(s.start_time)) / 3600000;
    }, 0);
  }, [todayShifts]);

  return (
    <Layout>
      <PullToRefresh onRefresh={loadShifts} className="h-full">
      <PageTransition className="px-4 pt-5 pb-28 max-w-2xl mx-auto">

        {/* Date header */}
        <div className="mb-5">
          <h1 className="ios-large-title text-foreground">{dateStr}</h1>
          {!loading && todayShifts.length > 0 && (
            <p className="ios-footnote mt-1">
              <AnimatedNumber value={todayShifts.length} /> shift{todayShifts.length !== 1 ? 's' : ''} · <AnimatedNumber value={totalTodayHours} format={(n) => n.toFixed(1)} />h scheduled
            </p>
          )}
        </div>

        {/* Emergency banner */}
        {alerts.length > 0 && (
          <button
            onClick={() => navigate('/emergency')}
            className="ios-press w-full flex items-center gap-3 bg-destructive/10 border border-destructive/25 rounded-2xl px-4 py-3 mb-5"
          >
            <div className="w-8 h-8 rounded-xl bg-destructive/20 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4 text-destructive" strokeWidth={2.25} />
            </div>
            <div className="flex-1 text-left min-w-0">
              <p className="text-[13px] font-bold text-destructive">Emergency alert active</p>
              <p className="text-[11px] text-destructive/70 truncate">{alerts[0]?.message || 'A participant triggered an alert.'}</p>
            </div>
            <ChevronRight className="w-4 h-4 text-destructive/60 shrink-0" />
          </button>
        )}

        {/* Next / active shift hero */}
        {loading ? (
          <div className="mb-4"><SkeletonHero /></div>
        ) : (
          <div className="mb-4">
            <NextShiftHero shift={nextShift} />
            {nextShift?.status === 'in_progress' && (
              <div className="absolute inset-0 rounded-3xl shadow-[0_0_0_1px_hsl(var(--primary)/0.08)] pointer-events-none" />
            )}
          </div>
        )}

        {/* Skeleton timeline while loading */}
        {loading && (
          <div className="space-y-2.5">
            <SkeletonCard />
            <SkeletonCard />
            <SkeletonCard />
          </div>
        )}

        {/* Compliance strip */}
        {!loading && <ComplianceStrip />}

        {/* Rest of today's timeline */}
        {!loading && timelineShifts.length > 0 && (
          <div className="mb-2">
            <p className="ios-footnote text-muted-foreground uppercase tracking-wider font-semibold mb-3 px-1">
              Today's schedule
            </p>
            <div>
              {timelineShifts.map((s, i) => (
                <TimelineItem key={s.id} shift={s} isLast={i === timelineShifts.length - 1} />
              ))}
            </div>
            {/* Next schedule */}
            {nextFutureShift && <NextScheduleCard shift={nextFutureShift} />}
          </div>
        )}

        {/* Empty state for no shifts at all */}
        {!loading && todayShifts.length === 0 && (
          <div className="ios-card px-5 py-8 text-center mt-2">
            <p className="ios-title-2 text-foreground mb-1">Nothing scheduled</p>
            <p className="ios-footnote">Head to Shifts to add or view upcoming work.</p>
            <button
              onClick={() => navigate('/shifts')}
              className="ios-press mt-4 ios-btn ios-btn-tinted"
            >
              View Shifts
            </button>
          </div>
        )}
      </PageTransition>
      </PullToRefresh>

      {/* Floating Action Button */}
      <FloatingActionButton navigate={navigate} />
    </Layout>
  );
}