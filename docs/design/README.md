# TapTalk Design System

> **TapTalk** is an iOS-first React Native app combining AAC (Augmentative & Alternative Communication) and NDIS care management for the Australian disability sector. Built by **CavenLink**. Audience: NDIS participants (kids 8+ through adults), guardians, support workers, business owners, and allied-health practitioners.

This folder is the canonical design system for the brand: brand voice, color, type, motion, iconography, and a high-fidelity UI kit. It exists both as a Claude Design preview surface (Design System tab cards) and as a drop-in Agent **SKILL.md** other Claude tools can read.

---

## Sources used to build this

| Source | Path / URL | Use |
|---|---|---|
| TapTalk app (React Native / Expo) | local: `TapTalk/` | Source of truth for tokens, components, voice, and screens |
| Repo | https://github.com/CavenLink-Dev/TapTalk | Browse for source of truth |
| Master Asset Brief | inline in original chat brief | Logo / icon / splash / loading / animation specs |
| Font files | `uploads/SF-Pro-Rounded-*.otf` (×9) | Apple SF Pro Rounded family |
| Icon placeholders | `uploads/icon*.png`, `uploads/adaptive-icon.png`, `uploads/splash-icon.png` | Reference grid; **the supplied PNGs are placeholders** — see Caveats |

To go deeper on this product, explore the repo above. Especially:
- `constants/theme.ts` — full token table (12 theme palettes)
- `constants/motion.ts` — spring/duration/stagger tokens
- `components/AuthBackground.tsx` — the brand mesh gradient + blob layer
- `app/(auth)/welcome.tsx` — canonical rainbow wordmark usage
- `app/(aac)/index.tsx` — AAC symbol board (the product's hero surface)

---

## Index — what's in this folder

| Path | Purpose |
|---|---|
| `README.md` | This file — brand overview, content + visual foundations |
| `SKILL.md` | Agent-Skills-compatible entry point (Claude Code can read this) |
| `colors_and_type.css` | All CSS variables + semantic typography classes + `.talk` gradient |
| `brand-mesh.css` | Reusable dark mesh background layer |
| `assets/` | Logos, icons, app icon, splash, notification icon — see ICONOGRAPHY |
| `preview/` | Design System tab cards (Type, Colors, Spacing, Brand, Components) |
| `deliverables/` | Master Asset Brief outputs (logo, app icon, splash, loading, success, error, pull-to-refresh, notification) |

### assets/ inventory

| File | Type | Status | Notes |
|---|---|---|---|
| `wordmark-static.svg` | SVG | **Production** | Canonical rainbow wordmark |
| `tile-mark.svg` | SVG | **Production** | Rounded-square “T” companion mark |
| `tile-mark-128.png` | PNG | **Production** | 128px raster export |
| `tile-mark-512.png` | PNG | **Production** | 512px raster export |
| `app-icon-1024.svg` | SVG | **Production** | Master app icon (light) |
| `app-icon-1024-dark.svg` | SVG | **Production** | Dark variant |
| `app-icon-1024-tinted.svg` | SVG | **Production** | Tinted variant (monochrome for iOS) |
| `app-icon-1024.png` | PNG | **Production** | 1024px raster export |
| `app-icon-180.png` | PNG | **Production** | iPhone icon @3x |
| `app-icon-120.png` | PNG | **Production** | iPhone icon @2x |
| `app-icon-64.png` | PNG | **Production** | Spotlight / web favicon |
| `notification-icon.svg` | SVG | **Production** | White-on-transparent silhouette |
| `notification-icon-96.png` | PNG | **Production** | 96px raster export |
| `_placeholder-icon-light.png` | PNG | **Placeholder** | Grid guide only — not final art |
| `_placeholder-icon-dark.png` | PNG | **Placeholder** | Grid guide only — not final art |
| `_placeholder-icon-tinted.png` | PNG | **Placeholder** | Grid guide only — not final art |
| `_placeholder-adaptive-icon.png` | PNG | **Placeholder** | Grid guide only — not final art |
| `_placeholder-splash.png` | PNG | **Placeholder** | Grid guide only — not final art |

---

## 1 · Brand at a glance

- **Name:** TapTalk
- **Company:** CavenLink
- **Tagline (eyebrow):** *Where All Is Connected*
- **Tone:** calm, friendly, accessible, professional — **never** childish, never corporate
- **Audience:** people 8+ with disability + the people who support them
- **Always-on rules:** dark surfaces by default · rainbow wordmark colors are sacred · SF Pro Rounded only

The single most distinctive brand artifact is the **wordmark**: `Tap` set in solid white, then four colored letters `T`/`a`/`l`/`k` running blue → indigo → purple → pink. It carries the entire identity — there are no other logos, illustrations, or signature gradients.

---

## 2 · CONTENT FUNDAMENTALS — how TapTalk talks

### Voice
TapTalk speaks the way a kind, well-trained support worker speaks: warm, specific, in control, never patronising. The audience includes people who find written language hard; copy is short, plain, and confident.

- **Person:** Second person — "you", "your". The user is the protagonist.
- **Case:** Sentence case for every label, button, headline, and notification. **No Title Case.** No ALL CAPS except in legal disclaimers.
- **Punctuation:** Periods on full sentences; no periods on buttons, labels, or single-line empty states. Em-dashes are common. Use the Oxford comma.
- **Numerals:** Always digits (`8+`, `60pt`, `4.5:1`) — never spelled out.
- **Currency:** AUD (`$`) — this is an Australian product.
- **Emoji:** **No.** Emoji are never used in product UI, only in user-generated content (e.g. a custom AAC tile a parent has added). Never in copy you write.
- **Exclamation marks:** Sparingly — at most one per surface, only on celebrations ("Saved!", "Welcome back!").

### Specific examples (real copy from the app)

| Surface | Copy |
|---|---|
| Welcome eyebrow | *Where All Is Connected* |
| Welcome subtitle | *TapTalk — made especially for NDIS participants, workers & businesses* |
| NDIS pill | *NDIS Compliant* |
| Carousel card | *"Participants — Beautiful profiles with care plans, goals & contacts in one place."* |
| Primary CTA | *Get Started* |
| Secondary CTA | *I already have an account* |
| Legal | *By continuing you agree to our Terms & Privacy Policy. Australian Privacy Act 1988* |
| Empty state (talk board) | *Tap a symbol to start talking.* |
| Success toast | *Saved* |
| Error toast | *Something went wrong. Try again.* |
| Settings row | *Voice* / *Display* / *Boards* / *Privacy* / *Language* |

### What we never say
- "Empower", "unlock", "delight", "magic" — performative SaaS verbs
- "Disabled users", "the disabled", "special needs" — say *NDIS participants* or *people with disability*
- "Kid-friendly", "fun!", "easy peasy" — TapTalk is dignified, not cute
- "Click", "tap here" — write the verb that names the action ("Save", "Send", "Speak")

### Suggested app-store / splash strings
Reassurance strings that rotate beneath the loading mark (each ≤ 28 chars):
1. *Setting things up.*
2. *Almost ready.*
3. *Syncing your boards.*
4. *Just a moment.*

---

## 3 · VISUAL FOUNDATIONS

### Colors

The system is **anchored on dark surfaces**. Light tokens exist for documents but every brand-defining surface (welcome, splash, loading, screenshots) is dark.

| Role | Token | Hex | Notes |
|---|---|---|---|
| Canvas (canonical) | `--bg-base` | `#0A0A0F` | TapTalk's brand black — slightly warmer than true black |
| Canvas (OLED/splash) | `--bg-deepest` | `#000000` | True black for splash screen + screenshots |
| Surface | `--bg-surface` | `#1C1C1E` | iOS systemBackground dark |
| Surface 2 | `--bg-surface-2` | `#2C2C2E` | Grouped tables |
| Surface 3 | `--bg-surface-3` | `#3A3A3C` | Elevated cards |
| Brand blue | `--brand` | `#0A84FF` | iOS systemBlue dark — primary actions, links |
| Rainbow T | `--rainbow-T` | `#0A84FF` | Wordmark letter 4 |
| Rainbow a | `--rainbow-a` | `#5A6EFF` | Wordmark letter 5 |
| Rainbow l | `--rainbow-l` | `#BF5AF2` | Wordmark letter 6 |
| Rainbow k | `--rainbow-k` | `#FF375F` | Wordmark letter 7 |
| Success | `--success` | `#30D158` | iOS systemGreen dark |
| Warning | `--warning` | `#FF9F0A` | iOS systemOrange dark |
| Danger | `--danger` | `#FF453A` | iOS systemRed dark |
| Info | `--info` | `#64D2FF` | iOS systemTeal dark |

The full set lives in `colors_and_type.css` and the codebase's `constants/theme.ts` (which also defines 11 alternate seasonal palettes — Sunset, Ocean, Forest, Candy, Midnight, Aurora, Galaxy, Sakura, and their dark variants). The **default brand** uses the dark palette above; the alternates are user-selectable themes inside Settings → Appearance, and are not used in marketing or asset deliverables.

### Type

**SF Pro Rounded only.** All 9 weights are loaded locally (`fonts/`). The brief's wordmark is *Black* (900) at 56pt with -1.8 tracking. Body type uses iOS Dynamic Type point sizes (`caption2 11 → largeTitle 34`).

- Wordmark / hero: SF Pro Rounded **Black 900**, 56px, line-height 64, letter-spacing **-1.8px**.
- Large titles & screen titles: **Bold 700**.
- Section headers, button labels, list-row titles: **Semibold 600**.
- Body & paragraph copy: **Regular 400**, body 17px.
- Caption / footnote: **Medium 500** at 11–13px.
- All sizes are capped at `maxFontSizeMultiplier` for Dynamic Type (`body 1.6×`, `compact 1.3×`, `display 1.4×`).

### Spacing — 4pt grid

`xs 4 · sm 8 · md 16 · lg 24 · xl 32 · xxl 48`. Default content inset on phones is **20pt** (iOS standard margin). Cards almost always use `md` (16) internal padding.

### Radii

`sm 10 · md 14 · lg 20 · tile 22 · card 24 · xl 26 · xxl 34 · full 9999`. Bottom-sheets get **xxl** on top corners only. AAC tiles use **tile 22**. Pills + the brand pill use **full**. The iOS app-icon corner is a true squircle; in HTML mocks we approximate at ~22.4% radius.

### Backgrounds

The defining background is the **brand mesh** — a dark navy → indigo → near-black radial gradient overlaid with 8–10 large, soft, colored blobs (blue, indigo, purple, orange, green, pink, teal, yellow, mint). The blobs drift slowly and parallax with device tilt; an iOS frosted-glass blur veil sits on top to flatten the colors into "liquid glass". Foreground content sits on a `rgba(0,0,0,0.52)` veil to guarantee 4.5:1 contrast.

There are **no full-bleed photos**, **no hand-drawn illustrations**, **no repeating patterns**, **no grain or noise textures**. The mesh is the only ambient texture.

For non-hero surfaces (cards, modals, sheets) we use **flat dark surfaces** (`#1C1C1E`) with a hairline border. Glass surfaces (`rgba(255,255,255,0.06)` + `rgba(255,255,255,0.10)` hairline) layer over the mesh for floating elements like the auth dock or the floating tab bar.

### Animation

**Spring-first**. Inline `damping`/`stiffness` literals are banned in the codebase; all motion uses tokens in `constants/motion.ts`. The 5 named springs:

| Spring | Feel | Use |
|---|---|---|
| `snappy` (d18, s320) | Almost rigid, ~180ms settle | Toggles, segmented controls |
| `smooth` (d18, s170) | iOS default | Sheets, cards, screen transitions |
| `bouncy` (d13, s180) | Slight overshoot | Entrances, celebratory moments |
| `gentle` (d22, s110) | Very soft, ambient | Background blobs, idle motion |
| `press` (d12, s280) | Short, controlled | Button press feedback |

**Durations:** `instant 100 · fast 180 · base 240 · medium 320 · slow 420 · xslow 560`. **Staggers:** `tight 40 · base 80 · comfy 120 · loose 180`.

**Press feedback** is mandatory on every interactive element: scale to 0.96 (or 0.94 for primary CTAs) on press-down, spring back to 1.0 on release. **There are no spinners** — loading uses three pulsing dots (8pt, 12pt apart, staggered 150ms, scale 0.6 → 1.0) or a determinate bar.

**Reduce Motion** is honored everywhere. When on: skip springs, replace with `Duration.instant`, hold pulse dots at scale 1.0.

### Hover / press states

This is a touch product so hover is rare; when present (web/iPad pointer), opacity reduces to **0.85**. **Press** is the canonical interaction: filled buttons darken to `--brand-press` (#0060CC), tinted buttons hold their color but scale, plain text buttons go to 50% opacity.

### Borders

Single visual treatment everywhere: **hairline** (`StyleSheet.hairlineWidth` ≈ 0.5px, here `rgba(255,255,255,0.08)` on dark / `rgba(0,0,0,0.06)` on light). No 2px borders. No colored borders except in the dotted focus-ring (`--brand` 1.5px dashed at 30% opacity).

### Shadows

Shadows are **dark-neutral** on dark surfaces (`rgba(0,0,0,0.35–0.65)`) — not blue-tinted. The light-mode codebase shadows are blue-tinted (`rgba(0,122,255,…)`) but those are for the in-app light theme only — design-system deliverables are dark.

```
xs   0 1px 2px   rgba(0,0,0,0.35)
sm   0 1px 4px   rgba(0,0,0,0.45)
md   0 3px 12px  rgba(0,0,0,0.55)
lg   0 6px 20px  rgba(0,0,0,0.65)
glow 0 0  40px   rgba(10,132,255,0.35)   ← brand-blue halo on hero
```

### Layout rules

- **Phone safe-area** insets are respected. Hero content sits flush to the safe area, never under the notch.
- **Floating tab bar** is 64pt high with 12pt outer margin and lives at the bottom-center, never edge-to-edge.
- **Sticky elements:** the speech bar (AAC) is sticky-top with a hairline-bottom; the tab bar is sticky-bottom.
- **Touch targets** never drop below **60×60pt** — TapTalk uses 60 instead of Apple's 44 because the AAC audience has wider hand-tremor and lower fine-motor accuracy.
- **Horizontal content padding** on phones: 20pt.

### Transparency / blur

Used heavily but with discipline:

- **Auth + welcome** — full-screen mesh with frosted blur veil.
- **Tab bar** — `rgba(18,18,20,0.97)` background **plus** `BlurView intensity 80` underneath; never opaque.
- **Bottom sheets** — opaque `--bg-surface`; the *backdrop* behind them is `rgba(0,0,0,0.4)` with a tap-to-dismiss.
- **Cards over the mesh** — `--glass` (`rgba(255,255,255,0.06)`) with a `rgba(255,255,255,0.10)` hairline.
- **Never** use blur on a flat solid surface — it has nothing to blur.

Always respect `useReduceTransparency()`; when on, swap glass for solid `--bg-surface`.

### Imagery vibe

There is no marketing photography in the product. The only "imagery" is:
1. **AAC symbol art** — Mulberry symbol set, included in the repo (`assets/mulberry/`). Flat color, thick line, friendly cartoon. Sourced from the open Mulberry library.
2. **App icon** — the rainbow "T" tile (see `deliverables/`).

Asset vibe: **cool, calm, high-contrast**. No warm filters, no grain, no black-and-white treatments.

### Card recipe

```
background:    var(--bg-surface);             /* #1C1C1E */
border-radius: var(--r-card);                  /* 24px */
border:        0.5px solid var(--hairline);
padding:       var(--sp-md);                   /* 16px */
box-shadow:    var(--shadow-md);
```

Glass card recipe (when over the mesh):

```
background:    var(--glass);                   /* rgba(255,255,255,0.06) */
border-radius: var(--r-tile);                  /* 22px */
border:        0.5px solid var(--glass-border);
padding:       var(--sp-lg);                   /* 24px */
backdrop-filter: blur(20px) saturate(180%);
```

---

## 4 · ICONOGRAPHY

TapTalk uses **two icon systems**:

1. **Apple SF Symbols 7** — the canonical UI icon set (6,900+ glyphs). Used for all chrome (tab-bar icons, settings rows, nav-bar buttons, inline actions). In the React Native source they come from `@expo/vector-icons` (`Ionicons`, which are visually equivalent to SF Symbols for this design system). In **HTML** previews we use the **Lucide** icon set via CDN as the closest open-source match (same stroke weight, same line style, same rounded terminals) — this is a substitution; see *Caveats* below.
2. **Mulberry Symbols** — the AAC tile symbol set. ~3,200 illustrations of nouns, verbs, places, feelings, etc. Sourced from the open Mulberry library and shipped in `TapTalk/assets/mulberry/`. We *reference* this catalog but do not bundle it into the design system (it's large — ~50MB). When the kit needs an AAC tile, link out to `https://mulberrysymbols.com/` or use the JSON catalogue.

**Filled vs outlined.** SF Symbols come in two weights. TapTalk uses **filled** for active/selected states (tab bar selected, list row icon containers) and **outlined** everywhere else. Match symbol weight to surrounding text weight.

**Icon containers.** In settings rows and AAC categories, icons sit inside a **30×30 rounded-square color tile** (`borderRadius: 7px`). The tile is colored per-route (see `SettingsAccent` palette: `voice #5E5CE6`, `display #30D158`, `appearance #D27BF0`, `boards #1B8EF8`, `caregiver #FF9F0A`, `privacy #FF375F`, `language #0A84FF`). The glyph inside is **always white**.

**Emoji + unicode-as-icons.** Never used in UI chrome. Allowed only inside *user-generated content* — for example, a parent may emoji-label a custom AAC tile they've added.

**PNG icons.** Only used for: the app icon, the splash screen, the notification icon. Everything else is vector.

In `assets/` you'll find:
- `wordmark-static.svg` — the canonical rainbow wordmark, ready to drop into any design.
- `tile-mark.svg` — the rounded-square "T" tile companion mark (used as the app-icon foreground).
- `app-icon-1024.svg` — the full 1024×1024 app-icon master.
- `notification-icon.svg` — white-on-transparent silhouette.

The supplied PNG uploads (`assets/upload-*.png`) are **grid/circle placeholders** from the codebase's `assets/icon/` folder — they are guides for where art should sit, not the final art. The final brand assets are the SVGs in `assets/`.

---

## 5 · UI kits

| Path | What it covers |
|---|---|
| `ui_kits/taptalk-app/index.html` | iPhone-frame click-through prototype: Welcome → Login → AAC Talk board → Settings |
| `ui_kits/taptalk-app/README.md` | Component inventory + recreation notes |

---

## 6 · Caveats

- **No final logo PNG was supplied** — the uploaded `icon.png` / `icon-dark.png` / `splash-icon.png` / `adaptive-icon.png` are placeholder grid+circle guides (the same ones that live in `TapTalk/assets/icon/` in the codebase). All brand-mark deliverables in `deliverables/` are **generated fresh from the Master Asset Brief**: the wordmark and tile mark are constructed in SVG/HTML from SF Pro Rounded + the rainbow letter colors. If you have a final brand-approved logo PNG, drop it into `assets/` and we'll wire it through.
- **HTML icons substitute Lucide for SF Symbols.** The React Native app uses Apple SF Symbols (via `Ionicons`). In HTML previews we use Lucide from CDN — same stroke weight and rounded terminals, but not pixel-identical. Production iOS builds keep SF Symbols.
- **No Lottie runtime in static HTML.** The brief asks for `.json` Lottie files. Static HTML previews show the animations as CSS-keyframe reproductions; a separate task is needed to generate true `.json` files (which can be done via [Bodymovin](https://lottiefiles.com/) or by hand-writing the JSON). The HTML versions are pixel-accurate and timing-accurate, so they can be used directly for QA.
- **AAC symbol set not bundled** — Mulberry library is ~50MB. UI kit tiles use a thin set of representative placeholders + the JSON catalog from `TapTalk/assets/mulberry/aac-symbol-aliases.json`.

---

## 7 · How to iterate

This system is built to be remixed. Common asks and where to start:

| You want to… | Edit |
|---|---|
| Change brand blue | `colors_and_type.css` → `--brand` and `--rainbow-T` |
| Add a new screen mockup | `ui_kits/taptalk-app/` — new `<Section>` in `index.html` |
| Add a new color theme | `colors_and_type.css` — wrap a new `:root[data-theme="x"]` block |
| Generate Lottie JSON | open the matching HTML in `deliverables/` and re-author in Bodymovin |
| Change voice / tone copy | Update CONTENT FUNDAMENTALS in this file + relevant strings in `ui_kits/` |
