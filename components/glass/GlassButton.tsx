/**
 * components/glass/GlassButton.tsx
 *
 * iOS 26 Liquid Glass button for TapTalk.
 *
 * Differences from IOSButton:
 *   • Backing surface is GlassSurface (UIGlassEffect on iOS 26+, BlurView below)
 *   • Uses `interactive` glass style → native press-scale, bounce, shimmer,
 *     and touch-point illumination on iOS 26
 *   • Always capsule shape (borderRadius: Radius.full) — Liquid Glass primary CTA
 *   • IOSPressable spring scale still applied for pre-iOS 26 devices
 *   • Haptic always fires regardless of platform
 *
 * When to use GlassButton vs IOSButton:
 *   • GlassButton  → speech bar primary CTA, auth "Get Started", floating actions
 *   • IOSButton    → inline form actions, sheet CTAs, destructive confirms
 *
 * Usage:
 *   <GlassButton
 *     title="Get Started"
 *     onPress={handlePress}
 *     icon="arrow-forward"
 *     tintColor="rgba(10,132,255,0.22)"
 *   />
 */

import {
  FontSize,
  Fonts,
  Materials,
  MaterialsDark,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import React, { useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from "react-native";

// ─── Try to import expo-glass-effect (iOS 26+) ───────────────────────────────
let GlassView: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  GlassView = require("expo-glass-effect").GlassView;
} catch {
  // Not installed — falls through to BlurView
}

function isIOS26Plus(): boolean {
  if (Platform.OS !== "ios") return false;
  return parseInt(String(Platform.Version), 10) >= 26;
}

// ─── Types ────────────────────────────────────────────────────────────────────

type GlassButtonSize = "sm" | "md" | "lg";
type HapticStyle = "light" | "medium" | "heavy" | "success";

interface GlassButtonProps {
  title: string;
  onPress?: () => void;
  size?: GlassButtonSize;
  /** Optional leading icon (Ionicons). */
  icon?: keyof typeof Ionicons.glyphMap;
  /** Optional trailing icon (Ionicons). */
  iconRight?: keyof typeof Ionicons.glyphMap;
  /** rgba tint applied over the glass — use for primary/brand signal only. */
  tintColor?: string;
  /** Label and icon color. Defaults to white. */
  foregroundColor?: string;
  loading?: boolean;
  disabled?: boolean;
  haptic?: HapticStyle;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
}

// ─── Size config ──────────────────────────────────────────────────────────────

const SIZE_CONFIG = {
  sm: {
    height: 44,
    padH: Spacing.md,
    fontSize: FontSize.sm,
    iconSize: 16,
    gap: 6,
  },
  md: {
    height: 50,
    padH: Spacing.lg,
    fontSize: FontSize.md,
    iconSize: 20,
    gap: 8,
  },
  lg: {
    height: 60,
    padH: Spacing.xl,
    fontSize: FontSize.lg,
    iconSize: 22,
    gap: 10,
  },
} as const;

// ─── Component ────────────────────────────────────────────────────────────────

export default function GlassButton({
  title,
  onPress,
  size = "md",
  icon,
  iconRight,
  tintColor,
  foregroundColor = "#FFFFFF",
  loading = false,
  disabled = false,
  haptic = "light",
  fullWidth = false,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
}: GlassButtonProps) {
  const { scheme } = useTheme();
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const scale = useRef(new Animated.Value(1)).current;

  const cfg = SIZE_CONFIG[size];
  const isDisabled = disabled || loading;

  // ── Press animations ──────────────────────────────────────────────────────
  const handlePressIn = () => {
    if (isDisabled) return;
    if (reduceMotion) {
      scale.setValue(0.96);
      return;
    }
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      damping: 12,
      stiffness: 280,
      mass: 0.8,
    }).start();
  };

  const handlePressOut = () => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 280,
      mass: 0.8,
    }).start();
  };

  const handlePress = () => {
    if (isDisabled) return;
    switch (haptic) {
      case "light":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        break;
      case "medium":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        break;
      case "heavy":
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
        break;
      case "success":
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        break;
    }
    onPress?.();
  };

  // ── Shared inner content ──────────────────────────────────────────────────
  const content = (
    <View
      style={[
        styles.inner,
        {
          height: cfg.height,
          paddingHorizontal: cfg.padH,
          gap: cfg.gap,
          alignSelf: fullWidth ? "stretch" : "flex-start",
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={foregroundColor} size="small" />
      ) : (
        <>
          {icon && (
            <Ionicons name={icon} size={cfg.iconSize} color={foregroundColor} />
          )}
          <Text
            numberOfLines={1}
            maxFontSizeMultiplier={1.3}
            style={[
              styles.label,
              { color: foregroundColor, fontSize: cfg.fontSize },
              textStyle,
            ]}
          >
            {title}
          </Text>
          {iconRight && (
            <Ionicons
              name={iconRight}
              size={cfg.iconSize}
              color={foregroundColor}
            />
          )}
        </>
      )}
    </View>
  );

  // ── Build the glass backing ───────────────────────────────────────────────
  const containerStyle: ViewStyle = {
    borderRadius: Radius.full,
    overflow: "hidden",
    alignSelf: fullWidth ? "stretch" : "flex-start",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor:
      scheme === "dark" ? "rgba(255,255,255,0.18)" : "rgba(0,0,0,0.08)",
    opacity: isDisabled ? 0.45 : 1,
  };

  const renderBacking = () => {
    // Reduce Transparency → solid surface
    if (reduceTransparency) {
      return (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: "rgba(120,120,128,0.36)" },
          ]}
        />
      );
    }
    // Web / Android → semi-transparent dark fill
    if (Platform.OS !== "ios") {
      return (
        <View
          style={[
            StyleSheet.absoluteFill,
            {
              backgroundColor:
                scheme === "dark"
                  ? "rgba(44,44,46,0.88)"
                  : "rgba(255,255,255,0.72)",
            },
          ]}
        />
      );
    }
    // iOS 26+ → true Liquid Glass, interactive style
    if (isIOS26Plus() && GlassView) {
      return (
        <GlassView
          style={StyleSheet.absoluteFill}
          glassEffectStyle="interactive"
        />
      );
    }
    // iOS 15-25 → BlurView with thin material
    const mat = scheme === "dark" ? MaterialsDark.thin : Materials.thin;
    return (
      <BlurView
        intensity={mat.intensity}
        tint={mat.tint as any}
        style={StyleSheet.absoluteFill}
      />
    );
  };

  return (
    <Animated.View
      style={[
        { transform: [{ scale }] },
        fullWidth && styles.fullWidth,
        tintColor ? Shadow.glow : undefined,
      ]}
    >
      <Pressable
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        onPress={handlePress}
        disabled={isDisabled}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel ?? title}
        accessibilityHint={accessibilityHint}
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        style={[containerStyle, style]}
      >
        {/* Glass backing layer */}
        {renderBacking()}

        {/* Optional brand tint overlay */}
        {tintColor && (
          <View
            style={[StyleSheet.absoluteFill, { backgroundColor: tintColor }]}
            pointerEvents="none"
          />
        )}

        {/* Content */}
        {content}
      </Pressable>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  inner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: Fonts.semibold,
    textAlign: "center",
    includeFontPadding: false,
  },
  fullWidth: {
    alignSelf: "stretch",
  },
});
