/**
 * AnimatedNumber — counts from 0 (or `from`) to `value` with iOS-style ease-out.
 * Honors prefers-reduced-motion (snaps instantly).
 */
import { useEffect, useRef, useState } from 'react';

export default function AnimatedNumber({
  value,
  duration = 900,
  from = 0,
  format = (n) => Math.round(n).toLocaleString(),
  className = '',
}) {
  const [display, setDisplay] = useState(from);
  const rafRef = useRef(null);
  const startRef = useRef(null);

  useEffect(() => {
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { setDisplay(value); return; }

    const startValue = display;
    const delta = value - startValue;
    if (delta === 0) return;

    startRef.current = null;
    const step = (ts) => {
      if (!startRef.current) startRef.current = ts;
      const elapsed = ts - startRef.current;
      const t = Math.min(1, elapsed / duration);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startValue + delta * eased);
      if (t < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);

    return () => { if (rafRef.current) cancelAnimationFrame(rafRef.current); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, duration]);

  return <span className={`tabular ${className}`}>{format(display)}</span>;
}