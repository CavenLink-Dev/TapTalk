/**
 * lib/passcode.ts — Six-digit Data & Privacy passcode.
 *
 * Gates access to sensitive data screens (Communication History export,
 * Support Notes, NDIS Documents). Separate from the caregiver PIN in
 * settings/caregiver.tsx so a participant's communication board is never
 * affected by this lock.
 *
 * Storage:
 *   • Passcode is stored via expo-secure-store (iOS Keychain / Android
 *     Keystore). On web it falls back to localStorage so the dev preview
 *     keeps working — production iOS/Android always use the keychain.
 *   • Active flag is a tiny boolean used to short-circuit "no passcode set"
 *     UI without reading the encrypted string.
 *
 * Session state (in-memory only, never persisted):
 *   • _unlockExpiry — timestamp ms; while now < expiry the user is unlocked.
 *   • _failedAttempts — counter for the current run.
 *   • _lockedUntil — timestamp ms; while now < lockedUntil verifyPasscode
 *     refuses to compare and returns 'locked'.
 *
 * All three reset on app cold-start. resetUnlockWindow() is exposed so the
 * sign-out flow and (later) app-background handler can wipe the unlock
 * eagerly without waiting for the 5-minute window.
 */
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const PASSCODE_KEY = "TapTalk_privacy_passcode";
const PASSCODE_ACTIVE_KEY = "TapTalk_privacy_passcode_active";

export const PASSCODE_LENGTH = 6;
export const UNLOCK_DURATION_MS = 5 * 60 * 1000;
export const LOCKOUT_MS = 30 * 1000;
export const MAX_ATTEMPTS = 3;

let _unlockExpiry: number | null = null;
let _failedAttempts = 0;
let _lockedUntil: number | null = null;

const debugLog = (hypothesisId: string, message: string, data: object) => {
  // #region agent log
  fetch("http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "9e10b7",
    },
    body: JSON.stringify({
      sessionId: "9e10b7",
      runId: "run1",
      hypothesisId,
      location: "lib/passcode.ts",
      message,
      data,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
};

const getItem = (key: string): Promise<string | null> =>
  Platform.OS === "web"
    ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null)
    : SecureStore.getItemAsync(key);

const setItem = (key: string, value: string): Promise<void> =>
  Platform.OS === "web"
    ? Promise.resolve(globalThis.localStorage?.setItem(key, value))
    : SecureStore.setItemAsync(key, value);

const deleteItem = (key: string): Promise<void> =>
  Platform.OS === "web"
    ? Promise.resolve(globalThis.localStorage?.removeItem(key))
    : SecureStore.deleteItemAsync(key);

export async function isPasscodeActive(): Promise<boolean> {
  const flag = await getItem(PASSCODE_ACTIVE_KEY);
  debugLog("H1", "isPasscodeActive checked", { flag });
  return flag === "true";
}

export async function savePasscode(code: string): Promise<void> {
  if (code.length !== PASSCODE_LENGTH || !/^\d+$/.test(code)) {
    throw new Error("Passcode must be 6 digits.");
  }
  await setItem(PASSCODE_KEY, code);
  await setItem(PASSCODE_ACTIVE_KEY, "true");
  _unlockExpiry = Date.now() + UNLOCK_DURATION_MS;
  _failedAttempts = 0;
  _lockedUntil = null;
  debugLog("H1", "savePasscode persisted and unlocked", {
    unlockDurationMs: UNLOCK_DURATION_MS,
  });
}

export async function deletePasscode(): Promise<void> {
  await deleteItem(PASSCODE_KEY);
  await deleteItem(PASSCODE_ACTIVE_KEY);
  resetUnlockWindow();
}

export type VerifyResult = "ok" | "wrong" | "locked";

export async function verifyPasscode(code: string): Promise<VerifyResult> {
  const now = Date.now();
  debugLog("H2", "verifyPasscode start", {
    hasLockout: Boolean(_lockedUntil),
    failedAttempts: _failedAttempts,
    codeLength: code.length,
  });
  if (_lockedUntil && now < _lockedUntil) return "locked";
  if (_lockedUntil && now >= _lockedUntil) {
    _lockedUntil = null;
    _failedAttempts = 0;
  }
  const stored = await getItem(PASSCODE_KEY);
  if (!stored) return "wrong";
  if (stored === code) {
    _unlockExpiry = now + UNLOCK_DURATION_MS;
    _failedAttempts = 0;
    _lockedUntil = null;
    debugLog("H2", "verifyPasscode success", {
      failedAttempts: _failedAttempts,
    });
    return "ok";
  }
  _failedAttempts += 1;
  if (_failedAttempts >= MAX_ATTEMPTS) {
    _lockedUntil = now + LOCKOUT_MS;
    debugLog("H2", "verifyPasscode locked out", {
      failedAttempts: _failedAttempts,
      lockoutMs: LOCKOUT_MS,
    });
    return "locked";
  }
  debugLog("H2", "verifyPasscode wrong code", {
    failedAttempts: _failedAttempts,
  });
  return "wrong";
}

export function isUnlocked(): boolean {
  if (_unlockExpiry === null) return false;
  if (Date.now() >= _unlockExpiry) {
    _unlockExpiry = null;
    return false;
  }
  return true;
}

export function getLockedUntil(): number | null {
  if (_lockedUntil === null) return null;
  if (Date.now() >= _lockedUntil) {
    _lockedUntil = null;
    _failedAttempts = 0;
    return null;
  }
  return _lockedUntil;
}

export function getFailedAttempts(): number {
  return _failedAttempts;
}

export function resetUnlockWindow(): void {
  _unlockExpiry = null;
  _failedAttempts = 0;
  _lockedUntil = null;
}
