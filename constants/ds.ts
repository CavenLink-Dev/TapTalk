/**
 * constants/ds.ts — TapTalk Design System integration barrel
 *
 * Single import point for all design-system tokens and specs.
 * Use this instead of importing from designBridge.ts directly.
 *
 * Usage:
 *   import { DS } from '@/constants/ds';
 *   style={{ color: DS.Fg.primary, borderRadius: DS.Radius.card }}
 *
 * The design source lives in design_taptalk/ (read-only, do not import at runtime).
 * This barrel re-exports everything from designBridge.ts in one place.
 */

export {
  AACColors,
  AnimSpec,
  Brand,
  Canvas,
  DS_Layout,
  DS_Radius,
  DS_Shadow,
  DS_Spacing,
  DS_Tracking,
  DS_TypeScale,
  Fg,
  Glass,
  GlassStyles,
  // Phase 1 — iOS 26 Liquid Glass tokens
  Materials,
  MaterialsDark,
  RAINBOW_LETTERS,
  Rainbow,
  RoleTints,
  Semantic,
  Sep,
  SettingsAccents,
  SystemGray,
  WordmarkSpec,
  type GlassStyle,
  type MaterialKey,
  type SystemGrayKey,
} from "@/constants/designBridge";

// Re-export with short aliases for convenience
import {
  DS_Layout,
  DS_Radius,
  DS_Shadow,
  DS_Spacing,
  DS_Tracking,
  DS_TypeScale,
} from "@/constants/designBridge";

export const DS = {
  Spacing: DS_Spacing,
  Radius: DS_Radius,
  Shadow: DS_Shadow,
  Layout: DS_Layout,
  TypeScale: DS_TypeScale,
  Tracking: DS_Tracking,
} as const;
