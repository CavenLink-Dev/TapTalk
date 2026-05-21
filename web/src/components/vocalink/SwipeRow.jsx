/**
 * SwipeRow — iOS-style swipe-left to reveal trailing actions.
 * Rubber-band resistance, spring snap, auto-close on outside tap.
 *
 * <SwipeRow
 *   actions={[
 *     { label: 'Delete', icon: Trash2, color: '#FF453A', onClick: () => ... },
 *     { label: 'Done',   icon: Check,  color: '#30D158', onClick: () => ... },
 *   ]}
 * >
 *   ...row content...
 * </SwipeRow>
 */
import { useEffect, useRef, useState } from 'react';
import { haptics } from '@/lib/haptics';

const ACTION_W = 76;          // px per action button
const OPEN_RATIO = 0.5;       // pull past 50% of actions width to snap open
const COMMIT_RATIO = 1.4;     // pull past 140% to fire the first action immediately

export default function SwipeRow({ children, actions = [], className = '', disabled = false }) {
  const wrapRef = useRef(null);
  const startX = useRef(null);
  const startY = useRef(null);
  const lockedAxis = useRef(null);
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [open, setOpen] = useState(false);
  const totalW = actions.length * ACTION_W;

  // Close when tapping outside
  useEffect(() => {
    if (!open) return;
    const close = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false); setDx(0);
      }
    };
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, [open]);

  if (!actions.length || disabled) {
    return <div className={className}>{children}</div>;
  }

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    startX.current = e.clientX;
    startY.current = e.clientY;
    lockedAxis.current = null;
    setDragging(true);
  };

  const onPointerMove = (e) => {
    if (startX.current == null) return;
    const ddx = e.clientX - startX.current;
    const ddy = e.clientY - startY.current;
    if (!lockedAxis.current && Math.hypot(ddx, ddy) > 8) {
      lockedAxis.current = Math.abs(ddx) > Math.abs(ddy) ? 'x' : 'y';
    }
    if (lockedAxis.current !== 'x') return;

    // From "open" state, allow swiping back to the right
    const base = open ? -totalW : 0;
    let next = base + ddx;
    // Clamp: can't drag right past 0, rubber-band past full open
    if (next > 0) next = next / 3;
    const max = -totalW * 1.6;
    if (next < max) next = max - (max - next) / 3;
    setDx(next);
  };

  const finish = () => {
    if (lockedAxis.current === 'x') {
      const absDx = Math.abs(dx);
      if (absDx > totalW * COMMIT_RATIO) {
        // Full-swipe commit → fire first action
        haptics.success();
        actions[0]?.onClick?.();
        setOpen(false); setDx(0);
      } else if (absDx > totalW * OPEN_RATIO) {
        if (!open) haptics.light();
        setOpen(true); setDx(-totalW);
      } else {
        setOpen(false); setDx(0);
      }
    }
    setDragging(false);
    startX.current = null;
    startY.current = null;
    lockedAxis.current = null;
  };

  return (
    <div
      ref={wrapRef}
      className={className}
      style={{ position: 'relative', overflow: 'hidden', borderRadius: 16, touchAction: 'pan-y' }}
    >
      {/* Action layer (revealed underneath) */}
      <div
        aria-hidden={dx === 0}
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          justifyContent: 'flex-end',
          pointerEvents: open ? 'auto' : 'none',
        }}
      >
        {actions.map((a, i) => {
          const Icon = a.icon;
          return (
            <button
              key={i}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                haptics.medium();
                a.onClick?.();
                setOpen(false); setDx(0);
              }}
              style={{
                width: ACTION_W,
                background: a.color || 'hsl(var(--primary))',
                color: '#fff',
                border: 'none',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 4,
                fontSize: 12,
                fontWeight: 600,
                letterSpacing: '-0.006em',
              }}
              aria-label={a.label}
            >
              {Icon && <Icon style={{ width: 18, height: 18 }} strokeWidth={2.25} />}
              {a.label}
            </button>
          );
        })}
      </div>

      {/* Foreground content — drag-translated */}
      <div
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={finish}
        onPointerCancel={finish}
        style={{
          transform: `translate3d(${dx}px, 0, 0)`,
          transition: dragging ? 'none' : 'transform 380ms cubic-bezier(0.32, 0.72, 0, 1)',
          willChange: 'transform',
          background: 'hsl(var(--card))',
        }}
      >
        {children}
      </div>
    </div>
  );
}