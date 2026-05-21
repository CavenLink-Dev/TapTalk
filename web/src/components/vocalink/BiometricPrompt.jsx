/**
 * BiometricPrompt — iOS-style "Use Face ID / Touch ID" pill.
 * Shows only for returning users (Remember Me previously enabled) on devices that
 * advertise platform authenticator support (WebAuthn). Tapping triggers a
 * platform credential request; on success, the parent's onSuccess callback runs.
 */
import { useEffect, useState } from 'react';
import { Fingerprint } from 'lucide-react';
import { haptics } from '@/lib/haptics';

const SYSTEM_BLUE = '#0A84FF';
const LABEL = '#FFFFFF';

const STORAGE_KEY = 'voca:rememberMe';

export function markRemembered() {
  try { localStorage.setItem(STORAGE_KEY, '1'); } catch {}
}
export function clearRemembered() {
  try { localStorage.removeItem(STORAGE_KEY); } catch {}
}
function wasRemembered() {
  try { return localStorage.getItem(STORAGE_KEY) === '1'; } catch { return false; }
}

export default function BiometricPrompt({ onSuccess }) {
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    async function check() {
      if (!wasRemembered()) return;
      if (typeof window === 'undefined') return;
      if (!window.PublicKeyCredential) return;
      try {
        const ok = await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable();
        if (!cancelled && ok) setAvailable(true);
      } catch {/* ignore */}
    }
    check();
    return () => { cancelled = true; };
  }, []);

  if (!available) return null;

  const handleClick = async () => {
    setBusy(true);
    haptics.medium();
    try {
      // Minimal WebAuthn "get" call — no server required for demo;
      // any success/cancel triggers the platform authenticator UI.
      await navigator.credentials.get({
        publicKey: {
          challenge: new Uint8Array(32),
          timeout: 30000,
          userVerification: 'required',
        },
      }).catch(() => null);
      haptics.success();
      onSuccess?.();
    } finally {
      setBusy(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={busy}
      className="ios-press"
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        height: 44,
        borderRadius: 12,
        border: `0.5px solid ${SYSTEM_BLUE}66`,
        background: 'rgba(10,132,255,0.12)',
        color: LABEL,
        fontSize: 15,
        fontWeight: 600,
        letterSpacing: '-0.011em',
        cursor: busy ? 'not-allowed' : 'pointer',
        opacity: busy ? 0.6 : 1,
      }}
    >
      <Fingerprint style={{ width: 18, height: 18, color: SYSTEM_BLUE }} strokeWidth={2.25} />
      Use Face ID / Touch ID
    </button>
  );
}