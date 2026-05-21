# TapTalk — Introduction for AI Agents

## Quick Facts

| Property         | Value                                                                                                             |
| ---------------- | ----------------------------------------------------------------------------------------------------------------- |
| Type             | iOS-first mobile app (React Native / Expo SDK 54)                                                                 |
| Runs on          | iOS & Android (Expo Go, no WebViews, no Base44 runtime)                                                           |
| Location         | `C:\Users\louie\TapTalk`                                                                                          |
| Product brand    | TapTalk                                                                                                           |
| Company          | CavenLink (GitHub: `CavenLink-Dev`)                                                                               |
| Backend          | Supabase — `https://wxiiziibjfqupsfdqwgw.supabase.co` (Sydney, ap-southeast-2)                                    |
| State management | Zustand (`store/appStore.ts`)                                                                                     |
| Navigation       | Expo Router (file-based)                                                                                          |
| Testing          | Vitest                                                                                                            |
| Monorepo sibling | `taptalk-prev/` (separate Expo Go preview; auth/Emergent UI changes only under repo root, not in `taptalk-prev/`) |

---

## What Is TapTalk?

TapTalk is a **unified AAC (Augmentative & Alternative Communication) + NDIS care management** platform for the Australian disability support sector. It merges **two earlier projects** into a single Expo Router app:

1. **ndis_app** (`C:\Users\louie\ndis_app`) — an AAC/NDIS communication app
2. **base44_project** (`C:\Users\louie\base44_project`) — a care management portal (originally built in Base44/VocaLink)

Both are now fully integrated into one React Native app. **No WebViews, no Base44 runtime dependencies, no VocaLink branding remain.** The only brand is TapTalk.

---

## 5 User Roles

| Role (DB)        | Surface   | Route Group                                    | Notes                                                                                             |
| ---------------- | --------- | ---------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| `participant`    | AAC       | `/(aac)/`                                      | Symbol communication board + My Day checklist                                                     |
| `guardian`       | AAC       | `/(aac)/`                                      | Same AAC interface as participant                                                                 |
| `support_worker` | Worker    | `/(worker)/`                                   | Shifts, schedule, clients, reports                                                                |
| `owner`          | Business  | `/(business)/`                                 | Dashboard, workers, clients, NDIS budgets                                                         |
| `practitioner`   | AAC-first | `/(aac)/` + Care tab / Settings → Professional | Lands in AAC first; practitioner tools via extra Care tab or Settings — **not** their home screen |

---

## User Flow (First Open)

```
Welcome Screen → Register/Log In → Verify Email → Choose Role → Consent → Role-specific home
```

Role routing logic lives in `store/appStore.ts` and root `app/index.tsx`.

---

## Navigation Structure

```
app/_layout.tsx  (Stack, headerShown: false)
├── (auth)         → welcome, login, register, verify-email, account-type, consent, reset-password
├── (aac)          → Talk board, Boards, My Day/Routine, Settings  [participant/guardian home]
├── (worker)       → Home, Schedule, Clients, Reports, Settings
├── (business)     → Dashboard, Workers, Clients, NDIS Budget, Settings
└── (practitioner) → Dashboard, Reports, Evidence, Settings
```

---

## Supabase Backend

- **Project URL:** `https://wxiiziibjfqupsfdqwgw.supabase.co`
- **Region:** Sydney, ap-southeast-2
- **Auth:** Supabase Auth (email/password + magic link)
- **Schema:** `supabase/schema.sql` + `supabase/migrations/`

### Required Migration

Run `supabase/migrations/011_unified_platform.sql` in the Supabase SQL Editor. It:

- Creates tables: `shifts`, `workers`, `business_clients`, `audit_logs`, `support_plans`, `practitioner_submissions`, `participant_references`
- Extends `profiles` with role, business, guardian columns
- Fixes `handle_new_user` trigger
- Adds cross-role RLS policies
- Remove any `taptalk_` SQL prefix if present (Supabase does not use it)

---

## Key Files for Context

| File                     | Purpose                                |
| ------------------------ | -------------------------------------- |
| `store/appStore.ts`      | Zustand store — role, user, auth state |
| `lib/supabase.ts`        | Supabase client singleton              |
| `app/_layout.tsx`        | Root layout                            |
| `app/index.tsx`          | Auth redirect / role routing           |
| `lib/boards.ts`          | AAC boards logic                       |
| `lib/symbols.ts`         | Symbol mapping                         |
| `constants/theme.ts`     | iOS-native design tokens               |
| `lib/aacTranslations.ts` | AAC phrase-to-symbol logic             |
| `lib/ndisBudget.ts`      | NDIS budget tracking                   |
| `lib/shifts.ts`          | Support worker shifts                  |
| `app/(app)/routine.tsx`  | My Day (checklist/dashboard)           |

---

## Design Principles

- **Calm and friendly** — not corporate, not childish
- **iOS-native** — SF Pro font, safe areas, tab bars, grouped lists
- **Accessible** — VoiceOver, Dynamic Type, 44pt touch targets, light/dark mode
- **Ages 8+ through adults** — not a kids' app
- **TapTalk brand only** — no Base44, VocaLink, or prototype branding

---

## App Visualisation

```
┌─────────────────────────────────────────────────────────────────────┐
│                          TapTalk Overview                           │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │               App Entry  app/_layout.tsx                     │   │
│  └──────┬──────────────┬──────────────┬─────────────┬─────────┘   │
│         │              │              │             │             │
│   ┌─────▼──────┐ ┌─────▼──────┐ ┌────▼──────┐ ┌────▼─────┐      │
│   │  (auth)    │ │   (aac)    │ │ (worker)  │ │(business)│      │
│   │  Welcome   │ │  Talk      │ │ Home      │ │Dashboard │      │
│   │  Login     │ │  Boards    │ │ Schedule  │ │ Workers  │      │
│   │  Register  │ │  My Day    │ │ Clients   │ │ Clients  │      │
│   │  Verify    │ │  Settings  │ │ Reports   │ │ NDIS     │      │
│   │  Role Pick │ │  Care Tab  │ │ Settings  │ │ Budget   │      │
│   │  Consent   │ │ (pract.)   │ │           │ │ Settings │      │
│   └────────────┘ └────────────┘ └───────────┘ └──────────┘      │
│                        │                                         │
│                        ▼                                         │
│              ┌─────────────────┐                                  │
│              │ (practitioner)  │                                  │
│              │ Dashboard       │                                  │
│              │ Reports         │                                  │
│              │ Evidence        │                                  │
│              │ Settings        │                                  │
│              └─────────────────┘                                  │
│                                                                     │
├─────────────────────────────────────────────────────────────────────┤
│                                                                     │
│  ┌────────────┐  ┌──────────────────┐  ┌────────────────────────┐  │
│  │  Zustand   │  │  Supabase        │  │  Expo Router           │  │
│  │  Store     │  │  Sydney Region   │  │  File-based routing    │  │
│  │ (appStore) │  │ ap-southeast-2   │  │  5 route groups        │  │
│  └────────────┘  └──────────────────┘  └────────────────────────┘  │
│                                                                     │
│  ┌─────────────────────────────────────────────────────────────┐   │
│  │  Migration: supabase/migrations/011_unified_platform.sql    │   │
│  │  Run in Supabase SQL Editor before full app functionality   │   │
│  └─────────────────────────────────────────────────────────────┘   │
│                                                                     │
└─────────────────────────────────────────────────────────────────────┘

  ROLE ROUTING  (store/appStore.ts + app/index.tsx)
  ┌──────────────────────────────────────────────┐
  │  participant    ──>  /(aac)/   (Talk tab)    │
  │  guardian       ──>  /(aac)/   (Talk tab)    │
  │  support_worker ──>  /(worker)/ (Home tab)   │
  │  owner          ──>  /(business)/(Dashboard) │
  │  practitioner   ──>  /(aac)/  + extra tabs   │
  └──────────────────────────────────────────────┘
```

---

## Common Tasks for AI Agents

- **Add/modify screens** — edit files in `app/` route groups
- **Query Supabase** — use `lib/supabase.ts` client
- **Manage AAC symbols** — `lib/symbols.ts` and `lib/boards.ts`
- **Update theme/design** — `constants/theme.ts` (iOS system colors/spacing)
- **Handle auth** — `lib/auth.ts` and Supabase Auth
- **Run migrations** — paste `supabase/migrations/*.sql` into Supabase SQL Editor
- **Verify TypeScript** — `npx tsc --noEmit`
- **Run tests** — `npx vitest run`
- **Build locally** — `npx expo run:ios` (macOS) or `npx expo run:android` (Windows)

---

> **TapTalk** = AAC voice + NDIS care management. Built by CavenLink for the Australian disability community.

---

# iOS Design Standards — Mandatory for All AI Agents

> **Every screen, component, and animation in TapTalk must follow these rules without exception.**
> These are derived from `constants/theme.ts`, `constants/motion.ts`, and Apple's Human Interface Guidelines.
> Do not invent spacing, fonts, colors, or animation values — always import from these constants.

---

## 1. Typography — SF Pro Rounded Only

TapTalk uses **SF Pro Rounded** exclusively. All 9 weights are loaded locally in `fonts/`. Never use system default, SF Pro Display, SF Pro Text, or any third-party font.

```ts
import { theme } from "@/constants/theme";
// theme.fonts.*
```

| Token                     | Font Family                   | Use Case                                |
| ------------------------- | ----------------------------- | --------------------------------------- |
| `SFProRounded-Thin`       | SF Pro Rounded Thin (100)     | Decorative large display only           |
| `SFProRounded-Ultralight` | SF Pro Rounded Ultralight     | Hero numbers, large decorative text     |
| `SFProRounded-Light`      | SF Pro Rounded Light (300)    | Subtitles, secondary labels             |
| `SFProRounded-Regular`    | SF Pro Rounded Regular (400)  | Body text, descriptions                 |
| `SFProRounded-Medium`     | SF Pro Rounded Medium (500)   | List items, form labels                 |
| `SFProRounded-Semibold`   | SF Pro Rounded Semibold (600) | Section headers, tab labels             |
| `SFProRounded-Bold`       | SF Pro Rounded Bold (700)     | Buttons, card titles, navigation titles |
| `SFProRounded-Heavy`      | SF Pro Rounded Heavy (800)    | Primary CTAs, emphasis                  |
| `SFProRounded-Black`      | SF Pro Rounded Black (900)    | Hero headings, splash text              |

### iOS Dynamic Type Scale (use `theme.fontSize.*`)

| Token         | Size (pt) | UIKit Equivalent   | Use Case                         |
| ------------- | --------- | ------------------ | -------------------------------- |
| `caption2`    | 11        | UIFont.caption2    | Timestamps, micro labels         |
| `caption1`    | 12        | UIFont.caption1    | Badges, tags, secondary captions |
| `footnote`    | 13        | UIFont.footnote    | Helper text, disclaimers         |
| `subheadline` | 15        | UIFont.subheadline | List subtitles, secondary info   |
| `callout`     | 16        | UIFont.callout     | Callout text, form hints         |
| `body`        | 17        | UIFont.body        | **Default body text**            |
| `headline`    | 17 bold   | UIFont.headline    | List row titles (semibold)       |
| `title3`      | 20        | UIFont.title3      | Section titles, card headers     |
| `title2`      | 22        | UIFont.title2      | Screen subtitles                 |
| `title1`      | 28        | UIFont.title1      | Screen titles                    |
| `largeTitle`  | 34        | UIFont.largeTitle  | Navigation large titles, heroes  |

### Max Font Scale (Dynamic Type caps)

| Token     | Max Scale | Apply To                |
| --------- | --------- | ----------------------- |
| `body`    | 1.6×      | All body/paragraph text |
| `compact` | 1.3×      | Buttons, chips, badges  |
| `display` | 1.4×      | Titles, headers         |

---

## 2. Color System

Import colors from `constants/theme.ts`. **Never hardcode hex values.**

```ts
import { useThemeColors } from "@/constants/theme";
const colors = useThemeColors();
```

### Semantic Colors (Light Mode)

| Token              | Hex       | Use Case                                      |
| ------------------ | --------- | --------------------------------------------- |
| `primary`          | `#2541E6` | Primary actions, active states, links         |
| `secondary`        | `#FD7E14` | Secondary actions, highlights                 |
| `accent`           | `#12B886` | Success states, positive indicators           |
| `danger`           | `#FF3B30` | Errors, destructive actions (iOS system red)  |
| `background`       | `#FFFFFF` | Root screen background                        |
| `surface`          | `#FFFFFF` | Card/sheet surfaces                           |
| `surfaceSecondary` | `#F1F4FF` | Grouped table backgrounds, secondary surfaces |
| `text`             | `#1C1C1E` | Primary text (iOS label)                      |
| `textSecondary`    | `#6E6E73` | Secondary text (iOS secondaryLabel)           |
| `textTertiary`     | `#AEAEB2` | Placeholder, disabled text                    |
| `border`           | `#E5E5EA` | Dividers, input borders (iOS separator)       |

### Semantic Colors (Dark Mode)

| Token              | Hex       | Use Case                                                |
| ------------------ | --------- | ------------------------------------------------------- |
| `background`       | `#000000` | Root screen background (true black for OLED)            |
| `surface`          | `#1C1C1E` | Cards, sheets (iOS systemBackground)                    |
| `surfaceSecondary` | `#2C2C2E` | Grouped backgrounds (iOS secondarySystemBackground)     |
| `surfaceElevated`  | `#3A3A3C` | Elevated cards, popovers (iOS tertiarySystemBackground) |

### 12 Theme Palettes

TapTalk ships 12 themes. All share the same semantic token names — only the palette values differ.

| Theme Key    | Character                         |
| ------------ | --------------------------------- |
| `Colors`     | Default blue/orange (light)       |
| `Dark`       | Default dark (OLED black)         |
| `Sunset`     | Warm orange/pink (light)          |
| `SunsetDark` | Warm orange/pink (dark)           |
| `Ocean`      | Teal/cyan (light)                 |
| `OceanDark`  | Teal/cyan (dark)                  |
| `Forest`     | Green/earth (light)               |
| `ForestDark` | Green/earth (dark)                |
| `Candy`      | Pink/purple (light)               |
| `CandyDark`  | Pink/purple (dark)                |
| `Midnight`   | Deep navy (dark only)             |
| `Aurora`     | Purple/teal gradient (light)      |
| `AuroraDark` | Purple/teal gradient (dark)       |
| `Galaxy`     | Deep purple/indigo (dark)         |
| `GalaxyDark` | Deep purple/indigo (dark variant) |
| `Sakura`     | Soft pink/rose (light)            |
| `SakuraDark` | Soft pink/rose (dark)             |

### Settings Accent Colors (fixed, not theme-dependent)

| Key          | Hex       | Section             |
| ------------ | --------- | ------------------- |
| `voice`      | `#5E5CE6` | Voice settings      |
| `display`    | `#30D158` | Display settings    |
| `appearance` | `#D27BF0` | Appearance settings |
| `boards`     | `#1B8EF8` | Boards settings     |
| `caregiver`  | `#FF9F0A` | Caregiver settings  |
| `privacy`    | `#FF375F` | Privacy settings    |
| `language`   | `#0A84FF` | Language settings   |

### Chip Colors (sentence bar, rotating)

6 rotating chip colors are defined in `theme.chipColors`. Always cycle through them in order — never assign arbitrary colors to chips.

---

## 3. Spacing — 4pt Grid

All spacing must use `theme.spacing.*`. Never use arbitrary pixel values.

| Token | Value (pt) | Use Case                                      |
| ----- | ---------- | --------------------------------------------- |
| `xs`  | 4          | Icon padding, micro gaps                      |
| `sm`  | 8          | Tight internal padding, icon-to-label gaps    |
| `md`  | 16         | **Default padding** — card content, list rows |
| `lg`  | 24         | Section gaps, screen horizontal padding       |
| `xl`  | 32         | Large section separators                      |
| `xxl` | 48         | Hero sections, splash padding                 |

---

## 4. Border Radius

All corners must use `theme.radius.*`. Never use arbitrary radius values.

| Token  | Value (pt) | Use Case                         |
| ------ | ---------- | -------------------------------- |
| `sm`   | 10         | Chips, badges, small tags        |
| `md`   | 14         | Input fields, small cards        |
| `lg`   | 20         | Standard cards, modals           |
| `xl`   | 26         | Large cards, bottom sheets       |
| `xxl`  | 34         | Hero cards, full-bleed panels    |
| `tile` | 22         | AAC symbol tiles                 |
| `card` | 24         | General card components          |
| `full` | 9999       | Pills, circular buttons, avatars |

---

## 5. Shadow System

Use `theme.shadow.*` for all elevation. Never use raw `shadowColor`/`elevation` values.

### Light Mode Shadows (blue-tinted)

| Token    | Use Case                          |
| -------- | --------------------------------- |
| `xs`     | Subtle lift — chips, small badges |
| `sm`     | Input fields, list rows           |
| `md`     | Cards, modals                     |
| `lg`     | Bottom sheets, floating panels    |
| `tile`   | AAC symbol tiles                  |
| `tabBar` | Floating tab bar                  |

### Dark Mode Shadows (neutral, no color tint)

Same token names — the theme system automatically switches to neutral dark shadows in dark mode.

---

## 6. Layout Constants

These are fixed values — never override them.

| Constant                  | Value (pt) | Purpose                               |
| ------------------------- | ---------- | ------------------------------------- |
| `MIN_TOUCH_TARGET`        | 60         | Minimum tappable area (accessibility) |
| `NAV_BAR_HEIGHT`          | 48         | Custom navigation bar height          |
| `BOTTOM_TAB_HEIGHT`       | 62         | Standard bottom tab bar height        |
| `FLOATING_TAB_BAR_HEIGHT` | 64         | Floating tab bar height               |
| `FLOATING_TAB_BAR_MARGIN` | 12         | Floating tab bar bottom margin        |

**Touch target rule:** Every interactive element must have a minimum hit area of 60×60pt. Use `minHeight: theme.MIN_TOUCH_TARGET` and `minWidth: theme.MIN_TOUCH_TARGET`. Never make buttons smaller than this.

---

## 7. Animation System

Import from `constants/motion.ts`. **Never use inline `damping`/`stiffness` literals.**

```ts
import {
  Spring,
  Duration,
  Stagger,
  Scale,
  Translate,
  Easing,
} from "@/constants/motion";
```

### Spring Presets

| Token    | damping | stiffness | mass | Use Case                                          |
| -------- | ------- | --------- | ---- | ------------------------------------------------- |
| `snappy` | 18      | 320       | 1    | Toggles, checkboxes, segmented controls (~180ms)  |
| `smooth` | 18      | 170       | 1    | Sheets, cards, screen transitions (iOS default)   |
| `bouncy` | 13      | 180       | 1    | Entrances, celebratory moments (slight overshoot) |
| `gentle` | 22      | 110       | 1    | Ambient idle motion, background elements          |
| `press`  | 12      | 280       | 1    | Button press-down + release feedback              |

### Duration Presets (for `withTiming` / `Animated.timing`)

| Token     | ms  | Use Case                               |
| --------- | --- | -------------------------------------- |
| `instant` | 100 | Immediate feedback, micro-interactions |
| `fast`    | 180 | Quick state changes, icon swaps        |
| `base`    | 240 | **Default** — most transitions         |
| `medium`  | 320 | Modal presentations, page transitions  |
| `slow`    | 420 | Complex layout changes                 |
| `xslow`   | 560 | Onboarding, tutorial animations        |

### Stagger Presets (sequential child animations)

| Token   | ms  | Use Case                          |
| ------- | --- | --------------------------------- |
| `tight` | 40  | Dense lists, rapid sequences      |
| `base`  | 80  | Standard list entrance animations |
| `comfy` | 120 | Cards, grid items                 |
| `loose` | 180 | Hero sections, onboarding steps   |

### Scale Stops (press/feedback transforms)

| Token          | Value | Use Case                                 |
| -------------- | ----- | ---------------------------------------- |
| `pressed`      | 0.96  | Standard button press-down state         |
| `pressedTight` | 0.94  | Primary CTA press (more responsive feel) |
| `enter`        | 0.88  | Entrance start for hero icons/dialogs    |
| `active`       | 1.04  | Highlighted/active tile state            |
| `rest`         | 1.0   | Default resting state                    |

### Translate Stops (entrance offsets in pt)

| Token    | Value | Use Case                           |
| -------- | ----- | ---------------------------------- |
| `enterY` | 28    | Standard bottom-up entrance offset |
| `dockY`  | 24    | Dock/tab bar entrance offset       |
| `toast`  | 60    | Toast notification entrance offset |

### Easing Curves (for non-spring timings)

| Token      | Cubic Bezier         | UIKit Equivalent             |
| ---------- | -------------------- | ---------------------------- |
| `standard` | `[0.4, 0.0, 0.2, 1]` | UIKit default ease-in-out    |
| `decel`    | `[0.0, 0.0, 0.2, 1]` | Ease-out — entering elements |
| `accel`    | `[0.4, 0.0, 1, 1]`   | Ease-in — exiting elements   |

### Animation Rules

1. **All interactive elements must have press feedback** — use `Scale.pressed` (0.96) with `Spring.press`.
2. **Reduce Motion:** Always check `useReduceMotion()` from `hooks/useReduceMotion.ts`. When true, skip spring animations and use `Duration.instant` with no scale transforms.
3. **Never block the JS thread** — use `useNativeDriver: true` for all transform/opacity animations.
4. **Entrance animations:** Combine `Scale.enter` (0.88) + `Translate.enterY` (28pt) → rest with `Spring.smooth` or `Spring.bouncy`.
5. **List stagger:** Use `Stagger.base` (80ms) between list items, `Stagger.tight` (40ms) for dense lists.

---

## 8. iOS Navigation Patterns

### Navigation Bar

- Height: `NAV_BAR_HEIGHT = 48pt`
- Background: `colors.surface` with `theme.shadow.tabBar`
- Title: `fontSize.title3` (20pt), `SFProRounded-Bold`, `colors.text`
- Back button: SF Symbol `chevron.left`, `colors.primary`
- Never use React Navigation's default header — use the custom `NavBar` component (`components/NavBar.tsx`)

### Tab Bar

- Height: `BOTTOM_TAB_HEIGHT = 62pt` (standard) or `FLOATING_TAB_BAR_HEIGHT = 64pt` (floating)
- Floating margin: `FLOATING_TAB_BAR_MARGIN = 12pt`
- Active icon: `colors.primary`, filled SF Symbol variant
- Inactive icon: `colors.textTertiary`, outlined SF Symbol variant
- Label: `fontSize.caption1` (12pt), `SFProRounded-Medium`
- Background: `colors.surface` + `theme.shadow.tabBar`

### Bottom Sheets / Modals

- Corner radius: `theme.radius.xxl` (34pt) on top corners only
- Background: `colors.surface`
- Grab handle: `components/SheetGrabber.tsx` — always include
- Entrance: `Spring.smooth` from bottom, `Translate.enterY` offset
- Backdrop: semi-transparent black, tap to dismiss

### Lists / Grouped Tables

- Background: `colors.surfaceSecondary` (`#F1F4FF` light / `#2C2C2E` dark)
- Row background: `colors.surface`
- Row height: minimum `MIN_TOUCH_TARGET = 60pt`
- Separator: `colors.border` (`#E5E5EA`)
- Section header: `fontSize.footnote` (13pt), `SFProRounded-Semibold`, `colors.textSecondary`, uppercase
- Use `components/IOSSettingsRow.tsx` for settings-style rows

---

## 9. Backgrounds & Glassmorphism

### Standard Backgrounds

- Screen root: `colors.background`
- Cards: `colors.surface` with `theme.shadow.md`
- Grouped sections: `colors.surfaceSecondary`
- Elevated panels: `colors.surfaceElevated` (dark mode only)

### Glassmorphism (frosted glass effect)

Used for floating elements, overlays, and the tab bar in some themes.

```tsx
// iOS-style blur overlay
import { BlurView } from "expo-blur";

<BlurView
  intensity={80} // 60–100 for strong glass, 20–40 for subtle
  tint={isDark ? "dark" : "light"}
  style={{
    borderRadius: theme.radius.xl,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: isDark ? "rgba(255,255,255,0.08)" : "rgba(255,255,255,0.6)",
  }}
/>;
```

- **Tint:** `'dark'` in dark mode, `'light'` in light mode, `'default'` for system-adaptive
- **Intensity:** 80 for tab bars/nav bars, 60 for cards, 40 for subtle overlays
- **Border:** Always add a hairline border — `rgba(255,255,255,0.08)` dark / `rgba(255,255,255,0.6)` light
- **Overflow:** Always `hidden` to clip child content to border radius

### Gradient Backgrounds

Used in themed screens (Sunset, Ocean, Aurora, etc.).

```tsx
import { LinearGradient } from "expo-linear-gradient";

<LinearGradient
  colors={[colors.primary + "20", colors.background]}
  start={{ x: 0, y: 0 }}
  end={{ x: 1, y: 1 }}
  style={StyleSheet.absoluteFill}
/>;
```

- Gradient overlays should be subtle — use `20` (12% opacity) hex suffix for tints
- Never use full-opacity gradients as backgrounds — they obscure content

---

## 10. Dark Mode Rules

1. **Always support both modes** — never hardcode light-only colors.
2. Use `useThemeColors()` — it returns the correct palette for the active theme automatically.
3. **True black backgrounds** in dark mode (`#000000`) — TapTalk targets OLED displays.
4. Surface hierarchy in dark mode: `#000000` → `#1C1C1E` → `#2C2C2E` → `#3A3A3C` (never invert this order).
5. **Shadows in dark mode** are neutral (no blue tint) — the theme system handles this automatically.
6. Text contrast: primary text `#FFFFFF`, secondary `#EBEBF5` at 60% opacity, tertiary `#EBEBF5` at 30% opacity.
7. Never use `Platform.OS === 'ios'` to gate dark mode logic — use the theme system.

---

## 11. SF Symbols

TapTalk uses **Apple SF Symbols 7** (6,900+ icons) via `@expo/vector-icons` or `react-native-sfsymbols`.

### Rules

- **Always use SF Symbols** for icons — never use emoji, PNG icons, or other icon libraries for UI chrome.
- Use the **filled** variant for active/selected states, **outlined** for inactive.
- Match symbol weight to surrounding text weight (e.g., bold text → bold symbol).
- Size icons to match the text they accompany: `fontSize.body` (17pt) for inline, `fontSize.title3` (20pt) for headers.
- Common symbols: `house.fill`, `person.fill`, `gear`, `chevron.right`, `plus`, `xmark`, `checkmark.circle.fill`, `speaker.wave.2.fill`, `mic.fill`

---

## 12. Accessibility Requirements

These are non-negotiable for TapTalk's disability-support audience.

| Requirement         | Implementation                                                   |
| ------------------- | ---------------------------------------------------------------- |
| Touch targets       | `minHeight: 60`, `minWidth: 60` on all interactive elements      |
| VoiceOver labels    | `accessibilityLabel` on every interactive element                |
| VoiceOver hints     | `accessibilityHint` for non-obvious actions                      |
| Dynamic Type        | Use `theme.fontSize.*` + `maxFontSizeMultiplier` caps            |
| Reduce Motion       | `useReduceMotion()` — skip springs, use `Duration.instant`       |
| Reduce Transparency | `useReduceTransparency()` — replace blur/glass with solid colors |
| Color contrast      | Minimum 4.5:1 for body text, 3:1 for large text (WCAG AA)        |
| Focus order         | Logical reading order for VoiceOver traversal                    |

---

## 13. Component Patterns

### Buttons

```tsx
// Primary CTA
<IOSButton
  title="Continue"
  onPress={handlePress}
  variant="primary" // primary | secondary | destructive | ghost
/>
// Always use IOSButton from components/IOSButton.tsx
// Never create raw TouchableOpacity buttons without press scale feedback
```

### Pressable Elements

```tsx
// Use IOSPressable for custom press feedback
import { IOSPressable } from "@/components/IOSPressable";
// Applies Scale.pressed (0.96) + Spring.press automatically
```

### Search Bar

```tsx
import { IOSSearchBar } from "@/components/IOSSearchBar";
// Matches iOS UISearchBar appearance
```

### Segmented Control

```tsx
import { IOSSegmentedControl } from "@/components/IOSSegmentedControl";
// Matches iOS UISegmentedControl
```

### Toast Notifications

```tsx
import { showToast } from "@/lib/toast";
showToast({ message: "Saved", type: "success" }); // success | error | info
// Uses components/Toast.tsx — slides in from bottom with Spring.smooth
```

---

## 14. Code Style for UI

```tsx
// ✅ CORRECT — use theme tokens
import { useThemeColors } from "@/constants/theme";
import { theme } from "@/constants/theme";
import { Spring, Duration } from "@/constants/motion";

const colors = useThemeColors();

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: theme.radius.card, // 24pt
    padding: theme.spacing.md, // 16pt
    ...theme.shadow.md,
    minHeight: theme.MIN_TOUCH_TARGET, // 60pt
  },
  title: {
    fontFamily: theme.fonts.SFProRounded - Bold,
    fontSize: theme.fontSize.title3, // 20pt
    color: colors.text,
  },
});

// ✅ CORRECT — use motion tokens
Animated.spring(scaleAnim, {
  toValue: Scale.pressed,
  useNativeDriver: true,
  ...Spring.press,
}).start();

// ❌ WRONG — never do this
const styles = StyleSheet.create({
  card: {
    backgroundColor: "#FFFFFF", // hardcoded color
    borderRadius: 12, // arbitrary radius
    padding: 15, // off-grid spacing
    shadowColor: "#000", // raw shadow
  },
});
```

---

> **Summary:** TapTalk is an iOS-first app. Every pixel must feel native to iOS. Use SF Pro Rounded, the 4pt spacing grid, the theme token system, SF Symbols, and the motion constants. Support dark mode and accessibility in every component. When in doubt, look at how Apple's own apps (Settings, Health, Reminders) handle the pattern — then implement it with TapTalk's tokens.

---

# 15. Internationalisation (i18n) — Language Provider

TapTalk uses **`i18next` + `react-i18next`** as its language provider. This is the most widely adopted i18n stack in React Native / Expo projects.

## Setup (already in project — do not re-install)

```bash
# packages already installed
npm install i18next react-i18next
# optional: device locale detection
npm install react-native-localize
```

## File Structure

```
lib/
  i18n.ts          ← initialise i18next, load resources, detect locale
app/data/
  locales/
    en.json        ← English (default)
    ar.json        ← Arabic (RTL)
    zh.json        ← Chinese Simplified
    es.json        ← Spanish
    fr.json        ← French
```

## Initialisation (`lib/i18n.ts`)

```ts
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import * as Localize from "react-native-localize";

import en from "@/app/data/locales/en.json";
import ar from "@/app/data/locales/ar.json";

const fallback = { languageTag: "en", isRTL: false };
const { languageTag } = Localize.findBestLanguageTag(["en", "ar"]) ?? fallback;

i18n.use(initReactI18next).init({
  resources: { en: { translation: en }, ar: { translation: ar } },
  lng: languageTag,
  fallbackLng: "en",
  interpolation: { escapeValue: false },
});

export default i18n;
```

## Usage in Components

```tsx
import { useTranslation } from "react-i18next";

export function WelcomeScreen() {
  const { t } = useTranslation();
  return <Text>{t("welcome.title")}</Text>;
}
```

## Locale JSON Shape

```json
{
  "welcome": {
    "title": "Welcome to TapTalk",
    "subtitle": "Your communication companion"
  },
  "auth": {
    "login": "Log In",
    "register": "Create Account",
    "forgotPassword": "Forgot Password?"
  },
  "aac": {
    "speak": "Speak",
    "clear": "Clear",
    "boards": "Boards"
  }
}
```

## RTL Support

```tsx
import { I18nManager } from "react-native";
import * as Localize from "react-native-localize";

// Call once at app startup (app/_layout.tsx)
const { isRTL } = Localize.findBestLanguageTag(["en", "ar"]) ?? {
  isRTL: false,
};
if (I18nManager.isRTL !== isRTL) {
  I18nManager.forceRTL(isRTL);
  // Reload app to apply RTL layout flip
}
```

> **Tip:** All `flexDirection`, `marginLeft/Right`, `paddingLeft/Right` values automatically mirror in RTL when `I18nManager.forceRTL(true)` is set. Use `start`/`end` instead of `left`/`right` in StyleSheet for RTL-safe layouts.

---

# 16. Animation Snippets — Copy-Paste Ready

All snippets use `constants/motion.ts` tokens. Import once at the top of your file.

```ts
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  withTiming,
  withDelay,
  withSequence,
  interpolate,
  Extrapolation,
  runOnJS,
} from "react-native-reanimated";
import {
  Spring,
  Duration,
  Scale,
  Translate,
  Stagger,
  Easing,
} from "@/constants/motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
```

---

## A. Button Press Scale (most common)

```tsx
function PressableCard({ onPress, children }) {
  const reduceMotion = useReduceMotion();
  const scale = useSharedValue(1);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable
      onPressIn={() => {
        scale.value = withSpring(
          reduceMotion ? Scale.rest : Scale.pressed,
          Spring.press,
        );
      }}
      onPressOut={() => {
        scale.value = withSpring(Scale.rest, Spring.press);
      }}
      onPress={onPress}
    >
      <Animated.View style={animStyle}>{children}</Animated.View>
    </Pressable>
  );
}
```

---

## B. Screen / Card Entrance (fade + slide up)

```tsx
function EntranceCard() {
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(reduceMotion ? 0 : Translate.enterY);

  useEffect(() => {
    opacity.value = withTiming(1, { duration: Duration.base });
    translateY.value = withSpring(0, Spring.smooth);
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={animStyle}>{/* content */}</Animated.View>;
}
```

---

## C. Staggered List Entrance

```tsx
function AnimatedListItem({ index, children }) {
  const reduceMotion = useReduceMotion();
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(reduceMotion ? 0 : 20);

  useEffect(() => {
    const delay = index * Stagger.base; // 80ms per item
    opacity.value = withDelay(
      delay,
      withTiming(1, { duration: Duration.fast }),
    );
    translateY.value = withDelay(delay, withSpring(0, Spring.smooth));
  }, [index]);

  const animStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return <Animated.View style={animStyle}>{children}</Animated.View>;
}
```

---

## D. Toggle / Checkbox Snap

```tsx
function AnimatedToggle({ value, onToggle }) {
  const scale = useSharedValue(1);

  const handleToggle = () => {
    // Snap down then back — snappy spring
    scale.value = withSequence(
      withSpring(0.92, Spring.snappy),
      withSpring(Scale.rest, Spring.snappy),
    );
    onToggle();
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <Pressable onPress={handleToggle}>
      <Animated.View style={animStyle}>
        {/* checkbox/toggle UI */}
      </Animated.View>
    </Pressable>
  );
}
```

---

## E. Bottom Sheet Entrance

```tsx
function BottomSheet({ visible, onClose, children }) {
  const translateY = useSharedValue(400);
  const opacity = useSharedValue(0);

  useEffect(() => {
    if (visible) {
      opacity.value = withTiming(1, { duration: Duration.fast });
      translateY.value = withSpring(0, Spring.smooth);
    } else {
      opacity.value = withTiming(0, { duration: Duration.fast });
      translateY.value = withTiming(400, { duration: Duration.base });
    }
  }, [visible]);

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <>
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: "rgba(0,0,0,0.4)" },
          backdropStyle,
        ]}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>
      <Animated.View style={[styles.sheet, sheetStyle]}>
        {children}
      </Animated.View>
    </>
  );
}

const styles = StyleSheet.create({
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.surface,
    borderTopLeftRadius: theme.radius.xxl, // 34pt
    borderTopRightRadius: theme.radius.xxl,
    padding: theme.spacing.lg,
  },
});
```

---

## F. Scroll-Driven Header Collapse

```tsx
function ScrollHeader() {
  const scrollY = useSharedValue(0);
  const COLLAPSE_THRESHOLD = 60;

  const headerStyle = useAnimatedStyle(() => {
    const opacity = interpolate(
      scrollY.value,
      [0, COLLAPSE_THRESHOLD],
      [1, 0],
      Extrapolation.CLAMP,
    );
    const translateY = interpolate(
      scrollY.value,
      [0, COLLAPSE_THRESHOLD],
      [0, -20],
      Extrapolation.CLAMP,
    );
    return { opacity, transform: [{ translateY }] };
  });

  return (
    <>
      <Animated.View style={headerStyle}>
        <Text style={styles.largeTitle}>My Day</Text>
      </Animated.View>
      <Animated.ScrollView
        onScroll={(e) => {
          scrollY.value = e.nativeEvent.contentOffset.y;
        }}
        scrollEventThrottle={16}
      >
        {/* list content */}
      </Animated.ScrollView>
    </>
  );
}
```

---

## G. Celebration Burst (success feedback)

```tsx
function CelebrationIcon() {
  const scale = useSharedValue(0);
  const rotate = useSharedValue(-15);

  const trigger = () => {
    scale.value = withSequence(
      withSpring(Scale.active, Spring.bouncy), // 1.04 overshoot
      withSpring(Scale.rest, Spring.snappy),
    );
    rotate.value = withSequence(
      withTiming(15, { duration: Duration.fast }),
      withSpring(0, Spring.snappy),
    );
  };

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }, { rotate: `${rotate.value}deg` }],
  }));

  return (
    <Pressable onPress={trigger}>
      <Animated.View style={animStyle}>{/* checkmark icon */}</Animated.View>
    </Pressable>
  );
}
```

---

## H. Skeleton Loader Shimmer

```tsx
function SkeletonBar({ width = "100%", height = 16 }) {
  const shimmer = useSharedValue(0);

  useEffect(() => {
    shimmer.value = withRepeat(
      withTiming(1, { duration: Duration.xslow }),
      -1, // infinite
      true, // reverse
    );
  }, []);

  const animStyle = useAnimatedStyle(() => ({
    opacity: interpolate(shimmer.value, [0, 1], [0.3, 0.7]),
  }));

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius: theme.radius.sm,
          backgroundColor: colors.border,
        },
        animStyle,
      ]}
    />
  );
}
```

---

# 17. Tips, Tricks & Shortcuts

## Development Shortcuts

| Task                            | Command                                                     |
| ------------------------------- | ----------------------------------------------------------- |
| TypeScript check                | `npx tsc --noEmit`                                          |
| Run tests                       | `npx vitest run`                                            |
| Watch tests                     | `npx vitest`                                                |
| Android build                   | `npx expo run:android`                                      |
| iOS build (macOS)               | `npx expo run:ios`                                          |
| Metro only (after native build) | `npx expo start --dev-client`                               |
| Clear Metro cache               | `npx expo start --clear`                                    |
| Check bundle size               | `npx expo export --platform ios && npx source-map-explorer` |

## Theme & Styling Shortcuts

```ts
// ✅ Spread shadow directly into StyleSheet
const styles = StyleSheet.create({
  card: { ...theme.shadow.md }   // inlines all shadow props
});

// ✅ Opacity hex suffix — no rgba() needed
const overlay = colors.primary + '33';   // 20% opacity
const tint    = colors.primary + '1A';   // 10% opacity
// Common opacity suffixes: FF=100%, CC=80%, 99=60%, 66=40%, 33=20%, 1A=10%

// ✅ hairlineWidth for crisp 1px borders on all densities
borderWidth: StyleSheet.hairlineWidth

// ✅ absoluteFill shorthand
style={StyleSheet.absoluteFill}   // = { position:'absolute', top:0, left:0, right:0, bottom:0 }
```

## Reanimated Shortcuts

```ts
// ✅ Instant value set (no animation) — use .value directly
scale.value = 1;

// ✅ Cancel running animation and jump to value
cancelAnimation(scale);
scale.value = 1;

// ✅ Run JS callback after animation completes
translateY.value = withSpring(0, Spring.smooth, (finished) => {
  if (finished) runOnJS(onAnimationComplete)();
});

// ✅ Clamp interpolation (never extrapolate beyond range)
interpolate(x, [0, 100], [0, 1], Extrapolation.CLAMP);

// ✅ Combine multiple transforms in one array (order matters!)
transform: [
  { translateY: ty.value },
  { scale: s.value },
  { rotate: `${r.value}deg` },
];
```

## Expo Router Shortcuts

```ts
// ✅ Navigate
import { router } from 'expo-router';
router.push('/(aac)/talk');
router.replace('/(auth)/login');   // replace — no back button
router.back();

// ✅ Typed params
import { useLocalSearchParams } from 'expo-router';
const { id } = useLocalSearchParams<{ id: string }>();

// ✅ Link component (preferred for static destinations)
import { Link } from 'expo-router';
<Link href="/(aac)/boards">Boards</Link>
```

## Zustand Shortcuts

```ts
import { useAppStore } from "@/store/appStore";

// ✅ Select only what you need (prevents unnecessary re-renders)
const user = useAppStore((s) => s.user);
const role = useAppStore((s) => s.role);

// ✅ Destructure actions (stable references — won't cause re-renders)
const { setUser, clearSession } = useAppStore.getState();

// ✅ Subscribe outside React (e.g. in lib/ files)
useAppStore.subscribe((state) => console.log(state.role));
```

## Supabase Shortcuts

```ts
import { supabase } from "@/lib/supabase";

// ✅ Typed query with error handling
const { data, error } = await supabase
  .from("profiles")
  .select("id, role, full_name")
  .eq("id", userId)
  .single();
if (error) throw error;

// ✅ Realtime subscription
const channel = supabase
  .channel("shifts")
  .on(
    "postgres_changes",
    { event: "*", schema: "public", table: "shifts" },
    (payload) => {
      console.log("Change:", payload);
    },
  )
  .subscribe();

// Cleanup
return () => {
  supabase.removeChannel(channel);
};

// ✅ Auth state listener (use in app/_layout.tsx)
supabase.auth.onAuthStateChange((event, session) => {
  if (event === "SIGNED_OUT") router.replace("/(auth)/welcome");
});
```

## Performance Tips

- **FlatList vs ScrollView:** Always use `FlatList` for lists > 20 items. Pass `keyExtractor`, `getItemLayout` (if fixed height), and `removeClippedSubviews`.
- **Avoid anonymous functions in JSX:** `onPress={() => fn(id)}` creates a new function every render. Extract to `useCallback` or define outside the component.
- **`useNativeDriver: true`:** Required for all `transform` and `opacity` animations. Cannot be used with `width`/`height`/`backgroundColor` — use `Reanimated` for those.
- **Image caching:** Use `expo-image` (`<Image>` from `expo-image`) instead of React Native's built-in `Image` — it has built-in disk + memory cache.
- **Memo:** Wrap expensive list items in `React.memo`. Use `useMemo` for derived data, `useCallback` for stable event handlers.
- **Hermes:** Already enabled in this project. Avoid `eval()`, `Function()`, and dynamic `require()` — they are slow on Hermes.

## Common Gotchas

| Gotcha                                | Fix                                                                                        |
| ------------------------------------- | ------------------------------------------------------------------------------------------ |
| `useAnimatedStyle` reads stale value  | Access shared values directly — never read `.value` inside `useEffect`                     |
| Bottom sheet behind keyboard          | Wrap with `KeyboardAvoidingView` + `behavior="padding"` on iOS                             |
| Safe area on notched devices          | Wrap screens with `<SafeAreaView>` from `react-native-safe-area-context`                   |
| Tab bar overlapping content           | Add `paddingBottom: BOTTOM_TAB_HEIGHT` to scrollable screen content                        |
| Font not loading                      | Fonts must be loaded via `useFonts` in `app/_layout.tsx` before rendering                  |
| Supabase RLS blocking query           | Check `auth.uid()` matches the row's `user_id` — run query in Supabase SQL Editor to debug |
| `router.push` not working in callback | Wrap with `runOnJS(router.push)('...')` if called from Reanimated worklet                  |
