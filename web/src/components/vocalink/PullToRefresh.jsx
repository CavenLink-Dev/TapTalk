/**
 * PullToRefresh — iOS-style pull-down with rubber-band resistance + spring spinner.
 * Wrap any scrollable content. The wrapper itself becomes the scroll container.
 *
 * Usage:
 *   <PullToRefresh onRefresh={async () => loadData()}>
 *     ...list content...
 *   </PullToRefresh>
 */
import { useRef, useState, useCallback } from 'react';
import { RefreshCw } from 'lucide-react';
import { haptics } from '@/lib/haptics';

const THRESHOLD = 70;       // px pulled before refresh fires
const MAX_PULL  = 120;      // visual cap (rubber-band)
const RESISTANCE = 2.2;     // higher = stiffer pull

export default function PullToRefresh({ onRefresh, children, className = '', style = {} }) {
  const scrollRef = useRef(null);
  const startY = useRef(null);
  const pulling = useRef(false);
  const armed = useRef(false);
  const [pull, setPull] = useState(0);     // current visual pull distance
  const [refreshing, setRefreshing] = useState(false);

  const onTouchStart = useCallback((e) => {
    if (refreshing) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 0) return;
    startY.current = e.touches[0].clientY;
    pulling.current = true;
    armed.current = false;
  }, [refreshing]);

  const onTouchMove = useCallback((e) => {
    if (!pulling.current || refreshing) return;
    const dy = e.touches[0].clientY - startY.current;
    if (dy <= 0) { setPull(0); return; }
    // Rubber-band resistance
    const resisted = Math.min(MAX_PULL, dy / RESISTANCE);
    setPull(resisted);
    // Arm haptic once when crossing threshold
    if (!armed.current && resisted >= THRESHOLD) {
      armed.current = true;
      haptics.light();
    } else if (armed.current && resisted < THRESHOLD) {
      armed.current = false;
    }
  }, [refreshing]);

  const onTouchEnd = useCallback(async () => {
    if (!pulling.current) return;
    pulling.current = false;
    if (pull >= THRESHOLD && !refreshing) {
      setRefreshing(true);
      setPull(THRESHOLD);
      haptics.medium();
      try { await onRefresh?.(); } finally {
        setRefreshing(false);
        setPull(0);
      }
    } else {
      setPull(0);
    }
  }, [pull, refreshing, onRefresh]);

  const progress = Math.min(1, pull / THRESHOLD);
  const spin = refreshing || progress >= 1;

  return (
    <div
      ref={scrollRef}
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onTouchCancel={onTouchEnd}
      className={className}
      style={{
        position: 'relative',
        overflowY: 'auto',
        WebkitOverflowScrolling: 'touch',
        ...style,
      }}
    >
      {/* Pull indicator */}
      <div
        aria-hidden
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          height: pull,
          pointerEvents: 'none',
          transition: pulling.current ? 'none' : 'height 320ms cubic-bezier(0.32,0.72,0,1)',
          zIndex: 1,
        }}
      >
        <div
          style={{
            width: 32, height: 32, borderRadius: 999,
            background: 'hsl(var(--card))',
            border: '0.5px solid hsl(var(--border))',
            boxShadow: '0 2px 8px hsl(0 0% 0% / 0.12)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            opacity: progress,
            transform: `scale(${0.6 + progress * 0.4})`,
            transition: pulling.current ? 'none' : 'opacity 220ms, transform 220ms',
          }}
        >
          <RefreshCw
            style={{
              width: 16, height: 16,
              color: 'hsl(var(--primary))',
              transform: spin ? 'none' : `rotate(${progress * 360}deg)`,
              animation: spin ? 'ptr-spin 0.9s linear infinite' : 'none',
              transition: pulling.current ? 'none' : 'transform 220ms',
            }}
            strokeWidth={2.5}
          />
        </div>
      </div>

      {/* Content — pushed down while pulling */}
      <div
        style={{
          transform: `translate3d(0, ${pull}px, 0)`,
          transition: pulling.current ? 'none' : 'transform 320ms cubic-bezier(0.32,0.72,0,1)',
          willChange: 'transform',
        }}
      >
        {children}
      </div>

      <style>{`
        @keyframes ptr-spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
}