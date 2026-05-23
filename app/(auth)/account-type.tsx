/**
 * (auth)/account-type.tsx
 *
 * Step 3 of the onboarding journey. Shown after email verification.
 *
 * Lets the user say who this account is for. The choice is stored on the
 * profile and unlocks personalised onboarding content downstream.
 *
 * iOS pattern: a single grouped inset list of tap to pick rows with a
 * check mark on the active row. No button stack, just selection.
 *
 * Visual language strictly matches the rest of the auth flow.
 * No emojis and no dashes in copy.
 */

import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import AuthBackground from "@/components/AuthBackground";
import GlassButton from "@/components/glass/GlassButton";
import GlassSurface from "@/components/glass/GlassSurface";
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

type IoniconName = keyof typeof Ionicons.glyphMap;

interface AccountTypeOption {
  id: string;
  label: string;
  description: string;
  icon: IoniconName;
  tint: string;
}

const OPTIONS: AccountTypeOption[] = [
  {
    id: "participant",
    label: "Client",
    description: "I use AAC tools for communication and daily planning.",
    icon: "person",
    tint: "#2541E6",
  },
  {
    id: "guardian",
    label: "Guardian",
    description: "I support a client and help manage their care routines.",
    icon: "heart",
    tint: "#FF375F",
  },
  {
    id: "support_worker",
    label: "Support Worker",
    description: "I support clients during shifts and document care.",
    icon: "people",
    tint: "#FF9F0A",
  },
  {
    id: "practitioner",
    label: "Practitioner",
    description: "I review client progress and manage practitioner tools.",
    icon: "medkit",
    tint: "#7C3AED",
  },
  {
    id: "owner",
    label: "Business Owner",
    description: "I manage workers, clients, roster, and compliance.",
    icon: "business",
    tint: "#30D158",
  },
];

export default function AccountTypeScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const isDark = scheme === "dark";
  const session = useAppStore((s) => s.session);

  const [selected, setSelected] = useState<string>("participant");
  const [saving, setSaving] = useState(false);

  // Entrance.
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.88)).current;
  const cardTransY = useRef(new Animated.Value(28)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const dockTransY = useRef(new Animated.Value(24)).current;
  const dockOpacity = useRef(new Animated.Value(0)).current;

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
  }, [
    reduceMotion,
    heroOpacity,
    heroScale,
    cardTransY,
    cardOpacity,
    dockTransY,
    dockOpacity,
  ]);

  const onPick = (id: string) => {
    Haptics.selectionAsync();
    setSelected(id);
  };

  const onContinue = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSaving(true);
    try {
      if (session?.user.id) {
        const canonicalRole = selected;

        const { error } = await supabase
          .from("profiles")
          .update({
            user_type: selected,
            role: canonicalRole,
            user_role: canonicalRole,
          })
          .eq("id", session.user.id);
        if (error) {
          toast.error("Could not save", { description: error.message });
          setSaving(false);
          return;
        }
      }
      router.replace("/(auth)/consent");
    } catch {
      toast.error("Could not save", { description: "Please try again." });
    } finally {
      setSaving(false);
    }
  };

  // Surfaces.
  const cardSurface = isDark ? "rgba(21,34,51,0.86)" : "rgba(255,255,255,0.94)";
  const cardBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(60,60,67,0.18)";
  const separator = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.16)";
  const dockBg = isDark ? "rgba(15,23,35,0.92)" : "rgba(255,255,255,0.92)";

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
          >
            <View
              style={[
                styles.heroIcon,
                { backgroundColor: colors.primary },
                Shadow.lg,
              ]}
            >
              <Ionicons name="people-circle" size={44} color={colors.white} />
            </View>
            <Text
              style={[styles.wordmark, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.display}
              testID="account-type-title"
            >
              Who is this account for?
            </Text>
            <Text
              style={[styles.tagline, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Your choice helps us tailor TapTalk to the right experience.
            </Text>
          </Animated.View>

          {/* Selection list */}
          <Animated.View
            style={[
              {
                opacity: cardOpacity,
                transform: [{ translateY: cardTransY }],
                marginBottom: Spacing.md,
              },
              Shadow.md,
            ]}
          >
            <GlassSurface
              material="thin"
              radius={Radius.lg}
              contentStyle={{ overflow: "hidden" }}
            >
              {OPTIONS.map((opt, idx) => {
                const isLast = idx === OPTIONS.length - 1;
                const isActive = opt.id === selected;
                return (
                  <View key={opt.id}>
                    <IOSPressable
                      onPress={() => onPick(opt.id)}
                      haptic="select"
                      accessibilityRole="radio"
                      accessibilityState={{ checked: isActive }}
                      accessibilityLabel={`${opt.label}. ${opt.description}`}
                      style={styles.row}
                      testID={`account-type-${opt.id}`}
                    >
                      <View
                        style={[
                          styles.iconWrap,
                          {
                            backgroundColor: opt.tint + (isDark ? "33" : "20"),
                          },
                        ]}
                      >
                        <Ionicons name={opt.icon} size={20} color={opt.tint} />
                      </View>
                      <View style={styles.textCol}>
                        <Text
                          style={[styles.rowLabel, { color: colors.text }]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          {opt.label}
                        </Text>
                        <Text
                          style={[
                            styles.rowDesc,
                            { color: colors.textSecondary },
                          ]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          {opt.description}
                        </Text>
                      </View>
                      {isActive ? (
                        <Ionicons
                          name="checkmark-circle"
                          size={22}
                          color={colors.primary}
                        />
                      ) : (
                        <View
                          style={[
                            styles.radioEmpty,
                            { borderColor: colors.textMuted },
                          ]}
                        />
                      )}
                    </IOSPressable>
                    {!isLast ? (
                      <View
                        style={[styles.divider, { backgroundColor: separator }]}
                      />
                    ) : null}
                  </View>
                );
              })}
            </GlassSurface>
          </Animated.View>

          <Animated.Text
            style={[
              styles.hint,
              { color: colors.textMuted, opacity: cardOpacity },
            ]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            You can change this answer any time from your profile.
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
            title={saving ? "Saving…" : "Continue"}
            onPress={onContinue}
            size="lg"
            fullWidth
            loading={saving}
            iconRight={saving ? undefined : "arrow-forward"}
            tintColor="rgba(10,132,255,0.22)"
            haptic="medium"
            accessibilityLabel="Save my choice and continue"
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

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    gap: Spacing.sm,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textCol: { flex: 1 },
  rowLabel: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
    marginBottom: 2,
  },
  rowDesc: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    lineHeight: 18,
  },
  radioEmpty: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 1.5,
  },

  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.md + 40 + Spacing.sm,
  },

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
