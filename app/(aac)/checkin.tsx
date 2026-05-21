import React, { useState, useCallback, useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import {
  Spacing,
  FontSize,
  Radius,
  Fonts,
  Shadow,
  MaxFontScale,
} from "@/constants/theme";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import NavBar from "@/components/NavBar";

interface CheckItem {
  key: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  group: string;
}

const CHECK_ITEMS: CheckItem[] = [
  // Physical
  {
    key: "pain",
    label: "I have pain",
    icon: "flash",
    color: "#FF453A",
    group: "Physical",
  },
  {
    key: "hungry",
    label: "I am hungry",
    icon: "restaurant",
    color: "#FF9F0A",
    group: "Physical",
  },
  {
    key: "thirsty",
    label: "I am thirsty",
    icon: "water",
    color: "#5AC8FA",
    group: "Physical",
  },
  {
    key: "tired",
    label: "I am tired",
    icon: "moon",
    color: "#BF5AF2",
    group: "Physical",
  },
  {
    key: "cold",
    label: "I am cold",
    icon: "snow",
    color: "#64D2FF",
    group: "Physical",
  },
  {
    key: "hot",
    label: "I am hot",
    icon: "flame",
    color: "#FF6B35",
    group: "Physical",
  },
  {
    key: "toilet",
    label: "I need the toilet",
    icon: "water",
    color: "#30D158",
    group: "Physical",
  },
  {
    key: "sick",
    label: "I feel sick",
    icon: "medkit",
    color: "#FF453A",
    group: "Physical",
  },
  // Emotional
  {
    key: "happy",
    label: "I feel happy",
    icon: "happy",
    color: "#30D158",
    group: "Emotional",
  },
  {
    key: "sad",
    label: "I feel sad",
    icon: "sad",
    color: "#007AFF",
    group: "Emotional",
  },
  {
    key: "angry",
    label: "I feel angry",
    icon: "flame",
    color: "#FF453A",
    group: "Emotional",
  },
  {
    key: "scared",
    label: "I feel scared",
    icon: "alert-circle",
    color: "#FF9F0A",
    group: "Emotional",
  },
  {
    key: "anxious",
    label: "I feel anxious",
    icon: "pulse",
    color: "#BF5AF2",
    group: "Emotional",
  },
  {
    key: "calm",
    label: "I feel calm",
    icon: "leaf",
    color: "#34C759",
    group: "Emotional",
  },
  {
    key: "lonely",
    label: "I feel lonely",
    icon: "person",
    color: "#5E5CE6",
    group: "Emotional",
  },
  {
    key: "loved",
    label: "I feel loved",
    icon: "heart",
    color: "#FF2D55",
    group: "Emotional",
  },
  // Sensory
  {
    key: "too_loud",
    label: "It is too loud",
    icon: "volume-high",
    color: "#FF9F0A",
    group: "Sensory",
  },
  {
    key: "too_bright",
    label: "It is too bright",
    icon: "sunny",
    color: "#FFCC00",
    group: "Sensory",
  },
  {
    key: "need_quiet",
    label: "I need quiet",
    icon: "volume-mute",
    color: "#5AC8FA",
    group: "Sensory",
  },
  {
    key: "need_break",
    label: "I need a break",
    icon: "pause-circle",
    color: "#BF5AF2",
    group: "Sensory",
  },
  {
    key: "need_hug",
    label: "I need a hug",
    icon: "heart-circle",
    color: "#FF2D55",
    group: "Sensory",
  },
  {
    key: "need_space",
    label: "I need space",
    icon: "expand",
    color: "#8E8E93",
    group: "Sensory",
  },
  // Needs
  {
    key: "need_help",
    label: "I need help",
    icon: "hand-left",
    color: "#007AFF",
    group: "Needs",
  },
  {
    key: "need_meds",
    label: "I need my medication",
    icon: "medical",
    color: "#64D2FF",
    group: "Needs",
  },
  {
    key: "need_move",
    label: "I need to move",
    icon: "walk",
    color: "#30D158",
    group: "Needs",
  },
  {
    key: "need_sleep",
    label: "I need to sleep",
    icon: "bed",
    color: "#BF5AF2",
    group: "Needs",
  },
  {
    key: "something_wrong",
    label: "Something is wrong",
    icon: "warning",
    color: "#FF453A",
    group: "Needs",
  },
  {
    key: "all_good",
    label: "I am all good!",
    icon: "checkmark-circle",
    color: "#30D158",
    group: "Needs",
  },
];

const GROUPS = ["Physical", "Emotional", "Sensory", "Needs"];

export default function CheckInScreen() {
  const styles = useStyles();

  const session = useAppStore((s) => s.session);
  const speak = useAppStore((s) => s.speak);
  const { colors } = useTheme();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [submitted, setSubmitted] = useState(false);
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        prompt: { color: colors.text },
        groupTitle: { color: colors.textSecondary },
        card: { backgroundColor: colors.surface, borderColor: colors.border },
        cardLabel: { color: colors.text },
        checkBadge: { backgroundColor: colors.white },
        submitBtn: { backgroundColor: colors.secondary },
        submitBtnText: { color: colors.white },
        successCircle: { backgroundColor: colors.secondary },
        successTitle: { color: colors.text },
        successSub: { color: colors.textSecondary },
        doneBtn: { backgroundColor: colors.primary },
      }),
    [colors],
  );

  const toggle = useCallback((key: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }, []);

  const handleSpeak = useCallback(
    (text: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      speak(text);
    },
    [speak],
  );

  const handleSubmit = useCallback(async () => {
    if (selected.size === 0) {
      toast.error("Select at least one item", {
        description: "Tap the cards that describe how you feel.",
      });
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const userId = session?.user.id;
    if (userId) {
      const items = CHECK_ITEMS.filter((c) => selected.has(c.key));
      const summary = items.map((c) => c.label).join(", ");
      // Log to emotion_logs for tracking
      for (const item of items) {
        await supabase.from("emotion_logs").insert({
          user_id: userId,
          emotion: item.label,
          intensity: 3,
          note: `Daily check-in: ${item.group}`,
        });
      }
      // Speak summary aloud
      speak(summary);
    }
    setSubmitted(true);
  }, [selected, session?.user.id, speak]);

  if (submitted) {
    return (
      <SafeAreaView
        style={[styles.container, themed.container]}
        edges={["bottom"]}
      >
        <NavBar title="Daily Check-in" />
        <View style={styles.successWrap}>
          <View style={[styles.successCircle, themed.successCircle]}>
            <Ionicons name="checkmark" size={48} color={colors.white} />
          </View>
          <Text
            style={[styles.successTitle, themed.successTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Check-in Complete
          </Text>
          <Text
            style={[styles.successSub, themed.successSub]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Your responses have been saved. Your carer can review them.
          </Text>
          <TouchableOpacity
            style={[styles.doneBtn, themed.doneBtn]}
            onPress={() =>
              router.canGoBack() ? router.back() : router.replace("/(aac)/more")
            }
          >
            <Text
              style={styles.doneBtnText}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Done
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom"]}
    >
      <NavBar title="Daily Check-in" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[styles.prompt, themed.prompt]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Tap everything that is true right now
        </Text>

        {GROUPS.map((group) => {
          const items = CHECK_ITEMS.filter((c) => c.group === group);
          return (
            <View key={group} style={styles.groupSection}>
              <Text
                style={[styles.groupTitle, themed.groupTitle]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {group.toUpperCase()}
              </Text>
              <View style={styles.cardGrid}>
                {items.map((item) => {
                  const active = selected.has(item.key);
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.card,
                        themed.card,
                        active && {
                          backgroundColor: item.color,
                          borderColor: item.color,
                        },
                      ]}
                      onPress={() => toggle(item.key)}
                      onLongPress={() => handleSpeak(item.label)}
                      accessibilityRole="checkbox"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={item.label}
                      accessibilityHint="Long press to hear this spoken aloud"
                      activeOpacity={0.8}
                    >
                      <Ionicons
                        name={item.icon}
                        size={28}
                        color={active ? colors.white : item.color}
                      />
                      <Text
                        style={[
                          styles.cardLabel,
                          themed.cardLabel,
                          active && { color: colors.white },
                        ]}
                        numberOfLines={2}
                        adjustsFontSizeToFit
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {item.label}
                      </Text>
                      {active && (
                        <View style={[styles.checkBadge, themed.checkBadge]}>
                          <Ionicons
                            name="checkmark"
                            size={12}
                            color={item.color}
                          />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })}

        {/* Submit button */}
        <TouchableOpacity
          style={[
            styles.submitBtn,
            themed.submitBtn,
            selected.size === 0 && { opacity: 0.5 },
          ]}
          onPress={handleSubmit}
          disabled={selected.size === 0}
          accessibilityRole="button"
          accessibilityLabel="Submit check-in"
        >
          <Ionicons name="checkmark-circle" size={22} color={colors.white} />
          <Text
            style={[styles.submitBtnText, themed.submitBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Submit Check-in ({selected.size})
          </Text>
        </TouchableOpacity>

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },

        scroll: { paddingBottom: 140 },
        prompt: {
          fontSize: FontSize.xl,
          fontFamily: Fonts.bold,
          color: colors.text,
          textAlign: "center",
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.lg,
          paddingBottom: Spacing.md,
        },

        groupSection: {
          marginBottom: Spacing.md,
          paddingHorizontal: Spacing.md,
        },
        groupTitle: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.semibold,
          color: colors.textSecondary,
          letterSpacing: 0.6,
          marginBottom: Spacing.xs,
          paddingHorizontal: Spacing.xs,
        },
        cardGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: Spacing.sm,
        },
        card: {
          width: "47%",
          flexGrow: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          backgroundColor: colors.surface,
          borderRadius: Radius.card,
          borderWidth: 1.5,
          borderColor: colors.border,
          paddingVertical: Spacing.md,
          paddingHorizontal: Spacing.md,
          minHeight: 64,
          position: "relative",
          ...Shadow.sm,
        },
        cardLabel: {
          flex: 1,
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
          color: colors.text,
        },
        checkBadge: {
          position: "absolute",
          top: -4,
          right: -4,
          width: 22,
          height: 22,
          borderRadius: 11,
          backgroundColor: colors.white,
          justifyContent: "center",
          alignItems: "center",
          ...Shadow.sm,
        },

        submitBtn: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: Spacing.sm,
          backgroundColor: colors.secondary,
          borderRadius: Radius.lg,
          marginHorizontal: Spacing.md,
          marginTop: Spacing.lg,
          paddingVertical: Spacing.md,
          minHeight: 56,
          ...Shadow.md,
        },
        submitBtnText: {
          color: colors.white,
          fontSize: FontSize.xl,
          fontFamily: Fonts.bold,
        },

        // Success state
        successWrap: {
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: Spacing.xl,
        },
        successCircle: {
          width: 96,
          height: 96,
          borderRadius: 48,
          backgroundColor: colors.secondary,
          justifyContent: "center",
          alignItems: "center",
          marginBottom: Spacing.lg,
          ...Shadow.lg,
        },
        successTitle: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginBottom: Spacing.sm,
        },
        successSub: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          textAlign: "center",
          lineHeight: 24,
          marginBottom: Spacing.xl,
        },
        doneBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          paddingVertical: Spacing.sm + 2,
          paddingHorizontal: Spacing.xl,
          ...Shadow.md,
        },
        doneBtnText: {
          color: colors.white,
          fontSize: FontSize.lg,
          fontFamily: Fonts.bold,
        },
      }),
    [colors],
  );
}
