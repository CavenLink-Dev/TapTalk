# Sentry Release Verification

Use this for preview/production builds to confirm crash telemetry is actually usable.

## Preconditions

- `EXPO_PUBLIC_SENTRY_DSN` is set for the target build profile.
- App is running in a development build or release build (not Expo Go).

## Step 1: Confirm runtime configuration

- Launch app and verify there are no Sentry init warnings.
- Confirm `EXPO_PUBLIC_APP_ENV` matches target environment.

## Step 2: Send a smoke-test event

- Trigger a controlled test event from app code path using `sentryCapture(...)`.
- Include a context field like `{ source: 'release-smoke-test' }`.
- Verify event appears in Sentry within a few minutes.

## Step 3: Validate release metadata

- In Sentry event details, confirm:
  - environment matches build profile
  - release/version field is present
  - stack trace is symbolicated (not minified/noise-only)

## Step 4: Verify user context and privacy

- Confirm user context only includes UUID (no email/name).
- Confirm no sensitive payloads are attached in breadcrumbs/context.

## Step 5: Sign-off

- Record timestamp and event ID in PR/release notes.
- If any check fails, block release until telemetry is corrected.
