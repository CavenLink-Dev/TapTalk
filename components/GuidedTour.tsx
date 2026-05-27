/**
 * GuidedTour - one shot welcome walkthrough shown to brand new users
 * immediately after they finish the registration flow.
 *
 * Five swipeable slides. Each slide pairs a title and short description
 * with a stylised preview of the feature it introduces (speak bar, tiles,
 * folders, plus button, more tab). Tapping outside the cards does nothing
 * so users cannot dismiss by accident.
 *
 * Strict house rules respected:
 *   - No emojis in any copy
 *   - No em or en dashes in any copy
 *   - Reduce Motion gated
 *   - Large tap targets, full width primary CTA
 */

import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  Easing,
  Platform,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { SafeAreaView } from "react-native-safe-area-context";

import IOSButton from "@/components/IOSButton";
import IOSPressable from "@/components/IOSPressable";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { Duration, Spring } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useTheme } from "@/lib/theme";

const { width: SW } = Dimensions.get("window");

type IoniconName = keyof typeof Ionicons.glyphMap;

interface TourSlide {
  key: string;
  icon: IoniconName;
  accent: string;
  title: string;
  body: string;
  preview: "speakBar" | "tiles" | "folder" | "plus" | "moreTab" | "keyboard";
}

const SLIDES: TourSlide[] = [
  {
    key: "intro",
    icon: "sparkles",
    accent: "#2541E6",
    title: "Welcome to TapTalk",
    body: "A friendly way to say what you mean. Tap pictures, build a sentence, hear it spoken out loud.",
    preview: "tiles",
  },
  {
    key: "speak-bar",
    icon: "volume-high",
    accent: "#0A84FF",
    title: "The Speak Bar",
    body: "Each tile you tap becomes a word up here. Press Speak when your sentence is ready.",
    preview: "speakBar",
  },
  {
    key: "folders",
    icon: "folder-open",
    accent: "#FD7E14",
    title: "Folders Inside Folders",
    body: "Open Food, then Dessert, then tap Ice Cream. Breadcrumbs at the top show where you are.",
    preview: "folder",
  },
  {
    key: "type",
    icon: "keypad",
    accent: "#12B886",
    title: "Type and Predict",
    body: "Use the Type tab to write with autocorrect and next word suggestions while you type.",
    preview: "keyboard",
  },
  {
    key: "my-plan",
    icon: "calendar",
    accent: "#7048E8",
    title: "My Plan",
    body: "Build your day with morning and bedtime routines. Turn on Remind me for a gentle nudge.",
    preview: "moreTab",
  },
];

interface Props {
  onClose: () => void;
}

export default function GuidedTour({ onClose }: Props) {
  const { colors, scheme } = useTheme();
  const reduceMotion = useReduceMotion();
  const isDark = scheme === "dark";
  const [index, setIndex] = useState(0);

  const slide = SLIDES[index];
  const isLast = index === SLIDES.length - 1;

  // Backdrop fade
  const backdrop = useRef(new Animated.Value(0)).current;
  // Card entrance
  const cardY = useRef(new Animated.Value(40)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  // Slide cross fade
  const slideFade = useRef(new Animated.Value(1)).current;
  const slideY = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      backdrop.setValue(1);
      cardY.setValue(0);
      cardOpacity.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(backdrop, {
        toValue: 1,
        duration: Duration.medium,
        useNativeDriver: true,
      }),
      Animated.spring(cardY, {
        toValue: 0,
        useNativeDriver: true,
        ...Spring.smooth,
      }),
      Animated.timing(cardOpacity, {
        toValue: 1,
        duration: Duration.slow,
        useNativeDriver: true,
      }),
    ]).start();
  }, [reduceMotion, backdrop, cardY, cardOpacity]);

  const animateToIndex = (next: number) => {
    if (reduceMotion) {
      setIndex(next);
      return;
    }
    Animated.parallel([
      Animated.timing(slideFade, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      }),
      Animated.timing(slideY, {
        toValue: -12,
        duration: 160,
        useNativeDriver: true,
        easing: Easing.out(Easing.cubic),
      }),
    ]).start(() => {
      setIndex(next);
      slideY.setValue(12);
      Animated.parallel([
        Animated.timing(slideFade, {
          toValue: 1,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.spring(slideY, {
          toValue: 0,
          useNativeDriver: true,
          ...Spring.smooth,
        }),
      ]).start();
    });
  };

  const dismiss = () => {
    Animated.parallel([
      Animated.timing(backdrop, {
        toValue: 0,
        duration: 240,
        useNativeDriver: true,
      }),
      Animated.timing(cardOpacity, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(cardY, {
        toValue: 30,
        duration: 220,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const handleNext = () => {
    Haptics.selectionAsync();
    if (isLast) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      dismiss();
      return;
    }
    animateToIndex(index + 1);
  };

  const handleBack = () => {
    if (index === 0) return;
    Haptics.selectionAsync();
    animateToIndex(index - 1);
  };

  const handleSkip = () => {
    Haptics.selectionAsync();
    dismiss();
  };

  const cardBg = isDark ? "rgba(15,18,32,0.94)" : "rgba(255,255,255,0.96)";
  const cardBorder = isDark ? "rgba(255,255,255,0.10)" : "rgba(60,60,67,0.14)";
  const stageBg = isDark ? "rgba(255,255,255,0.04)" : "rgba(37,65,230,0.06)";

  return (
    <View
      style={StyleSheet.absoluteFillObject}
      pointerEvents="auto"
      testID="guided-tour-root"
    >
      {/* Backdrop */}
      <Animated.View
        style={[StyleSheet.absoluteFillObject, { opacity: backdrop }]}
        pointerEvents="none"
      >
        {Platform.OS !== "web" ? (
          <BlurView
            intensity={isDark ? 60 : 36}
            tint={
              isDark
                ? "systemUltraThinMaterialDark"
                : "systemUltraThinMaterialLight"
            }
            style={StyleSheet.absoluteFillObject}
          />
        ) : null}
        <View
          style={[
            StyleSheet.absoluteFillObject,
            {
              backgroundColor: isDark
                ? "rgba(5,8,16,0.55)"
                : "rgba(15,20,40,0.32)",
            },
          ]}
        />
      </Animated.View>

      <SafeAreaView
        style={styles.safe}
        edges={["top", "bottom", "left", "right"]}
      >
        {/* Top right skip */}
        <View style={styles.topRow}>
          <IOSPressable
            onPress={handleSkip}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel="Skip the tour"
            style={[
              styles.skipBtn,
              {
                backgroundColor: isDark
                  ? "rgba(255,255,255,0.10)"
                  : "rgba(0,0,0,0.06)",
              },
            ]}
            testID="guided-tour-skip"
          >
            <Text
              style={[styles.skipLabel, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              Skip
            </Text>
          </IOSPressable>
        </View>

        <Animated.View
          style={[
            styles.card,
            {
              backgroundColor: cardBg,
              borderColor: cardBorder,
              opacity: cardOpacity,
              transform: [{ translateY: cardY }],
            },
            Shadow.lg,
          ]}
          testID="guided-tour-card"
        >
          {/* Slide stage */}
          <Animated.View
            style={[
              styles.stage,
              {
                backgroundColor: stageBg,
                opacity: slideFade,
                transform: [{ translateY: slideY }],
              },
            ]}
          >
            <SlidePreview
              kind={slide.preview}
              accent={slide.accent}
              isDark={isDark}
            />
            <View
              style={[
                styles.iconBadge,
                { backgroundColor: slide.accent },
                Shadow.md,
              ]}
            >
              <Ionicons name={slide.icon} size={22} color="#FFFFFF" />
            </View>
          </Animated.View>

          {/* Copy */}
          <Animated.View
            style={{ opacity: slideFade, transform: [{ translateY: slideY }] }}
          >
            <Text
              style={[styles.title, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.display}
              testID="guided-tour-title"
            >
              {slide.title}
            </Text>
            <Text
              style={[styles.body, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {slide.body}
            </Text>
          </Animated.View>

          {/* Dots */}
          <View style={styles.dotsRow}>
            {SLIDES.map((s, i) => (
              <View
                key={s.key}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      i === index
                        ? slide.accent
                        : isDark
                          ? "rgba(255,255,255,0.20)"
                          : "rgba(30,34,53,0.18)",
                    width: i === index ? 22 : 6,
                  },
                ]}
              />
            ))}
          </View>

          {/* Dock */}
          <View style={styles.dock}>
            {index > 0 ? (
              <IOSPressable
                onPress={handleBack}
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel="Previous step"
                style={styles.backBtn}
                testID="guided-tour-back"
              >
                <Ionicons
                  name="chevron-back"
                  size={18}
                  color={colors.primary}
                />
                <Text
                  style={[styles.backLabel, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Back
                </Text>
              </IOSPressable>
            ) : (
              <View style={styles.backBtn} />
            )}

            <View style={styles.nextWrap}>
              <IOSButton
                title={isLast ? "Got it" : "Next"}
                onPress={handleNext}
                variant="filled"
                size="md"
                iconRight={isLast ? "checkmark" : "arrow-forward"}
                accessibilityLabel={isLast ? "Finish the tour" : "Next step"}
                testID="guided-tour-next"
              />
            </View>
          </View>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

// ── Slide preview shapes ─────────────────────────────────────────────────────
// Each preview renders a simplified, stylised mock of the real UI element
// the slide is describing. Pure View / Text, no real data needed.

function SlidePreview({
  kind,
  accent,
  isDark,
}: {
  kind: TourSlide["preview"];
  accent: string;
  isDark: boolean;
}) {
  const tileBg = isDark ? "rgba(255,255,255,0.08)" : "#FFFFFF";
  const tileBorder = isDark ? "rgba(255,255,255,0.12)" : "rgba(37,65,230,0.18)";
  const barBg = isDark ? "rgba(255,255,255,0.06)" : "#FFFFFF";
  const chipBg = isDark ? "rgba(255,255,255,0.10)" : "rgba(37,65,230,0.10)";
  const chipText = isDark ? "#FFFFFF" : "#1E2235";

  if (kind === "speakBar") {
    return (
      <View style={styles.previewWrap}>
        <View
          style={[
            styles.previewBar,
            { backgroundColor: barBg, borderColor: tileBorder },
          ]}
        >
          {["I", "want", "apple"].map((w) => (
            <View key={w} style={[styles.chip, { backgroundColor: chipBg }]}>
              <Text
                style={[styles.chipText, { color: chipText }]}
                maxFontSizeMultiplier={1.2}
              >
                {w}
              </Text>
            </View>
          ))}
          <View style={{ flex: 1 }} />
          <View style={[styles.speakBtn, { backgroundColor: accent }]}>
            <Ionicons name="volume-high" size={16} color="#FFFFFF" />
            <Text style={styles.speakLabel} maxFontSizeMultiplier={1}>
              Speak
            </Text>
          </View>
        </View>
      </View>
    );
  }

  if (kind === "tiles") {
    const tiles: { label: string; icon: IoniconName; tone: string }[] = [
      { label: "I", icon: "person", tone: "#2541E6" },
      { label: "want", icon: "heart", tone: "#FF3B30" },
      { label: "eat", icon: "restaurant", tone: "#F59F00" },
      { label: "play", icon: "game-controller", tone: "#12B886" },
      { label: "go", icon: "walk", tone: "#7048E8" },
      { label: "home", icon: "home", tone: "#15AABF" },
    ];
    return (
      <View style={styles.previewWrap}>
        <View style={styles.tilesGrid}>
          {tiles.map((t) => (
            <View
              key={t.label}
              style={[
                styles.tile,
                { backgroundColor: tileBg, borderColor: tileBorder },
              ]}
            >
              <Ionicons name={t.icon} size={22} color={t.tone} />
              <Text
                style={[styles.tileLabel, { color: chipText }]}
                maxFontSizeMultiplier={1}
              >
                {t.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (kind === "folder") {
    return (
      <View style={styles.previewWrap}>
        <View style={[styles.crumbRow, { borderColor: tileBorder }]}>
          {["Home", "Food", "Dessert"].map((crumb) => (
            <Text
              key={crumb}
              style={[styles.crumbText, { color: accent }]}
              numberOfLines={1}
            >
              {crumb}
            </Text>
          ))}
        </View>
        <View style={styles.tilesGrid}>
          {[
            {
              label: "Ice Cream",
              icon: "ice-cream" as IoniconName,
              tone: "#F59F00",
            },
            { label: "Cake", icon: "cafe" as IoniconName, tone: "#FD7E14" },
            {
              label: "Cookie",
              icon: "restaurant" as IoniconName,
              tone: "#7048E8",
            },
          ].map((t) => (
            <View
              key={t.label}
              style={[
                styles.tile,
                { backgroundColor: tileBg, borderColor: tileBorder },
              ]}
            >
              <Ionicons name={t.icon} size={22} color={t.tone} />
              <Text
                style={[styles.tileLabel, { color: chipText }]}
                maxFontSizeMultiplier={1}
              >
                {t.label}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (kind === "keyboard") {
    return (
      <View style={styles.previewWrap}>
        <View
          style={[
            styles.previewBar,
            { backgroundColor: barBg, borderColor: tileBorder, minHeight: 72 },
          ]}
        >
          <Text
            style={[styles.chipText, { color: chipText, flex: 1 }]}
            maxFontSizeMultiplier={1.2}
          >
            I want apple
          </Text>
        </View>
        <View style={styles.suggestRow}>
          {["and", "to", "please"].map((w) => (
            <View key={w} style={[styles.chip, { backgroundColor: chipBg }]}>
              <Text
                style={[styles.chipText, { color: chipText }]}
                maxFontSizeMultiplier={1}
              >
                {w}
              </Text>
            </View>
          ))}
        </View>
      </View>
    );
  }

  if (kind === "plus") {
    return (
      <View style={styles.previewWrap}>
        <View style={styles.tilesGrid}>
          {["Mum", "Dad", "School"].map((label) => (
            <View
              key={label}
              style={[
                styles.tile,
                { backgroundColor: tileBg, borderColor: tileBorder },
              ]}
            >
              <Ionicons name="image" size={22} color={accent} />
              <Text
                style={[styles.tileLabel, { color: chipText }]}
                maxFontSizeMultiplier={1}
              >
                {label}
              </Text>
            </View>
          ))}
        </View>
        <View style={[styles.fab, { backgroundColor: accent }, Shadow.lg]}>
          <Ionicons name="add" size={28} color="#FFFFFF" />
        </View>
      </View>
    );
  }

  // moreTab / My Plan
  const tabs: { label: string; icon: IoniconName }[] = [
    { label: "Talk", icon: "chatbubbles" },
    { label: "Type", icon: "keypad" },
    { label: "My Plan", icon: "calendar" },
    { label: "More", icon: "apps" },
  ];
  return (
    <View style={styles.previewWrap}>
      <View
        style={[
          styles.tabBar,
          { backgroundColor: barBg, borderColor: tileBorder },
        ]}
      >
        {tabs.map((t, i) => {
          const active = i === 2;
          return (
            <View key={t.label} style={styles.tabItem}>
              {active ? (
                <View
                  style={[styles.tabIndicator, { backgroundColor: accent }]}
                />
              ) : null}
              <Ionicons
                name={t.icon}
                size={20}
                color={
                  active
                    ? accent
                    : isDark
                      ? "rgba(255,255,255,0.45)"
                      : "rgba(30,34,53,0.45)"
                }
              />
              <Text
                style={[
                  styles.tabLabel,
                  {
                    color: active
                      ? accent
                      : isDark
                        ? "rgba(255,255,255,0.50)"
                        : "rgba(30,34,53,0.50)",
                  },
                ]}
                maxFontSizeMultiplier={1}
              >
                {t.label}
              </Text>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: "space-between",
  },

  topRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingTop: Spacing.sm,
  },
  skipBtn: {
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
  },
  skipLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  card: {
    marginBottom: Spacing.md,
    padding: Spacing.lg,
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
  },

  // Stage holds the preview and its overlapping icon badge
  stage: {
    height: 200,
    borderRadius: 20,
    marginBottom: Spacing.lg,
    overflow: "hidden",
    padding: Spacing.md,
    justifyContent: "center",
  },
  iconBadge: {
    position: "absolute",
    top: -14,
    right: 16,
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },

  title: {
    fontSize: FontSize.title2,
    fontFamily: Fonts.heavy,
    letterSpacing: -0.5,
    marginBottom: Spacing.xs,
    textAlign: "left",
  },
  body: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    lineHeight: 22,
    textAlign: "left",
  },

  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: Spacing.lg,
    marginBottom: Spacing.md,
  },
  dot: { height: 6, borderRadius: 3 },

  dock: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 12,
    paddingRight: 10,
    minWidth: 80,
  },
  backLabel: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
    marginLeft: 2,
  },
  nextWrap: { flex: 1, maxWidth: 200, marginLeft: Spacing.md },

  // ── Preview shapes ──
  previewWrap: { flex: 1, justifyContent: "center", alignItems: "stretch" },

  // Speak bar
  previewBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 10,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 10,
  },
  crumbRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    paddingBottom: 8,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  crumbText: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.semibold,
  },
  suggestRow: {
    flexDirection: "row",
    gap: 6,
    marginTop: 8,
  },
  chipText: { fontSize: 13, fontFamily: Fonts.semibold },
  speakBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
  },
  speakLabel: { color: "#FFFFFF", fontFamily: Fonts.bold, fontSize: 13 },

  // Tiles
  tilesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    justifyContent: "center",
  },
  tile: {
    width: (SW - Spacing.lg * 2 - Spacing.md * 2 - 20) / 3,
    aspectRatio: 1.05,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    position: "relative",
  },
  tileLabel: { fontSize: 12, fontFamily: Fonts.semibold },
  folderDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 6,
    height: 6,
    borderRadius: 3,
  },

  // FAB
  fab: {
    position: "absolute",
    bottom: 8,
    right: 8,
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: "center",
    justifyContent: "center",
  },

  // Tab bar
  tabBar: {
    flexDirection: "row",
    borderRadius: 16,
    paddingVertical: 10,
    borderWidth: StyleSheet.hairlineWidth,
  },
  tabItem: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    paddingTop: 4,
  },
  tabIndicator: {
    position: "absolute",
    top: -10,
    width: 28,
    height: 3,
    borderRadius: 2,
  },
  tabLabel: { fontSize: 11, fontFamily: Fonts.semibold },
});
