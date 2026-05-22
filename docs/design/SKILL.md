---
name: taptalk-design
description: Use this skill to generate well-branded interfaces and assets for TapTalk, either for production or throwaway prototypes/mocks/etc. Contains essential design guidelines, colors, type, fonts, assets, and UI kit components for prototyping. TapTalk is an iOS-first React Native app combining AAC (Augmentative & Alternative Communication) with NDIS care management for the Australian disability sector.
user-invocable: true
---

# TapTalk design — agent skill

Read `README.md` first; it is the canonical brand reference. Then skim:

- `colors_and_type.css` — all CSS variables, type classes, brand tokens
- `brand-mesh.css` — the brand mesh background layer
- `assets/` — wordmark, tile mark, app icons, notification icon (PNG + SVG)
- `fonts/` — SF Pro Rounded, 9 weights
- `preview/` — Design System tab cards (Type, Colors, Spacing, Brand, Components)
- `ui_kits/taptalk-app/` — React UI kit with click-through prototype
- `deliverables/` — the Master Asset Brief outputs (logo, app icon, splash, loading, success, error, pull-to-refresh, notification, App Store screenshots)

## Three sacred rules

1. **Never recolor the rainbow letters.** `Tap` is white; `T·a·l·k` are blue / indigo / purple / pink. No drop shadows, no strokes, no gradients across the white "Tap".
2. **Dark surfaces only** for brand-facing artwork. `#0A0A0F` (canonical) or `#000000` (splash). Light tokens exist for documents but are never used for marketing or asset deliverables.
3. **SF Pro Rounded only** — every weight, every size. Never substitute Inter, Roboto, system, or "rounded" knockoffs.

## How to design for TapTalk

If creating visual artifacts (slides, mocks, throwaway prototypes, etc), copy assets out and create static HTML files for the user to view. If working on production code, you can copy assets and read the rules here to become an expert in designing with this brand.

### Standard starting point

```html
<link rel="stylesheet" href="colors_and_type.css"/>
<link rel="stylesheet" href="brand-mesh.css"/>
```

This gives you the wordmark/tile-mark CSS class, all design tokens (colors, spacing, radii, motion), and the reusable mesh background.

### Wordmark — drop-in

```html
<span class="tt-wordmark">
  <span>Tap</span><span class="talk">Talk</span>
</span>
```

The `.talk` class applies a single horizontal gradient across all four letters
(`#0A84FF → #5A6EFF → #BF5AF2 → #FF375F`). This is defined in `colors_and_type.css`.
Scale by overriding `font-size` and `letter-spacing` proportionally (base is 56px / -1.8px / line-height 64).

### Tile mark — drop-in

`<img src="assets/tile-mark.svg" style="width:64px;height:64px"/>`

Use the tile mark wherever the wordmark would render below 24pt height.

### Mesh background — drop-in

```html
<div class="tt-mesh"></div>
<div class="tt-mesh-veil"></div>
```

Put inside any `position: relative` parent. The veil pushes content to ≥4.5:1 contrast.

## When the user invokes this skill without other guidance

Ask:
1. **What are you building?** App screen mock, marketing graphic, slide deck, social post, animation, full prototype.
2. **Audience?** NDIS participants (kids 8+ through adults), guardians, support workers, business owners, or allied-health practitioners — voice changes slightly per audience but is always calm and second-person.
3. **Surface size?** Phone (mobile-first), tablet, desktop, print, social (1:1 / 4:5 / 9:16).
4. **Imagery available?** Are there photos / icons / data, or do you need placeholders?
5. **Variations?** How many directions to explore.

Then act as an expert TapTalk designer and output HTML artifacts (preferred) or production React Native code.

## Voice & copy

Calm, friendly, accessible, professional — **never** childish, **never** corporate. Second person ("you", "your"). Sentence case everywhere. No emoji in product copy. Verbs name the action ("Save", "Speak", "Send") — never "click here". Periods on full sentences; no periods on buttons or labels. Currency `$AUD`. Australian English (`organisation`, `colour` only when an Australian agency would write it; "Australian Privacy Act 1988").

Approved adjectives: *calm, clear, supportive, ready, plain, dignified, secure, Australian*.
Banned vocabulary: *empower, unlock, delight, magic, kid-friendly, easy peasy, special needs, click*.

## Color discipline

```
--bg-base       #0A0A0F   canvas
--bg-deepest    #000000   splash / OLED
--bg-surface    #1C1C1E   cards
--brand         #0A84FF   primary, links, focus
--rainbow-T     #0A84FF
--rainbow-a     #5A6EFF
--rainbow-l     #BF5AF2
--rainbow-k     #FF375F
--success       #30D158
--warning       #FF9F0A
--danger        #FF453A
--info          #64D2FF
```

If you need a new color, derive it from these (e.g. tint to 12%/22% rgba) — do **not** invent a new hue.

## Type discipline

iOS Dynamic Type sizes only. Use `.largeTitle`, `.title1`, `.title2`, `.title3`, `.headline`, `.body`, `.callout`, `.subheadline`, `.footnote`, `.caption1`, `.caption2` from `colors_and_type.css`. The hero class is `.tt-hero` (or `.tt-wordmark` for the brand mark itself).

## Motion discipline

Five springs (`snappy`, `smooth`, `bouncy`, `gentle`, `press`), six durations (`instant 100`, `fast 180`, `base 240`, `medium 320`, `slow 420`, `xslow 560`). All exposed as CSS easing curves in `colors_and_type.css`. Press feedback (scale 0.96, 180ms) is mandatory on every interactive element. Never use a spinner — use the three pulsing-dot loader (see `preview/components-loader.html`).

## Imagery & icons

- **Icons**: Apple SF Symbols in production iOS code. For HTML/web mocks, use **Lucide** from CDN — same stroke weight and rounded terminals. The codebase ships with `@expo/vector-icons` (`Ionicons`).
- **AAC symbols**: Mulberry symbol set, cataloged in `TapTalk/assets/mulberry/`.
- **Photos**: None in product. The brand has no photography.

## Touch targets

Minimum 60×60pt (not 44pt). TapTalk's audience has wider hand-tremor and lower fine-motor accuracy than the general iOS audience.

## Accessibility — non-negotiable

- VoiceOver label on every interactive element
- Dynamic Type respected (`maxFontSizeMultiplier`: `body 1.6×`, `compact 1.3×`, `display 1.4×`)
- `useReduceMotion()` — replace springs with `Duration.instant`, hold animations static
- `useReduceTransparency()` — replace glass surfaces with solid `--bg-surface`
- WCAG AA contrast minimum (4.5:1 body, 3:1 large text)

## When to flag

- If the user asks for a "kid-friendly" or "fun" design, push back — TapTalk is dignified, not cute. Offer alternatives.
- If asked to put the wordmark on a light/white background, refuse and use a dark surface or the tile-mark companion.
- If asked to recolor the rainbow letters, refuse.

## Reference repo

The product is open at https://github.com/CavenLink-Dev/TapTalk — the source of truth for visual tokens (`constants/theme.ts`), motion (`constants/motion.ts`), and screen anatomy. Explore that repo when in doubt about how a specific surface looks in production.
