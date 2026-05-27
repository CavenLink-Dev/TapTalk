import AppBackground from "@/components/AppBackground";
import NavBar from "@/components/NavBar";
import { Spring } from "@/constants/motion";
import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useRef } from "react";
import {
  Animated,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function dateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function dateLabel(date: Date): { day: string; weekday: string } {
  return {
    day: String(date.getDate()),
    weekday: date.toLocaleDateString(undefined, { weekday: "short" }),
  };
}

function statusLabel(status: "todo" | "done" | "skipped"): string {
  if (status === "done") return "Done";
  if (status === "skipped") return "Skipped";
  return "To do";
}

export default function RoutineScreen() {
  const { colors } = useTheme();
  const reduceMotionOs = useReduceMotion();
  const reduceMotionUser = useAppStore((s) => s.reduceMotionEnabled);
  const reduceMotion = reduceMotionOs || reduceMotionUser;

  const routineTemplates = useAppStore((s) => s.routineTemplates);
  const routineToday = useAppStore((s) => s.routineToday);
  const routineLastTemplateId = useAppStore((s) => s.routineLastTemplateId);
  const routineSyncing = useAppStore((s) => s.routineSyncing);
  const routineSyncError = useAppStore((s) => s.routineSyncError);
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const session = useAppStore((s) => s.session);
  const generateRoutineFromTemplate = useAppStore((s) => s.generateRoutineFromTemplate);
  const toggleRoutineTask = useAppStore((s) => s.toggleRoutineTask);
  const skipRoutineTask = useAppStore((s) => s.skipRoutineTask);
  const resetRoutineDay = useAppStore((s) => s.resetRoutineDay);
  const hydrateRoutinesFromRemote = useAppStore((s) => s.hydrateRoutinesFromRemote);
  const setRoutineReminderEnabled = useAppStore((s) => s.setRoutineReminderEnabled);

  const today = new Date();
  const todayKey = dateKey(today);
  const selectedTemplateId =
    routineToday?.templateId ?? routineLastTemplateId ?? routineTemplates[0]?.id ?? null;
  const selectedTemplate =
    routineTemplates.find((template) => template.id === selectedTemplateId) ??
    routineTemplates[0] ??
    null;

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    hydrateRoutinesFromRemote(userId).catch(() => undefined);
  }, [hydrateRoutinesFromRemote, session?.user?.id]);

  useEffect(() => {
    if (!routineSyncError) return;
    toast.error("Routine sync issue", { description: routineSyncError });
  }, [routineSyncError]);

  useEffect(() => {
    if (!routineToday && selectedTemplate) {
      generateRoutineFromTemplate(selectedTemplate.id, todayKey);
    }
  }, [generateRoutineFromTemplate, routineToday, selectedTemplate, todayKey]);

  useEffect(() => {
    if (!routineToday) return;
    if (routineToday.dateKey !== todayKey) {
      resetRoutineDay(todayKey);
    }
  }, [resetRoutineDay, routineToday, todayKey]);

  const dayStrip = useMemo(() => {
    return Array.from({ length: 7 }).map((_, idx) => {
      const dt = new Date(today);
      dt.setDate(today.getDate() - 3 + idx);
      const key = dateKey(dt);
      const label = dateLabel(dt);
      return { key, ...label };
    });
  }, [today]);

  const doneCount = routineToday?.tasks.filter((task) => task.status === "done").length ?? 0;
  const totalCount = routineToday?.tasks.length ?? 0;

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["bottom", "left", "right"]}
    >
      <AppBackground />
      <NavBar title="My Plan" />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.weekStrip} accessible accessibilityLabel="Week date strip">
          {dayStrip.map((item) => {
            const active = item.key === todayKey;
            return (
              <View
                key={item.key}
                style={[
                  styles.dayPill,
                  {
                    backgroundColor: active ? colors.primary + "24" : colors.surface,
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.weekday,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {item.weekday}
                </Text>
                <Text
                  style={[
                    styles.dayNumber,
                    { color: active ? colors.primary : colors.text },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {item.day}
                </Text>
              </View>
            );
          })}
        </View>

        <View style={styles.templateHeaderRow}>
          <Text
            style={[styles.sectionTitle, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Daily Routine Builder
          </Text>
          {!caregiverLocked && (
            <TouchableOpacity
              style={[
                styles.editRoutineBtn,
                { borderColor: colors.border, backgroundColor: colors.surface },
              ]}
              onPress={() => router.push("/(aac)/routine-edit")}
              accessibilityRole="button"
              accessibilityLabel="Edit routines"
            >
              <Ionicons name="create-outline" size={14} color={colors.primary} />
              <Text
                style={[styles.editRoutineBtnText, { color: colors.primary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Edit routines
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={styles.templateRow}>
          {routineTemplates.map((template) => {
            const active = template.id === selectedTemplateId;
            return (
              <TouchableOpacity
                key={template.id}
                onPress={() => generateRoutineFromTemplate(template.id, todayKey)}
                style={[
                  styles.templatePill,
                  {
                    backgroundColor: active ? template.accent + "2B" : colors.surface,
                    borderColor: active ? template.accent : colors.border,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={`Load routine template ${template.name}`}
              >
                <Text
                  style={[
                    styles.templateText,
                    { color: active ? template.accent : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {template.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {!caregiverLocked && routineTemplates.length === 0 && (
          <TouchableOpacity
            style={[
              styles.emptyRoutineCta,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
            onPress={() => router.push("/(aac)/routine-edit")}
            accessibilityRole="button"
            accessibilityLabel="Create your first custom routine"
          >
            <Ionicons name="add-circle-outline" size={20} color={colors.primary} />
            <Text
              style={[styles.emptyRoutineCtaText, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Create your first custom routine
            </Text>
          </TouchableOpacity>
        )}

        <View
          style={[
            styles.summaryCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <View>
            <Text
              style={[styles.summaryTitle, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Today
            </Text>
            <Text
              style={[styles.summarySub, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {doneCount} of {totalCount} tasks complete
            </Text>
            {routineSyncing && (
              <Text
                style={[styles.summarySub, { color: colors.textMuted }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Syncing plan...
              </Text>
            )}
          </View>
          <View style={styles.summaryActions}>
            <TouchableOpacity
              style={[
                styles.resetBtn,
                { backgroundColor: colors.primary + "18", borderColor: colors.primary + "45" },
              ]}
              onPress={() => resetRoutineDay(todayKey)}
              accessibilityRole="button"
              accessibilityLabel="Reset all tasks for today"
            >
              <Text
                style={[styles.resetBtnText, { color: colors.primary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Reset day
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.resetBtn,
                {
                  backgroundColor:
                    selectedTemplate?.reminderEnabled
                      ? colors.success + "20"
                      : colors.surface,
                  borderColor: selectedTemplate?.reminderEnabled
                    ? colors.success + "66"
                    : colors.border,
                },
              ]}
              onPress={() => {
                if (!selectedTemplate) return;
                setRoutineReminderEnabled(
                  selectedTemplate.id,
                  !(selectedTemplate.reminderEnabled ?? false),
                ).catch((error: any) => {
                  const desc =
                    error?.message ??
                    "Please enable notifications in Settings and try again.";
                  toast.error("Reminder unavailable", {
                    description: desc,
                    action: {
                      label: "Open Settings",
                      onPress: () => {
                        Linking.openSettings().catch(() => undefined);
                      },
                    },
                  });
                });
              }}
              accessibilityRole="button"
              accessibilityLabel="Toggle routine reminder"
            >
              <Text
                style={[
                  styles.resetBtnText,
                  {
                    color: selectedTemplate?.reminderEnabled
                      ? colors.success
                      : colors.textSecondary,
                  },
                ]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                {selectedTemplate?.reminderEnabled ? "Reminder on" : "Remind me"}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.taskList}>
          {(routineToday?.tasks ?? []).map((task, idx) => (
            <RoutineTaskRow
              key={task.id}
              title={task.title}
              detail={task.detail}
              status={task.status}
              accent={selectedTemplate?.accent ?? colors.primary}
              reduceMotion={reduceMotion}
              onToggle={() => toggleRoutineTask(task.id)}
              onSkip={() => skipRoutineTask(task.id)}
              accessibilityLabel={`Task ${idx + 1}: ${task.title}`}
            />
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

function RoutineTaskRow({
  title,
  detail,
  status,
  accent,
  reduceMotion,
  onToggle,
  onSkip,
  accessibilityLabel,
}: {
  title: string;
  detail?: string;
  status: "todo" | "done" | "skipped";
  accent: string;
  reduceMotion: boolean;
  onToggle: () => void;
  onSkip: () => void;
  accessibilityLabel: string;
}) {
  const { colors } = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  const handlePressIn = () => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      ...Spring.press,
    }).start();
  };
  const handlePressOut = () => {
    if (reduceMotion) return;
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      ...Spring.press,
    }).start();
  };

  const badgeBg =
    status === "done"
      ? colors.success + "1F"
      : status === "skipped"
        ? colors.warning + "1F"
        : colors.searchBg;
  const badgeText =
    status === "done"
      ? colors.success
      : status === "skipped"
        ? colors.warning
        : colors.textSecondary;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPress={onToggle}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.taskRow,
          { backgroundColor: colors.surface, borderColor: colors.border },
        ]}
        accessibilityRole="button"
        accessibilityLabel={accessibilityLabel}
        accessibilityHint="Double tap to mark complete or undo completion"
      >
        <View style={[styles.rowAccent, { backgroundColor: accent }]} />
        <View style={styles.taskMain}>
          <Text
            style={[styles.taskTitle, { color: colors.text }]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {title}
          </Text>
          {!!detail && (
            <Text
              style={[styles.taskDetail, { color: colors.textSecondary }]}
              numberOfLines={2}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {detail}
            </Text>
          )}
        </View>
        <View style={styles.rowRight}>
          <View style={[styles.statusBadge, { backgroundColor: badgeBg }]}>
            <Text
              style={[styles.statusText, { color: badgeText }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {statusLabel(status)}
            </Text>
          </View>
          <TouchableOpacity
            onPress={onSkip}
            style={[
              styles.skipBtn,
              {
                borderColor: colors.border,
                backgroundColor:
                  status === "skipped" ? colors.warning + "1A" : colors.surfaceSecondary,
              },
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Toggle skip for ${title}`}
          >
            <Ionicons
              name={status === "skipped" ? "play-forward" : "play-forward-outline"}
              size={16}
              color={status === "skipped" ? colors.warning : colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 160,
    gap: Spacing.md,
  },
  weekStrip: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 6,
  },
  dayPill: {
    minHeight: 52,
    minWidth: 44,
    flex: 1,
    borderRadius: Radius.md,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  weekday: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.caption2,
  },
  dayNumber: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: 4,
  },
  templateHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  editRoutineBtn: {
    minHeight: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  editRoutineBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
  templateRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  templatePill: {
    minHeight: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  templateText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  emptyRoutineCta: {
    minHeight: 56,
    borderRadius: Radius.card,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  emptyRoutineCtaText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  summaryCard: {
    minHeight: 88,
    borderRadius: Radius.card,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  summaryTitle: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.lg,
  },
  summarySub: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  summaryActions: {
    gap: 8,
    alignItems: "flex-end",
  },
  resetBtn: {
    minHeight: 44,
    minWidth: 96,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  resetBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  taskList: {
    gap: 10,
  },
  taskRow: {
    minHeight: 72,
    borderRadius: Radius.card,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    overflow: "hidden",
  },
  rowAccent: {
    width: 6,
    alignSelf: "stretch",
  },
  taskMain: {
    flex: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: 10,
  },
  taskTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  taskDetail: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    marginTop: 2,
  },
  rowRight: {
    alignItems: "flex-end",
    justifyContent: "center",
    gap: 8,
    paddingRight: Spacing.sm,
    paddingVertical: 10,
  },
  statusBadge: {
    minHeight: 28,
    minWidth: 76,
    borderRadius: Radius.full,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 10,
  },
  statusText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
  skipBtn: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    justifyContent: "center",
    alignItems: "center",
  },
});
