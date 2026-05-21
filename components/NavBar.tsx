/**
 * components/NavBar.tsx
 * iOS-native navigation bar - BlurView frosted glass, spring back button,
 * large-title support, and live useTheme() colours.
 */

import React, { useRef } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ViewStyle,
  Platform,
  Animated,
} from "react-native";
import { BlurView } from "expo-blur";
import { router, usePathname } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  Spacing,
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  NAV_BAR_HEIGHT,
  MaxFontScale,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { getPreviousRoute, pruneHistoryTo } from "@/lib/navigationHistory";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface NavBarProps {
  title: string;
  onBack?: () => void;
  backLabel?: string;
  right?: React.ReactNode;
  style?: ViewStyle;
  /** If true the title sits below the bar (large-title style) */
  largeTitle?: boolean;
}

export default function NavBar({
  title,
  onBack,
  backLabel = "Back",
  right,
  style,
  largeTitle = false,
}: NavBarProps) {
  const { colors, scheme } = useTheme();
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const useBlur = Platform.OS === "ios" && !reduceTransparency;
  const backScale = useRef(new Animated.Value(1)).current;
  const insets = useSafeAreaInsets();
  const pathname = usePathname();

  const handleBack = () => {
    Haptics.selectionAsync();
    if (onBack) {
      onBack();
      return;
    }
    const previousRoute = getPreviousRoute(pathname);
    if (previousRoute) {
      pruneHistoryTo(previousRoute);
      router.push(previousRoute);
      return;
    }
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace("/(aac)/more");
  };

  const onBackIn = () => {
    if (reduceMotion) {
      backScale.setValue(0.9);
      return;
    }
    Animated.spring(backScale, {
      toValue: 0.9,
      useNativeDriver: true,
      damping: 12,
      stiffness: 280,
    }).start();
  };
  const onBackOut = () => {
    if (reduceMotion) {
      backScale.setValue(1);
      return;
    }
    Animated.spring(backScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 280,
    }).start();
  };

  return (
    <>
      <View
        style={[
          styles.bar,
          {
            height: NAV_BAR_HEIGHT + insets.top,
            paddingTop: insets.top,
            borderBottomColor: colors.separator,
          },
          !useBlur && { backgroundColor: colors.surface },
          style,
        ]}
      >
        {useBlur && (
          <BlurView
            intensity={72}
            tint={
              scheme === "dark"
                ? "systemChromeMaterialDark"
                : "systemChromeMaterial"
            }
            style={[StyleSheet.absoluteFill]}
          />
        )}
        {/* Hair-line separator */}
        <View
          style={[styles.hairline, { backgroundColor: colors.separator }]}
        />

        {/* Back button */}
        <Animated.View
          style={[styles.backWrap, { transform: [{ scale: backScale }] }]}
        >
          <TouchableOpacity
            onPress={handleBack}
            onPressIn={onBackIn}
            onPressOut={onBackOut}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel={backLabel}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            activeOpacity={1}
          >
            <Ionicons name="chevron-back" size={26} color={colors.primary} />
            <Text
              style={[styles.backText, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {backLabel}
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Inline title (hidden if largeTitle) */}
        {!largeTitle && (
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {title}
          </Text>
        )}

        {/* Right slot */}
        <View style={styles.rightSlot}>{right ?? null}</View>
      </View>

      {/* Large title row */}
      {largeTitle && (
        <View
          style={[styles.largeTitleRow, { backgroundColor: colors.background }]}
        >
          <Text
            style={[styles.largeTitleText, { color: colors.text }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {title}
          </Text>
        </View>
      )}
    </>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.xs,
    position: "relative",
    overflow: "hidden",
    zIndex: 10,
  },
  hairline: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  backWrap: { minWidth: 80 },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: MIN_TOUCH_TARGET,
    paddingLeft: Spacing.xs,
    gap: 1,
  },
  backText: { fontSize: FontSize.lg, fontFamily: Fonts.regular },
  title: {
    fontSize: FontSize.lg,
    fontFamily: Fonts.semibold,
    flex: 1,
    textAlign: "center",
    marginHorizontal: Spacing.sm,
  },
  rightSlot: { minWidth: 80, alignItems: "flex-end", paddingRight: Spacing.xs },
  largeTitleRow: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xs,
    paddingBottom: Spacing.sm,
  },
  largeTitleText: { fontSize: FontSize.display, fontFamily: Fonts.bold },
});
