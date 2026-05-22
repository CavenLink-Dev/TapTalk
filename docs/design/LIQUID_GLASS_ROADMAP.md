# TapTalk — Liquid Glass Evolution Roadmap (iOS 26-Aligned, Conflict-Checked)

**Status:** Reviewed against existing codebase and Apple iOS 26 HIG (WWDC 2025).  
**Last audited:** May 2026  

---

## What Changed From the Original Draft — and Why

| Original claim | Reality / Correction |
|---|---|
| Use `expo-blur` `BlurView` for Liquid Glass | `BlurView` is `UIVisualEffectView` (old). True iOS 26 Liquid Glass uses `UIGlassEffect`. Use **`expo-glass-effect`** `GlassView` for authentic rendering; `BlurView` is the fallback for iOS <26. |
| Create `LiquidGlassView` custom component | `expo-glass-effect` already exports `GlassView`. Creating a same-named component is a collision. Rename to `GlassSurface`. |
| Create `FloatingPillTabBar` from scratch | A custom tab bar already exists and is heavily tuned. Expo Router's `unstable_native_tabs` delivers the true iOS 26 floating pill tab bar natively — no custom implementation needed. |
| Create `IOSCapsuleButton` | `IOSButton.tsx` already exists with all variants and sizes. Extend it with a `capsule` size, not a new file. |
| Create `IOSSearchBar` floating pill | `IOSSearchBar.tsx` already exists. Wrap it in `GlassSurface` at call sites. |
| `useReduceTransparency()` — to be added | Already exists at `hooks/useReduceTransparency.ts`. |
| `useReduceMotion()` — to be added | Already exists at `hooks/useReduceMotion.ts`. |
| `AuthBackground` blob speed "8–12s cycles" | Already implemented. DARK_BLOBS run 5.5–9.2s cycles. Tweak only: slow the fastest two blobs from 5.5–5.8s to 8s minimum. |
| `GuidedTour` update to use `LiquidGlassView` | Safe to do — isolated component. |

---

## iOS 26 HIG Principles Confirmed Applicable to TapTalk

From Apple's "Design with the Liquid Glass design system" (WWDC 2025) and the HIG:

1. **Glass is navigation-layer only.** Never apply to content itself (AAC tiles, lists, text). Controls float above content.
2. **Regular variant** for toolbars, tab bars, nav bars. **Clear variant** only for small controls over photos/media.
3. **Interactive modifier** adds press-scale, bounce, shimmer, and touch-point illumination. Required on all primary buttons.
4. **Tinting is semantic, not decorative.** Use only to signal primary action or state change. Never tint for aesthetics alone.
5. **Reduce Transparency** must swap all glass to solid `surface` token. Already hooked in `useReduceTransparency`.
6. **Reduce Motion** must collapse springs to 200ms linear. Already hooked in `useReduceMotion`.
7. **AAC non-negotiable:** Glass overlays must never land on symbol tap targets. Z-index discipline is critical.
8. **Minimum touch target:** Apple HIG says 44pt. TapTalk uses 60pt minimum for AAC users — keep this.

---

## Refined Implementation Plan

### Phase 1 — Token Infrastructure ✅ Safe to implement now

**File: `constants/theme.ts`**

Add two new exports — do not touch any existing token:

```typescript
// iOS 26 material intensities mapped to expo-blur tint strings
export const Materials = {
  // expo-blur BlurView fallback intensities (iOS <26)
  ultraThin: { intensity: 30, tint: 'systemUltraThinMaterial' },
  thin:      { intensity: 50, tint: 'systemThinMaterial' },
  regular:   { intensity: 80, tint: 'systemMaterial' },
  chrome:    { intensity: 100, tint: 'systemChromeMaterial' },
} as const;

// True iOS 26 glass styles (expo-glass-effect GlassView prop values)
export const GlassStyles = {
  regular:     'regular',     // default for controls
  clear:       'clear',       // over media-rich content only
  interactive: 'interactive', // adds press-scale + shimmer
} as const;

// Apple systemGray palette (dark mode values)
export const SystemGray = {
  gray1: '#8E8E93',
  gray2: '#636366',
  gray3: '#48484A',
  gray4: '#3A3A3C',
  gray5: '#2C2C2E',
  gray6: '#1C1C1E',
} as const;
```

---

### Phase 2 — Glass Primitives ✅ Safe to implement now

**New file: `components/glass/GlassSurface.tsx`**

Single wrapper. On iOS 26+ it uses `expo-glass-effect` `GlassView`. On older iOS it falls back to `expo-blur` `BlurView`. On Reduce Transparency it uses a solid surface.

Rules enforced:
- Props only accept `regular` or `clear` style (no `interactive` — that's for buttons only)
- `reduceTransparency` fallback is mandatory
- Never used on content — only on navigation/control layer elements

```typescript
import { GlassView } from 'expo-glass-effect';       // iOS 26+
import { BlurView } from 'expo-blur';                 // iOS <26 fallback
import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { useTheme } from '@/lib/theme';
import { Materials } from '@/constants/theme';
```

**New file: `components/glass/GlassButton.tsx`**

Extends `IOSButton` logic with `GlassView` backing. Uses `interactive` glass style. **Does not replace `IOSButton.tsx`** — it is an additive variant used in the AAC speech bar and auth CTAs only.

**Do NOT create:**
- `LiquidGlassView` — name collision with third-party libraries
- `FloatingPillTabBar` — handled by Expo Router native tabs
- `IOSCapsuleButton` — extend `IOSButton.tsx` with `size="capsule"` instead

---

### Phase 3 — `IOSButton.tsx` Extension ✅ Safe, additive only

Add a `capsule` size to the existing `Size` type:

```typescript
type Size = 'sm' | 'md' | 'lg' | 'capsule';
```

`capsule` = 50pt height, `borderRadius: Radius.full`, full-width. No other changes to the file.

---

### Phase 4 — `AuthBackground.tsx` Refinement ✅ Minor tweak only

The existing blob animation system is already correct. One targeted change:

- Blobs `id: 2` (`duration: 5800`) and `id: 8` (`duration: 5500`) in `DARK_BLOBS` — change both to `8000` to match the iOS 26 HIG guidance of "slow ambient motion (8–12s cycles)".
- Blur intensity: change dark `intensity={38}` to `intensity={50}` to match `Materials.thin` — the auth surface floats over the mesh, which is a "card over background" use case, not ultra-thin.
- No other changes. Do not touch parallax, blob positions, or light scheme.

---

### Phase 5 — `app/(aac)/_layout.tsx` Tab Bar ⚠️ Do not rebuild — evaluate native tabs

The existing custom tab bar is a finely tuned component. Two options, in order of preference:

**Option A (Recommended):** Wrap the existing `BlurView` tab bar background with `GlassSurface` when iOS 26 is detected via `Platform.Version`. Add `useReduceTransparency` guard (already imported). No structural changes.

**Option B (Future milestone):** Migrate to `expo-router` `unstable_native_tabs` which renders the true iOS 26 floating pill tab bar via `UITabBarController`. This requires testing against all 5 TapTalk tab configurations and the injected Care tab for practitioners. **Do not do this until Expo marks it stable.**

**Do not** build a custom `FloatingPillTabBar` from scratch — it duplicates a highly tuned component and will regress accessibility.

---

### Phase 6 — `routine.tsx` (My Day) ✅ Isolated screen, safe

Apply `GlassSurface` to the sticky header collapse and checklist row cards. Specific changes:

- Sticky header background: `GlassSurface` with `regular` style replaces the current solid `surface` color
- Large title → compact title collapse: already planned, use `Animated.Value` on `ScrollView` `onScroll` — does not conflict with existing logic
- Left accent strips: increase from current width to `6pt` ✅ as specified
- Status badges: pill-shaped `Done`/`In Progress` badges — additive, no conflicts
- Touch targets: confirm all rows maintain `60pt` minimum (TapTalk standard, above HIG's 44pt)

---

### Phase 7 — Auth & Onboarding Polish ✅ Isolated screens

- `app/(auth)/login.tsx` glass card: increase field spacing to `Spacing.lg` (24pt) between form fields. Currently `gap: 14` — change to `gap: 20`. Small and safe.
- `GuidedTour.tsx`: replace `BlurView` wrappers with `GlassSurface`. Isolated component.
- `AuthBackground.tsx`: apply Phase 4 tweak only.

---

## What is Explicitly Dropped From the Original Draft

| Item | Reason dropped |
|---|---|
| `FloatingPillTabBar` custom component | Duplicates existing custom tab bar; native tabs are the correct path |
| `IOSCapsuleButton` new component | `IOSButton.tsx` already covers this — add `capsule` size instead |
| New `IOSSearchBar` component | Already exists — wrap at call sites with `GlassSurface` |
| `LiquidGlassView` naming | Collides with `@sbaiahmed1/react-native-blur` and `expo-glass-effect` |
| Specular highlight via `Animated.Value` on scroll | Not implementable in React Native without reanimated worklets — revisit when `react-native-reanimated` v4 worklet support matures |
| "Frosted Ice / Smoked Obsidian" color names | Replaced by the actual design bridge tokens already in `constants/designBridge.ts` |
| Phase 1 "Centralize Theme via useAppStore" | Theme is already centralized via `useTheme()` in `lib/theme.ts` — no change needed |

---

## Dependency to Add Before Implementing Phase 2

```bash
npx expo install expo-glass-effect
```

`expo-glass-effect` is the official Expo SDK package for `UIGlassEffect` (iOS 26+). It provides `GlassView` with automatic fallback to a plain `View` on unsupported platforms. Current Expo SDK: 54 — check compatibility before installing.

---

## Definition of Done (Revised)

- [ ] `Materials`, `GlassStyles`, `SystemGray` tokens added to `constants/theme.ts`
- [ ] `components/glass/GlassSurface.tsx` implemented with iOS 26 / fallback / reduceTransparency branches
- [ ] `components/glass/GlassButton.tsx` implemented for speech bar and auth CTAs
- [ ] `IOSButton.tsx` extended with `capsule` size — no structural changes
- [ ] `AuthBackground.tsx` blob durations and blur intensity updated (two numeric changes)
- [ ] `routine.tsx` sticky header, status badges, and left accent strips updated
- [ ] `GuidedTour.tsx` updated to use `GlassSurface`
- [ ] Auth field spacing updated to `gap: 20`
- [ ] `expo-glass-effect` installed and verified against Expo SDK 54
- [ ] All glass elements verified: Reduce Transparency shows solid surface, Reduce Motion shows no spring
- [ ] VoiceOver tested: glass overlays have no accidental focus trap on AAC tiles
- [ ] WCAG AA contrast verified on all glass surfaces (4.5:1 text on glass)
