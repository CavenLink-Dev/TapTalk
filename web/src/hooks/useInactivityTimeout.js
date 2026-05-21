/**
 * useInactivityTimeout
 * ──────────────────────────────────────────────────────────────────────────────
 * Signs the user out after `timeoutMs` of no user activity, then navigates
 * them back to the Welcome screen ("/").
 *
 * Activity = pointer/keyboard/touch/scroll events on window.
 * Also resets when the tab regains focus.
 */
import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useVocaAuth } from '@/context/AuthContext';

const ACTIVITY_EVENTS = [
  'mousemove',
  'mousedown',
  'keydown',
  'touchstart',
  'scroll',
  'wheel',
];

export default function useInactivityTimeout(timeoutMs = 5 * 60 * 1000) {
  const { user, signOut } = useVocaAuth();
  const navigate = useNavigate();
  const timerRef = useRef(null);

  useEffect(() => {
    if (!user) return; // Only track activity while signed in

    const handleExpire = async () => {
      await signOut();
      navigate('/', { replace: true });
    };

    const reset = () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(handleExpire, timeoutMs);
    };

    // Start the timer immediately
    reset();

    // Reset on any activity
    ACTIVITY_EVENTS.forEach((evt) =>
      window.addEventListener(evt, reset, { passive: true })
    );
    window.addEventListener('focus', reset);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      ACTIVITY_EVENTS.forEach((evt) => window.removeEventListener(evt, reset));
      window.removeEventListener('focus', reset);
    };
  }, [user, timeoutMs, signOut, navigate]);
}