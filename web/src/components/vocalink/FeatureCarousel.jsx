/**
 * FeatureCarousel — iOS-style swipable slideshow
 * ──────────────────────────────────────────────────────────────────────────────
 * • Horizontal track of glass cards, one shown at a time
 * • Drag/swipe left/right with finger-tracking (peek of neighbour slide)
 * • Spring snap on release · auto-advances every 4s · page-dots to jump
 * • Pauses while user is dragging or hovering, respects prefers-reduced-motion
 */
import { useEffect, useRef, useState } from 'react';
import {
  Users, CalendarDays, ShieldCheck, Target,
  MessageSquare, FileText, ClipboardList, BookOpen,
} from 'lucide-react';

const SLIDES = [
  { Icon: Users,         title: 'Participants',     description: 'Beautiful profiles with care plans, goals & contacts in one place.' },
  { Icon: CalendarDays,  title: 'Shifts & Roster',  description: 'A live roster that keeps every worker on the same page.' },
  { Icon: ShieldCheck,   title: 'Compliance',       description: 'NDIS-ready by default — privacy, consent & audit logs built in.' },
  { Icon: Target,        title: 'Goal Tracking',    description: 'Track progress with evidence and celebrate every milestone.' },
  { Icon: MessageSquare, title: 'Communications',   description: 'Family updates and shift handovers — clear and timely.' },
  { Icon: FileText,      title: 'Reports',          description: 'Audit-ready documentation generated automatically.' },
  { Icon: ClipboardList, title: 'Incident Reports', description: 'Log, escalate and resolve incidents with full traceability.' },
  { Icon: BookOpen,      title: 'Support Plans',    description: 'Living support plans that adapt as the person grows.' },
];

const SYSTEM_BLUE = '#0A84FF';
const LABEL       = '#FFFFFF';
const SECONDARY   = 'rgba(235,235,245,0.62)';
const TERTIARY    = 'rgba(235,235,245,0.30)';
const INTERVAL_MS = 4000;
const SWIPE_THRESHOLD = 50;     // px to commit to next/prev
const SPRING = 'cubic-bezier(0.32, 0.72, 0, 1)';

function Slide({ Icon, title, description }) {
  return (
    <div
      style={{
        flex: '0 0 100%',
        display: 'flex',
        justifyContent: 'center',
        padding: '0 8px',
        boxSizing: 'border-box',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: 340,
          minHeight: 150,
          padding: '16px 20px',
          borderRadius: 22,
          background: 'rgba(255,255,255,0.06)',
          backdropFilter: 'blur(30px) saturate(160%)',
          WebkitBackdropFilter: 'blur(30px) saturate(160%)',
          border: '0.5px solid rgba(255,255,255,0.10)',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 12,
        }}
      >
        <div
          style={{
            width: 56, height: 56, borderRadius: 18,
            background:
              'linear-gradient(135deg, rgba(10,132,255,0.30), rgba(94,92,230,0.30))',
            border: '0.5px solid rgba(10,132,255,0.35)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow:
              '0 8px 24px rgba(10,132,255,0.35), inset 0 1px 0 rgba(255,255,255,0.20)',
          }}
        >
          <Icon style={{ width: 28, height: 28, color: SYSTEM_BLUE }} strokeWidth={2.25} />
        </div>
        <h3
          style={{
            margin: 0, fontSize: 22, fontWeight: 700,
            letterSpacing: '-0.019em', color: LABEL,
          }}
        >
          {title}
        </h3>
        <p
          style={{
            margin: 0, maxWidth: 280, fontSize: 15, lineHeight: 1.4,
            color: SECONDARY, letterSpacing: '-0.011em',
          }}
        >
          {description}
        </p>
      </div>
    </div>
  );
}

export default function FeatureCarousel() {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragX, setDragX] = useState(0);           // live drag offset in px
  const [isDragging, setIsDragging] = useState(false);
  const viewportRef = useRef(null);
  const startX = useRef(null);
  const startY = useRef(null);
  const lockedAxis = useRef(null); // 'x' | 'y' | null

  // Respect reduced motion
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  // Auto-advance
  useEffect(() => {
    if (paused || isDragging || reducedMotion) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % SLIDES.length);
    }, INTERVAL_MS);
    return () => clearInterval(t);
  }, [paused, isDragging, reducedMotion]);

  const goTo = (i) => setIndex((i + SLIDES.length) % SLIDES.length);

  // ── Pointer handlers (works for touch + mouse) ──
  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    setIsDragging(true);
    startX.current = e.clientX;
    startY.current = e.clientY;
    lockedAxis.current = null;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const onPointerMove = (e) => {
    if (startX.current == null) return;
    const dx = e.clientX - startX.current;
    const dy = e.clientY - startY.current;

    // Lock to a single axis once intent is clear (>8px)
    if (!lockedAxis.current && Math.hypot(dx, dy) > 8) {
      lockedAxis.current = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
    }
    if (lockedAxis.current !== 'x') return;

    // Resistance at the boundaries
    const w = viewportRef.current?.clientWidth || 1;
    let next = dx;
    if ((index === 0 && dx > 0) || (index === SLIDES.length - 1 && dx < 0)) {
      next = dx / 3;
    }
    setDragX(Math.max(Math.min(next, w), -w));
  };

  const onPointerEnd = () => {
    const w = viewportRef.current?.clientWidth || 1;
    const dx = dragX;
    if (lockedAxis.current === 'x' && Math.abs(dx) > Math.min(SWIPE_THRESHOLD, w * 0.18)) {
      goTo(dx < 0 ? index + 1 : index - 1);
    }
    setDragX(0);
    setIsDragging(false);
    startX.current = null;
    startY.current = null;
    lockedAxis.current = null;
  };

  const viewportWidth = viewportRef.current?.clientWidth || 0;
  const translatePx = -index * viewportWidth + dragX;

  return (
    <div
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 16,
        padding: '0 20px',
        userSelect: 'none',
      }}
    >
      {/* ── Viewport ── */}
      <div
        ref={viewportRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        style={{
          width: '100%',
          maxWidth: 400,
          overflowX: 'hidden',
          overflowY: 'visible',
          padding: '0',
          touchAction: 'pan-y',
          cursor: isDragging ? 'grabbing' : 'grab',
        }}
      >
        {/* ── Track ── */}
        <div
          style={{
            display: 'flex',
            width: '100%',
            transform: `translate3d(${translatePx}px, 0, 0)`,
            transition: isDragging
              ? 'none'
              : `transform 560ms ${SPRING}`,
            willChange: 'transform',
          }}
        >
          {SLIDES.map((s, i) => (
            <Slide key={i} {...s} />
          ))}
        </div>
      </div>

      {/* ── Page dots ── */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
        }}
      >
        {SLIDES.map((_, i) => {
          const active = i === index;
          return (
            <button
              key={i}
              type="button"
              onClick={() => goTo(i)}
              aria-label={`Show slide ${i + 1}`}
              className="ios-press"
              style={{
                width: active ? 18 : 6,
                height: 6,
                borderRadius: 999,
                border: 'none',
                background: active ? SYSTEM_BLUE : TERTIARY,
                cursor: 'pointer',
                padding: 0,
                transition: `all 320ms ${SPRING}`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}