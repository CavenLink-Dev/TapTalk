/**
 * constants/motion.ts — TapTalk motion design tokens.
 *
 * Centralised spring / timing / easing values so every animation in the
 * app breathes the same. Inspired by Apple's Spring presets in
 * iOS 17 / UIKit's `UISpringTimingParameters` and SwiftUI's `.snappy`,
 * `.bouncy`, `.smooth` semantic springs.
 *
 * Use these instead of inline `damping` / `stiffness` literals so the
 * whole app shares one motion vocabulary and a single Reduce-Motion
 * gate can be applied centrally if needed later.
 *
 * Example:
 *   import { Spring, Duration } from '@/constants/motion';
 *   Animated.spring(value, { toValue: 1, useNativeDriver: true, ...Spring.snappy });
 */

/* ──────────────────────────────────────────────────────────────────────────
   Springs — feel-name -> Animated.spring config
   ────────────────────────────────────────────────────────────────────────── */

export const Spring = {
  /** Almost-rigid, settles in ~180ms. Toggles, checkboxes, segmented. */
  snappy: {
    damping:   18,
    stiffness: 320,
    mass:      1,
  },
  /** iOS-default feel for sheets, cards, transitions. */
  smooth: {
    damping:   18,
    stiffness: 170,
    mass:      1,
  },
  /** Slight overshoot, for entrance & celebratory beats. */
  bouncy: {
    damping:   13,
    stiffness: 180,
    mass:      1,
  },
  /** Very soft, for ambient idle motion (e.g. background bubbles). */
  gentle: {
    damping:   22,
    stiffness: 110,
    mass:      1,
  },
  /** Tap feedback: press-down + release. Short, controlled. */
  press: {
    damping:   12,
    stiffness: 280,
    mass:      1,
  },
} as const;

/* ──────────────────────────────────────────────────────────────────────────
   Durations — for Animated.timing / withTiming
   ────────────────────────────────────────────────────────────────────────── */

export const Duration = {
  instant: 100,
  fast:    180,
  base:    240,
  medium:  320,
  slow:    420,
  xslow:   560,
} as const;

/* ──────────────────────────────────────────────────────────────────────────
   Staggers — gap between sequenced child animations
   ────────────────────────────────────────────────────────────────────────── */

export const Stagger = {
  tight:   40,
  base:    80,
  comfy:   120,
  loose:   180,
} as const;

/* ──────────────────────────────────────────────────────────────────────────
   Scale stops — common press/feedback transform values
   ────────────────────────────────────────────────────────────────────────── */

export const Scale = {
  /** Pressed-down state for buttons. */
  pressed:  0.96,
  /** Tighter press for primary CTAs to feel more responsive. */
  pressedTight: 0.94,
  /** Entrance start for hero icons / dialogs. */
  enter:    0.88,
  /** Highlighted/active tile state. */
  active:   1.04,
  /** Resting state. */
  rest:     1.0,
} as const;

/* ──────────────────────────────────────────────────────────────────────────
   Translate stops — common entrance offsets in pt
   ────────────────────────────────────────────────────────────────────────── */

export const Translate = {
  enterY:  28,
  dockY:   24,
  toast:   60,
} as const;

/* ──────────────────────────────────────────────────────────────────────────
   Easing — for non-spring timings
   ────────────────────────────────────────────────────────────────────────── */

export const Easing = {
  /** UIKit default ease-in-out. */
  standard: [0.4, 0.0, 0.2, 1] as const,
  /** UIKit's "ease-out" for entering elements. */
  decel:    [0.0, 0.0, 0.2, 1] as const,
  /** UIKit's "ease-in" for exiting elements. */
  accel:    [0.4, 0.0, 1, 1] as const,
} as const;

/* ──────────────────────────────────────────────────────────────────────────
   Loading visibility policy — avoid jarring flash states
   ────────────────────────────────────────────────────────────────────────── */

export const LoadingMinDuration = {
  /** Root/bootstrap handoff from native splash to app shell. */
  appInit: 400,
  /** Short navigation transitions where a branded loader is shown. */
  transition: 380,
  /** List/data fetch placeholders (skeleton/inline loaders). */
  fetch: 320,
  /** Blocking overlay operations (save/import/export). */
  overlay: 420,
} as const;
