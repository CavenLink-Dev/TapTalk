# Release Checklist

Use this checklist when preparing a preview or production release.

## 1) Build readiness

- `npm run verify` passes on the release commit.
- CI is green for the release branch/PR.
- EAS environment variables are synced (`npm run eas:env:push` when needed).

## 2) Runtime and native sanity

- App is validated in an Expo development build or installed app (not Expo Go).
- Native modules used by release-critical features are verified on-device/simulator.
- Notification categories and reminder scheduling are validated once end-to-end.

## 3) Revenue and auth checks

- RevenueCat keys are correct for target environment.
- Auth configuration values are present and callback paths are valid.
- Premium and non-premium paths both behave as expected.

## 4) Crash and telemetry checks

- Sentry DSN is configured for the target environment.
- A test error confirms events arrive in Sentry for the release build.
- Release metadata/version in telemetry is visible and correct.

## 5) Product verification

- Run the critical journey checklist in `docs/MANUAL_QA_CRITICAL_JOURNEYS.md`.
- Emergency/offline behavior is confirmed for safety-critical screens.
- Known issues and rollback notes are documented before ship.
