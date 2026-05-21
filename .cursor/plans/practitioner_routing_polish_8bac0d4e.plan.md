---
name: Practitioner Routing Polish
overview: "The routing model is already ~90% correct. Practitioners already land in AAC and get a Care tab. The remaining work is: fix the stale comment in appStore.ts, add a practitioner-specific section to the AAC settings screen, and make the practitioner area accessible from settings as an alternative entry point to the Care tab."
todos:
  - id: fix-appstore-comment
    content: Fix stale practitioner comment in store/appStore.ts (line 11)
    status: completed
  - id: practitioner-settings-section
    content: Add role-gated 'Professional' section to app/(aac)/settings/index.tsx for practitioners
    status: completed
  - id: update-route-ownership-doc
    content: Update docs/ROUTE_OWNERSHIP.md to document practitioner dual-entry model
    status: completed
isProject: false
---

# Practitioner Routing Polish

## Current State (what already works)

```mermaid
flowchart TD
    signIn["Sign In / Register"]
    signIn -->|"role = participant"| AAC["/(aac) — AAC tabs"]
    signIn -->|"role = guardian"| AAC
    signIn -->|"role = practitioner"| AAC
    signIn -->|"role = support_worker"| Worker["/(worker)"]
    signIn -->|"role = owner"| Business["/(business)"]

    AAC -->|"Care tab (practitioner only)"| PractDash["/(practitioner)/index"]
    PractDash --> Submissions["/(practitioner)/submissions"]
    PractDash --> AAP["/(practitioner)/aap"]
    PractDash --> ParticipantDetail["/(practitioner)/participant-detail"]
```

- [`store/appStore.ts`](C:\Users\louie\TapTalk\store\appStore.ts): `roleToSurface('practitioner')` already returns `'aac'`
- [`app/(aac)/_layout.tsx`](<C:\Users\louie\TapTalk\app(aac)_layout.tsx>): Care tab injected only when `role === 'practitioner'`, hidden otherwise
- [`app/(aac)/care.tsx`](<C:\Users\louie\TapTalk\app(aac)\care.tsx>): Just redirects to `/(practitioner)/`

## What Needs to Change

### 1. Fix stale comment in `appStore.ts`

- Line 11: `practitioner → Practitioner dashboard (Submissions, Goals, …)` is wrong
- Change to: `practitioner → AAC tabs + Care tab (Submissions, AAP, …)`

### 2. Add practitioner section to AAC Settings

- File: [`app/(aac)/settings/index.tsx`](<C:\Users\louie\TapTalk\app(aac)\settings\index.tsx>)
- The settings screen currently shows identical content regardless of role
- Add a "Professional" section visible only when `role === 'practitioner'`, containing:
  - "Practitioner Area" → navigates to `/(practitioner)/` (same as the Care tab, just a second entry point from Settings)
  - "Submissions" → navigates to `/(practitioner)/submissions`
  - "AAP Documents" → navigates to `/(practitioner)/aap`
- Pattern to follow: use the existing `SectionCard` / `IOSSettingsRow` components already in the file

### 3. Update `docs/ROUTE_OWNERSHIP.md`

- File: [`docs/ROUTE_OWNERSHIP.md`](C:\Users\louie\TapTalk\docs\ROUTE_OWNERSHIP.md)
- Clarify the practitioner entry model: "AAC home + Care tab + Settings shortcut"
- No structural changes to routes — just documentation accuracy
