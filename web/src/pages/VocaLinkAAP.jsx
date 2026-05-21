/**
 * VocaLinkAAP — live mirror of the participant's CavenLink data.
 *
 * Participants see their own data. Guardians see their linked dependent.
 * All content is read-only here (CavenLink owns the write surface).
 * Realtime via Supabase channels keeps the view in sync as the participant uses the device.
 */
import { useEffect, useMemo, useState } from 'react';
import LiquidGlassBackdrop from '@/components/vocalink/LiquidGlassBackdrop';
import CavenLinkSection from '@/components/cavenlink/CavenLinkSection';
import CavenLinkRow from '@/components/cavenlink/CavenLinkRow';
import ReferenceIssuer from '@/components/aap/ReferenceIssuer';
import { useVocaAuth } from '@/context/AuthContext';
import { fetchParticipantData, subscribeParticipant, resolveTargetUserId } from '@/lib/cavenlink';
import { LogOut, MessageCircle, ListChecks, Target, Mic, ShieldCheck } from 'lucide-react';

function timeAgo(iso) {
  if (!iso) return '';
  const ms = Date.now() - new Date(iso).getTime();
  const m = Math.round(ms / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  return `${d}d ago`;
}

export default function VocaLinkAAP() {
  const { user, profile, signOut } = useVocaAuth();
  const targetId = useMemo(() => resolveTargetUserId(profile, user), [profile, user]);

  const [data, setData] = useState({ phrases: [], routines: [], goals: [], communications: [] });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      if (!targetId) { setLoading(false); return; }
      const next = await fetchParticipantData(targetId);
      if (!cancelled) { setData(next); setLoading(false); }
    }
    load();
    const unsub = subscribeParticipant(targetId, () => load());
    return () => { cancelled = true; unsub(); };
  }, [targetId]);

  const isGuardian = profile?.role === 'guardian';
  const personLabel = isGuardian
    ? (profile?.dependent_name || 'your dependent')
    : (profile?.full_name?.split(' ')[0] || 'you');

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: '#000', color: '#FFF',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif',
        overflow: 'auto',
      }}
    >
      <LiquidGlassBackdrop intensity="strong" />

      <button
        onClick={signOut}
        className="ios-press"
        aria-label="Sign out"
        style={{
          position: 'fixed',
          top: 'max(env(safe-area-inset-top), 16px)', right: 16, zIndex: 30,
          height: 44, width: 44, borderRadius: 22,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          background: 'rgba(118,118,128,0.24)',
          backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
          border: '0.5px solid rgba(255,255,255,0.10)', color: '#FFFFFF',
        }}
      >
        <LogOut style={{ width: 18, height: 18 }} strokeWidth={2} />
      </button>

      <main
        style={{
          position: 'relative', zIndex: 10,
          maxWidth: 720, margin: '0 auto',
          padding: 'max(env(safe-area-inset-top), 24px) 20px max(env(safe-area-inset-bottom), 32px)',
        }}
      >
        {/* Hero */}
        <header style={{ paddingTop: 24, paddingBottom: 24, animation: 'aap-rise 600ms 80ms cubic-bezier(0.32,0.72,0,1) both' }}>
          <p style={{ margin: 0, fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'rgba(235,235,245,0.55)' }}>
            {isGuardian ? 'Guardian view' : 'Welcome back'}
          </p>
          <h1 style={{ margin: '6px 0 0', fontSize: 'clamp(30px, 7vw, 40px)', lineHeight: 1.1, fontWeight: 800, letterSpacing: '-0.025em' }}>
            Voca<span style={{
              background: 'linear-gradient(120deg, #0A84FF 0%, #BF5AF2 50%, #FF375F 100%)',
              WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text',
            }}>Link</span> AAP
          </h1>
          <p style={{ margin: '8px 0 0', fontSize: 15, color: 'rgba(235,235,245,0.65)', letterSpacing: '-0.011em' }}>
            Live activity from {personLabel}'s CavenLink device.
          </p>

          {/* NDIS trust strip */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 14, padding: '8px 12px', borderRadius: 10, background: 'rgba(48,209,88,0.10)', border: '0.5px solid rgba(48,209,88,0.30)' }}>
            <ShieldCheck style={{ width: 14, height: 14, color: '#30D158' }} />
            <span style={{ fontSize: 12, fontWeight: 600, color: '#30D158', letterSpacing: '-0.006em' }}>
              Private · NDIS-compliant · Read-only mirror
            </span>
          </div>
        </header>

        {loading ? (
          <p style={{ textAlign: 'center', color: 'rgba(235,235,245,0.55)', padding: 40 }}>Connecting…</p>
        ) : !targetId ? (
          <div style={{ borderRadius: 16, padding: 20, background: 'rgba(255,159,10,0.08)', border: '0.5px solid rgba(255,159,10,0.30)' }}>
            <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: '#FF9F0A' }}>No participant linked yet</p>
            <p style={{ margin: '4px 0 0', fontSize: 12, color: 'rgba(235,235,245,0.6)' }}>
              A support coordinator needs to link your account to a CavenLink participant before data appears here.
            </p>
          </div>
        ) : (
          <div style={{ display: 'grid', gap: 14, animation: 'aap-rise 700ms 180ms cubic-bezier(0.32,0.72,0,1) both' }}>
            <ReferenceIssuer />
            <CavenLinkSection
              icon={Mic} title="Phrases" count={data.phrases.length}
              empty="No saved phrases yet. CavenLink phrases will show up here as they're added."
            >
              {data.phrases.slice(0, 8).map(p => (
                <CavenLinkRow
                  key={p.id}
                  title={p.text || p.phrase || p.title || 'Phrase'}
                  subtitle={p.category || p.tag}
                  trailing={p.used_count ? `×${p.used_count}` : timeAgo(p.updated_at || p.created_at)}
                  accent="#0A84FF"
                />
              ))}
            </CavenLinkSection>

            <CavenLinkSection
              icon={ListChecks} title="Routines" count={data.routines.length}
              empty="No routines created yet."
            >
              {data.routines.slice(0, 8).map(r => (
                <CavenLinkRow
                  key={r.id}
                  title={r.title || r.name || 'Routine'}
                  subtitle={r.description || (r.steps?.length ? `${r.steps.length} steps` : null)}
                  trailing={timeAgo(r.updated_at || r.created_at)}
                  accent="#BF5AF2"
                />
              ))}
            </CavenLinkSection>

            <CavenLinkSection
              icon={Target} title="NDIS Goals" count={data.goals.length}
              empty="No goals being tracked yet."
            >
              {data.goals.slice(0, 8).map(g => (
                <CavenLinkRow
                  key={g.id}
                  title={g.title || g.goal || 'Goal'}
                  subtitle={g.category || g.support_category}
                  trailing={g.progress != null ? `${Math.round(g.progress)}%` : timeAgo(g.updated_at)}
                  accent="#30D158"
                />
              ))}
            </CavenLinkSection>

            <CavenLinkSection
              icon={MessageCircle} title="Communication Log" count={data.communications.length}
              empty="No logged communications yet."
            >
              {data.communications.slice(0, 8).map(c => (
                <CavenLinkRow
                  key={c.id}
                  title={c.message || c.note || c.content || 'Entry'}
                  subtitle={c.with_whom || c.recipient || c.channel}
                  trailing={timeAgo(c.created_at)}
                  accent="#FF9F0A"
                />
              ))}
            </CavenLinkSection>
          </div>
        )}
      </main>

      <style>{`
        @keyframes aap-rise {
          from { opacity: 0; transform: translate3d(0, 10px, 0); }
          to   { opacity: 1; transform: translate3d(0, 0,    0); }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="aap-rise"] {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}