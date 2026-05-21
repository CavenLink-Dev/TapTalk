# CavenLink — agent brief (skim, then act)

One-page context for helpers. **Skim once per session (~2 min), then work.** Details live in `cavenlink.md` and `IOS_design_help_template.md` if you need them.

---

## What this app is

**CavenLink** (Expo project _TapTalk_ / VocaLink) is an **iOS-first AAC and daily-living** app for NDIS participants, support workers, and families. Ages 8+ through adults. Tone: **calm, friendly, polished** — not corporate, not childish, not flashy.

Core jobs: symbol/text **communication**, **My Plan** (routines), phrases/boards, NDIS/care tools (budget, evidence, meds, wellbeing, etc.).

---

## Stack (where things live)

| Area          | Location                                                   |
| ------------- | ---------------------------------------------------------- |
| Screens       | `app/` — `(auth)/` login/onboarding, `(app)/` main tabs    |
| Tabs          | Talk, Type, My Words, **My Plan** (`routine.tsx`), More    |
| Design tokens | `constants/theme.ts`, `constants/motion.ts`                |
| Theme engine  | `lib/theme.ts` (many themes)                               |
| State         | `store/appStore.ts` (Zustand)                              |
| Backend       | Supabase (`lib/supabase.ts`), types in `types/database.ts` |
| TTS           | ElevenLabs + `expo-speech` fallback                        |
| Symbols       | Mulberry + mapping in `lib/`                               |
| Fonts         | SF Pro Rounded in `fonts/`                                 |

**Run:** Native dev build — **not Expo Go** (see repo Cursor rule). Windows → `npx expo run:android`; Mac/iPhone → `npx expo run:ios`.

**Branch:** `master`. Auth/onboarding copy: **no emojis**, **no dash separators** in user-facing text.

---

## Product rules (do not break)

- **AAC symbols:** Varied, phrase-aware mapping; avoid one generic icon for many words.
- **Speech:** Let the current utterance finish before the next symbol speaks (no overlap).
- **My Day / My Plan** (`routine.tsx`): Stripped-down **iOS checklist/habit** feel — week/date strip, large rows, left color accent, right status badge, calendar context, **VoiceOver + Dynamic Type + 44pt targets**.
- **Sensitive screens:** Use existing **ReAuthGate** / privacy patterns for NDIS/medical/incident data.
- **Root app only:** Full app is repo root; `taptalk-prev/` is a separate Expo Go preview — don’t mix auth work there.

---

## iOS design (minimum bar)

Native-first. Clarity over novelty.

- **Touch:** Min **44×44 pt** tap areas; respect safe areas and home indicator.
- **Type:** Semantic sizes / Dynamic Type — avoid hardcoded tiny text; don’t use Ultralight/Thin/Light as body.
- **Color:** Prefer tokens in `constants/theme.ts`; semantic meaning (blue primary, red destructive, green success).
- **Nav:** Tab bar for top-level; stack drill-down; **bottom sheets** for focused tasks; keep swipe-back.
- **Motion:** Springs from `constants/motion.ts`; honor **Reduce Motion**.
- **Icons:** SF Symbols style / existing app icons before inventing new art.
- **Avoid:** Neon, heavy shadows, hamburger-primary nav, tiny targets, multiple filled primary buttons, UI that fights content.

Full HIG detail → `IOS_design_help_template.md` (lookup sections only).

---

## Reference apps (when matching UX)

| Need              | Look at                         |
| ----------------- | ------------------------------- |
| AAC grid          | Proloquo2Go, TouchChat patterns |
| Lists / reminders | Apple Reminders, Things 3       |
| Calendar / plan   | Apple Calendar, Fantastical     |
| Routines          | Structured, Routinery           |
| Settings          | Apple Settings grouped lists    |

---

## When to open the long docs

| Situation                                           | Open                                        |
| --------------------------------------------------- | ------------------------------------------- |
| New integration, legal, full folder map             | `cavenlink.md`                              |
| Sheet detents, picker, materials, typography tables | `IOS_design_help_template.md` (one section) |
| Any UI change                                       | `DESIGN_CHECKLIST.md` first                 |

Then **implement** — don’t re-read the whole folder.
