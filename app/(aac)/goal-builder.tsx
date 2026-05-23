/**
 * app/(aac)/goal-builder.tsx
 * Section 2A - SMART Goal Builder.
 * Browse SA-oriented SMART goal templates by NDIS outcome domain,
 * tap to pre-fill, then save into ndis_goals.
 */

import React, { useCallback, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import {
  Spacing,
  FontSize,
  Fonts,
  Radius,
  MIN_TOUCH_TARGET,
  Shadow,
  MaxFontScale,
} from "@/constants/theme";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import NavBar from "@/components/NavBar";
import SheetGrabber from "@/components/SheetGrabber";
import {
  SA_NDIS_GOAL_TEMPLATES,
  type SmartGoalTemplate,
  type SmartGoalGroup,
} from "@/constants/data";

const HORIZONS: { label: string; months: number }[] = [
  { label: "3 months", months: 3 },
  { label: "6 months", months: 6 },
  { label: "12 months", months: 12 },
];

function addMonths(months: number): string {
  const d = new Date();
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

export default function GoalBuilderScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const haptics = useAppHaptics();

  const [picked, setPicked] = useState<{
    group: SmartGoalGroup;
    tpl: SmartGoalTemplate;
  } | null>(null);
  const [customMode, setCustomMode] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<string>("");
  const [horizon, setHorizon] = useState<number>(6);
  const [saving, setSaving] = useState(false);

  const showSheet = picked != null || customMode;

  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        intro: { backgroundColor: colors.surface, borderColor: colors.border },
        introTitle: { color: colors.text },
        introBody: { color: colors.textSecondary },
        domainHeader: { color: colors.text },
        iconWrap: { backgroundColor: colors.surfaceSecondary },
        tplCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        tplTitle: { color: colors.text },
        tplBody: { color: colors.textSecondary },
        chevron: { color: colors.textMuted },
        customBtn: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        customLabel: { color: colors.text },
        sheet: { backgroundColor: colors.background },
        sheetTitle: { color: colors.text },
        sheetLabel: { color: colors.textSecondary },
        input: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
          color: colors.text,
        },
        chip: { backgroundColor: colors.surface, borderColor: colors.border },
        chipActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        chipText: { color: colors.text },
        chipTextActive: { color: "#FFFFFF" },
        cancelBtn: { borderColor: colors.border },
        cancelText: { color: colors.textSecondary },
        saveBtn: { backgroundColor: colors.primary },
        saveText: { color: "#FFFFFF" },
      }),
    [colors],
  );

  const openTemplate = useCallback(
    (group: SmartGoalGroup, tpl: SmartGoalTemplate) => {
      haptics.tap();
      setPicked({ group, tpl });
      setCustomMode(false);
      setTitle(tpl.title);
      setDescription(tpl.description);
      setCategory(group.domain);
      setHorizon(6);
    },
    [haptics],
  );

  const openCustom = useCallback(() => {
    haptics.tap();
    setPicked(null);
    setCustomMode(true);
    setTitle("");
    setDescription("");
    setCategory("");
    setHorizon(6);
  }, [haptics]);

  const closeSheet = useCallback(() => {
    setPicked(null);
    setCustomMode(false);
    setTitle("");
    setDescription("");
    setCategory("");
  }, []);

  const save = useCallback(async () => {
    if (!session?.user.id) {
      toast.error("Not signed in", {
        description: "Please sign in to save goals.",
      });
      return;
    }
    if (!title.trim()) {
      toast.error("Title required", {
        description: "Please give your goal a short title.",
      });
      return;
    }
    setSaving(true);
    const { error } = await supabase.from("ndis_goals").insert({
      user_id: session.user.id,
      title: title.trim(),
      description: description.trim() || null,
      category: category || null,
      target_date: addMonths(horizon),
      progress: 0,
      status: "active",
    });
    setSaving(false);
    if (error) {
      haptics.error();
      toast.error("Could not save", { description: error.message });
      return;
    }
    haptics.success();
    closeSheet();
    toast.success("Goal saved", {
      description: "Your SMART goal has been added to your NDIS plan.",
    });
    router.replace("/(aac)/ndis");
  }, [
    session?.user.id,
    title,
    description,
    category,
    horizon,
    haptics,
    closeSheet,
  ]);

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom"]}
    >
      <NavBar title="SMART Goal Builder" />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.intro, themed.intro]}>
          <Text
            style={[styles.introTitle, themed.introTitle]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            What is a SMART goal?
          </Text>
          <Text
            style={[styles.introBody, themed.introBody]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Specific · Measurable · Achievable · Relevant · Time-bound. Tap a
            template to pre-fill, or build your own from scratch.
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.customBtn, themed.customBtn]}
          onPress={openCustom}
          accessibilityRole="button"
          accessibilityLabel="Build a custom goal"
        >
          <Ionicons
            name="add-circle-outline"
            size={22}
            color={colors.primary}
          />
          <Text
            style={[styles.customLabel, themed.customLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Build a custom goal
          </Text>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {SA_NDIS_GOAL_TEMPLATES.map((group) => (
          <View key={group.domain} style={styles.domainSection}>
            <View style={styles.domainHeaderRow}>
              <View style={[styles.iconWrap, themed.iconWrap]}>
                <Ionicons name={group.icon} size={20} color={group.color} />
              </View>
              <Text
                style={[styles.domainHeader, themed.domainHeader]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {group.domain}
              </Text>
            </View>
            {group.templates.map((tpl) => (
              <TouchableOpacity
                key={tpl.title}
                style={[styles.tplCard, themed.tplCard]}
                onPress={() => openTemplate(group, tpl)}
                accessibilityRole="button"
                accessibilityLabel={tpl.title}
                accessibilityHint="Pre-fill this template to save as a goal"
              >
                <View style={styles.tplBody}>
                  <Text
                    style={[styles.tplTitle, themed.tplTitle]}
                    numberOfLines={2}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {tpl.title}
                  </Text>
                  <Text
                    style={[styles.tplDesc, themed.tplBody]}
                    numberOfLines={3}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {tpl.description}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </ScrollView>

      <Modal
        visible={showSheet}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={closeSheet}
      >
        <SafeAreaView
          style={[styles.sheet, themed.sheet]}
          edges={["top", "bottom"]}
        >
          <SheetGrabber />
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView
              contentContainerStyle={styles.sheetContent}
              keyboardShouldPersistTaps="handled"
            >
              <Text
                style={[styles.sheetTitle, themed.sheetTitle]}
                accessibilityRole="header"
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {customMode ? "Custom goal" : picked?.group.domain}
              </Text>

              <Text
                style={[styles.sheetLabel, themed.sheetLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Goal title
              </Text>
              <TextInput
                style={[styles.input, themed.input]}
                value={title}
                onChangeText={setTitle}
                placeholder="What do you want to achieve?"
                placeholderTextColor={colors.textMuted}
                multiline
                accessibilityLabel="Goal title"
              />

              <Text
                style={[styles.sheetLabel, themed.sheetLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                SMART description
              </Text>
              <TextInput
                style={[styles.input, themed.input, styles.inputTall]}
                value={description}
                onChangeText={setDescription}
                placeholder="Specific, measurable, time-bound details…"
                placeholderTextColor={colors.textMuted}
                multiline
                accessibilityLabel="SMART description"
              />

              <Text
                style={[styles.sheetLabel, themed.sheetLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Domain
              </Text>
              <View style={styles.chipRow}>
                {SA_NDIS_GOAL_TEMPLATES.map((g) => {
                  const active = category === g.domain;
                  return (
                    <TouchableOpacity
                      key={g.domain}
                      onPress={() => {
                        haptics.select();
                        setCategory(g.domain);
                      }}
                      style={[
                        styles.chip,
                        themed.chip,
                        active && themed.chipActive,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={`Domain ${g.domain}`}
                      accessibilityState={{ selected: active }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          themed.chipText,
                          active && themed.chipTextActive,
                        ]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {g.domain}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text
                style={[styles.sheetLabel, themed.sheetLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Target horizon
              </Text>
              <View style={styles.chipRow}>
                {HORIZONS.map((h) => {
                  const active = horizon === h.months;
                  return (
                    <TouchableOpacity
                      key={h.months}
                      onPress={() => {
                        haptics.select();
                        setHorizon(h.months);
                      }}
                      style={[
                        styles.chip,
                        themed.chip,
                        active && themed.chipActive,
                      ]}
                      accessibilityRole="button"
                      accessibilityLabel={h.label}
                      accessibilityState={{ selected: active }}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          themed.chipText,
                          active && themed.chipTextActive,
                        ]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {h.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.actionRow}>
                <TouchableOpacity
                  style={[styles.cancelBtn, themed.cancelBtn]}
                  onPress={closeSheet}
                  accessibilityRole="button"
                  accessibilityLabel="Cancel"
                >
                  <Text
                    style={[styles.cancelText, themed.cancelText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.saveBtn,
                    themed.saveBtn,
                    saving && { opacity: 0.6 },
                  ]}
                  onPress={save}
                  disabled={saving}
                  accessibilityRole="button"
                  accessibilityLabel="Save goal"
                >
                  {saving ? (
                    <ActivityIndicator color="#FFFFFF" />
                  ) : (
                    <Text
                      style={[styles.saveText, themed.saveText]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      Save goal
                    </Text>
                  )}
                </TouchableOpacity>
              </View>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { padding: Spacing.md, paddingBottom: 140, gap: Spacing.md },

  intro: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    gap: Spacing.xs,
    ...Shadow.sm,
  },
  introTitle: { fontSize: FontSize.headline, fontFamily: Fonts.semibold },
  introBody: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 20,
  },

  customBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: MIN_TOUCH_TARGET,
    ...Shadow.sm,
  },
  customLabel: { flex: 1, fontSize: FontSize.body, fontFamily: Fonts.semibold },

  domainSection: { gap: Spacing.sm },
  domainHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  iconWrap: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  domainHeader: { fontSize: FontSize.title3, fontFamily: Fonts.semibold },

  tplCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    ...Shadow.sm,
  },
  tplBody: { flex: 1, gap: 4 },
  tplTitle: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  tplDesc: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    lineHeight: 18,
  },

  sheet: { flex: 1 },
  sheetContent: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  sheetTitle: {
    fontSize: FontSize.title3,
    fontFamily: Fonts.semibold,
    marginBottom: Spacing.sm,
  },
  sheetLabel: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.semibold,
    marginTop: Spacing.md,
    marginBottom: 4,
  },

  input: {
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    minHeight: MIN_TOUCH_TARGET,
  },
  inputTall: { minHeight: 120, textAlignVertical: "top" },

  chipRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.xs },
  chip: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: 36,
    justifyContent: "center",
  },
  chipText: { fontSize: FontSize.footnote, fontFamily: Fonts.semibold },

  actionRow: { flexDirection: "row", gap: Spacing.sm, marginTop: Spacing.lg },
  cancelBtn: {
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
  },
  cancelText: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  saveBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: Spacing.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: MIN_TOUCH_TARGET,
    ...Shadow.md,
  },
  saveText: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
});

import SuccessAnimation from '@/components/SuccessAnimation';
import ErrorAnimation from '@/components/ErrorAnimation';
import CelebrationBurst from '@/components/CelebrationBurst';