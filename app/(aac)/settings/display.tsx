import React, {
  useEffect,
  useMemo,
  useState,
  useRef,
  useCallback,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import {
  Spacing,
  FontSize,
  Fonts,
  Radius,
  MIN_TOUCH_TARGET,
  MaxFontScale,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import NavBar from "@/components/NavBar";

const FONT_SIZES = [
  { id: "small", label: "Small", size: 14 },
  { id: "medium", label: "Medium", size: 18 },
  { id: "large", label: "Large", size: 22 },
  { id: "xlarge", label: "Extra Large", size: 28 },
];

type AppearanceMode = "light" | "dark";

const THEMES: {
  id: AppearanceMode;
  label: string;
  swatch: string;
  description: string;
}[] = [
  {
    id: "light",
    label: "Light",
    swatch: "#FFFFFF",
    description: "Bright surfaces. Best for daytime use.",
  },
  {
    id: "dark",
    label: "Dark",
    swatch: "#0F0F14",
    description: "Dim surfaces. Easier on the eyes at night.",
  },
];

function profileThemeToMode(raw: string | null | undefined): AppearanceMode {
  return raw === "dark" ? "dark" : "light";
}

export default function DisplaySettingsScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const setProfile = useAppStore((s) => s.setProfile);
  const setThemeMode = useAppStore((s) => s.setThemeMode);

  const [fontSize, setFontSize] = useState<string>(
    profile?.font_size ?? "medium",
  );
  const [theme, setTheme] = useState<AppearanceMode>(
    profileThemeToMode(profile?.theme),
  );
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    setFontSize(profile?.font_size ?? "medium");
    setTheme(profileThemeToMode(profile?.theme));
  }, [profile?.font_size, profile?.theme]);

  const persistDisplaySettings = useCallback(
    (fs: string, th: AppearanceMode) => {
      if (!session?.user.id) return;
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(async () => {
        const updates = { font_size: fs, theme: th };
        await supabase
          .from("profiles")
          .update(updates)
          .eq("id", session.user.id);
        if (profile) setProfile({ ...profile, ...updates });
      }, 600);
    },
    [session?.user.id, profile, setProfile],
  );

  const hapticsEnabled = useAppStore((s) => s.hapticsEnabled);
  const setHapticsEnabled = useAppStore((s) => s.setHapticsEnabled);
  const reduceMotionEnabled = useAppStore((s) => s.reduceMotionEnabled);
  const setReduceMotionEnabled = useAppStore((s) => s.setReduceMotionEnabled);
  const highContrastEnabled = useAppStore((s) => s.highContrastEnabled);
  const setHighContrastEnabled = useAppStore((s) => s.setHighContrastEnabled);
  // #1 Select on Release
  const selectOnReleaseEnabled = useAppStore((s) => s.selectOnReleaseEnabled);
  const setSelectOnReleaseEnabled = useAppStore(
    (s) => s.setSelectOnReleaseEnabled,
  );
  // #4 Grid size
  const gridColumns = useAppStore((s) => s.gridColumns);
  const setGridColumns = useAppStore((s) => s.setGridColumns);
  // #5 Dwell time
  const dwellTimeEnabled = useAppStore((s) => s.dwellTimeEnabled);
  const setDwellTimeEnabled = useAppStore((s) => s.setDwellTimeEnabled);
  const dwellTimeMs = useAppStore((s) => s.dwellTimeMs);
  const setDwellTimeMs = useAppStore((s) => s.setDwellTimeMs);
  // #8 Scan mode
  const scanModeEnabled = useAppStore((s) => s.scanModeEnabled);
  const setScanModeEnabled = useAppStore((s) => s.setScanModeEnabled);
  const scanIntervalMs = useAppStore((s) => s.scanIntervalMs);
  const setScanIntervalMs = useAppStore((s) => s.setScanIntervalMs);

  // Apply theme changes live so the user sees them as they tap.
  const onPickTheme = (mode: AppearanceMode) => {
    setTheme(mode);
    setThemeMode(mode);
    persistDisplaySettings(fontSize, mode);
  };

  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        title: { color: colors.text },
        sectionTitle: { color: colors.textMuted },
        fontSizeCard: {
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        fontSizeCardActive: {
          borderColor: colors.primary,
          backgroundColor: colors.primaryLight,
        },
        fontSizeSample: { color: colors.textSecondary },
        fontSizeSampleActive: { color: colors.primaryDark },
        fontSizeLabel: { color: colors.textMuted },
        fontSizeLabelActive: { color: colors.primary },
        themeCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        themeCardActive: { borderColor: colors.primary },
        themeSwatch: { borderColor: colors.border },
        themeLabel: { color: colors.text },
        themeLabelActive: { color: colors.primary },
        themeDesc: { color: colors.textSecondary },
        previewCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        previewText: { color: colors.text },
        toggleRow: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        toggleLabel: { color: colors.text },
        toggleDesc: { color: colors.textSecondary },
      }),
    [colors],
  );

  return (
    <SafeAreaView style={themed.container} edges={["bottom", "left", "right"]}>
      <NavBar title="Display" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        <Text
          style={[styles.title, themed.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Display & Text
        </Text>

        {/* Font size */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Text Size
          </Text>
          <View style={styles.optionGrid}>
            {FONT_SIZES.map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[
                  styles.fontSizeCard,
                  themed.fontSizeCard,
                  fontSize === f.id && themed.fontSizeCardActive,
                ]}
                onPress={() => {
                  setFontSize(f.id);
                  persistDisplaySettings(f.id, theme);
                }}
                accessibilityRole="radio"
                accessibilityLabel={`${f.label} text size`}
                accessibilityState={{ checked: fontSize === f.id }}
              >
                <Text
                  style={[
                    styles.fontSizeSample,
                    themed.fontSizeSample,
                    { fontSize: f.size },
                    fontSize === f.id && themed.fontSizeSampleActive,
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Aa
                </Text>
                <Text
                  style={[
                    styles.fontSizeLabel,
                    themed.fontSizeLabel,
                    fontSize === f.id && themed.fontSizeLabelActive,
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Theme */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Appearance
          </Text>
          <View style={styles.themeRow}>
            {THEMES.map((t) => (
              <TouchableOpacity
                key={t.id}
                style={[
                  styles.themeCard,
                  themed.themeCard,
                  theme === t.id && themed.themeCardActive,
                ]}
                onPress={() => onPickTheme(t.id)}
                accessibilityRole="radio"
                accessibilityLabel={`${t.label} appearance`}
                accessibilityHint={t.description}
                accessibilityState={{ checked: theme === t.id }}
              >
                <View
                  style={[
                    styles.themeSwatch,
                    themed.themeSwatch,
                    { backgroundColor: t.swatch },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      styles.themeLabel,
                      themed.themeLabel,
                      theme === t.id && themed.themeLabelActive,
                    ]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {t.label}
                  </Text>
                  <Text
                    style={[styles.themeDesc, themed.themeDesc]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {t.description}
                  </Text>
                </View>
                {theme === t.id && (
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.primary}
                  />
                )}
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Preview */}
        <View style={styles.previewSection}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Preview
          </Text>
          <View style={[styles.previewCard, themed.previewCard]}>
            <Text
              style={[
                styles.previewText,
                themed.previewText,
                {
                  fontSize:
                    FONT_SIZES.find((f) => f.id === fontSize)?.size ?? 18,
                },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Hello, this is how your text will look. TapTalk helps you
              communicate every day.
            </Text>
          </View>
        </View>

        {/* Motion, Contrast & Feedback - accessibility preferences */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Accessibility
          </Text>

          {/* #4 Grid Size */}
          <Text
            style={[
              styles.sectionTitle,
              themed.sectionTitle,
              { marginBottom: 8 },
            ]}
          >
            Symbol Board Size
          </Text>
          <View style={[styles.optionGrid, { marginBottom: 16 }]}>
            {([3, 4, 5] as const).map((cols) => {
              const labels: Record<number, string> = {
                3: "Large",
                4: "Medium",
                5: "Small",
              };
              const hints: Record<number, string> = {
                3: "3 big tiles",
                4: "4 medium tiles",
                5: "5 small tiles",
              };
              const active = gridColumns === cols;
              return (
                <TouchableOpacity
                  key={cols}
                  style={[
                    styles.fontSizeCard,
                    themed.fontSizeCard,
                    active && themed.fontSizeCardActive,
                    { flex: 1 },
                  ]}
                  onPress={() => setGridColumns(cols)}
                  accessibilityRole="radio"
                  accessibilityLabel={`${labels[cols]} grid`}
                  accessibilityHint={hints[cols]}
                  accessibilityState={{ checked: active }}
                >
                  <Text
                    style={[
                      styles.fontSizeSample,
                      themed.fontSizeSample,
                      active && themed.fontSizeSampleActive,
                      { fontSize: 20 },
                    ]}
                    maxFontSizeMultiplier={1}
                  >
                    {"▪".repeat(cols)}
                  </Text>
                  <Text
                    style={[
                      styles.fontSizeLabel,
                      themed.fontSizeLabel,
                      active && themed.fontSizeLabelActive,
                    ]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {labels[cols]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* #1 Select on Release */}
          <View style={[styles.toggleRow, themed.toggleRow]}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Select on Release
              </Text>
              <Text
                style={[styles.toggleDesc, themed.toggleDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Symbols activate when you lift your finger, not on touch-down.
                Lets clients with tremors slide to the right symbol first.
              </Text>
            </View>
            <Switch
              value={selectOnReleaseEnabled}
              onValueChange={setSelectOnReleaseEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityRole="switch"
              accessibilityLabel="Select on release"
              accessibilityState={{ checked: selectOnReleaseEnabled }}
            />
          </View>

          {/* #5 Dwell Time */}
          <View style={[styles.toggleRow, themed.toggleRow]}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Dwell Activation
              </Text>
              <Text
                style={[styles.toggleDesc, themed.toggleDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Hold over a symbol to activate it without tapping. For eye gaze
                and head tracker users.
              </Text>
            </View>
            <Switch
              value={dwellTimeEnabled}
              onValueChange={setDwellTimeEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityRole="switch"
              accessibilityLabel="Dwell activation"
              accessibilityState={{ checked: dwellTimeEnabled }}
            />
          </View>
          {dwellTimeEnabled && (
            <View
              style={[
                styles.toggleRow,
                themed.toggleRow,
                { flexDirection: "column", alignItems: "flex-start", gap: 12 },
              ]}
            >
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Dwell Duration: {(dwellTimeMs / 1000).toFixed(1)}s
              </Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {[500, 1000, 1500, 2000, 3000].map((ms) => (
                  <TouchableOpacity
                    key={ms}
                    style={[
                      {
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 20,
                        borderWidth: 1.5,
                        borderColor:
                          dwellTimeMs === ms ? colors.primary : colors.border,
                        backgroundColor:
                          dwellTimeMs === ms
                            ? colors.primaryLight
                            : colors.surface,
                      },
                    ]}
                    onPress={() => setDwellTimeMs(ms)}
                    accessibilityRole="radio"
                    accessibilityLabel={`${ms / 1000} seconds`}
                    accessibilityState={{ checked: dwellTimeMs === ms }}
                  >
                    <Text
                      style={{
                        color:
                          dwellTimeMs === ms
                            ? colors.primary
                            : colors.textSecondary,
                        fontFamily: Fonts.semibold,
                        fontSize: FontSize.sm,
                      }}
                    >
                      {ms / 1000}s
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          {/* #8 Scanning Mode */}
          <View style={[styles.toggleRow, themed.toggleRow]}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Scanning Mode
              </Text>
              <Text
                style={[styles.toggleDesc, themed.toggleDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Highlights symbols row by row, tap anywhere on the board to step
                through and select. Designed for single switch access (bluetooth
                clickers, sip and puff, foot pedals).
              </Text>
            </View>
            <Switch
              value={scanModeEnabled}
              onValueChange={setScanModeEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityRole="switch"
              accessibilityLabel="Scanning mode"
              accessibilityState={{ checked: scanModeEnabled }}
            />
          </View>
          {scanModeEnabled && (
            <View
              style={[
                styles.toggleRow,
                themed.toggleRow,
                { flexDirection: "column", alignItems: "flex-start", gap: 12 },
              ]}
            >
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Scan Speed: {(scanIntervalMs / 1000).toFixed(1)}s per row
              </Text>
              <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
                {[1000, 1500, 2000, 3000, 4000].map((ms) => (
                  <TouchableOpacity
                    key={ms}
                    style={[
                      {
                        paddingHorizontal: 14,
                        paddingVertical: 8,
                        borderRadius: 20,
                        borderWidth: 1.5,
                        borderColor:
                          scanIntervalMs === ms
                            ? colors.primary
                            : colors.border,
                        backgroundColor:
                          scanIntervalMs === ms
                            ? colors.primaryLight
                            : colors.surface,
                      },
                    ]}
                    onPress={() => setScanIntervalMs(ms)}
                    accessibilityRole="radio"
                    accessibilityLabel={`${ms / 1000} seconds per row`}
                    accessibilityState={{ checked: scanIntervalMs === ms }}
                  >
                    <Text
                      style={{
                        color:
                          scanIntervalMs === ms
                            ? colors.primary
                            : colors.textSecondary,
                        fontFamily: Fonts.semibold,
                        fontSize: FontSize.sm,
                      }}
                    >
                      {ms / 1000}s
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}

          <View style={[styles.toggleRow, themed.toggleRow]}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                High Contrast
              </Text>
              <Text
                style={[styles.toggleDesc, themed.toggleDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Boost text, borders, and focus rings for low-vision use. Works
                with Light or Dark.
              </Text>
            </View>
            <Switch
              value={highContrastEnabled}
              onValueChange={setHighContrastEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityRole="switch"
              accessibilityLabel="High contrast"
              accessibilityState={{ checked: highContrastEnabled }}
            />
          </View>
          <View style={[styles.toggleRow, themed.toggleRow]}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Haptic Feedback
              </Text>
              <Text
                style={[styles.toggleDesc, themed.toggleDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Subtle vibrations confirm taps, switches, and successful
                actions.
              </Text>
            </View>
            <Switch
              value={hapticsEnabled}
              onValueChange={setHapticsEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityRole="switch"
              accessibilityLabel="Haptic feedback"
              accessibilityState={{ checked: hapticsEnabled }}
            />
          </View>
          <View style={[styles.toggleRow, themed.toggleRow]}>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.toggleLabel, themed.toggleLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Reduce Motion
              </Text>
              <Text
                style={[styles.toggleDesc, themed.toggleDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Skip decorative animations. Also follows your system Reduce
                Motion setting.
              </Text>
            </View>
            <Switch
              value={reduceMotionEnabled}
              onValueChange={setReduceMotionEnabled}
              trackColor={{ false: colors.border, true: colors.primary }}
              thumbColor={colors.white}
              ios_backgroundColor={colors.border}
              accessibilityRole="switch"
              accessibilityLabel="Reduce motion"
              accessibilityState={{ checked: reduceMotionEnabled }}
            />
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  title: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.heavy,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  section: { padding: Spacing.md, paddingBottom: 0 },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.heavy,
    marginBottom: Spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  optionGrid: { flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap" },
  fontSizeCard: {
    flex: 1,
    minWidth: "45%",
    borderRadius: Radius.lg,
    borderWidth: 2,
    padding: Spacing.md,
    alignItems: "center",
    minHeight: 80,
    justifyContent: "center",
  },
  fontSizeSample: { fontFamily: Fonts.bold },
  fontSizeLabel: { fontSize: FontSize.xs, marginTop: 4 },
  themeRow: { gap: Spacing.sm },
  themeCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: MIN_TOUCH_TARGET,
    gap: Spacing.md,
  },
  themeSwatch: { width: 32, height: 32, borderRadius: 16, borderWidth: 1 },
  themeLabel: { fontSize: FontSize.md, fontFamily: Fonts.semibold },
  themeDesc: { fontSize: FontSize.xs, marginTop: 2 },
  previewSection: { padding: Spacing.md },
  previewCard: { borderRadius: Radius.lg, padding: Spacing.lg, borderWidth: 1 },
  previewText: { lineHeight: 30 },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    borderWidth: 1,
  },
  toggleLabel: { fontSize: FontSize.md, fontFamily: Fonts.semibold },
  toggleDesc: { fontSize: FontSize.xs, marginTop: 2 },
});
