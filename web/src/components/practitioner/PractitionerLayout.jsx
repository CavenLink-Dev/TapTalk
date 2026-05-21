/**
 * PractitionerLayout — minimal full-screen shell using the Liquid Glass
 * backdrop. Practitioners only ever see one participant at a time, so
 * there's no sidebar — just a top bar with bell + sign-out.
 */
import LiquidGlassBackdrop from '@/components/vocalink/LiquidGlassBackdrop';
import NotificationBell from '@/components/notifications/NotificationBell';
import { useVocaAuth } from '@/context/AuthContext';
import { LogOut, Stethoscope } from 'lucide-react';

export default function PractitionerLayout({ children, participantName }) {
  const { profile, signOut } = useVocaAuth();
  const ptype = (profile?.practitioner_type || '').replace(/_/g, ' ');

  return (
    <div
      style={{
        position: 'fixed', inset: 0, background: '#000', color: '#fff',
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif',
        overflow: 'auto',
      }}
    >
      <LiquidGlassBackdrop intensity="strong" />

      <header
        className="ios-blur"
        style={{
          position: 'sticky', top: 0, zIndex: 30,
          display: 'flex', alignItems: 'center', gap: 8,
          padding: 'max(env(safe-area-inset-top), 14px) 16px 10px',
          borderBottom: '0.5px solid rgba(255,255,255,0.08)',
        }}
      >
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(10,132,255,0.18)', color: '#0A84FF' }}>
          <Stethoscope className="w-4 h-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-[10px] uppercase tracking-wider font-bold text-white/55 leading-none">Practitioner</p>
          <p className="text-[14px] font-bold capitalize truncate leading-tight mt-0.5">
            {participantName || ptype || profile?.full_name || 'Dashboard'}
          </p>
        </div>
        <NotificationBell />
        <button
          onClick={signOut}
          className="ios-press w-10 h-10 rounded-full flex items-center justify-center"
          style={{ background: 'rgba(118,118,128,0.24)', border: '0.5px solid rgba(255,255,255,0.10)' }}
          aria-label="Sign out"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </header>

      <main
        style={{
          position: 'relative', zIndex: 10,
          maxWidth: 720, margin: '0 auto',
          padding: '12px 16px max(env(safe-area-inset-bottom), 28px)',
        }}
      >
        {children}
      </main>
    </div>
  );
}