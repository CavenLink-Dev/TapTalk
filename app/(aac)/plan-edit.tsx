import NavBar from "@/components/NavBar";
import SheetGrabber from "@/components/SheetGrabber";
import PlanCategoryPills from "@/components/myplan/PlanCategoryPills";
import {
  FontSize,
  Fonts,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { showActionSheet } from "@/lib/actionSheet";
import { usePlanStore } from "@/lib/myplan/plan-store";
import type {
  PlanCategory,
  ReminderOffset,
  RepeatRule,
} from "@/lib/myplan/plan-types";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import DateTimePicker from "@react-native-community/datetimepicker";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type RepeatFrequency = RepeatRule["frequency"];

const REMINDER_OPTIONS: Array<{ label: string; value: ReminderOffset }> = [
  { label: "No reminder", value: -1 },
  { label: "At time of event", value: 0 },
  { label: "5 min before", value: 5 },
  { label: "15 min before", value: 15 },
  { label: "30 min before", value: 30 },
  { label: "1 hour before", value: 60 },
  { label: "1 day before", value: 1440 },
];

const REPEAT_OPTIONS: Array<{ label: string; value: RepeatFrequency }> = [
  { label: "Does not repeat", value: "none" },
  { label: "Every day", value: "daily" },
  { label: "Every weekday", value: "weekdays" },
  { label: "Every week", value: "weekly" },
];

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDateKey(key: string): Date {
  const [year, month, day] = key.split("-").map(Number);
  return new Date(year, (month ?? 1) - 1, day ?? 1);
}

function parseTimeOnDate(
  time: string | null | undefined,
  dateKey: string,
): Date {
  const base = parseDateKey(dateKey);
  if (!time) return base;
  const [h, m] = time.split(":").map(Number);
  base.setHours(h ?? 8, m ?? 0, 0, 0);
  return base;
}

export default function PlanEditScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string; date?: string }>();
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);

  const index = usePlanStore((s) => s.index);
  const createPlanItem = usePlanStore((s) => s.createPlanItem);
  const updatePlanItem = usePlanStore((s) => s.updatePlanItem);
  const deletePlanItem = usePlanStore((s) => s.deletePlanItem);

  const editingId = typeof params.id === "string" ? params.id : undefined;
  const initialDate =
    typeof params.date === "string" ? params.date : toDateKey(new Date());
  const existing = editingId ? index.byId[editingId] : undefined;

  const [title, setTitle] = useState("");
  const [dateKey, setDateKey] = useState(initialDate);
  const [allDay, setAllDay] = useState(false);
  const [timeValue, setTimeValue] = useState<Date>(
    parseTimeOnDate("08:00", initialDate),
  );
  const [category, setCategory] = useState<PlanCategory | null>(null);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [reminderOffset, setReminderOffset] = useState<ReminderOffset>(-1);
  const [repeat, setRepeat] = useState<RepeatRule>({ frequency: "none" });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (caregiverLocked) {
      router.back();
    }
  }, [caregiverLocked, router]);

  useEffect(() => {
    if (!existing) {
      setTitle("");
      setDateKey(initialDate);
      setAllDay(false);
      setTimeValue(parseTimeOnDate("08:00", initialDate));
      setCategory(null);
      setLocation("");
      setNotes("");
      setReminderOffset(-1);
      setRepeat({ frequency: "none" });
      return;
    }

    setTitle(existing.title);
    setDateKey(existing.date);
    setAllDay(existing.allDay);
    setTimeValue(parseTimeOnDate(existing.startTime, existing.date));
    setCategory(existing.category);
    setLocation(existing.location ?? "");
    setNotes(existing.notes ?? "");
    setReminderOffset(existing.reminderOffset);
    setRepeat(existing.repeat);
  }, [existing, initialDate]);

  const startTime = useMemo(() => {
    if (allDay) return null;
    return `${String(timeValue.getHours()).padStart(2, "0")}:${String(timeValue.getMinutes()).padStart(2, "0")}`;
  }, [allDay, timeValue]);

  const reminderLabel =
    REMINDER_OPTIONS.find((opt) => opt.value === reminderOffset)?.label ??
    "No reminder";
  const repeatLabel =
    REPEAT_OPTIONS.find((opt) => opt.value === repeat.frequency)?.label ??
    "Does not repeat";
  const canSave = title.trim().length > 0 && !saving;

  const openReminderPicker = () => {
    showActionSheet({
      title: "Reminder",
      options: [
        ...REMINDER_OPTIONS.map((opt) => ({
          label: opt.label,
          onPress: () => setReminderOffset(opt.value),
        })),
        { label: "Cancel", style: "cancel" as const },
      ],
    });
  };

  const openRepeatPicker = () => {
    showActionSheet({
      title: "Repeat",
      options: [
        ...REPEAT_OPTIONS.map((opt) => ({
          label: opt.label,
          onPress: () => setRepeat({ frequency: opt.value }),
        })),
        { label: "Cancel", style: "cancel" as const },
      ],
    });
  };

  const onSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (existing) {
        await updatePlanItem(existing.id, {
          title: title.trim(),
          date: dateKey,
          allDay,
          startTime,
          category,
          location: location.trim() || null,
          notes: notes.trim() || null,
          reminderOffset,
          repeat,
        });
      } else {
        await createPlanItem({
          title: title.trim(),
          date: dateKey,
          allDay,
          startTime,
          category,
          location: location.trim() || null,
          notes: notes.trim() || null,
          reminderOffset,
          repeat,
        });
      }
      router.back();
    } catch {
      toast.error("Could not save plan");
    } finally {
      setSaving(false);
    }
  };

  const onDelete = () => {
    if (!existing) return;
    showActionSheet({
      title: "Delete this plan?",
      message: "This cannot be undone.",
      options: [
        {
          label: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await deletePlanItem(existing.id);
              router.back();
            } catch {
              toast.error("Could not delete plan");
            }
          },
        },
        { label: "Cancel", style: "cancel" },
      ],
    });
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["left", "right", "bottom"]}
    >
      <NavBar title={existing ? "Edit Plan" : "New Plan"} />
      <SheetGrabber />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Title
          </Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border },
            ]}
            placeholder="What do you need to do?"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Date
          </Text>
          <Pressable
            style={[
              styles.input,
              styles.pickerBtn,
              { borderColor: colors.border },
            ]}
            onPress={() => setShowDatePicker(true)}
          >
            <Text style={{ color: colors.text, fontFamily: Fonts.regular }}>
              {parseDateKey(dateKey).toLocaleDateString(undefined, {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric",
              })}
            </Text>
          </Pressable>

          {showDatePicker ? (
            <DateTimePicker
              mode="date"
              value={parseDateKey(dateKey)}
              onChange={(_, next) => {
                if (Platform.OS !== "ios") setShowDatePicker(false);
                if (next) setDateKey(toDateKey(next));
              }}
            />
          ) : null}

          <Pressable
            style={[
              styles.toggleRow,
              {
                borderColor: colors.border,
                backgroundColor: colors.surfaceSecondary,
              },
            ]}
            onPress={() => setAllDay((v) => !v)}
          >
            <Text style={[styles.toggleText, { color: colors.text }]}>
              All day
            </Text>
            <Text
              style={[
                styles.toggleState,
                { color: allDay ? colors.primary : colors.textSecondary },
              ]}
            >
              {allDay ? "On" : "Off"}
            </Text>
          </Pressable>

          {!allDay ? (
            <>
              <Text style={[styles.label, { color: colors.textSecondary }]}>
                Time
              </Text>
              <Pressable
                style={[
                  styles.input,
                  styles.pickerBtn,
                  { borderColor: colors.border },
                ]}
                onPress={() => setShowTimePicker(true)}
              >
                <Text style={{ color: colors.text, fontFamily: Fonts.regular }}>
                  {timeValue.toLocaleTimeString(undefined, {
                    hour: "numeric",
                    minute: "2-digit",
                  })}
                </Text>
              </Pressable>
              {showTimePicker ? (
                <DateTimePicker
                  mode="time"
                  value={timeValue}
                  onChange={(_, next) => {
                    if (Platform.OS !== "ios") setShowTimePicker(false);
                    if (next) setTimeValue(next);
                  }}
                />
              ) : null}
            </>
          ) : null}

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Category
          </Text>
          <PlanCategoryPills value={category} onChange={setCategory} />

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Location
          </Text>
          <TextInput
            style={[
              styles.input,
              { color: colors.text, borderColor: colors.border },
            ]}
            placeholder="Add a location"
            placeholderTextColor={colors.textMuted}
            value={location}
            onChangeText={setLocation}
          />

          <Text style={[styles.label, { color: colors.textSecondary }]}>
            Notes
          </Text>
          <TextInput
            style={[
              styles.input,
              styles.notesInput,
              { color: colors.text, borderColor: colors.border },
            ]}
            placeholder="Add any extra details"
            placeholderTextColor={colors.textMuted}
            value={notes}
            onChangeText={setNotes}
            multiline
            textAlignVertical="top"
          />

          <Pressable
            style={[
              styles.input,
              styles.pickerBtn,
              { borderColor: colors.border },
            ]}
            onPress={openReminderPicker}
          >
            <Text style={{ color: colors.text, fontFamily: Fonts.regular }}>
              {reminderLabel}
            </Text>
          </Pressable>

          <Pressable
            style={[
              styles.input,
              styles.pickerBtn,
              { borderColor: colors.border },
            ]}
            onPress={openRepeatPicker}
          >
            <Text style={{ color: colors.text, fontFamily: Fonts.regular }}>
              {repeatLabel}
            </Text>
          </Pressable>
        </View>

        <Pressable
          disabled={!canSave}
          onPress={onSave}
          style={[
            styles.saveBtn,
            { backgroundColor: colors.primary, opacity: canSave ? 1 : 0.45 },
          ]}
        >
          <Text
            style={[styles.saveText, { color: colors.white }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {existing ? "Save Plan" : "Add Plan"}
          </Text>
        </Pressable>

        {existing ? (
          <Pressable
            style={[styles.deleteBtn, { borderColor: colors.danger }]}
            onPress={onDelete}
          >
            <Text style={[styles.deleteText, { color: colors.danger }]}>
              Delete Plan
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 140,
    gap: Spacing.md,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.card,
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
    justifyContent: "center",
    fontFamily: Fonts.regular,
    fontSize: FontSize.callout,
  },
  pickerBtn: {
    alignItems: "flex-start",
  },
  notesInput: {
    minHeight: 92,
    paddingTop: 10,
  },
  toggleRow: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  toggleText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.callout,
  },
  toggleState: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.footnote,
  },
  saveBtn: {
    minHeight: 50,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  saveText: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.callout,
  },
  deleteBtn: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
  },
  deleteText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.callout,
  },
});
