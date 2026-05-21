# TapTalk Route Ownership

Last updated: May 2026 (practitioner dual-entry update)

This document categorizes the current Expo Router files so duplicate names do not get merged into the wrong surface. The source folders used for this audit are:

- TapTalk app routes: `app/`
- Working AAC source: `C:\Users\louie\ndis_app\app`
- Exported role/auth reference used for this cleanup: `use_these_base44project_to_overwrite_ndis_app/src/pages` (deleted after categorization)

## Rules

- `app/(auth)` owns welcome, sign in, sign up, email verification, role choice, consent, reset password, and onboarding completion.
- `app/(aac)` owns AAC communication, boards, routines, NDIS documentation, participant settings, legal, and support screens when they match the working AAC app.
- Role folders own role dashboards and operational pages:
  - `app/(worker)` for support worker screens.
  - `app/(business)` for business owner screens.
  - `app/(practitioner)` for practitioner screens.
- Practitioners start in `app/(aac)` after sign-in (same as participant/guardian). They reach practitioner-specific tools via two entry points: the Care tab (injected into the AAC tab bar for practitioners only) and a "Professional" section in the AAC Settings screen. Neither entry point is the home surface — AAC is always home.
- Same filenames across surfaces are separate screens unless the file is explicitly marked as an alias.
- Exported reference pages are not runtime code. They are only used to confirm category and naming.

## Auth Routes

- `app/(auth)/welcome.tsx` — Auth landing. Reference: `auth/Landing.jsx`.
- `app/(auth)/login.tsx` — Sign in and create account form. Reference: `auth/VocaLogin.jsx`.
- `app/(auth)/register.tsx` — Signup route using the login/register form style. Reference: `auth/VocaLogin.jsx`.
- `app/(auth)/verify-email.tsx` — Email verification. Native auth flow.
- `app/(auth)/account-type.tsx` — Role picker. Native auth flow.
- `app/(auth)/consent.tsx` — Onboarding consent. Reference context: `client/VocaConsent.jsx`, `client/ConsentManager.jsx`.
- `app/(auth)/welcome-aboard.tsx` — Onboarding completion. Native auth flow.
- `app/(auth)/reset-password.tsx` — Password recovery. Native auth flow.
- `app/(auth)/_layout.tsx` — Auth stack and onboarding gate.

## AAC Routes

These routes are AAC-owned because they match the working AAC app at `C:\Users\louie\ndis_app\app\(app)`.

- `app/(aac)/index.tsx` — AAC home/dashboard.
- `app/(aac)/keyboard.tsx` — AAC text keyboard.
- `app/(aac)/phrases.tsx` — AAC saved phrases.
- `app/(aac)/routine.tsx` — AAC daily routine board.
- `app/(aac)/more.tsx` — AAC overflow menu.
- `app/(aac)/emotions.tsx` — AAC emotions board.
- `app/(aac)/emergency.tsx` — AAC emergency communication board, not the exported client emergency screen.
- `app/(aac)/cell-edit.tsx` — AAC board cell editor.
- `app/(aac)/symbol-picker.tsx` — AAC symbol picker.
- `app/(aac)/ndis.tsx` — NDIS information.
- `app/(aac)/plan-management.tsx` — NDIS plan management.
- `app/(aac)/ndis-rights.tsx` — NDIS rights and participant rights.
- `app/(aac)/goal-builder.tsx` — AAC personal goal builder, not exported `VocaGoals.jsx`.
- `app/(aac)/support-network.tsx` — AAC support network.
- `app/(aac)/incidents.tsx` — AAC behaviour/incident log, not worker incident reports.
- `app/(aac)/medications.tsx` — AAC medication support.
- `app/(aac)/venues.tsx` — AAC venues.
- `app/(aac)/providers.tsx` — AAC providers.
- `app/(aac)/reader.tsx` — AAC reader.
- `app/(aac)/history.tsx` — AAC communication history.
- `app/(aac)/help.tsx` — AAC help.
- `app/(aac)/export.tsx` — AAC export.
- `app/(aac)/paywall.tsx` — AAC subscription paywall.
- `app/(aac)/customer-center.tsx` — AAC subscription customer center.
- `app/(aac)/whatsNew.tsx` — AAC what's new screen.
- `app/(aac)/notifications.tsx` — AAC notifications.
- `app/(aac)/checkin.tsx` — AAC check-in.
- `app/(aac)/wellbeing.tsx` — AAC wellbeing.
- `app/(aac)/first-then.tsx` — AAC first-then visual schedule.
- `app/(aac)/symbol-match.tsx` — AAC symbol matching activity.
- `app/(aac)/appointments.tsx` — AAC appointments. Currently registered but not linked from a main route.
- `app/(aac)/evidence.tsx` — AAC evidence.
- `app/(aac)/share.tsx` — AAC share/export.
- `app/(aac)/behaviour-support.tsx` — AAC behaviour support.
- `app/(aac)/complaints.tsx` — AAC complaints.
- `app/(aac)/ndis-pricing.tsx` — NDIS pricing.
- `app/(aac)/sda.tsx` — SDA information.
- `app/(aac)/service-agreements.tsx` — Service agreements.
- `app/(aac)/support-notes.tsx` — Support notes.
- `app/(aac)/transport.tsx` — Transport.
- `app/(aac)/terms.tsx` — Legal terms. Shared by AAC, worker, and business.
- `app/(aac)/privacy-policy.tsx` — Privacy policy. Shared by AAC, worker, and business.
- `app/(aac)/settings/index.tsx` — AAC settings home.
- `app/(aac)/settings/boards.tsx` — AAC board settings.
- `app/(aac)/settings/caregiver.tsx` — AAC caregiver lock settings.
- `app/(aac)/settings/display.tsx` — AAC display settings.
- `app/(aac)/settings/privacy.tsx` — AAC privacy settings.
- `app/(aac)/settings/voice.tsx` — AAC voice settings.
- `app/(aac)/settings/language.tsx` — AAC language settings.
- `app/(aac)/settings/theme.tsx` — AAC theme settings.
- `app/(aac)/_layout.tsx` — AAC tab layout.

### AAC Path Exceptions

- `app/(aac)/care.tsx` — Practitioner bridge route. Lives in the AAC tab layout so a Care tab can be injected for practitioners only (`href` is set to `null` for every other role). Redirects to `/(practitioner)/`.
- `app/(aac)/settings/index.tsx` — Contains a "Professional" section rendered only when `role === 'practitioner'`. The three rows navigate to `/(practitioner)/`, `/(practitioner)/submissions`, and `/(practitioner)/aap` respectively, giving practitioners a Settings-based shortcut in addition to the Care tab.

## Worker Routes

- `app/(worker)/index.tsx` — Worker dashboard. Reference: `support_worker/VocaDashboard.jsx`.
- `app/(worker)/shifts.tsx` — Worker shifts. Reference: `support_worker/VocaShifts.jsx`.
- `app/(worker)/shift-detail.tsx` — Worker shift detail. Reference: `support_worker/VocaShiftDetail.jsx`.
- `app/(worker)/shift-notes.tsx` — Worker shift notes. Reference: `support_worker/VocaShiftNotes.jsx`.
- `app/(worker)/participants.tsx` — Worker participants. Reference: `support_worker/VocaParticipants.jsx`.
- `app/(worker)/participant-detail.tsx` — Worker participant detail. Reference: `support_worker/VocaParticipantDetail.jsx`.
- `app/(worker)/docs.tsx` — Worker documentation hub. Native hub, no direct exported match.
- `app/(worker)/more.tsx` — Worker overflow/profile hub. Native hub, no direct exported match.
- `app/(worker)/reports.tsx` — Worker reports. Reference: `support_worker/VocaReports.jsx`.
- `app/(worker)/communications.tsx` — Worker communication log route. Currently aliases AAC history; should not be confused with AAC communication board.
- `app/(worker)/goals.tsx` — Worker goals route. Currently aliases AAC goal builder; exported reference is `client/VocaGoals.jsx`.
- `app/(worker)/incidents.tsx` — Worker incidents route. Currently aliases AAC incidents; exported reference is `support_worker/VocaIncidents.jsx`.
- `app/(worker)/_layout.tsx` — Worker tab layout.

### Removed Worker Alias Duplicates

These alias-only files were removed from the route tree because they only re-exported an existing worker hub and had no inbound navigation:

- `app/(worker)/documentations.tsx` — Was an alias of `docs.tsx`. Exported reference remains deferred: `support_worker/VocaDocumentations.jsx`.
- `app/(worker)/participant-docs.tsx` — Was an alias of `docs.tsx`. Exported reference remains deferred: `support_worker/VocaParticipantDocs.jsx`.
- `app/(worker)/settings.tsx` — Was an alias of `more.tsx`. Exported reference remains deferred: `support_worker/VocaSettings.jsx`.

## Business Routes

- `app/(business)/index.tsx` — Business dashboard. Reference: `business/VocaBusinessDashboard.jsx`.
- `app/(business)/roster.tsx` — Business roster. Reference: `business/VocaBusinessRoster.jsx`.
- `app/(business)/clients.tsx` — Business clients. Reference: `business/VocaBusinessClients.jsx`.
- `app/(business)/client-detail.tsx` — Business client detail. Currently aliases worker participant detail. Reference: `business/VocaBusinessClientDetail.jsx`.
- `app/(business)/workers.tsx` — Business workers. Reference: `business/VocaBusinessWorkers.jsx`.
- `app/(business)/worker-detail.tsx` — Business worker detail. Reference: `business/VocaBusinessWorkerDetail.jsx`.
- `app/(business)/compliance.tsx` — Business compliance. Reference: `business/VocaBusinessCompliance.jsx`.
- `app/(business)/documentations.tsx` — Business documentation. Reference: `business/VocaBusinessDocumentations.jsx`.
- `app/(business)/profiles.tsx` — Business profiles. Reference: `business/VocaBusinessProfiles.jsx`.
- `app/(business)/settings.tsx` — Business settings. Reference: `business/VocaBusinessSettings.jsx`.
- `app/(business)/therapist-submissions.tsx` — Business practitioner submissions. Reference: `practitioner/TherapistSubmissions.jsx`.
- `app/(business)/_layout.tsx` — Business tab layout.

## Practitioner Routes

Practitioners land in `/(aac)` after sign-in. They access practitioner-specific tools via two entry points:

1. **Care tab** — injected into the AAC tab bar only when `role === 'practitioner'` (hidden via `href: null` for other roles). Tapping it redirects to `/(practitioner)/`.
2. **Settings shortcut** — a "Professional" section in `app/(aac)/settings/index.tsx` visible only to practitioners, with direct links to the dashboard, submissions, and AAP documents.

Neither entry point replaces AAC as the home surface.

- `app/(practitioner)/index.tsx` — Practitioner dashboard. Entry point from Care tab and Settings shortcut. Reference: `practitioner/PractitionerDashboard.jsx`.
- `app/(practitioner)/submissions.tsx` — Practitioner submissions list. Reference: `practitioner/TherapistSubmissions.jsx`.
- `app/(practitioner)/aap.tsx` — Assistive Accommodation Plans. Reference: `practitioner/VocaLinkAAP.jsx`.
- `app/(practitioner)/participant-detail.tsx` — Practitioner participant detail. Currently aliases worker participant detail.
- `app/(practitioner)/_layout.tsx` — Practitioner stack layout.

## Deferred Exported Reference Pages

These exported pages do not have distinct native TapTalk implementations in this cleanup pass. They should stay documented, not built here:

- `support_worker/VocaRoutineBuilder.jsx` — Future worker routine builder.
- `support_worker/VocaBoardManager.jsx` — Future worker board manager.
- `support_worker/VocaDocumentations.jsx` — Future distinct worker documentation screen if it should differ from `docs.tsx`.
- `support_worker/VocaParticipantDocs.jsx` — Future participant-specific documents screen.
- `support_worker/VocaSettings.jsx` — Future worker settings screen if it should differ from `more.tsx`.
- `business/VocaAuditLog.jsx` — Future business audit log.
- `client/VocaSupportPlans.jsx` — Future support plans screen.
- `client/VocaConsent.jsx` / `client/ConsentManager.jsx` — Future ongoing consent management if separate from onboarding consent.
- Legacy non-Voca pages and `_dev` pages — Ignored reference material.

## Reference Folder Decision

- `use_these_base44project_to_overwrite_ndis_app/` was the main reference folder for this cleanup and was deleted after categorization.
- `web/` contained the same exported page set in a flattened structure and was deleted as reference-only.
- `C:\Users\louie\ndis_app_link` contains the original external reference and should not be deleted by this TapTalk cleanup.
