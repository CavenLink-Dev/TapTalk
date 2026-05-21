/**
 * app/(aac)/settings/theme.tsx - Theme Picker
 *
 * Full-screen iOS-style picker for all 8 VocaLink themes.
 * Live-previews the palette as you tap - no need to hit save.
 */
import {
  Fonts,
  FontSize,
  Radius,
  Shadow,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import type { ThemeKey } from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Theme definitions ────────────────────────────────────────────────────────
type ThemeDef = {
  key: ThemeKey;
  label: string;
  icon: string;
  desc: string;
  /** Gradient-style two-stop preview colours */
  previewA: string;
  previewB: string;
  /** True if this palette renders on a dark background */
  dark?: boolean;
};

// ─── Grouped theme sections ───────────────────────────────────────────────────
type ThemeGroup = {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  themes: ThemeDef[];
};

const THEMES: ThemeDef[] = [
  {
    key: "dark",
    label: "Midnight Blue",
    icon: "moon-outline",
    desc: "Default. Deep AMOLED black with bright iOS blue buttons.",
    previewA: "#000000",
    previewB: "#0A84FF",
    dark: true,
  },
  {
    key: "sunsetDark",
    label: "Ember",
    icon: "bonfire-outline",
    desc: "Deep night sky with warm coral buttons.",
    previewA: "#1A0A00",
    previewB: "#FF7043",
    dark: true,
  },
  {
    key: "oceanDark",
    label: "Deep Sea",
    icon: "fish-outline",
    desc: "Abyss-deep navy with bright cyan buttons.",
    previewA: "#00091A",
    previewB: "#00B4D8",
    dark: true,
  },
  {
    key: "midnight",
    label: "Royal Violet",
    icon: "planet-outline",
    desc: "Deep purple-black with vivid lavender buttons.",
    previewA: "#0A0010",
    previewB: "#A855F7",
    dark: true,
  },
  {
    key: "auroraDark",
    label: "Aurora",
    icon: "telescope-outline",
    desc: "Midnight aurora - glowing teal on deep black.",
    previewA: "#000D0C",
    previewB: "#00E5CC",
    dark: true,
  },
  {
    key: "light",
    label: "Daylight",
    icon: "sunny-outline",
    desc: "Bright and clean - for high-light environments.",
    previewA: "#F0F7FF",
    previewB: "#007AFF",
  },
  {
    key: "system",
    label: "Follow System",
    icon: "phone-portrait-outline",
    desc: "Switches with your device. Defaults to dark.",
    previewA: "#F2F2F7",
    previewB: "#8E8E93",
  },
];

// ─────────────────────────────────────────────────────────────────────────────
const THEME_GROUPS: ThemeGroup[] = [
  {
    label: "Dark Palettes",
    icon: "moon",
    themes: THEMES.filter((t) => t.dark),
  },
  {
    label: "Light",
    icon: "sunny",
    themes: THEMES.filter((t) => !t.dark && t.key !== "system"),
  },
  {
    label: "Adaptive",
    icon: "phone-portrait-outline",
    themes: THEMES.filter((t) => t.key === "system"),
  },
];

export default function ThemePickerScreen() {
  const { colors } = useTheme();
  const themeMode = useAppStore((s) => s.themeMode) as ThemeKey;
  const setThemeMode = useAppStore((s) => s.setThemeMode);
  const customAccent = useAppStore((s) => s.customAccent);
  const setCustomAccent = useAppStore((s) => s.setCustomAccent);
  const haptics = useAppHaptics();
  const [hexInput, setHexInput] = useState(customAccent ?? "");

  const onPick = (key: ThemeKey) => {
    haptics.select();
    setThemeMode(key);
  };

  const applyHex = (raw: string) => {
    const cleaned = raw.trim().replace(/^#/, "").toUpperCase();
    if (/^[0-9A-F]{6}$/.test(cleaned)) {
      haptics.select();
      setCustomAccent(`#${cleaned}`);
    }
  };

  const clearAccent = () => {
    haptics.tap();
    setCustomAccent(null);
    setHexInput("");
  };

  return (
    <SafeAreaView
      style={[s.safe, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      {/* Nav bar */}
      <View style={[s.nav, { borderBottomColor: colors.separator }]}>
        <TouchableOpacity
          style={s.backBtn}
          onPress={() => {
            haptics.tap();
            router.back();
          }}
          accessibilityRole="button"
          accessibilityLabel="Back"
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Ionicons name="chevron-back" size={22} color={colors.primary} />
          <Text
            style={[s.backLabel, { color: colors.primary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Settings
          </Text>
        </TouchableOpacity>
        <Text
          style={[s.navTitle, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Themes & Colours
        </Text>
        <View style={s.navRight} />
      </View>

      <ScrollView
        contentContainerStyle={s.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[s.heading, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Choose Your Theme
        </Text>
        <Text
          style={[s.sub, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Tap any style to apply it live. Your choice is saved automatically.
        </Text>

        {THEME_GROUPS.map((group, gi) => (
          <View
            key={group.label}
            style={gi > 0 ? { marginTop: Spacing.lg } : undefined}
          >
            {/* Group header */}
            <View style={s.groupHeader}>
              <Ionicons
                name={group.icon}
                size={15}
                color={colors.textSecondary}
              />
              <Text
                style={[s.groupLabel, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {group.label.toUpperCase()}
              </Text>
            </View>
            {/* Cards */}
            <View style={s.grid}>
              {group.themes.map((t) => (
                <ThemeCard
                  key={t.key}
                  def={t}
                  active={themeMode === t.key}
                  onPress={() => onPick(t.key)}
                  accentColor={colors.primary}
                />
              ))}
            </View>
          </View>
        ))}

        {/* ── Custom accent colour ─────────────────────────────────────── */}
        <View style={{ marginTop: Spacing.xl }}>
          <View style={s.groupHeader}>
            <Ionicons
              name="color-palette-outline"
              size={15}
              color={colors.textSecondary}
            />
            <Text
              style={[s.groupLabel, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              CUSTOM UI ACCENT
            </Text>
          </View>
          <Text
            style={[
              s.sub,
              { color: colors.textSecondary, marginBottom: Spacing.md },
            ]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Override the button & UI colour with any hex value. Leave blank to
            use the theme default.
          </Text>

          <View
            style={[
              s.accentCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                s.accentSwatch,
                {
                  backgroundColor: customAccent ?? colors.primary,
                  borderColor: colors.border,
                },
              ]}
            >
              <Ionicons name="checkmark" size={22} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1, marginLeft: Spacing.md }}>
              <Text
                style={[s.accentLabel, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {customAccent
                  ? `Custom: ${customAccent}`
                  : "Using theme default"}
              </Text>
              <View style={s.hexRow}>
                <Text
                  style={[s.hexHash, { color: colors.textSecondary }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  #
                </Text>
                <TextInput
                  value={hexInput.replace(/^#/, "")}
                  onChangeText={(v) => {
                    const cleaned = v
                      .replace(/[^0-9a-fA-F]/g, "")
                      .slice(0, 6)
                      .toUpperCase();
                    setHexInput(cleaned);
                    if (cleaned.length === 6) applyHex(cleaned);
                  }}
                  placeholder="3B5BDB"
                  placeholderTextColor={colors.textMuted}
                  autoCapitalize="characters"
                  autoCorrect={false}
                  maxLength={6}
                  style={[
                    s.hexInput,
                    {
                      color: colors.text,
                      borderColor: colors.border,
                      backgroundColor: colors.background,
                    },
                  ]}
                />
                {customAccent && (
                  <TouchableOpacity
                    onPress={clearAccent}
                    style={[s.clearAccentBtn, { borderColor: colors.border }]}
                    accessibilityRole="button"
                    accessibilityLabel="Clear custom accent"
                  >
                    <Ionicons
                      name="close"
                      size={16}
                      color={colors.textSecondary}
                    />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          </View>

          <Text
            style={[
              s.sub,
              {
                color: colors.textTertiary,
                marginTop: Spacing.sm,
                fontSize: FontSize.caption1,
              },
            ]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Tip: enter a 6-digit hex like 3B5BDB (indigo), FF6B6B (coral), or
            51CF8F (mint).
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── ThemeCard ────────────────────────────────────────────────────────────────
function ThemeCard({
  def,
  active,
  onPress,
  accentColor,
}: {
  def: ThemeDef;
  active: boolean;
  onPress: () => void;
  accentColor: string;
}) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const scale = useRef(new Animated.Value(1)).current;

  const onIn = () => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: 0.96,
      useNativeDriver: true,
      damping: 12,
      stiffness: 300,
    }).start();
  };
  const onOut = () => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 300,
    }).start();
  };

  return (
    <Animated.View style={[s.cardWrap, { transform: [{ scale }] }]}>
      <TouchableOpacity
        style={[
          s.card,
          {
            backgroundColor: colors.surface,
            borderColor: active ? accentColor : colors.border,
            borderWidth: active ? 2.5 : 1.5,
          },
          active && Shadow.md,
        ]}
        onPress={onPress}
        onPressIn={onIn}
        onPressOut={onOut}
        activeOpacity={1}
        accessibilityRole="radio"
        accessibilityState={{ checked: active }}
        accessibilityLabel={`${def.label} theme. ${def.desc}`}
      >
        {/* Colour swatch */}
        <View style={[s.swatch, { backgroundColor: def.previewA }]}>
          {/* Mini UI preview */}
          <View style={[s.swatchBar, { backgroundColor: def.previewB }]} />
          <View
            style={[
              s.swatchChip,
              {
                backgroundColor: def.previewB + "40",
                borderColor: def.previewB,
              },
            ]}
          />
          <View
            style={[
              s.swatchLine,
              { backgroundColor: def.dark ? "#fff" : "#1a1a1a", opacity: 0.6 },
            ]}
          />
          <View
            style={[
              s.swatchLineShort,
              { backgroundColor: def.dark ? "#fff" : "#1a1a1a", opacity: 0.3 },
            ]}
          />
          {/* Accent dot */}
          <View style={[s.swatchDot, { backgroundColor: def.previewB }]} />
        </View>

        {/* Info */}
        <View style={s.cardBody}>
          <Ionicons name={def.icon as any} size={26} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text
              style={[s.cardLabel, { color: colors.text }]}
              numberOfLines={1}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {def.label}
            </Text>
            <Text
              style={[s.cardDesc, { color: colors.textSecondary }]}
              numberOfLines={2}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {def.desc}
            </Text>
          </View>
          {active && (
            <Ionicons name="checkmark-circle" size={22} color={accentColor} />
          )}
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1 },
  nav: {
    flexDirection: "row",
    alignItems: "center",
    height: 48,
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.sm,
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.xs,
    minWidth: 80,
  },
  backLabel: {
    fontSize: FontSize.md,
    fontFamily: Fonts.regular,
    marginLeft: 2,
  },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
  },
  navRight: { minWidth: 80 },

  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: 140,
  },
  heading: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.bold,
    marginBottom: 6,
  },
  sub: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    lineHeight: 20,
    marginBottom: Spacing.lg,
  },
  groupHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: Spacing.sm,
    paddingLeft: 4,
  },
  groupLabel: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.6,
  },

  grid: { gap: 12 },

  cardWrap: { width: "100%" },
  card: {
    borderRadius: Radius.card,
    overflow: "hidden",
  },

  // Swatch area
  swatch: {
    height: 80,
    padding: 12,
    gap: 6,
    justifyContent: "flex-start",
  },
  swatchBar: {
    height: 18,
    borderRadius: 6,
    width: "40%",
  },
  swatchChip: {
    height: 10,
    borderRadius: 5,
    width: "28%",
    borderWidth: 1,
  },
  swatchLine: {
    height: 5,
    borderRadius: 3,
    width: "70%",
  },
  swatchLineShort: {
    height: 5,
    borderRadius: 3,
    width: "45%",
  },
  swatchDot: {
    position: "absolute",
    right: 14,
    bottom: 12,
    width: 28,
    height: 28,
    borderRadius: 14,
    opacity: 0.9,
  },

  // Info row
  cardBody: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    gap: 10,
  },
  cardEmoji: {
    fontSize: FontSize.title1,
    lineHeight: 30,
  },
  cardLabel: {
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
    marginBottom: 2,
  },
  cardDesc: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    lineHeight: 17,
  },

  // Custom accent card
  accentCard: {
    flexDirection: "row",
    alignItems: "center",
    padding: Spacing.md,
    borderRadius: Radius.lg,
    borderWidth: 1,
    ...Shadow.sm,
  },
  accentSwatch: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  accentLabel: {
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
    marginBottom: 6,
  },
  hexRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  hexHash: {
    fontSize: FontSize.md,
    fontFamily: Fonts.bold,
  },
  hexInput: {
    flex: 1,
    height: 38,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 10,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    letterSpacing: 1,
  },
  clearAccentBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
