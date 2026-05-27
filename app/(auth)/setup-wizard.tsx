import AuthBackground from "@/components/AuthBackground";
import GlassButton from "@/components/glass/GlassButton";
import GlassSurface from "@/components/glass/GlassSurface";
import { CURATED_VOICE_PROFILES } from "@/constants/voiceCatalog";
import { Fonts, FontSize, Radius, Spacing } from "@/constants/theme";
import { scheduleGuidedTourForFirstAacLogin } from "@/lib/guidedTour";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import { StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const SETUP_WIZARD_KEY = "TapTalk_setupWizardComplete_v1";

function routeForRole(role: string): string {
  if (role === "support_worker") return "/(worker)/";
  if (role === "practitioner") return "/(practitioner)/";
  return "/";
}

export default function SetupWizardScreen() {
  const { colors } = useTheme();
  const role = useAppStore((s) => s.role);
  const profile = useAppStore((s) => s.profile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const previewSpeak = useAppStore((s) => s.previewSpeak);
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const setCaregiverLocked = useAppStore((s) => s.setCaregiverLocked);

  const isWorkerFlow = role === "support_worker" || role === "practitioner";
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);

  const voices = useMemo(() => CURATED_VOICE_PROFILES.slice(0, 3), []);
  const selectedVoice = profile?.preferred_voice ?? voices[0]?.elevenLabsId;
  const selectedSize = ((profile?.font_size as string) ?? "medium").toString();

  const totalSteps = isWorkerFlow ? 1 : 4;
  const isFinalStep = step >= totalSteps - 1;

  const finish = async () => {
    setBusy(true);
    try {
      if (!isWorkerFlow) {
        await scheduleGuidedTourForFirstAacLogin(role);
      }
      await AsyncStorage.setItem(SETUP_WIZARD_KEY, "1");
      const route = routeForRole(role);
      // #region agent log
      fetch(
        "http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Debug-Session-Id": "2d91c2",
          },
          body: JSON.stringify({
            sessionId: "2d91c2",
            runId: "pre-fix",
            hypothesisId: "B",
            location: "app/(auth)/setup-wizard.tsx:finish",
            message: "setup wizard finished",
            data: { role, route, isWorkerFlow },
            timestamp: Date.now(),
          }),
        },
      ).catch(() => {});
      // #endregion
      router.replace(route);
    } finally {
      setBusy(false);
    }
  };

  const next = async () => {
    if (isFinalStep) {
      await finish();
      return;
    }
    setStep((n) => n + 1);
  };

  return (
    <View style={styles.root}>
      <AuthBackground variant="mesh" />
      <View style={styles.overlay} />
      <SafeAreaView style={styles.safe}>
        <GlassSurface
          material="thin"
          radius={Radius.xl}
          style={styles.card}
          contentStyle={styles.cardContent}
        >
          <Text style={styles.title}>Set up your TapTalk</Text>
          <Text style={[styles.subtitle, { color: colors.textMuted }]}>
            Step {step + 1} of {totalSteps}
          </Text>

          {isWorkerFlow && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Worker setup complete</Text>
              <Text style={[styles.blockBody, { color: colors.textMuted }]}>
                You can add participants and start daily documentation from your
                dashboard.
              </Text>
            </View>
          )}

          {!isWorkerFlow && step === 0 && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Pick a voice</Text>
              <Text style={[styles.blockBody, { color: colors.textMuted }]}>
                Tap Preview to hear each option, then select the one that feels
                best.
              </Text>
              {voices.map((voice) => {
                const active = selectedVoice === voice.elevenLabsId;
                return (
                  <View key={voice.key} style={styles.voiceRow}>
                    <TouchableOpacity
                      style={[
                        styles.voiceBtn,
                        {
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active
                            ? colors.primary + "22"
                            : colors.surface,
                        },
                      ]}
                      onPress={() =>
                        updateProfile({ preferred_voice: voice.elevenLabsId })
                      }
                    >
                      <Text
                        style={[
                          styles.voiceBtnText,
                          { color: active ? colors.primary : colors.text },
                        ]}
                      >
                        {voice.displayName}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.previewBtn,
                        { borderColor: colors.border },
                      ]}
                      onPress={() => previewSpeak(voice.sampleText)}
                    >
                      <Text
                        style={[
                          styles.previewBtnText,
                          { color: colors.textSecondary },
                        ]}
                      >
                        Preview
                      </Text>
                    </TouchableOpacity>
                  </View>
                );
              })}
            </View>
          )}

          {!isWorkerFlow && step === 1 && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Text size</Text>
              <Text style={[styles.blockBody, { color: colors.textMuted }]}>
                You can adjust this again later in Display settings.
              </Text>
              <View style={styles.segmentRow}>
                {["small", "medium", "large"].map((size) => {
                  const active = selectedSize === size;
                  return (
                    <TouchableOpacity
                      key={size}
                      style={[
                        styles.segmentBtn,
                        {
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active
                            ? colors.primary + "22"
                            : colors.surface,
                        },
                      ]}
                      onPress={() => updateProfile({ font_size: size })}
                    >
                      <Text
                        style={[
                          styles.segmentText,
                          {
                            color: active
                              ? colors.primary
                              : colors.textSecondary,
                          },
                        ]}
                      >
                        {size[0].toUpperCase() + size.slice(1)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          )}

          {!isWorkerFlow && step === 2 && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Lock for client use</Text>
              <Text style={[styles.blockBody, { color: colors.textMuted }]}>
                Turn this on if you want to hide editing controls during
                sessions.
              </Text>
              <View style={styles.lockRow}>
                <Text style={[styles.lockLabel, { color: colors.text }]}>
                  Enable lock now
                </Text>
                <Switch
                  value={caregiverLocked}
                  onValueChange={setCaregiverLocked}
                  trackColor={{
                    false: colors.border,
                    true: colors.primary + "88",
                  }}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          )}

          {!isWorkerFlow && step === 3 && (
            <View style={styles.block}>
              <Text style={styles.blockTitle}>Start guided tour</Text>
              <Text style={[styles.blockBody, { color: colors.textMuted }]}>
                We will launch the AAC home and begin your tour. You can replay
                it from Help anytime.
              </Text>
            </View>
          )}
        </GlassSurface>

        <View style={styles.footer}>
          <GlassButton
            title={isFinalStep ? "Finish setup" : "Next"}
            onPress={next}
            fullWidth
            size="lg"
            disabled={busy}
            iconRight={isFinalStep ? "checkmark" : "arrow-forward"}
            tintColor="rgba(10,132,255,0.22)"
          />
          {!isWorkerFlow && (
            <TouchableOpacity
              style={styles.skipBtn}
              onPress={finish}
              disabled={busy}
            >
              <Text style={[styles.skipText, { color: colors.textMuted }]}>
                Skip for now
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.62)",
  },
  safe: {
    flex: 1,
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },
  card: { borderWidth: StyleSheet.hairlineWidth },
  cardContent: { gap: Spacing.md, padding: Spacing.md },
  title: {
    color: "#FFF",
    fontFamily: Fonts.heavy,
    fontSize: 34,
    letterSpacing: -0.9,
  },
  subtitle: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.sm,
  },
  block: { gap: 8 },
  blockTitle: {
    color: "#FFF",
    fontFamily: Fonts.bold,
    fontSize: FontSize.lg,
  },
  blockBody: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: 20,
  },
  voiceRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  voiceBtn: {
    flex: 1,
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  voiceBtnText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  previewBtn: {
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: "center",
    paddingHorizontal: 14,
  },
  previewBtnText: { fontFamily: Fonts.medium, fontSize: FontSize.sm },
  segmentRow: { flexDirection: "row", gap: 8 },
  segmentBtn: {
    flex: 1,
    minHeight: 42,
    borderWidth: 1,
    borderRadius: Radius.full,
    justifyContent: "center",
    alignItems: "center",
  },
  segmentText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  lockRow: {
    minHeight: 44,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  lockLabel: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
  },
  footer: { gap: Spacing.sm },
  skipBtn: { alignItems: "center", paddingVertical: 6 },
  skipText: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
  },
});
