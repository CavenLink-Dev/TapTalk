/**
 * iOS-style hold-to-confirm button.
 * Press and hold for ~1s. A liquid fill sweeps left-to-right.
 * On complete, fires onComplete and shows a brief success state.
 */
import { useEffect, useRef, useState } from 'react';

export default function HoldButton({
  label,
  holdingLabel,
  completedLabel,
  onComplete,
  duration = 1000,
  fillColor = 'hsl(var(--success))',
  baseColor = 'hsl(var(--primary))',
  textColor = '#fff',
  icon,
  disabled = false,
}) {
  const [progress, setProgress] = useState(0);
  const [done, setDone] = useState(false);
  const rafRef = useRef(null);
  const startRef = useRef(0);

  function start() {
    if (disabled || done) return;
    startRef.current = performance.now();
    tick();
  }
  function tick() {
    const elapsed = performance.now() - startRef.current;
    const p = Math.min(1, elapsed / duration);
    setProgress(p);
    if (p >= 1) {
      setDone(true);
      onComplete?.();
      return;
    }
    rafRef.current = requestAnimationFrame(tick);
  }
  function cancel() {
    if (done) return;
    cancelAnimationFrame(rafRef.current);
    setProgress(0);
  }

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const holding = progress > 0 && !done;
  const display = done ? completedLabel : holding ? holdingLabel : label;

  return (
    <button
      onMouseDown={start}
      onMouseUp={cancel}
      onMouseLeave={cancel}
      onTouchStart={(e) => { e.preventDefault(); start(); }}
      onTouchEnd={cancel}
      onTouchCancel={cancel}
      disabled={disabled || done}
      className="relative w-full h-14 rounded-2xl overflow-hidden font-semibold text-[17px] select-none ios-press disabled:opacity-50"
      style={{
        background: baseColor,
        color: textColor,
        boxShadow: '0 4px 16px hsl(var(--primary) / 0.25)',
      }}
      aria-label={label}
    >
      {/* Liquid fill */}
      <span
        aria-hidden
        className="absolute inset-0 origin-left"
        style={{
          background: fillColor,
          transform: `scaleX(${done ? 1 : progress})`,
          transition: progress === 0 ? 'transform 280ms cubic-bezier(0.32,0.72,0,1)' : 'none',
        }}
      />
      <span className="relative flex items-center justify-center gap-2">
        {icon}
        {display}
      </span>
    </button>
  );
}