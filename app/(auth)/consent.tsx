/**
 * (auth)/consent.tsx - TapTalk privacy & consent.
 *
 * Visual language matches the (2026-05) redesigned auth screens.
 * AuthBackground preserved.
 *
 * Layout:
 *   • Hero icon (lock) + heavy wordmark + tagline.
 *   • Two iOS info banners: app intent + guardian acknowledgement.
 *   • Grouped-inset consent card - each row is an expandable item
 *     with iOS-style switch on the right, expand chevron on tap of
 *     the title, required pill where applicable.
 *   • Rights box and policy links.
 *   • Sticky bottom dock: "Save my choices" pill.
 *
 * iOS polish:
 *   • Staggered spring entrance gated by Reduce Motion.
 *   • Live-measured dock height so the rights box never hides.
 *   • All copy preserved verbatim from previous implementation.
 *   • Toast banner replaces blocking Alert on save error.
 *   • Zero `any`, zero emoji, theme tokens only.
 */

import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  LayoutAnimation,
  Linking,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  UIManager,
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
import GlassSurface from "@/components/glass/GlassSurface";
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

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const CONSENT_VERSION = "2.0";

interface ConsentItem {
  id: string;
  icon: IoniconName;
  title: string;
  easy: string;
  detail: string;
  required: boolean;
}

const CONSENT_ITEMS: readonly ConsentItem[] = [
  {
    id: "data_collection",
    icon: "cloud-outline",
    title: "Saving your information",
    easy: "We save your name and settings so TapTalk works for you each time.",
    detail:
      "We store your profile data, symbol boards, and settings on secure servers located in Australia. This is required for the app to work. We handle your information under the Australian Privacy Act 1988.",
    required: true,
  },
  {
    id: "communication_logging",
    icon: "chatbubbles-outline",
    title: "Recording what you say",
    easy: "We can save a list of words you tap each day. This helps your support team.",
    detail:
      "Communication logs record the words and phrases you select. Only shared with support workers you have approved. Turn off any time in Settings › Privacy.",
    required: false,
  },
  {
    id: "analytics",
    icon: "stats-chart-outline",
    title: "Improving the app",
    easy: "We collect some info about how people use TapTalk. We do NOT collect what you say.",
    detail:
      "Anonymous usage statistics help us improve TapTalk. No personal information or communication content is included. Data collected using PostHog (Australian region).",
    required: false,
  },
  {
    id: "worker_sharing",
    icon: "people-outline",
    title: "Sharing with support workers",
    easy: "Your support workers can see your routine and goals if you say yes.",
    detail:
      "Support workers you add can view your NDIS goals, routines, and progress notes to assist you better. You choose who is in your network. Compliant with NDIS Quality & Safeguards Commission Practice Standards.",
    required: false,
  },
  {
    id: "voice_ai",
    icon: "mic-outline",
    title: "AI Voice Synthesis (Premium)",
    easy: "TapTalk uses ElevenLabs AI to speak words for you. This needs internet and sends text to ElevenLabs servers.",
    detail:
      "ElevenLabs processes text to speech on servers in the European Union. Only the text you choose to speak aloud is sent. No personal profile data is included. ElevenLabs Terms of Service apply. You can use the built in device voice instead. Toggle off any time in Settings.",
    required: false,
  },
  {
    id: "health_data",
    icon: "heart-outline",
    title: "Health & Wellbeing Information",
    easy: "TapTalk can save information about your medications, mood, and health. This is private and only for you.",
    detail:
      "Medication records, mood checks, incident notes, and behaviour support logs are classified as sensitive health information under Australian Privacy Principle 3 (APP 3) and the Privacy Act 1988 (Cth). This data is stored securely in Australia and is never shared without your explicit consent. You have the right to access, correct, and delete this information at any time.",
    required: false,
  },
  {
    id: "biometric_auth",
    icon: "finger-print-outline",
    title: "Biometric Authentication (Face ID or Touch ID)",
    easy: "You can use your face or fingerprint to open TapTalk. This is kept safe on your phone only.",
    detail:
      "Biometric data (Face ID or Touch ID) is processed entirely by your device operating system (Apple Secure Enclave, Android TEE). TapTalk never transmits, stores, or has access to your raw biometric data. Biometric authentication is optional. You can use a PIN or password instead. Toggle off any time in Settings › Security.",
    required: false,
  },
] as const;

/* ─── iOS Switch ─── */
function IOSSwitch({
  value,
  onChange,
  disabled,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const thumbX = useRef(new Animated.Value(value ? 22 : 2)).current;
  const trackBg = useRef(new Animated.Value(value ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      thumbX.setValue(value ? 22 : 2);
      trackBg.setValue(value ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(thumbX, {
        toValue: value ? 22 : 2,
        useNativeDriver: false,
        ...Spring.snappy,
      }),
      Animated.timing(trackBg, {
        toValue: value ? 1 : 0,
        duration: Duration.fast,
        useNativeDriver: false,
      }),
    ]).start();
  }, [value, reduceMotion, thumbX, trackBg]);

  const offColor =
    Platform.OS === "ios" ? "#78788029" : "rgba(120,120,128,0.20)";
  const bg = trackBg.interpolate({
    inputRange: [0, 1],
    outputRange: [offColor, colors.primary],
  });

  return (
    <IOSPressable
      onPress={() => {
        if (!disabled) onChange(!value);
      }}
      haptic="select"
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: value, disabled: !!disabled }}
      style={styles.switchHit}
    >
      <Animated.View
        style={[
          styles.switchTrack,
          { backgroundColor: bg, opacity: disabled ? 0.5 : 1 },
        ]}
      >
        <Animated.View
          style={[styles.switchThumb, { transform: [{ translateX: thumbX }] }]}
        />
      </Animated.View>
    </IOSPressable>
  );
}

/* ─── Row ─── */
function ConsentRow({
  item,
  granted,
  expanded,
  onToggle,
  onExpand,
  isLast,
}: {
  item: ConsentItem;
  granted: boolean;
  expanded: boolean;
  onToggle: () => void;
  onExpand: () => void;
  isLast: boolean;
}) {
  const { colors, scheme } = useTheme();
  const isDark = scheme === "dark";
  const detailBg = isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.03)";
  const sepColor = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.16)";
  const chipBg = colors.primary + (isDark ? "33" : "1F");

  return (
    <View>
      <View style={styles.rowRoot}>
        {/* Tap zone = title + chevron */}
        <IOSPressable
          onPress={onExpand}
          haptic="select"
          style={styles.rowTopTap}
          accessibilityRole="button"
          accessibilityLabel={`${item.title}, ${expanded ? "collapse" : "expand"} details`}
          accessibilityState={{ expanded }}
        >
          <View style={[styles.rowIconChip, { backgroundColor: chipBg }]}>
            <Ionicons name={item.icon} size={20} color={colors.primary} />
          </View>
          <View style={styles.rowTextCol}>
            <View style={styles.rowTitleLine}>
              <Text
                style={[styles.rowTitle, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {item.title}
              </Text>
              {item.required ? (
                <View
                  style={[
                    styles.requiredPill,
                    {
                      backgroundColor: colors.primary + (isDark ? "33" : "1F"),
                    },
                  ]}
                >
                  <Text
                    style={[styles.requiredPillText, { color: colors.primary }]}
                    maxFontSizeMultiplier={MaxFontScale.compact}
                  >
                    Required
                  </Text>
                </View>
              ) : null}
            </View>
            <Text
              style={[styles.rowEasy, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {item.easy}
            </Text>
          </View>
          <Ionicons
            name={expanded ? "chevron-up" : "chevron-down"}
            size={18}
            color={colors.textMuted}
          />
        </IOSPressable>

        {/* Switch lives outside the expand tap zone so it doesn't double-fire */}
        <View style={styles.rowSwitchWrap}>
          <IOSSwitch
            value={granted}
            onChange={(next) => {
              if (!item.required) onToggle();
              else void next;
            }}
            disabled={item.required}
          />
        </View>
      </View>

      {expanded ? (
        <View style={[styles.detailBox, { backgroundColor: detailBg }]}>
          <Text
            style={[styles.detailText, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {item.detail}
          </Text>
        </View>
      ) : null}

      {!isLast ? (
        <View style={[styles.rowDivider, { backgroundColor: sepColor }]} />
      ) : null}
    </View>
  );
}

/* ─── Screen ─── */
export default function ConsentScreen() {
  const session = useAppStore((s) => s.session);
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const [consents, setConsents] = useState<Record<string, boolean>>({
    data_collection: true,
    communication_logging: false,
    analytics: false,
    worker_sharing: false,
    voice_ai: false,
    health_data: false,
    biometric_auth: false,
  });
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [dockHeight, setDockHeight] = useState<number>(120);

  // Entrance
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

  const onToggle = (id: string): void => {
    setConsents((c) => ({ ...c, [id]: !c[id] }));
  };

  const onExpand = (id: string): void => {
    if (!reduceMotion) {
      LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    }
    setExpanded((e) => ({ ...e, [id]: !e[id] }));
  };

  const handleSave = async (): Promise<void> => {
    if (!session?.user.id) return;
    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const records = CONSENT_ITEMS.map((item) => ({
        user_id: session.user.id,
        consent_type: item.id,
        granted: consents[item.id],
        version: CONSENT_VERSION,
        ip_hash: null,
      }));
      const { error: crError } = await supabase
        .from("consent_records")
        .insert(records);
      if (crError) throw crError;
      const { error: profileError } = await supabase
        .from("profiles")
        .update({
          consent_given: consents.data_collection,
          onboarding_complete: true,
        })
        .eq("id", session.user.id);
      if (profileError) throw profileError;
      setShowSuccess(true);
    } catch (err) {
      const message =
        err instanceof Error
          ? err.message
          : "Could not save. Please try again.";
      setShowError(true);
    } finally {
      setLoading(false);
    }
  };

  // Surfaces
  const isDark = scheme === "dark";
  const cardSurface = isDark ? "rgba(21,34,51,0.86)" : "rgba(255,255,255,0.94)";
  const cardBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(60,60,67,0.18)";
  const separator = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.16)";
  const dockBg = isDark ? "rgba(15,23,35,0.92)" : "rgba(255,255,255,0.92)";
  const infoBg = colors.primary + (isDark ? "1F" : "14");
  const warnBg = isDark ? "rgba(255,159,10,0.16)" : "rgba(255,159,10,0.12)";
  const warnTint = colors.warning ?? "#FF9F0A";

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
            onComplete={() => router.replace("/(auth)/welcome-aboard")}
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
        <ScrollView
          contentContainerStyle={[
            styles.scroll,
            { paddingBottom: dockHeight + insets.bottom + Spacing.lg },
          ]}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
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
              <Ionicons name="lock-closed" size={44} color={colors.white} />
            </View>
            <Text
              style={[styles.wordmark, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.display}
            >
              Your privacy choices
            </Text>
            <Text
              style={[styles.tagline, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Your information belongs to you. Decide what TapTalk can do.
            </Text>
          </Animated.View>

          {/* Body */}
          <Animated.View
            style={{
              opacity: cardOpacity,
              transform: [{ translateY: cardTransY }],
            }}
          >
            {/* Info banner */}
            <View
              style={[
                styles.banner,
                { backgroundColor: infoBg, borderColor: colors.primary },
              ]}
            >
              <Ionicons
                name="information-circle"
                size={20}
                color={colors.primary}
              />
              <Text
                style={[styles.bannerText, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                TapTalk is for people with disability. We will always be clear
                about what we collect and why.
              </Text>
            </View>

            {/* Guardian banner */}
            <View
              style={[
                styles.banner,
                { backgroundColor: warnBg, borderColor: warnTint },
              ]}
            >
              <Ionicons name="shield-checkmark" size={20} color={warnTint} />
              <Text
                style={[styles.bannerText, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                If setting up on behalf of another person, you confirm you have
                legal authority (guardianship, parental responsibility, or
                written authorisation under the NDIS Act 2013) to provide these
                consents on their behalf.
              </Text>
            </View>

            {/* Consent card */}
            <GlassSurface
              material="thin"
              radius={Radius.lg}
              style={[styles.consentCard, Shadow.md]}
            >
              {CONSENT_ITEMS.map((item, idx) => (
                <ConsentRow
                  key={item.id}
                  item={item}
                  granted={consents[item.id]}
                  expanded={!!expanded[item.id]}
                  onToggle={() => onToggle(item.id)}
                  onExpand={() => onExpand(item.id)}
                  isLast={idx === CONSENT_ITEMS.length - 1}
                />
              ))}
            </GlassSurface>

            {/* Rights box */}
            <View
              style={[
                styles.rightsBox,
                { backgroundColor: infoBg, borderColor: colors.primary },
              ]}
            >
              <Text
                style={[styles.rightsTitle, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Your rights
              </Text>
              <Text
                style={[styles.rightsText, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {"• Change these choices any time in Settings › Privacy\n" +
                  "• Sensitive health information protected under APP 3, Privacy Act 1988 (Cth)\n" +
                  "• Notifiable Data Breach scheme applies (Part IIIC, Privacy Act 1988)\n" +
                  "• Right to access, correct, or delete your data\n" +
                  "• Right to withdraw consent at any time without affecting services already provided\n" +
                  "• NDIS Practice Standards and NDIS Quality and Safeguards Commission requirements apply"}
              </Text>
            </View>

            {/* Policy links */}
            <View style={styles.policyRow}>
              <IOSPressable
                onPress={() => {
                  void Linking.openURL("https://TapTalk.app/privacy");
                }}
                haptic="select"
                accessibilityRole="link"
                accessibilityLabel="Open Privacy Policy"
              >
                <Text
                  style={[styles.policyLink, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Privacy Policy
                </Text>
              </IOSPressable>
              <Text style={[styles.policyDot, { color: colors.textMuted }]}>
                ·
              </Text>
              <IOSPressable
                onPress={() => {
                  void Linking.openURL("https://TapTalk.app/terms");
                }}
                haptic="select"
                accessibilityRole="link"
                accessibilityLabel="Open Terms of Service"
              >
                <Text
                  style={[styles.policyLink, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Terms of Service
                </Text>
              </IOSPressable>
            </View>
          </Animated.View>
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
            title={loading ? "Saving…" : "Save my choices"}
            onPress={handleSave}
            size="lg"
            fullWidth
            loading={loading}
            iconRight={loading ? undefined : "arrow-forward"}
            tintColor="rgba(10,132,255,0.22)"
            haptic="medium"
            accessibilityLabel="Save my privacy choices and continue"
          />
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

/* ─── Styles ─── */
const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },

  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xl,
  },

  hero: {
    alignItems: "center",
    marginTop: Spacing.sm,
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

  banner: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  bannerText: {
    flex: 1,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 22,
  },

  consentCard: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    marginBottom: Spacing.md,
  },

  rowRoot: { flexDirection: "row", alignItems: "center" },
  rowTopTap: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
  },
  rowIconChip: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    marginRight: Spacing.sm,
  },
  rowTextCol: { flex: 1, marginRight: Spacing.sm },
  rowTitleLine: {
    flexDirection: "row",
    alignItems: "center",
    flexWrap: "wrap",
    gap: Spacing.xs,
  },
  rowTitle: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },
  rowEasy: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    marginTop: 2,
    lineHeight: 18,
  },

  requiredPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  requiredPillText: { fontSize: FontSize.caption1, fontFamily: Fonts.semibold },

  rowSwitchWrap: {
    paddingRight: Spacing.md,
    paddingLeft: Spacing.xs,
  },
  switchHit: { padding: 6 },
  switchTrack: {
    width: 50,
    height: 30,
    borderRadius: 15,
    justifyContent: "center",
  },
  switchThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "#fff",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },

  detailBox: {
    paddingHorizontal: Spacing.md + 36 + Spacing.sm,
    paddingBottom: Spacing.md,
    paddingTop: Spacing.xs,
  },
  detailText: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 22,
  },

  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.md + 36 + Spacing.sm,
  },

  rightsBox: {
    borderRadius: Radius.md,
    borderLeftWidth: 4,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  rightsTitle: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
    marginBottom: Spacing.xs,
  },
  rightsText: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 22,
  },

  policyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.sm,
  },
  policyLink: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
    paddingVertical: Spacing.xs,
  },
  policyDot: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },

  dock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
