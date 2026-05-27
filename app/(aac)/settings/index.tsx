/**
 * app/(aac)/settings/index.tsx — iOS-native Settings hub.
 *
 * Built to feel exactly like iOS Settings:
 *   • Grouped inset cards with section headers
 *   • Strictly anchored 3-column rows via `IOSSettingsRow`
 *   • Inline `Switch` toggles save instantly (no Save button — iOS doesn't have one)
 *   • Dropdowns use a real iOS ActionSheet (`lib/actionSheet.ts`)
 *   • `nav` rows push into deeper sub-screens for advanced settings
 *   • Every interactive control: haptic feedback + VoiceOver state
 *   • All colors via useTheme() — supports every theme (Light/Dark/Sunset/…)
 *
 * The page is the canonical hub. Sub-screens (`voice`, `display`, `theme`,
 * `boards`, `caregiver`, `privacy`, `language`) handle the heavy detail.
 */

import IOSSettingsRow from "@/components/IOSSettingsRow";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  Radius,
  SettingsAccent,
  Shadow,
  Spacing,
  type ThemeKey,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { confirmDestructive, showActionSheet } from "@/lib/actionSheet";
import { signOutAndReset } from "@/lib/auth";
import { replayGuidedTour } from "@/lib/guidedTour";
import { CALD_LANGUAGES, loadCaldPrefs, saveCaldPrefs } from "@/lib/cald";
import {
  getVocabPackStatus,
  ensureVocabPackReady,
} from "@/lib/vocab/vocab-pack";
import {
  ensureBoardPackReady,
  getBoardPackStatus,
} from "@/lib/boards/board-pack";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import Constants from "expo-constants";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  Linking,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Static option tables ────────────────────────────────────────────────────
const TEXT_SIZES: { id: string; label: string }[] = [
  { id: "small", label: "Small" },
  { id: "medium", label: "Medium (Default)" },
  { id: "large", label: "Large" },
  { id: "xlarge", label: "Extra Large" },
];

const APPEARANCE_OPTIONS: { id: ThemeKey; label: string }[] = [
  { id: "system", label: "Match System" },
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

const SPEECH_RATES: { id: number; label: string }[] = [
  { id: 0.7, label: "Slow" },
  { id: 1.0, label: "Normal" },
  { id: 1.3, label: "Fast" },
  { id: 1.6, label: "Very Fast" },
];

// ─── Helpers ─────────────────────────────────────────────────────────────────
function labelForId<T extends { id: string | number; label: string }>(
  items: T[],
  id: T["id"],
  fallback: string,
): string {
  return items.find((i) => i.id === id)?.label ?? fallback;
}

// ─── Screen ──────────────────────────────────────────────────────────────────
export default function SettingsIndexScreen() {
  const { colors } = useTheme();
  const haptics = useAppHaptics();

  // User
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const role = useAppStore((s) => s.role);
  const setProfile = useAppStore((s) => s.setProfile);

  // Settings — read + write
  const themeMode = useAppStore((s) => s.themeMode);
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const highContrastEnabled = useAppStore((s) => s.highContrastEnabled);
  const setHighContrastEnabled = useAppStore((s) => s.setHighContrastEnabled);
  const reduceMotionEnabled = useAppStore((s) => s.reduceMotionEnabled);
  const setReduceMotionEnabled = useAppStore((s) => s.setReduceMotionEnabled);
  const hapticsEnabled = useAppStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = useAppStore((s) => s.setHapticsEnabled);
  const soundEffectsEnabled = useAppStore((s) => s.soundEffectsEnabled);
  const setSoundEffectsEnabled = useAppStore((s) => s.setSoundEffectsEnabled);
  const notificationsEnabled = useAppStore((s) => s.notificationsEnabled);
  const setNotificationsEnabled = useAppStore((s) => s.setNotificationsEnabled);
  const medicationRemindersEnabled = useAppStore(
    (s) => s.medicationRemindersEnabled,
  );
  const setMedicationRemindersEnabled = useAppStore(
    (s) => s.setMedicationRemindersEnabled,
  );
  const checkinRemindersEnabled = useAppStore((s) => s.checkinRemindersEnabled);
  const setCheckinRemindersEnabled = useAppStore(
    (s) => s.setCheckinRemindersEnabled,
  );
  const biometricUnlockEnabled = useAppStore((s) => s.biometricUnlockEnabled);
  const setBiometricUnlockEnabled = useAppStore(
    (s) => s.setBiometricUnlockEnabled,
  );
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const setCaregiverLocked = useAppStore((s) => s.setCaregiverLocked);
  const communicationLoggingEnabled = useAppStore(
    (s) => s.communicationLoggingEnabled,
  );
  const setCommunicationLogging = useAppStore((s) => s.setCommunicationLogging);
  const learnFromSpeechEnabled = useAppStore((s) => s.learnFromSpeechEnabled);
  const setLearnFromSpeechEnabled = useAppStore((s) => s.setLearnFromSpeechEnabled);

  // Language (lives in AsyncStorage, not the store)
  const [language, setLanguage] = useState<string>("en");
  const [vocabPackLabel, setVocabPackLabel] = useState<string>("Checking…");
  const [vocabRefreshing, setVocabRefreshing] = useState(false);
  const [boardPackLabel, setBoardPackLabel] = useState<string>("Checking…");
  const [boardRefreshing, setBoardRefreshing] = useState(false);

  const refreshVocabPackStatus = useCallback(async () => {
    const status = await getVocabPackStatus();
    setVocabPackLabel(status.label);
  }, []);

  const refreshBoardPackStatus = useCallback(async () => {
    const status = await getBoardPackStatus();
    setBoardPackLabel(status.label);
  }, []);

  useFocusEffect(
    useCallback(() => {
      void refreshVocabPackStatus();
      void refreshBoardPackStatus();
    }, [refreshBoardPackStatus, refreshVocabPackStatus]),
  );

  const handleRefreshVocabPack = async () => {
    if (vocabRefreshing) return;
    setVocabRefreshing(true);
    haptics.tap();
    try {
      await ensureVocabPackReady({ userId: session?.user.id });
      await refreshVocabPackStatus();
      toast.success("Word suggestions updated");
    } catch {
      toast.error("Could not update suggestions", {
        description: "Core words still work offline.",
      });
    } finally {
      setVocabRefreshing(false);
    }
  };

  const handleRefreshBoardPack = async () => {
    if (boardRefreshing) return;
    setBoardRefreshing(true);
    haptics.tap();
    try {
      await ensureBoardPackReady();
      await refreshBoardPackStatus();
      toast.success("Symbol pack updated");
    } catch {
      toast.error("Could not update symbol pack", {
        description: "Current boards stay available offline.",
      });
    } finally {
      setBoardRefreshing(false);
    }
  };

  useEffect(() => {
    loadCaldPrefs().then((p) => setLanguage(p.language));
  }, []);

  const handleReplayTour = () => {
    haptics.tap();
    replayGuidedTour();
    router.push("/(aac)/");
  };

  // Persist profile-backed settings to Supabase silently (no toast spam)
  const persistProfile = async (updates: Record<string, unknown>) => {
    if (!session?.user.id) return;
    if (profile) setProfile({ ...profile, ...updates } as typeof profile);
    try {
      await supabase.from("profiles").update(updates).eq("id", session.user.id);
    } catch {
      // Non-fatal — local store still updated, will re-sync on next save.
    }
  };

  // ── Dropdowns ──────────────────────────────────────────────────────────
  const pickSpeechRate = () => {
    const current = profile?.speech_rate ?? 1.0;
    showActionSheet({
      title: "Speaking Speed",
      message: "How fast TapTalk reads phrases aloud.",
      options: [
        ...SPEECH_RATES.map((r) => ({
          label: r.id === current ? `• ${r.label}` : `   ${r.label}`,
          onPress: () => persistProfile({ speech_rate: r.id }),
        })),
        {
          label: "Fine-tune in Voice settings…",
          onPress: () => router.push("/(aac)/settings/voice"),
        },
        { label: "Cancel", style: "cancel" },
      ],
    });
  };

  const pickLanguage = () => {
    showActionSheet({
      title: "Language",
      message: "App language and translations.",
      options: [
        ...CALD_LANGUAGES.map((l) => ({
          label: l.code === language ? `• ${l.label}` : `   ${l.label}`,
          onPress: async () => {
            setLanguage(l.code);
            const prefs = await loadCaldPrefs();
            await saveCaldPrefs({ ...prefs, language: l.code });
          },
        })),
        { label: "Cancel", style: "cancel" },
      ],
    });
  };

  // ── Actions ────────────────────────────────────────────────────────────
  const signOut = () => {
    confirmDestructive({
      title: "Sign Out",
      message: "You will need to sign in again to use TapTalk.",
      destructiveLabel: "Sign Out",
      onConfirm: () => signOutAndReset(),
    });
  };

  // ── Derived display values ─────────────────────────────────────────────
  const appearanceLabel = labelForId(APPEARANCE_OPTIONS, themeMode, "Light");
  const textSizeLabel = labelForId(
    TEXT_SIZES,
    (profile?.font_size as string) ?? "medium",
    "Medium",
  );
  const speechRateLabel = labelForId(
    SPEECH_RATES,
    profile?.speech_rate ?? 1.0,
    "Normal",
  );
  const languageLabel =
    CALD_LANGUAGES.find((l) => l.code === language)?.label ?? "English";
  const appVersion = Constants.expoConfig?.version ?? "1.0.0";

  const initials = profile?.full_name
    ? profile.full_name
        .split(" ")
        .map((w: string) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : (session?.user.email?.[0]?.toUpperCase() ?? "?");

  // ─── Render ──────────────────────────────────────────────────────────
  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Large iOS-style title */}
      <View style={[styles.navBar, { borderBottomColor: colors.separator }]}>
        <Text
          style={[styles.largeTitle, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.display}
          accessibilityRole="header"
        >
          Settings
        </Text>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* ── Profile card ─────────────────────────────────────────── */}
        <TouchableOpacity
          style={[
            styles.profileCard,
            { backgroundColor: colors.surface },
            Shadow.sm,
          ]}
          onPress={() => {
            haptics.select();
            router.push("/(aac)/more");
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`Profile: ${profile?.full_name ?? "My Profile"}`}
          accessibilityHint="Opens the More menu where you can edit your profile"
        >
          <View style={[styles.avatar, { backgroundColor: colors.primary }]}>
            <Text
              style={styles.avatarText}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {initials}
            </Text>
          </View>
          <View style={styles.profileInfo}>
            <Text
              style={[styles.profileName, { color: colors.text }]}
              numberOfLines={1}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {profile?.full_name ?? "My Profile"}
            </Text>
            <Text
              style={[styles.profileSub, { color: colors.textSecondary }]}
              numberOfLines={1}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {session?.user.email ?? "Tap to set up your profile"}
            </Text>
            {!!profile?.ndis_number && (
              <Text
                style={[styles.profileNdis, { color: colors.textMuted }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                NDIS {profile.ndis_number}
              </Text>
            )}
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* ── #17 Multi-Client Profile Switcher ──────────────────────── */}
        <View style={[styles.section, { marginBottom: 0 }]}>
          <Text
            style={[styles.sectionHeader, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            CLIENT PROFILES
          </Text>
          <View
            style={[
              styles.sectionCard,
              { backgroundColor: colors.surface },
              Shadow.sm,
            ]}
          >
            <IOSSettingsRow
              variant="nav"
              icon="people"
              iconColor="#5E5CE6"
              label="Manage Client Profiles"
              sublabel="Switch between clients with PIN or Face ID"
              onPress={() => router.push("/(aac)/more")}
            />
          </View>
        </View>

        {/* ── Appearance ───────────────────────────────────────────── */}
        <Section title="Appearance" colors={colors}>
          <IOSSettingsRow
            variant="nav"
            icon="contrast"
            iconColor={SettingsAccent.appearance}
            label="Theme"
            sublabel={`${appearanceLabel} · Light, Dark, or match your phone`}
            onPress={() => router.push("/(aac)/settings/theme")}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="eye"
            iconColor="#FF9F0A"
            label="High Contrast"
            sublabel="Stronger text and borders for low vision"
            value={highContrastEnabled}
            onValueChange={setHighContrastEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="color-palette"
            iconColor="#D27BF0"
            label="Colour & Themes"
            sublabel="Sunset, Ocean, Forest, Aurora and more"
            onPress={() => router.push("/(aac)/settings/theme")}
          />
        </Section>

        {/* ── Text & Display ───────────────────────────────────────── */}
        <Section title="Text & Display" colors={colors}>
          <IOSSettingsRow
            variant="nav"
            icon="text"
            iconColor={SettingsAccent.display}
            label="Text Size"
            sublabel={`${textSizeLabel} · Preview sizes and accessibility options`}
            onPress={() => router.push("/(aac)/settings/display")}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="speedometer"
            iconColor="#5AC8FA"
            label="Reduce Motion"
            sublabel="Skip decorative animations"
            value={reduceMotionEnabled}
            onValueChange={setReduceMotionEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="options"
            iconColor="#8E8E93"
            label="Display Options"
            sublabel="Grid size, scan mode, select on release"
            onPress={() => router.push("/(aac)/settings/display")}
          />
        </Section>

        {/* ── Sounds & Haptics ─────────────────────────────────────── */}
        <Section title="Sounds & Haptics" colors={colors}>
          <IOSSettingsRow
            variant="switch"
            icon="phone-portrait"
            iconColor="#FF375F"
            label="Haptic Feedback"
            sublabel="Subtle vibrations on taps and toggles"
            value={hapticsEnabled}
            onValueChange={setHapticsEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="volume-medium"
            iconColor="#30D158"
            label="Sound Effects"
            sublabel="Tap and confirmation sounds"
            value={soundEffectsEnabled}
            onValueChange={setSoundEffectsEnabled}
          />
        </Section>

        {/* ── Communication (AAC) ──────────────────────────────────── */}
        <Section title="Communication" colors={colors}>
          <IOSSettingsRow
            variant="value"
            icon="speedometer-outline"
            iconColor={SettingsAccent.voice}
            label="Speaking Speed"
            sublabel="How fast phrases are read aloud"
            value={speechRateLabel}
            onPress={pickSpeechRate}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="volume-high"
            iconColor={SettingsAccent.voice}
            label="Voice & Speech"
            sublabel="Choose a voice, rate, pitch"
            onPress={() => router.push("/(aac)/settings/voice")}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="albums"
            iconColor={SettingsAccent.boards}
            label="Symbol Boards"
            sublabel="Manage your communication boards"
            onPress={() => router.push("/(aac)/settings/boards")}
          />
        </Section>

        {/* ── Notifications ────────────────────────────────────────── */}
        <Section title="Notifications" colors={colors}>
          <IOSSettingsRow
            variant="switch"
            icon="notifications"
            iconColor="#007AFF"
            label="Allow Notifications"
            sublabel="Master switch for all reminders"
            value={notificationsEnabled}
            onValueChange={setNotificationsEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="medkit"
            iconColor="#64D2FF"
            label="Medication Reminders"
            sublabel="Alerts at the times you set"
            value={medicationRemindersEnabled && notificationsEnabled}
            onValueChange={setMedicationRemindersEnabled}
            disabled={!notificationsEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="checkbox"
            iconColor="#5AC8FA"
            label="Daily Check-in"
            sublabel="A gentle nudge each day"
            value={checkinRemindersEnabled && notificationsEnabled}
            onValueChange={setCheckinRemindersEnabled}
            disabled={!notificationsEnabled}
          />
        </Section>

        {/* ── Privacy & Security ───────────────────────────────────── */}
        <Section title="Privacy & Security" colors={colors}>
          <IOSSettingsRow
            variant="switch"
            icon="lock-closed"
            iconColor="#FF9F0A"
            label="Lock for Client Use"
            sublabel="Hide editing controls and sensitive settings"
            value={caregiverLocked}
            onValueChange={setCaregiverLocked}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="finger-print"
            iconColor="#34C759"
            label="Unlock with Biometrics"
            sublabel="Face ID or fingerprint for caregiver mode"
            value={biometricUnlockEnabled}
            onValueChange={setBiometricUnlockEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="lock-closed"
            iconColor="#FF9F0A"
            label="Save Communication History"
            sublabel="Help track progress over time"
            value={communicationLoggingEnabled}
            onValueChange={setCommunicationLogging}
            showBorder
          />
          <IOSSettingsRow
            variant="switch"
            icon="sparkles"
            iconColor="#BF5AF2"
            label="Learn from my speech"
            sublabel="Improve suggestions using your recent phrases"
            value={learnFromSpeechEnabled && communicationLoggingEnabled}
            onValueChange={setLearnFromSpeechEnabled}
            disabled={!communicationLoggingEnabled}
            showBorder
          />
          <IOSSettingsRow
            variant="value"
            icon="shield-checkmark"
            iconColor={SettingsAccent.caregiver}
            label="Lock Settings"
            sublabel="Passcode, unlock flows, and caregiver controls"
            value={caregiverLocked ? "On" : "Off"}
            onPress={() => router.push("/(aac)/settings/caregiver")}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="lock-closed"
            iconColor="#FF3B30"
            label="Data & Privacy"
            sublabel="Passcode-protected data access"
            onPress={() => router.push("/(aac)/settings/data-privacy")}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="document-lock"
            iconColor={SettingsAccent.privacy}
            label="Privacy & Data"
            sublabel="Consent, export, account deletion"
            onPress={() => router.push("/(aac)/settings/privacy")}
          />
        </Section>

        {/* ── Language & Region ────────────────────────────────────── */}
        <Section title="Language & Region" colors={colors}>
          <IOSSettingsRow
            variant="value"
            icon="language"
            iconColor={SettingsAccent.language}
            label="Language"
            sublabel="App language and translations"
            value={languageLabel}
            onPress={pickLanguage}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="globe"
            iconColor="#0A84FF"
            label="Plain English & CALD Settings"
            sublabel="Easy Read and Acknowledgement of Country"
            onPress={() => router.push("/(aac)/settings/language")}
          />
        </Section>

        {/* ── Professional (practitioner-only) ─────────────────────── */}
        {role === "practitioner" && (
          <Section title="Professional" colors={colors}>
            <IOSSettingsRow
              variant="nav"
              icon="briefcase"
              iconColor="#30B0C7"
              label="Practitioner Area"
              sublabel="Dashboard, submissions, and client tools"
              onPress={() => router.push("/(practitioner)/")}
              showBorder
            />
            <IOSSettingsRow
              variant="nav"
              icon="document-text"
              iconColor="#5E5CE6"
              label="Submissions"
              sublabel="View and manage pending submissions"
              onPress={() => router.push("/(practitioner)/submissions")}
              showBorder
            />
            <IOSSettingsRow
              variant="nav"
              icon="clipboard"
              iconColor="#FF9F0A"
              label="AAP Documents"
              sublabel="Assistive Accommodation Plans"
              onPress={() => router.push("/(practitioner)/aap")}
            />
          </Section>
        )}

        {/* ── About ────────────────────────────────────────────────── */}
        <Section title="About" colors={colors}>
          <IOSSettingsRow
            variant="static"
            icon="information-circle"
            iconColor="#8E8E93"
            label="Version"
            value={appVersion}
            showBorder
          />
          <IOSSettingsRow
            variant="value"
            icon="cloud-download"
            iconColor="#5AC8FA"
            label="Word Suggestions Pack"
            sublabel={
              vocabRefreshing
                ? "Checking for updates…"
                : "Autocorrect and next-word data"
            }
            value={vocabPackLabel}
            onPress={handleRefreshVocabPack}
            showBorder
          />
          <IOSSettingsRow
            variant="value"
            icon="grid"
            iconColor="#30D158"
            label="Symbol Pack"
            sublabel={
              boardRefreshing
                ? "Checking for updates…"
                : "Category presets and board defaults"
            }
            value={boardPackLabel}
            onPress={handleRefreshBoardPack}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="sparkles"
            iconColor="#BF5AF2"
            label="Replay App Tour"
            sublabel="Walk through Talk, Type, and My Plan"
            onPress={handleReplayTour}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="document-text"
            iconColor="#8E8E93"
            label="Terms of Service"
            onPress={() => router.push("/(aac)/terms")}
            showBorder
          />
          <IOSSettingsRow
            variant="nav"
            icon="lock-closed"
            iconColor="#8E8E93"
            label="Privacy Policy"
            onPress={() => router.push("/(aac)/privacy-policy")}
            showBorder
          />
          <IOSSettingsRow
            variant="link"
            icon="image"
            iconColor="#FF9F0A"
            label="Mulberry Symbols"
            sublabel="CC BY-SA 4.0 · mulberrysymbols.org"
            onPress={() => Linking.openURL("https://mulberrysymbols.org")}
            showBorder
          />
          <IOSSettingsRow
            variant="link"
            icon="help-circle"
            iconColor="#64D2FF"
            label="Help & Support"
            sublabel="Guides, contact, and feedback"
            onPress={() => router.push("/(aac)/help")}
          />
        </Section>

        {/* ── Sign Out (full-width red) ─────────────────────────────── */}
        <View style={styles.signOutWrap}>
          <TouchableOpacity
            style={[
              styles.signOutBtn,
              { backgroundColor: colors.surface },
              Shadow.sm,
            ]}
            onPress={signOut}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel="Sign out of TapTalk"
            accessibilityHint="Returns you to the welcome screen"
          >
            <Text style={[styles.signOutText, { color: colors.danger }]}>
              Sign Out
            </Text>
          </TouchableOpacity>
        </View>

        {/* ── Footer ──────────────────────────────────────────────── */}
        <Text
          style={[styles.footer, { color: colors.textMuted }]}
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          TapTalk · NDIS South Australia{"\n"}
          Privacy Act 1988 · WCAG 2.2 AA
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Section wrapper (header + grouped card) ─────────────────────────────────
function Section({
  title,
  children,
  colors,
}: {
  title: string;
  children: React.ReactNode;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  return (
    <View style={styles.section}>
      <Text
        style={[styles.sectionHeader, { color: colors.textSecondary }]}
        maxFontSizeMultiplier={MaxFontScale.compact}
      >
        {title.toUpperCase()}
      </Text>
      <View
        style={[
          styles.sectionCard,
          { backgroundColor: colors.surface },
          Shadow.sm,
        ]}
      >
        {children}
      </View>
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1 },

  navBar: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  largeTitle: {
    fontSize: FontSize.largeTitle,
    fontFamily: Fonts.bold,
  },

  scroll: { paddingBottom: 60 },

  // Profile
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.xl,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.md,
    marginBottom: Spacing.lg,
    gap: Spacing.md,
  },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarText: {
    color: "#fff",
    fontSize: FontSize.xl,
    fontFamily: Fonts.bold,
  },
  profileInfo: { flex: 1 },
  profileName: {
    fontSize: FontSize.lg,
    fontFamily: Fonts.semibold,
  },
  profileSub: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  profileNdis: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    marginTop: 1,
  },

  // Sections
  section: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.lg,
  },
  sectionHeader: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.6,
    marginBottom: 6,
    paddingLeft: 4,
  },
  sectionCard: {
    borderRadius: Radius.xl,
    overflow: "hidden",
  },

  // Sign out
  signOutWrap: {
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    marginBottom: Spacing.lg,
  },
  signOutBtn: {
    borderRadius: Radius.xl,
    paddingVertical: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  signOutText: {
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
  },

  // Footer
  footer: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    lineHeight: 18,
  },
});
