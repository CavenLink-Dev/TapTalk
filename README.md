# TapTalk

Unified AAC communication + NDIS care platform.

## What's in this repo

```text
TapTalk/
├── app/              # Expo Router — native mobile (iOS/Android)
│   ├── (auth)/       # Sign in, sign up, onboarding (all roles)
│   ├── (aac)/        # AAC tabs — participant & guardian
│   ├── (worker)/     # Worker dashboard — support_worker
│   ├── (business)/   # Business dashboard — owner
│   └── (practitioner)/ # Practitioner dashboard
├── store/            # Zustand — shared state (roles, session, AAC, TTS)
├── lib/              # Supabase client, theme, auth helpers
├── components/       # Shared React Native components
├── types/            # TypeScript database types (unified schema)
└── supabase/
    └── migrations/   # Run 011_unified_platform.sql in Supabase SQL editor
```

## Quick start

### Mobile (Expo Go)

```bash
npm install
npx expo start --lan --clear
```

## Database setup

Run `supabase/migrations/011_unified_platform.sql` in the Supabase SQL editor at:
[Supabase SQL editor](https://supabase.com/dashboard/project/wxiiziibjfqupsfdqwgw/sql)

This migration:

- Adds `role`, `user_role`, `business_id` and 20+ other columns to `profiles`
- Creates `shifts`, `workers`, `business_clients`, `practitioner_submissions`, `participant_references`, `support_plans`, `audit_logs` tables
- Fixes `handle_new_user` trigger to write role fields from auth metadata
- Adds cross-role RLS policies (workers read linked participant data)
- Creates `goals` + `communications` compatibility views

## Role routing

| Role           | Mobile surface       |
| -------------- | -------------------- |
| participant    | (aac) tabs           |
| guardian       | (aac) tabs           |
| support_worker | (worker) tabs        |
| owner          | (business) tabs      |
| practitioner   | (practitioner) stack |

## Shared Supabase project

The mobile app connects to:

- URL: `https://wxiiziibjfqupsfdqwgw.supabase.co`
- Region: ap-southeast-2 (Sydney)
- Same JWT — sessions are portable across platforms
