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
  Canvas,
  Fg,
  FgLight,
  Sep,
  Glass,
  Rainbow,
  RAINBOW_LETTERS,
  Brand,
  Semantic,
  AACColors,
  SettingsAccents,
  RoleTints,
  DS_Spacing,
  DS_Radius,
  DS_Shadow,
  DS_Layout,
  DS_TypeScale,
  DS_Tracking,
  WordmarkSpec,
  AnimSpec,
  // Phase 1 — iOS 26 Liquid Glass tokens
  Materials,
  MaterialsDark,
  GlassStyles,
  SystemGray,
  type MaterialKey,
  type GlassStyle,
  type SystemGrayKey,
} from '@/constants/designBridge';

// Re-export with short aliases for convenience
import {
  DS_Spacing,
  DS_Radius,
  DS_Shadow,
  DS_Layout,
  DS_TypeScale,
  DS_Tracking,
} from '@/constants/designBridge';

export const DS = {
  Spacing:   DS_Spacing,
  Radius:    DS_Radius,
  Shadow:    DS_Shadow,
  Layout:    DS_Layout,
  TypeScale: DS_TypeScale,
  Tracking:  DS_Tracking,
} as const;
