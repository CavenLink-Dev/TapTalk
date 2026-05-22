/**
 * components/glass/GlassSurface.tsx
 *
 * iOS 26 Liquid Glass surface wrapper for TapTalk.
 *
 * Rendering hierarchy:
 *   iOS 26+            → expo-glass-effect  GlassView  (true UIGlassEffect)
 *   iOS 15-25          → expo-blur          BlurView   (UIVisualEffectView)
 *   Reduce Transparency → solid View with colors.surface background
 *   Web / Android      → solid View with semi-transparent background
 *
 * HIG rules enforced:
 *   • Navigation layer ONLY — never use on content (AAC tiles, list rows, text)
 *   • `clear` style only allowed over media-rich content (photos, maps)
 *   • `interactive` is for GlassButton only — not accepted here
 *   • Reduce Transparency always collapses to solid surface
 *
 * Usage:
 *   // Auth card over mesh background
 *   <GlassSurface material="thin" radius={24} style={styles.card}>
 *     <Text>Content</Text>
 *   </GlassSurface>
 *
 *   // Floating search bar
 *   <GlassSurface material="ultraThin" radius={12}>
 *     <IOSSearchBar ... />
 *   </GlassSurface>
 */

import React from 'react';
import {
  Platform,
  StyleSheet,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { BlurView } from 'expo-blur';
import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { useTheme } from '@/lib/theme';
import { Materials, MaterialsDark, type MaterialKey } from '@/constants/theme';

// ─── Try to import expo-glass-effect (iOS 26+) ───────────────────────────────
// Gracefully absent if the package isn't installed yet.
let GlassView: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  GlassView = require('expo-glass-effect').GlassView;
} catch {
  // expo-glass-effect not installed — fall through to BlurView
}

// ─── Platform version check ───────────────────────────────────────────────────
function isIOS26Plus(): boolean {
  if (Platform.OS !== 'ios') return false;
  const version = parseInt(String(Platform.Version), 10);
  return version >= 26;
}

// ─── Types ────────────────────────────────────────────────────────────────────

/**
 * `glassStyle` mirrors expo-glass-effect's style prop.
 * Only `regular` and `clear` are accepted here.
 * `interactive` is reserved for GlassButton.
 */
type GlassSurfaceStyle = 'regular' | 'clear';

interface GlassSurfaceProps {
  children: React.ReactNode;
  /**
   * Which material layer to render.
   * Maps to the correct intensity + tint for the BlurView fallback.
   * On iOS 26+, `material` is passed as the `glassStyle` prop's backing.
   * Defaults to 'regular'.
   */
  material?: MaterialKey;
  /**
   * Glass style variant.
   * - `regular` — default for all navigation-layer controls
   * - `clear`   — only over media-rich backgrounds (photos, maps)
   * Defaults to 'regular'.
   */
  glassStyle?: GlassSurfaceStyle;
  /** Border radius applied to both the outer view and the BlurView clip. */
  radius?: number;
  /** Optional tint color overlay (rgba). Use sparingly — semantic only. */
  tintColor?: string;
  /** Additional hairline border. Pass false to suppress. Default: true. */
  border?: boolean;
  style?: StyleProp<ViewStyle>;
  /** Applied to the inner content wrapper. */
  contentStyle?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function GlassSurface({
  children,
  material = 'regular',
  glassStyle = 'regular',
  radius = 20,
  tintColor,
  border = true,
  style,
  contentStyle,
  accessibilityLabel,
}: GlassSurfaceProps) {
  const { colors, scheme } = useTheme();
  const reduceTransparency = useReduceTransparency();

  const borderStyle: ViewStyle = border
    ? {
        borderWidth: StyleSheet.hairlineWidth,
        borderColor:
          scheme === 'dark'
            ? 'rgba(255,255,255,0.10)'
            : 'rgba(0,0,0,0.06)',
      }
    : {};

  const containerStyle: ViewStyle = {
    borderRadius: radius,
    overflow: 'hidden',
    ...borderStyle,
  };

  // ── 1. Reduce Transparency fallback ──────────────────────────────────────
  if (reduceTransparency) {
    return (
      <View
        style={[containerStyle, { backgroundColor: colors.surface }, style]}
        accessibilityLabel={accessibilityLabel}
      >
        {tintColor && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]}
            pointerEvents="none"
          />
        )}
        <View style={contentStyle}>{children}</View>
      </View>
    );
  }

  // ── 2. Web / Android fallback ─────────────────────────────────────────────
  if (Platform.OS !== 'ios') {
    const webBg =
      scheme === 'dark'
        ? 'rgba(28,28,30,0.88)'
        : 'rgba(255,255,255,0.82)';
    return (
      <View
        style={[containerStyle, { backgroundColor: webBg }, style]}
        accessibilityLabel={accessibilityLabel}
      >
        {tintColor && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]}
            pointerEvents="none"
          />
        )}
        <View style={contentStyle}>{children}</View>
      </View>
    );
  }

  // ── 3. iOS 26+ — true Liquid Glass via expo-glass-effect ─────────────────
  if (isIOS26Plus() && GlassView) {
    return (
      <View style={[containerStyle, style]} accessibilityLabel={accessibilityLabel}>
        <GlassView
          style={StyleSheet.absoluteFill}
          glassEffectStyle={glassStyle}
        />
        {tintColor && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]}
            pointerEvents="none"
          />
        )}
        <View style={contentStyle}>{children}</View>
      </View>
    );
  }

  // ── 4. iOS 15-25 — BlurView fallback ─────────────────────────────────────
  const mat =
    scheme === 'dark' ? MaterialsDark[material] : Materials[material];

  return (
    <View style={[containerStyle, style]} accessibilityLabel={accessibilityLabel}>
      <BlurView
        intensity={mat.intensity}
        tint={mat.tint as any}
        style={StyleSheet.absoluteFill}
      />
      {tintColor && (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]}
          pointerEvents="none"
        />
      )}
      <View style={contentStyle}>{children}</View>
    </View>
  );
}
