/**
 * TapTalk onboarding completion screen.
 * Styled to match the exported auth flow while keeping native routing.
 */
import AuthBackground from "@/components/AuthBackground";
import GlassButton from "@/components/glass/GlassButton";
import GlassSurface from "@/components/glass/GlassSurface";
import { Fonts, FontSize, Radius, Shadow, Spacing } from "@/constants/theme";
import { scheduleGuidedTourForFirstAacLogin } from "@/lib/guidedTour";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const ROLE_LABELS: Record<string, string> = {
  participant: "AAC home",
  guardian: "AAC home",
  support_worker: "worker dashboard",
  owner: "business dashboard",
  practitioner: "practitioner dashboard",
};
const SETUP_WIZARD_KEY = "TapTalk_setupWizardComplete_v1";

export default function WelcomeAboardScreen() {
  const { colors, scheme } = useTheme();
  const role = useAppStore((s) => s.role);
  const surface = useAppStore((s) => s.surface);
  const isDark = scheme === "dark";
  const destination =
    ROLE_LABELS[role] ?? (surface ? `${surface} dashboard` : "TapTalk");

  const continueToApp = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const setupDone = await AsyncStorage.getItem(SETUP_WIZARD_KEY);
    const needsWizard = role === "participant" || role === "guardian";
    // #region agent log
    fetch("http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "2d91c2",
      },
      body: JSON.stringify({
        sessionId: "2d91c2",
        runId: "pre-fix",
        hypothesisId: "B",
        location: "app/(auth)/welcome-aboard.tsx:continueToApp",
        message: "welcome aboard routing",
        data: { role, needsWizard, setupDone: setupDone === "1" },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
    if (needsWizard && setupDone !== "1") {
      router.replace("/(auth)/setup-wizard");
      return;
    }
    if (needsWizard) {
      await scheduleGuidedTourForFirstAacLogin(role);
      router.replace("/");
      return;
    }
    if (role === "support_worker") {
      router.replace("/(worker)/");
      return;
    }
    if (role === "practitioner") {
      router.replace("/(practitioner)/");
      return;
    }
    router.replace("/");
  };

  return (
    <View style={styles.root}>
      <AuthBackground variant="mesh" />
      <View style={styles.blackVeil} />

      <SafeAreaView style={styles.safe}>
        <View style={styles.content}>
          <View style={[styles.iconWrap, Shadow.lg]}>
            <Ionicons name="checkmark" size={44} color="#111318" />
          </View>

          <Text style={styles.title} accessibilityRole="header">
            Welcome aboard
          </Text>
          <Text style={styles.subtitle}>
            TapTalk is ready. We will open your {destination} based on the role
            selected during setup.
          </Text>

          <GlassSurface
            material="thin"
            radius={Radius.lg}
            style={styles.card}
            contentStyle={{ gap: Spacing.sm, padding: Spacing.md }}
          >
            <InfoRow icon="shield-checkmark-outline" label="Consent saved" />
            <InfoRow
              icon="person-circle-outline"
              label="Role-based home selected"
            />
            <InfoRow
              icon="lock-closed-outline"
              label="Privacy controls enabled"
            />
          </GlassSurface>
        </View>

        <View style={styles.dock}>
          <GlassButton
            title="Continue to TapTalk"
            onPress={continueToApp}
            size="lg"
            fullWidth
            iconRight="arrow-forward"
            tintColor="rgba(10,132,255,0.22)"
            haptic="medium"
          />
          <Text style={[styles.legal, { color: colors.textMuted }]}>
            You can update profile, consent, and privacy settings later.
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

function InfoRow({
  icon,
  label,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
}) {
  return (
    <View style={styles.infoRow}>
      <Ionicons name={icon} size={20} color="#30D158" />
      <Text style={styles.infoText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  blackVeil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.64)",
  },
  safe: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xxl,
    paddingBottom: Spacing.lg,
  },
  content: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  iconWrap: {
    width: 86,
    height: 86,
    borderRadius: 28,
    backgroundColor: "#FFFFFF",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.sm,
  },
  title: {
    color: "#FFFFFF",
    fontFamily: Fonts.heavy,
    fontSize: 42,
    letterSpacing: -1.2,
    textAlign: "center",
  },
  subtitle: {
    color: "rgba(235,235,245,0.68)",
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 330,
  },
  card: {
    width: "100%",
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  infoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    minHeight: 34,
  },
  infoText: {
    color: "#FFFFFF",
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  dock: {
    gap: Spacing.sm,
  },
  legal: {
    textAlign: "center",
    fontFamily: Fonts.regular,
    fontSize: FontSize.xs,
    lineHeight: 17,
  },
});
