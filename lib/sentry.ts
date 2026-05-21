/**
 * lib/sentry.ts
 *
 * Centralised Sentry initialisation for VocaLink.
 *
 * Usage:
 *   import { initSentry, sentryCapture } from '@/lib/sentry';
 *   initSentry();  // call once in app/_layout.tsx before the <Stack>
 *   sentryCapture(err);  // wire into ErrorBoundary.componentDidCatch
 *
 * Privacy:
 *   - Only the Supabase user UUID is attached (no email, no name).
 *   - We set sendDefaultPii: false explicitly.
 *   - Tags: app_version, platform.
 *   - Breadcrumbs are not disabled so we can trace navigation.
 *
 * Keys:
 *   EXPO_PUBLIC_SENTRY_DSN — from .env / EAS secret.
 *   Leave blank (or unset) in development to disable silently.
 */

import Constants from "expo-constants";

let _Sentry: any = null;
let _initialised = false;

export function isSentryConfigured(): boolean {
  return Boolean(process.env.EXPO_PUBLIC_SENTRY_DSN);
}

export function initSentry(): void {
  const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
  if (!dsn) return; // dev / CI — skip silently

  // Don't initialise Sentry inside Expo Go (missing build-time config causes noisy warnings)
  if (Constants.appOwnership === "expo") return;

  if (_initialised) return;

  // Dynamically import Sentry so the module isn't loaded in Expo Go where it can warn during bundling
  import("@sentry/react-native")
    .then((mod) => {
      const Sentry = (mod as any).default ?? mod;
      if (_initialised) return;
      Sentry.init({
        dsn,
        sendDefaultPii: false,
        // Sample 100% of errors but only 5% of performance traces.
        tracesSampleRate: 0.05,
        // Don't forward Redux / Zustand state — only the crash context matters.
        attachStacktrace: true,
        debug: false,
        // Environment driven by EAS build profile via EXPO_PUBLIC_APP_ENV
        environment: process.env.EXPO_PUBLIC_APP_ENV ?? "development",
        release: Constants.expoConfig?.version ?? "unknown",
      });
      _Sentry = Sentry;
      _initialised = true;
    })
    .catch(() => undefined);
}

/** Attach user ID (UUID only — no PII) to Sentry scope. */
export function sentrySetUser(userId: string | null): void {
  if (!_initialised || !_Sentry) return;
  if (userId) {
    _Sentry.setUser({ id: userId });
  } else {
    _Sentry.setUser(null);
  }
}

/** Capture an error or unknown thrown value. */
export function sentryCapture(
  err: unknown,
  context?: Record<string, unknown>,
): void {
  if (!_initialised || !_Sentry) return;
  if (context) _Sentry.setContext("extra", context);
  if (err instanceof Error) {
    _Sentry.captureException(err);
  } else {
    _Sentry.captureMessage(String(err), "error");
  }
}

/** Add a breadcrumb for navigation / important events (non-PII only). */
export function sentryBreadcrumb(message: string, category = "app"): void {
  if (!_initialised || !_Sentry) return;
  _Sentry.addBreadcrumb({ message, category, level: "info" });
}

/** Emits a non-fatal test signal to verify telemetry during release checks. */
export function sentryCaptureSmokeTest(label = "release-smoke-test"): void {
  if (!_initialised || !_Sentry) return;
  _Sentry.captureMessage(label, "info");
}
