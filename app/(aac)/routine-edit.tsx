import NavBar from "@/components/NavBar";
import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { showActionSheet } from "@/lib/actionSheet";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import {
  type RoutineTemplate,
  type RoutineTemplateTask,
  useAppStore,
} from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type TimeOfDay = "morning" | "afternoon" | "evening" | "night";

const ACCENTS = ["#0A84FF", "#30D158", "#FF9F0A", "#BF5AF2", "#FF453A", "#64D2FF"];
const TIMES: TimeOfDay[] = ["morning", "afternoon", "evening", "night"];

function createTask(title = "", detail = ""): RoutineTemplateTask {
  return {
    id: `task-${Math.random().toString(36).slice(2, 8)}`,
    title,
    detail,
  };
}

function toDisplayTime(hour: number, minute: number): string {
  const hh = hour.toString().padStart(2, "0");
  const mm = minute.toString().padStart(2, "0");
  return `${hh}:${mm}`;
}

function newTemplateDraft(): Omit<RoutineTemplate, "id"> {
  return {
    name: "New routine",
    accent: ACCENTS[0],
    timeOfDay: "morning",
    reminderEnabled: false,
    reminderHour: 8,
    reminderMinute: 0,
    tasks: [createTask("Step 1", "")],
  };
}

export default function RoutineEditScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ templateId?: string }>();
  const routineTemplates = useAppStore((s) => s.routineTemplates);
  const createRoutineTemplate = useAppStore((s) => s.createRoutineTemplate);
  const updateRoutineTemplate = useAppStore((s) => s.updateRoutineTemplate);
  const deleteRoutineTemplate = useAppStore((s) => s.deleteRoutineTemplate);
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Omit<RoutineTemplate, "id">>(newTemplateDraft());
  const [saving, setSaving] = useState(false);

  const selected = useMemo(
    () =>
      selectedId
        ? routineTemplates.find((item) => item.id === selectedId) ?? null
        : null,
    [routineTemplates, selectedId],
  );

  useEffect(() => {
    if (caregiverLocked) {
      router.back();
      return;
    }
    const requestedId = params.templateId;
    if (requestedId && routineTemplates.some((item) => item.id === requestedId)) {
      setSelectedId(requestedId);
      return;
    }
    if (routineTemplates.length > 0) {
      setSelectedId((current) => current ?? routineTemplates[0].id);
      return;
    }
    setSelectedId(null);
  }, [caregiverLocked, params.templateId, routineTemplates, router]);

  useEffect(() => {
    if (selected) {
      setDraft({
        name: selected.name,
        accent: selected.accent,
        timeOfDay: (selected.timeOfDay as TimeOfDay) ?? "morning",
        reminderEnabled: selected.reminderEnabled ?? false,
        reminderHour: selected.reminderHour ?? 8,
        reminderMinute: selected.reminderMinute ?? 0,
        tasks:
          selected.tasks.length > 0
            ? selected.tasks.map((task) => ({ ...task }))
            : [createTask("Step 1", "")],
      });
      return;
    }
    setDraft(newTemplateDraft());
  }, [selected]);

  const onCreate = async () => {
    if (!draft.name.trim()) {
      toast.error("Routine name required");
      return;
    }
    setSaving(true);
    try {
      const id = await createRoutineTemplate({
        ...draft,
        name: draft.name.trim(),
        tasks: draft.tasks.filter((task) => task.title.trim()),
      });
      setSelectedId(id);
      toast.success("Routine created");
    } catch {
      toast.error("Could not create routine");
    } finally {
      setSaving(false);
    }
  };

  const onSave = async () => {
    if (!selectedId) {
      await onCreate();
      return;
    }
    if (!draft.name.trim()) {
      toast.error("Routine name required");
      return;
    }
    setSaving(true);
    try {
      await updateRoutineTemplate(selectedId, {
        ...draft,
        name: draft.name.trim(),
        tasks: draft.tasks.filter((task) => task.title.trim()),
      });
      toast.success("Routine saved");
    } catch {
      toast.error("Could not save routine");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!selectedId) return;
    Alert.alert("Delete routine?", "This routine will be removed for this account.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setSaving(true);
          try {
            await deleteRoutineTemplate(selectedId);
            setSelectedId(null);
            toast.success("Routine deleted");
          } catch {
            toast.error("Could not delete routine");
          } finally {
            setSaving(false);
          }
        },
      },
    ]);
  };

  const setTask = (taskId: string, patch: Partial<RoutineTemplateTask>) => {
    setDraft((current) => ({
      ...current,
      tasks: current.tasks.map((task) =>
        task.id === taskId ? { ...task, ...patch } : task,
      ),
    }));
  };

  const moveTask = (taskId: string, direction: -1 | 1) => {
    setDraft((current) => {
      const idx = current.tasks.findIndex((task) => task.id === taskId);
      if (idx < 0) return current;
      const nextIdx = idx + direction;
      if (nextIdx < 0 || nextIdx >= current.tasks.length) return current;
      const tasks = [...current.tasks];
      const [task] = tasks.splice(idx, 1);
      tasks.splice(nextIdx, 0, task);
      return { ...current, tasks };
    });
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="Edit Routines" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.templateStrip}>
          {routineTemplates.map((item) => {
            const active = item.id === selectedId;
            return (
              <TouchableOpacity
                key={item.id}
                style={[
                  styles.templateChip,
                  {
                    borderColor: active ? item.accent : colors.border,
                    backgroundColor: active ? item.accent + "22" : colors.surface,
                  },
                ]}
                onPress={() => setSelectedId(item.id)}
              >
                <Text
                  style={[
                    styles.templateChipText,
                    { color: active ? item.accent : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {item.name}
                </Text>
              </TouchableOpacity>
            );
          })}
          <TouchableOpacity
            style={[styles.templateChip, { borderColor: colors.border, backgroundColor: colors.surface }]}
            onPress={() => {
              setSelectedId(null);
              setDraft(newTemplateDraft());
            }}
          >
            <Ionicons name="add" size={16} color={colors.primary} />
            <Text style={[styles.templateChipText, { color: colors.primary }]}>New</Text>
          </TouchableOpacity>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Routine Name</Text>
          <TextInput
            style={[styles.input, { borderColor: colors.border, color: colors.text }]}
            value={draft.name}
            onChangeText={(name) => setDraft((current) => ({ ...current, name }))}
            placeholder="School Morning"
            placeholderTextColor={colors.textMuted}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>Accent Colour</Text>
          <View style={styles.rowWrap}>
            {ACCENTS.map((accent) => (
              <TouchableOpacity
                key={accent}
                style={[
                  styles.swatch,
                  {
                    backgroundColor: accent,
                    borderColor:
                      draft.accent === accent ? colors.text : "transparent",
                  },
                ]}
                onPress={() => setDraft((current) => ({ ...current, accent }))}
              />
            ))}
          </View>

          <Text style={[styles.label, { color: colors.textSecondary }]}>Time of Day</Text>
          <View style={styles.rowWrap}>
            {TIMES.map((time) => {
              const active = draft.timeOfDay === time;
              return (
                <TouchableOpacity
                  key={time}
                  style={[
                    styles.timeChip,
                    {
                      borderColor: active ? colors.primary : colors.border,
                      backgroundColor: active ? colors.primary + "22" : colors.surface,
                    },
                  ]}
                  onPress={() =>
                    setDraft((current) => ({ ...current, timeOfDay: time }))
                  }
                >
                  <Text
                    style={[
                      styles.timeChipText,
                      { color: active ? colors.primary : colors.textSecondary },
                    ]}
                  >
                    {time[0].toUpperCase() + time.slice(1)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <View style={styles.reminderRow}>
            <Text style={[styles.label, { color: colors.text }]}>Remind me</Text>
            <Switch
              value={draft.reminderEnabled ?? false}
              onValueChange={(reminderEnabled) =>
                setDraft((current) => ({ ...current, reminderEnabled }))
              }
              trackColor={{ false: colors.border, true: colors.primary + "88" }}
              thumbColor={colors.white}
            />
          </View>
          {draft.reminderEnabled && (
            <TouchableOpacity
              style={[styles.timePickerBtn, { borderColor: colors.border }]}
              onPress={() => {
                showActionSheet({
                  title: "Reminder hour",
                  options: [
                    ...Array.from({ length: 24 }, (_, h) => ({
                      label: `${h.toString().padStart(2, "0")}:${(draft.reminderMinute ?? 0).toString().padStart(2, "0")}`,
                      onPress: () =>
                        setDraft((current) => ({ ...current, reminderHour: h })),
                    })),
                    { label: "Cancel", style: "cancel" },
                  ],
                });
              }}
            >
              <Text style={{ color: colors.text }}>
                Reminder time:{" "}
                {toDisplayTime(draft.reminderHour ?? 8, draft.reminderMinute ?? 0)}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Steps</Text>
            <TouchableOpacity
              onPress={() =>
                setDraft((current) => ({
                  ...current,
                  tasks: [...current.tasks, createTask(`Step ${current.tasks.length + 1}`)],
                }))
              }
            >
              <Ionicons name="add-circle-outline" size={22} color={colors.primary} />
            </TouchableOpacity>
          </View>

          {draft.tasks.map((task, idx) => (
            <View key={task.id} style={[styles.taskCard, { borderColor: colors.border }]}>
              <Text style={[styles.taskIndex, { color: colors.textMuted }]}>
                Step {idx + 1}
              </Text>
              <TextInput
                style={[styles.input, { borderColor: colors.border, color: colors.text }]}
                value={task.title}
                onChangeText={(title) => setTask(task.id, { title })}
                placeholder="Step title"
                placeholderTextColor={colors.textMuted}
              />
              <TextInput
                style={[
                  styles.input,
                  styles.detailInput,
                  { borderColor: colors.border, color: colors.text },
                ]}
                value={task.detail ?? ""}
                onChangeText={(detail) => setTask(task.id, { detail })}
                placeholder="Optional detail"
                placeholderTextColor={colors.textMuted}
                multiline
              />
              <View style={styles.taskActions}>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => moveTask(task.id, -1)}
                  disabled={idx === 0}
                >
                  <Ionicons
                    name="arrow-up"
                    size={16}
                    color={idx === 0 ? colors.textMuted : colors.primary}
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() => moveTask(task.id, 1)}
                  disabled={idx === draft.tasks.length - 1}
                >
                  <Ionicons
                    name="arrow-down"
                    size={16}
                    color={
                      idx === draft.tasks.length - 1 ? colors.textMuted : colors.primary
                    }
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.iconBtn}
                  onPress={() =>
                    setDraft((current) => ({
                      ...current,
                      tasks: current.tasks.filter((item) => item.id !== task.id),
                    }))
                  }
                >
                  <Ionicons name="trash-outline" size={16} color={colors.danger} />
                </TouchableOpacity>
              </View>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={[
            styles.primaryBtn,
            {
              backgroundColor: colors.primary,
              opacity: saving ? 0.6 : 1,
            },
          ]}
          disabled={saving}
          onPress={onSave}
        >
          <Text style={styles.primaryBtnText}>
            {selectedId ? "Save Routine" : "Create Routine"}
          </Text>
        </TouchableOpacity>
        {selectedId && (
          <TouchableOpacity
            style={[styles.deleteBtn, { borderColor: colors.danger }]}
            disabled={saving}
            onPress={onDelete}
          >
            <Text style={[styles.deleteBtnText, { color: colors.danger }]}>
              Delete Routine
            </Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    padding: Spacing.md,
    paddingBottom: 140,
    gap: Spacing.md,
  },
  templateStrip: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  templateChip: {
    minHeight: 40,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  templateChipText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
  card: {
    borderRadius: Radius.card,
    borderWidth: 1,
    padding: Spacing.md,
    gap: 10,
  },
  label: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
  },
  detailInput: {
    minHeight: 72,
    paddingTop: 10,
    textAlignVertical: "top",
  },
  rowWrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  swatch: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 2,
  },
  timeChip: {
    minHeight: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  timeChipText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.caption1,
  },
  reminderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  timePickerBtn: {
    minHeight: 40,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.md,
  },
  taskCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 10,
    gap: 8,
  },
  taskIndex: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.xs,
  },
  taskActions: {
    flexDirection: "row",
    justifyContent: "flex-end",
    gap: 8,
  },
  iconBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
    alignItems: "center",
  },
  primaryBtn: {
    minHeight: 50,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  primaryBtnText: {
    color: "#FFFFFF",
    fontFamily: Fonts.bold,
    fontSize: FontSize.md,
  },
  deleteBtn: {
    minHeight: 48,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
});
