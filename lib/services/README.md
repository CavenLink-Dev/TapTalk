# Service Helpers

This directory contains small domain helpers extracted from screen/integration code.

Goals:

- Keep cross-screen logic reusable.
- Keep tricky string/ID logic in one place.
- Make business rules unit-testable without React Native runtime dependencies.

Current helpers:

- `cell-cache.ts` — cache key and cached payload parsing.
- `notification-ids.ts` — reminder identifier generation/matching.
- `revenuecat-entitlements.ts` — entitlement and key-selection helpers.
