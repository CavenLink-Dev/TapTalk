# CavenLink — App Introduction

> **Agents:** Skim [AGENT_BRIEF.md](./AGENT_BRIEF.md) first (~2 min), then code. Use this file as **lookup** for stack, structure, and integrations — not required reading every session. See [README.md](./README.md).

## What Is CavenLink

CavenLink is an iOS-first augmentative and alternative communication (AAC) and daily-living support app built for three primary user groups: NDIS participants and clients, disability support workers and therapists, and parents or guardians overseeing care. The app helps people communicate using symbols, text-to-speech, and pre-built phrase boards, while also providing daily planning, routine management, wellbeing tracking, NDIS budget tools, and care documentation features. It is designed to be accessible to children aged 8 and above, adults with physical or cognitive disabilities, and professionals working in the disability support sector.

The app is published under the Expo account owner "taptalk" and is currently in development under the working name TapTalk-Prev. The production name is CavenLink.

---

## Tech Stack

**Framework and Runtime**

- React Native 0.81
- Expo SDK 54
- TypeScript throughout — strict mode
- Expo Router (file-based routing, app directory structure)
- EAS Build and EAS Update for CI/CD and OTA publishing
- EAS Project ID: 13f03582-195c-4fc0-acd4-10ae774d83ca

**State Management**

- Zustand (appStore.ts) — session, global speak function, app-wide state

**Backend and Database**

- Supabase (Sydney region, ap-southeast-2)
- PostgreSQL via Supabase with Row Level Security on all tables
- Supabase Auth (email + password, with email verification)
- Supabase Realtime (used selectively)
- Key tables: routines, routine_steps, phrases, boards, symbols, appointments, evidence, incidents, medications, ndis_budget, plan_tasks

**Authentication**

- Supabase Auth as primary
- Auth0 integration available (lib/auth0-config.ts)
- Biometric authentication via expo-local-authentication (lib/biometric.ts)
- ReAuthGate component for sensitive screen protection

**Text-to-Speech**

- ElevenLabs TTS API (lib/elevenlabs.ts) — premium voice quality
- expo-speech as fallback
- SpeechRateButton component for playback speed control
- Voice catalog stored in constants/voiceCatalog.ts

**Symbol and AAC Libraries**

- Mulberry Symbols — open-source AAC symbol library (assets/mulberry, lib/mulberry.ts)
- DAAC (Dynamic AAC) symbol integration referenced in spec
- Custom symbol aliases and phrase-to-symbol mapping (lib/symbolAliases.ts, lib/phraseSymbolMapping.ts)
- Symbol caching layer (lib/mulberryCache.ts)

**Notifications**

- expo-notifications for local push notifications
- Routine reminders scheduled via scheduleRoutineReminder (lib/notifications.ts)

**Payments and Subscriptions**

- RevenueCat SDK (react-native-purchases) for subscription management
- Three tiers: Standard ($19.99/month), Pro ($49.99/month), Lifetime ($119.00 one-time)
- Paywall screen at app/(app)/paywall.tsx

**Error Monitoring**

- Sentry (lib/sentry.ts, @sentry/react-native)
- Custom error boundary component (components/ErrorBoundary.tsx)

**Haptics and Motion**

- expo-haptics — selection, impact, and notification feedback throughout
- Animated API (React Native) with spring physics from constants/motion.ts
- useReduceMotion hook gates all animations for accessibility

**Image Handling**

- expo-image-picker — camera and library access for task images, profile photos
- expo-image for optimised rendering

**Maps and Location**

- expo-location (lib/geo.ts)
- react-native-maps shim at shims/react-native-maps

**Offline Support**

- lib/offlineSync.ts — queues writes and replays when connection restores

**Design System**

- Custom SF Pro Rounded font family (fonts/ directory, 9 weights)
- Design tokens in constants/theme.ts — Colors, Dark, Spacing, Radius, Shadow, FontSize, Fonts, MaxFontScale
- Motion tokens in constants/motion.ts — Spring, Duration, Stagger, Scale, Translate
- Theme engine in lib/theme.ts — 18 themes (system, light, dark, sunset, ocean, forest, candy, midnight, aurora, galaxy, sakura and their dark variants)
- AppBackground component for animated gradient backgrounds

---

## App Structure

```
app/
  _layout.tsx          Root layout, session gate
  index.tsx            Entry redirect
  (auth)/              Login, register, welcome, onboarding screens
  (app)/               All authenticated screens
    _layout.tsx        Bottom tab bar (Talk, Type, My Words, My Plan, More)
    index.tsx          Talk / AAC board screen
    keyboard.tsx       Free-type keyboard screen
    phrases.tsx        My Words / saved phrases
    routine.tsx        My Plan / calendar and daily task planner
    more.tsx           Feature hub / dashboard
    settings/          Settings sub-screens (display, voice, theme, privacy, boards, caregiver, language)
    ndis.tsx           NDIS tools hub
    appointments.tsx   Appointment tracker
    evidence.tsx       Evidence collection
    incidents.tsx      Incident reporting
    medications.tsx    Medication reminders
    wellbeing.tsx      Wellbeing check-in
    first-then.tsx     First-Then visual schedule
    symbol-match.tsx   Symbol matching activity
    ...

components/            Shared UI components
constants/             Design tokens, static data
hooks/                 Custom React hooks
lib/                   Service layer, API clients, utilities
store/                 Zustand stores
types/                 TypeScript types (database.ts mirrors Supabase schema)
supabase/              Migrations and schema
assets/                Icons, Mulberry symbols, sounds
fonts/                 SF Pro Rounded OTF files
plugins/               Expo config plugins (privacy manifest)
production_helper/     Reference documents for AI agents and developers
```

---

## Reference Apps and Inspiration

The following existing apps inform CavenLink's design, features, and UX patterns. When building any screen, these should be referenced for interaction patterns and visual standards.

**AAC and Communication**

- Proloquo2Go — Industry standard AAC app, symbol grid layout, voice output
- TouchChat HD — AAC with customisable vocabulary
- Snap Core First — Symbol-based AAC with activity-based navigation
- CoughDrop — Web and mobile AAC, open board format
- Cboard — Open-source AAC, DAAC symbols

**Daily Planning and Routine**

- Apple Reminders — Native iOS list and reminder patterns
- Apple Calendar — Native iOS calendar grid, event dots, day view slide-up sheet
- Fantastical — Calendar UI, event creation sheet, time picker
- Structured — Visual daily timeline, task blocks
- Routinery — Step-by-step routine runner with timers
- Due — Reminder persistence patterns

**NDIS and Disability Support**

- HiCare — NDIS participant management
- ShiftCare — Support worker scheduling and notes
- Careview — Care plan and goal tracking
- Iinsight — Allied health practice management
- Kinora — NDIS provider platform

**Health and Wellbeing**

- Apple Health — Data architecture, privacy-first design
- Bearable — Symptom and mood tracking
- Daylio — Quick daily check-in, emoji mood logging

**General iOS Design References**

- Apple Settings app — Grouped list layout, toggle rows, navigation patterns
- Apple Clock — Timer and alarm UI, drum-roll time picker
- Apple Maps — Sheet presentation, compact and expanded detents
- Things 3 — Task list design, clean empty states, natural language input

---

## Key Integrations Summary

| Integration               | Purpose                      | Location                            |
| ------------------------- | ---------------------------- | ----------------------------------- |
| Supabase                  | Database, auth, storage      | lib/supabase.ts                     |
| ElevenLabs                | Text-to-speech               | lib/elevenlabs.ts                   |
| RevenueCat                | Subscriptions and paywall    | lib/revenuecat.ts                   |
| Sentry                    | Error monitoring             | lib/sentry.ts                       |
| expo-notifications        | Local reminders              | lib/notifications.ts                |
| expo-local-authentication | Biometric auth gate          | lib/biometric.ts                    |
| expo-image-picker         | Camera and photo library     | Used in routine.tsx, profile        |
| expo-haptics              | Tactile feedback             | Throughout all interactive elements |
| Mulberry Symbols          | AAC symbol library           | lib/mulberry.ts, assets/mulberry    |
| expo-location             | Venue and transport features | lib/geo.ts                          |
| Auth0                     | Optional SSO                 | lib/auth0-config.ts                 |

---

## Legal and Compliance Context

CavenLink operates under the following legal frameworks relevant to its NDIS user base in Adelaide, South Australia, Australia.

- Australian Privacy Act 1988 — governs collection, storage, and handling of personal data
- NDIS Practice Standards and Quality Indicators — framework for service provider conduct
- NDIS Code of Conduct — ethical obligations for workers and providers
- Children and Young People (Safety) Act 2017 (SA) — applies to users under 18
- Australian Consumer Law — subscription terms, refund rights, fair trading
- Disability Discrimination Act 1992 — accessibility obligations

All screens handling sensitive participant data (NDIS numbers, medical records, behavioural support plans, incident reports) must require biometric or passcode re-authentication via the ReAuthGate component and the privacy_auth gate defined in the implementation spec.

---

## Local Development

- Local path: C:\Users\louie\ndis_app
- OS: Windows, shell: PowerShell
- Node executable: C:\Program Files\nodejs\node.exe
- Expo Go used for development preview via EAS Update
- GitHub repo: https://github.com/CavenLink-Dev/CavenLink.git (branch: master)
- To publish an update: `npx eas update --branch main --message "description"`
