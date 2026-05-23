/**
 * (auth)/verify-email.tsx
 *
 * Step 2 of the onboarding journey. Shown immediately after Create Account.
 *
 * Visual language strictly matches welcome / login / register / consent.
 * Hero, frosted card and sticky dock all use the shared auth design system
 * tokens. No emojis and no dashes in any user facing copy.
 */

import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, Easing, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import AuthBackground from "@/components/AuthBackground";
import GlassButton from "@/components/glass/GlassButton";
import IOSPressable from "@/components/IOSPressable";
import { Duration, Spring } from "@/constants/motion";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";

const RESEND_COOLDOWN_SECS = 30;

export default function VerifyEmailScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const isDark = scheme === "dark";

  const params = useLocalSearchParams<{ email?: string }>();
  const email = params.email ?? "";

  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState<number>(RESEND_COOLDOWN_SECS);

  // Entrance animations.
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.88)).current;
  const cardTransY = useRef(new Animated.Value(28)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const dockTransY = useRef(new Animated.Value(24)).current;
  const dockOpacity = useRef(new Animated.Value(0)).current;

  // Mail icon ambient float.
  const float = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      heroOpacity.setValue(1);
      heroScale.setValue(1);
      cardTransY.setValue(0);
      cardOpacity.setValue(1);
      dockTransY.setValue(0);
      dockOpacity.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(heroScale, {
        toValue: 1,
        useNativeDriver: true,
        ...Spring.bouncy,
      }),
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: Duration.medium,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(120),
        Animated.parallel([
          Animated.spring(cardTransY, {
            toValue: 0,
            useNativeDriver: true,
            ...Spring.smooth,
          }),
          Animated.timing(cardOpacity, {
            toValue: 1,
            duration: Duration.slow,
            useNativeDriver: true,
          }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(240),
        Animated.parallel([
          Animated.spring(dockTransY, {
            toValue: 0,
            useNativeDriver: true,
            ...Spring.smooth,
          }),
          Animated.timing(dockOpacity, {
            toValue: 1,
            duration: Duration.slow,
            useNativeDriver: true,
          }),
        ]),
      ]),
    ]).start();

    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(float, {
          toValue: 1,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
        Animated.timing(float, {
          toValue: 0,
          duration: 2600,
          easing: Easing.inOut(Easing.sin),
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [
    reduceMotion,
    heroOpacity,
    heroScale,
    cardTransY,
    cardOpacity,
    dockTransY,
    dockOpacity,
    float,
  ]);

  // Resend cooldown counter.
  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  const handleResend = async (): Promise<void> => {
    if (cooldown > 0 || resending || !email) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email });
      if (error) {
        toast.error("Could not resend", { description: error.message });
      } else {
        toast.success("Email sent", {
          description: `Check the inbox at ${email}.`,
        });
        setCooldown(RESEND_COOLDOWN_SECS);
      }
    } catch {
      toast.error("Could not resend", {
        description: "Please try again in a moment.",
      });
    } finally {
      setResending(false);
    }
  };

  const handleContinue = (): void => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.replace("/(auth)/account-type");
  };

  const handleChangeEmail = (): void => {
    Haptics.selectionAsync();
    router.replace("/(auth)/login?mode=signup");
  };

  // Surfaces.
  const cardSurface = isDark ? "rgba(21,34,51,0.86)" : "rgba(255,255,255,0.94)";
  const cardBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(60,60,67,0.18)";
  const separator = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.16)";
  const dockBg = isDark ? "rgba(15,23,35,0.92)" : "rgba(255,255,255,0.92)";

  const floatTy = float.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -6],
  });

  return (
    <View style={styles.root}>
      <AuthBackground variant={useAppStore.getState().authBackgroundVariant} />

      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <View style={styles.body}>
          {/* Hero */}
          <Animated.View
            style={[
              styles.hero,
              { opacity: heroOpacity, transform: [{ scale: heroScale }] },
            ]}
            testID="verify-email-hero"
          >
            <Animated.View
              style={[
                styles.heroIcon,
                { backgroundColor: colors.primary },
                Shadow.lg,
                { transform: [{ translateY: floatTy }] },
              ]}
            >
              <Ionicons name="mail-unread" size={40} color={colors.white} />
            </Animated.View>
            <Text
              style={[styles.wordmark, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.display}
              testID="verify-email-title"
            >
              Check your inbox
            </Text>
            <Text
              style={[styles.tagline, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
              testID="verify-email-tagline"
            >
              We sent a confirmation link to the address below. Open it on this
              device to verify your account.
            </Text>
          </Animated.View>

          {/* Card */}
          <Animated.View
            style={[
              styles.card,
              {
                backgroundColor: cardSurface,
                borderColor: cardBorder,
                opacity: cardOpacity,
                transform: [{ translateY: cardTransY }],
              },
              Shadow.md,
            ]}
          >
            <View style={styles.emailRow}>
              <View
                style={[
                  styles.emailIconWrap,
                  { backgroundColor: colors.primary + (isDark ? "33" : "1F") },
                ]}
              >
                <Ionicons
                  name="mail-outline"
                  size={20}
                  color={colors.primary}
                />
              </View>
              <View style={styles.emailTextCol}>
                <Text
                  style={[styles.emailLabel, { color: colors.textMuted }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Sent to
                </Text>
                <Text
                  style={[styles.emailValue, { color: colors.text }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={MaxFontScale.body}
                  testID="verify-email-address"
                >
                  {email || "your inbox"}
                </Text>
              </View>
            </View>

            <View style={[styles.divider, { backgroundColor: separator }]} />

            <IOSPressable
              onPress={handleResend}
              disabled={cooldown > 0 || resending || !email}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel={
                cooldown > 0
                  ? `Resend available in ${cooldown} seconds`
                  : "Resend the confirmation email"
              }
              style={styles.actionRow}
              testID="verify-email-resend"
            >
              <View style={styles.actionLeft}>
                <Ionicons
                  name="refresh"
                  size={18}
                  color={cooldown > 0 ? colors.textMuted : colors.primary}
                />
                <Text
                  style={[
                    styles.actionText,
                    { color: cooldown > 0 ? colors.textMuted : colors.primary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {resending
                    ? "Sending…"
                    : cooldown > 0
                      ? `Resend in ${cooldown}s`
                      : "Resend email"}
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={colors.textMuted}
              />
            </IOSPressable>

            <View style={[styles.divider, { backgroundColor: separator }]} />

            <IOSPressable
              onPress={handleChangeEmail}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel="Change email address"
              style={styles.actionRow}
              testID="verify-email-change"
            >
              <View style={styles.actionLeft}>
                <Ionicons name="create-outline" size={18} color={colors.text} />
                <Text
                  style={[styles.actionText, { color: colors.text }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Use a different email
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={colors.textMuted}
              />
            </IOSPressable>
          </Animated.View>

          {/* Hint */}
          <Animated.Text
            style={[
              styles.hint,
              { color: colors.textMuted, opacity: cardOpacity },
            ]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            Cannot find it? Look in your spam or promotions folder. The link is
            valid for 24 hours.
          </Animated.Text>
        </View>

        {/* Dock */}
        <Animated.View
          style={[
            styles.dock,
            {
              paddingBottom: insets.bottom + Spacing.md,
              backgroundColor: dockBg,
              borderTopColor: separator,
              opacity: dockOpacity,
              transform: [{ translateY: dockTransY }],
            },
          ]}
        >
          <GlassButton
            title="I have verified, continue"
            onPress={handleContinue}
            size="lg"
            fullWidth
            iconRight="arrow-forward"
            tintColor="rgba(10,132,255,0.22)"
            haptic="medium"
            accessibilityLabel="I have verified my email, continue to the next step"
          />
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  body: { flex: 1, paddingHorizontal: Spacing.lg, paddingTop: Spacing.lg },

  hero: { alignItems: "center", marginBottom: Spacing.lg },
  heroIcon: {
    width: 80,
    height: 80,
    borderRadius: Radius.xl,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  wordmark: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.heavy,
    letterSpacing: -0.5,
    textAlign: "center",
    marginBottom: Spacing.xs,
  },
  tagline: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: 22,
    paddingHorizontal: Spacing.sm,
  },

  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },

  emailRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  emailIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  emailTextCol: { flex: 1, minWidth: 0 },
  emailLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.5,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  emailValue: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.md + 36 + Spacing.sm,
  },

  actionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    minHeight: MIN_TOUCH_TARGET - 4,
  },
  actionLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  actionText: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  hint: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: 18,
    paddingHorizontal: Spacing.sm,
  },

  dock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
