# Pre-PR Checklist

Use this checklist before opening a pull request.

## 1) Local validation

- `npm run verify` passes locally.
- `npm run test` passes locally.
- Changed screens still work in a development build (not Expo Go).

## 2) Scope and safety

- Change is focused to one concern or a tightly related set of concerns.
- No secrets were added to tracked files (`.env`, tokens, private keys).
- New environment variables are documented in `.env.example`.

## 3) Accessibility and UX

- Touch targets remain usable and labels are present for assistive tech.
- Errors surface with clear user feedback (toast or explicit message).
- Motion/visual changes respect existing project conventions.

## 4) Data and reliability

- Any schema change has a migration and matching type updates.
- Offline/error states are handled for affected flows.
- Logging/crash context is added where failures are likely.

## 5) PR quality

- PR description states user impact, risk, and test evidence.
- Manual verification steps are written so another reviewer can reproduce.
- Follow-up work is captured as explicit TODOs or separate tickets.
