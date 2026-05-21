import React, { useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Switch,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import NavBar from "@/components/NavBar";
import { useTheme } from "@/lib/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import {
  Spacing,
  FontSize,
  Radius,
  MIN_TOUCH_TARGET,
  Fonts,
  MaxFontScale,
} from "@/constants/theme";
import {
  CALD_LANGUAGES,
  CaldPrefs,
  loadCaldPrefs,
  saveCaldPrefs,
  t,
} from "@/lib/cald";

export default function LanguageSettingsScreen() {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const [prefs, setPrefs] = useState<CaldPrefs>({
    language: "en",
    acknowledgeCountry: true,
  });
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    loadCaldPrefs().then((p) => {
      setPrefs(p);
      setLoaded(true);
    });
  }, []);

  const update = async (next: CaldPrefs) => {
    setPrefs(next);
    await saveCaldPrefs(next);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        scroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: 140 },
        sectionLabel: {
          color: colors.textMuted,
          fontSize: FontSize.xs,
          fontFamily: Fonts.semibold,
          letterSpacing: 0.5,
          marginBottom: Spacing.sm,
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: "hidden",
        },
        row: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          minHeight: MIN_TOUCH_TARGET,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        rowLast: { borderBottomWidth: 0 },
        rowLabel: { flex: 1 },
        title: {
          color: colors.text,
          fontSize: FontSize.md,
          fontFamily: Fonts.medium,
        },
        native: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          marginTop: 2,
        },
        preview: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          lineHeight: 20,
        },
        previewCard: { padding: Spacing.lg, gap: Spacing.sm },
        previewTitle: {
          color: colors.text,
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
        },
        aocCard: { padding: Spacing.lg, gap: Spacing.sm },
        aocText: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          lineHeight: 20,
        },
        toggleRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          minHeight: MIN_TOUCH_TARGET,
        },
      }),
    [colors],
  );

  if (!loaded) {
    return (
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <NavBar title="Language" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <NavBar title="Language & Plain English" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View>
          <Text
            style={styles.sectionLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            PREFERRED LANGUAGE
          </Text>
          <View style={styles.card}>
            {CALD_LANGUAGES.map((lang, i) => {
              const selected = prefs.language === lang.code;
              return (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.row,
                    i === CALD_LANGUAGES.length - 1 && styles.rowLast,
                  ]}
                  onPress={() => {
                    h.select();
                    update({ ...prefs, language: lang.code });
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ selected }}
                  accessibilityLabel={lang.label}
                >
                  <View style={styles.rowLabel}>
                    <Text
                      style={styles.title}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {lang.label}
                    </Text>
                    {lang.native !== lang.label && (
                      <Text
                        style={styles.native}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {lang.native}
                      </Text>
                    )}
                  </View>
                  {selected && (
                    <Ionicons
                      name="checkmark"
                      size={20}
                      color={colors.primary}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        </View>

        <View>
          <Text
            style={styles.sectionLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            PREVIEW
          </Text>
          <View style={[styles.card, styles.previewCard]}>
            <Text
              style={styles.previewTitle}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {t("ndis.priceGuide.title", prefs.language)}
            </Text>
            <Text
              style={styles.preview}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {t("ndis.priceGuide.intro", prefs.language)}
            </Text>
          </View>
        </View>

        <View>
          <Text
            style={styles.sectionLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            ACKNOWLEDGEMENT OF COUNTRY
          </Text>
          <View style={styles.card}>
            <View style={styles.toggleRow}>
              <Text
                style={[styles.title, { flex: 1 }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Show acknowledgement on launch
              </Text>
              <Switch
                value={prefs.acknowledgeCountry}
                onValueChange={(v) => {
                  h.select();
                  update({ ...prefs, acknowledgeCountry: v });
                }}
                trackColor={{ false: colors.border, true: colors.primary }}
                ios_backgroundColor={colors.border}
                accessibilityLabel="Show acknowledgement of country on app launch"
              />
            </View>
            <View style={styles.aocCard}>
              <Text
                style={styles.aocText}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {t("acknowledgeOfCountry", prefs.language)}
              </Text>
            </View>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
