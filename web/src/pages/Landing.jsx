/**
 * Landing — iOS-native landing screen
 * ──────────────────────────────────────────────────────────────────────────────
 * • Liquid Glass backdrop (vivid orbs behind heavy dark blur)
 * • SF Pro semantic typography (Large Title, Body, Footnote)
 * • Primary CTA in lower half (one-handed ergonomics, HIG)
 * • Spring entrance, 44pt touch targets, .systemBlue accent
 * • Dark-mode native (pure #000 OLED canvas)
 */
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import BrandMark from '@/components/vocalink/BrandMark';
import LiquidGlassBackdrop from '@/components/vocalink/LiquidGlassBackdrop';
import FeatureCarousel from '@/components/vocalink/FeatureCarousel';

const SYSTEM_BLUE = '#0A84FF'; // iOS .systemBlue (dark)
const LABEL = '#FFFFFF';
const SECONDARY = 'rgba(235,235,245,0.60)'; // iOS .secondaryLabel
const TERTIARY = 'rgba(235,235,245,0.30)'; // iOS .tertiaryLabel
const SEPARATOR = 'rgba(84,84,88,0.65)';

export default function Landing() {
  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: '#000',
        color: LABEL,
        fontFamily:
        '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif'
      }}>
      
      {/* Background fixed behind everything */}
      <LiquidGlassBackdrop intensity="strong" />

      {/* Scrollable content layer */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          zIndex: 10
        }}>
      <div
          style={{
            minHeight: '100dvh',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'space-between',
            padding: 'max(env(safe-area-inset-top), 52px) 20px max(env(safe-area-inset-bottom), 28px)',
            maxWidth: 480,
            margin: '0 auto',
            width: '100%'
          }}>
        
        {/* ── Hero ─────────────────────────────────────────────────── */}
        <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              gap: 6,
              paddingTop: 8
            }}>

          {/* Large Title — pushed to top */}
          <h1
              style={{
                fontSize: 'clamp(48px, 13vw, 72px)',
                lineHeight: 1.05,
                fontWeight: 800,
                letterSpacing: '-0.028em',
                margin: 0,
                animation: 'welcome-rise 750ms 200ms cubic-bezier(0.32,0.72,0,1) both'
              }}>

            <span style={{ display: 'block', fontSize: 'clamp(48px, 13vw, 72px)' }}>
              Voca<span
                style={{
                  background:
                  'linear-gradient(120deg, #0A84FF 0%, #BF5AF2 50%, #FF375F 100%)',
                  WebkitBackgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  backgroundClip: 'text'
                }}>
                Link
              </span>
            </span>
          </h1>

          {/* Welcome eyebrow */}
          <div
              style={{
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                animation: 'welcome-rise 700ms 300ms cubic-bezier(0.32,0.72,0,1) both'
              }}>

            
            <span style={{ fontSize: 13, fontWeight: 600, color: SYSTEM_BLUE, letterSpacing: -0.08, whiteSpace: 'nowrap' }}>
              Where All Is Connected
            </span>
          </div>

          {/* Body */}
          <p
              style={{
                fontSize: 15,
                lineHeight: 1.4,
                color: SECONDARY,
                maxWidth: 340,
                margin: 0,
                letterSpacing: '-0.011em',
                fontWeight: 400,
                animation: 'welcome-rise 750ms 380ms cubic-bezier(0.32,0.72,0,1) both'
              }}>

            VocaLink Portal, Made especially for NDIS Workers & Businesses to connect to the VocaLink app
          </p>

          {/* Feature carousel — auto-scrolls side-by-side */}
          <div
              style={{
                width: 'calc(100% + 40px)',
                marginLeft: -20,
                marginRight: -20,
                marginTop: 4,
                animation: 'welcome-rise 700ms 480ms cubic-bezier(0.32,0.72,0,1) both'
              }}>

            <FeatureCarousel />
          </div>

          {/* NDIS pill — now sits below carousel */}
          <div
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                marginTop: -1,
                background: 'rgba(48,209,88,0.12)',
                border: '0.5px solid rgba(48,209,88,0.30)',
                padding: '3px 10px', borderRadius: 999,
                animation: 'welcome-rise 700ms 580ms cubic-bezier(0.32,0.72,0,1) both'
              }}>
            <span
                style={{
                  width: 5, height: 4, borderRadius: '50%',
                  background: '#30D158',
                  boxShadow: '0 0 6px #30D158'
                }} />
            <span style={{ color: '#30D158', fontSize: 11, fontWeight: 600, letterSpacing: 0.02 }}>
              NDIS Compliant
            </span>
          </div>
        </div>

        {/* ── Bottom CTA stack (one-handed reach zone) ─────────────── */}
        <div
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
              background: 'rgba(255,255,255,0.04)',
              border: '0.5px solid rgba(255,255,255,0.08)',
              borderRadius: 20,
              padding: '16px 16px max(env(safe-area-inset-bottom), 16px)',
              marginBottom: 0,
              animation: 'welcome-rise 750ms 820ms cubic-bezier(0.32,0.72,0,1) both'
            }} className="my-2">
          
          <Link
              to="/auth?mode=signup"
              className="ios-press"
              style={{
                height: 52,
                borderRadius: 14,
                background: SYSTEM_BLUE,
                color: '#fff',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: 8,
                fontSize: 17,
                fontWeight: 600,
                letterSpacing: '-0.014em',
                textDecoration: 'none',
                boxShadow: '0 6px 18px rgba(10,132,255,0.28)'
              }}>
            
            Get Started
            <ArrowRight style={{ width: 18, height: 18 }} strokeWidth={2.5} />
          </Link>

          <Link
              to="/auth?mode=signin"
              className="ios-press"
              style={{
                height: 52,
                borderRadius: 14,
                background: 'rgba(118,118,128,0.24)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                border: '0.5px solid rgba(255,255,255,0.08)',
                color: LABEL,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 17,
                fontWeight: 600,
                letterSpacing: '-0.014em',
                textDecoration: 'none'
              }}>
            
            I already have an account
          </Link>

          <p
              style={{
                fontSize: 11,
                lineHeight: 1.4,
                color: TERTIARY,
                textAlign: 'center',
                margin: '8px 0 0',
                letterSpacing: 0.01
              }}>
            
            By continuing you agree to our Terms &amp; Privacy Policy ·
            Australian Privacy Act 1988
          </p>
        </div>
      </div>
      </div>

      {/* ─ Inline keyframes (scoped to this screen) ─ */}
      <style>{`
        @keyframes welcome-rise {
          from { opacity: 0; transform: translate3d(0, 14px, 0); }
          to   { opacity: 1; transform: translate3d(0, 0,    0); }
        }
        @keyframes welcome-pop {
          0%   { opacity: 0; transform: scale(0.72); }
          60%  { opacity: 1; transform: scale(1.04); }
          100% { opacity: 1; transform: scale(1);    }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="welcome-rise"], [style*="welcome-pop"] {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>);

}