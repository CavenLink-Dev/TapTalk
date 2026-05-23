/**
 * (auth)/reset-password.tsx - TapTalk password reset.
 *
 * Visual language matches the (2026-05) redesigned auth screens
 * (welcome / login / register). AuthBackground preserved.
 *
 * Layout:
 *   • Top "Back to sign in" chip.
 *   • Hero icon (key) + heavy SF Pro wordmark + tagline.
 *   • Grouped-inset card with two AuthField rows (new + confirm).
 *   • Sticky bottom dock with primary "Update Password" pill.
 *
 * iOS polish:
 *   • Spring-driven staggered entrance (hero -> card -> dock).
 *   • Reduce-Motion aware via centralised motion tokens.
 *   • Haptics on press via IOSButton / IOSPressable.
 *   • Live-measured dock height for scroll padding.
 *   • Success/failure feedback via the global Toast banner - no
 *     blocking Alert.alert.
 *   • All colours via useTheme(); spacing/radius/fonts via tokens.
 *   • Zero `any`, zero emoji.
 */

import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import AuthBackground from "@/components/AuthBackground";
import ErrorAnimation from "@/components/ErrorAnimation";
import IOSPressable from "@/components/IOSPressable";
import SuccessAnimation from "@/components/SuccessAnimation";
import GlassButton from "@/components/glass/GlassButton";
import { Duration, Spring } from "@/constants/motion";
import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";

type IoniconName = keyof typeof Ionicons.glyphMap;

/* ─── Field row ─── */
interface AuthFieldProps {
  icon: IoniconName;
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  secureTextEntry?: boolean;
  showToggle?: boolean;
  toggleOn?: boolean;
  onToggle?: () => void;
  autoComplete?: TextInputProps["autoComplete"];
  textContentType?: TextInputProps["textContentType"];
  returnKeyType?: TextInputProps["returnKeyType"];
  onSubmitEditing?: () => void;
  isLast?: boolean;
}

function AuthField(props: AuthFieldProps) {
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);

  const isDark = scheme === "dark";
  const rowBg = focused
    ? isDark
      ? "rgba(10,132,255,0.10)"
      : "rgba(10,132,255,0.06)"
    : "transparent";
  const iconColor = focused ? colors.primary : colors.textSecondary;
  const separator = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.16)";

  return (
    <View>
      <View style={[styles.fieldRow, { backgroundColor: rowBg }]}>
        <View style={styles.fieldIconWrap}>
          <Ionicons name={props.icon} size={20} color={iconColor} />
        </View>
        <View style={styles.fieldInputWrap}>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={props.value}
            onChangeText={props.onChangeText}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder={props.label}
            placeholderTextColor={colors.textMuted}
            secureTextEntry={props.secureTextEntry}
            autoComplete={props.autoComplete}
            textContentType={props.textContentType}
            autoCapitalize="none"
            returnKeyType={props.returnKeyType}
            onSubmitEditing={props.onSubmitEditing}
            accessibilityLabel={props.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          />
        </View>
        {props.showToggle ? (
          <IOSPressable
            onPress={props.onToggle ?? (() => {})}
            style={styles.fieldToggle}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel={
              props.toggleOn ? "Hide password" : "Show password"
            }
          >
            <Ionicons
              name={props.toggleOn ? "eye-off-outline" : "eye-outline"}
              size={20}
              color={colors.textSecondary}
            />
          </IOSPressable>
        ) : null}
      </View>
      {!props.isLast ? (
        <View style={[styles.fieldDivider, { backgroundColor: separator }]} />
      ) : null}
    </View>
  );
}

/* ─── Helpers ─── */
function validate(pw: string, confirm: string): string | null {
  if (pw.length < 8) return "Use at least 8 characters.";
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw))
    return "Use a mix of letters and numbers.";
  if (pw !== confirm) return "Passwords do not match.";
  return null;
}

/* ─── Screen ─── */
export default function ResetPasswordScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [dockHeight, setDockHeight] = useState<number>(140);

  // Entrance anims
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

  const submit = async (): Promise<void> => {
    const v = validate(password, confirm);
    if (v) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setError(v);
      return;
    }
    setError(null);
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);

    const { error: updateError } = await supabase.auth.updateUser({ password });
    setLoading(false);

    if (updateError) {
      setShowError(true);
      return;
    }
    setShowSuccess(true);
  };

  const goBack = (): void => {
    Haptics.selectionAsync();
    router.replace("/(auth)/login");
  };

  // Surfaces
  const isDark = scheme === "dark";
  const cardSurface = isDark ? "rgba(21,34,51,0.86)" : "rgba(255,255,255,0.94)";
  const cardBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(60,60,67,0.18)";
  const separator = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.16)";
  const dockBg = isDark ? "rgba(15,23,35,0.92)" : "rgba(255,255,255,0.92)";

  return (
    <View style={styles.root}>
      <AuthBackground variant={useAppStore.getState().authBackgroundVariant} />
      {showSuccess && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
            zIndex: 999,
          }}
        >
          <SuccessAnimation
            onComplete={async () => {
              await supabase.auth.signOut();
              router.replace("/(auth)/login");
            }}
          />
        </View>
      )}
      {showError && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: "center",
            justifyContent: "center",
            zIndex: 998,
            pointerEvents: "none",
          }}
        >
          <ErrorAnimation onComplete={() => setShowError(false)} />
        </View>
      )}

      <SafeAreaView style={styles.safe} edges={["top", "left", "right"]}>
        <KeyboardAvoidingView
          style={styles.kav}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {/* Top bar */}
          <View style={styles.topBar}>
            <IOSPressable
              onPress={goBack}
              style={styles.backChip}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel="Back to sign in"
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
              <Text
                style={[styles.backLabel, { color: colors.primary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Sign in
              </Text>
            </IOSPressable>
          </View>

          <ScrollView
            contentContainerStyle={[
              styles.scroll,
              { paddingBottom: dockHeight + insets.bottom + Spacing.lg },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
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
                <Ionicons name="key" size={44} color={colors.white} />
              </View>
              <Text
                style={[styles.wordmark, { color: colors.text }]}
                accessibilityRole="header"
                maxFontSizeMultiplier={MaxFontScale.display}
              >
                Create new password
              </Text>
              <Text
                style={[styles.tagline, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Use at least 8 characters with a mix of letters and numbers.
              </Text>
            </Animated.View>

            {/* Form card */}
            <Animated.View
              style={[
                styles.formCard,
                {
                  backgroundColor: cardSurface,
                  borderColor: cardBorder,
                  opacity: cardOpacity,
                  transform: [{ translateY: cardTransY }],
                },
                Shadow.md,
              ]}
            >
              <AuthField
                icon="lock-closed-outline"
                label="New password"
                value={password}
                onChangeText={(v) => {
                  setPassword(v);
                  if (error) setError(null);
                }}
                secureTextEntry={!showPw}
                showToggle
                toggleOn={showPw}
                onToggle={() => setShowPw((v) => !v)}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
              />
              <AuthField
                icon="shield-checkmark-outline"
                label="Confirm new password"
                value={confirm}
                onChangeText={(v) => {
                  setConfirm(v);
                  if (error) setError(null);
                }}
                secureTextEntry={!showPw}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={submit}
                isLast
              />
            </Animated.View>

            {error ? (
              <Text
                style={[styles.error, { color: colors.danger }]}
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                {error}
              </Text>
            ) : null}
          </ScrollView>

          {/* Dock */}
          <Animated.View
            onLayout={(e) => setDockHeight(e.nativeEvent.layout.height)}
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
              title={loading ? "Updating…" : "Update Password"}
              onPress={submit}
              size="lg"
              fullWidth
              loading={loading}
              iconRight={loading ? undefined : "arrow-forward"}
              tintColor="rgba(10,132,255,0.22)"
              haptic="medium"
              accessibilityLabel="Update password"
            />
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  kav: { flex: 1 },

  topBar: { paddingHorizontal: Spacing.sm, paddingTop: Spacing.xs },
  backChip: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    minHeight: MIN_TOUCH_TARGET,
    alignSelf: "flex-start",
  },
  backLabel: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    marginLeft: -2,
  },

  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    flexGrow: 1,
  },

  hero: {
    alignItems: "center",
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
  },
  heroIcon: {
    width: 76,
    height: 76,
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

  formCard: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  fieldRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    minHeight: 54,
  },
  fieldIconWrap: { width: 24, alignItems: "center", marginRight: Spacing.sm },
  fieldInputWrap: { flex: 1 },
  fieldInput: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    paddingVertical: Spacing.md,
  },
  fieldToggle: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
    minHeight: 44,
    minWidth: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.md + 24 + Spacing.sm,
  },

  error: {
    marginTop: Spacing.md,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    paddingHorizontal: Spacing.md,
  },

  dock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
