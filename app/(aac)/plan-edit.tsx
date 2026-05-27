import IOSButton from "@/components/IOSButton";
import NavBar from "@/components/NavBar";
import SheetGrabber from "@/components/SheetGrabber";
import PlanCategoryPills from "@/components/myplan/PlanCategoryPills";
import {
  FontSize,
  Fonts,
  Radius,
  Spacing,
} from "@/constants/theme";
import { showActionSheet } from "@/lib/actionSheet";
import { usePlanStore } from "@/lib/myplan/plan-store";
import {
  PLAN_COLOR_TAGS,
  type PlanCategory,
  type PlanColorTag,
  type ReminderOffset,
  type RepeatRule,
} from "@/lib/myplan/plan-types";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import DateTimePicker from "@react-native-community/datetimepicker";
import { Ionicons } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  LayoutAnimation,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  UIManager,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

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
  const [description, setDescription] = useState("");
  const [dateKey, setDateKey] = useState(initialDate);
  const [allDay, setAllDay] = useState(false);
  const [timeValue, setTimeValue] = useState<Date>(
    parseTimeOnDate("08:00", initialDate),
  );
  const [category, setCategory] = useState<PlanCategory | null>(null);
  const [colorTag, setColorTag] = useState<PlanColorTag>(null);
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [showNotes, setShowNotes] = useState(false);
  const [reminderOffset, setReminderOffset] = useState<ReminderOffset>(-1);
  const [repeat, setRepeat] = useState<RepeatRule>({ frequency: "none" });
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showTimePicker, setShowTimePicker] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (caregiverLocked) router.back();
  }, [caregiverLocked, router]);

  useEffect(() => {
    if (!existing) {
      setTitle("");
      setDescription("");
      setDateKey(initialDate);
      setAllDay(false);
      setTimeValue(parseTimeOnDate("08:00", initialDate));
      setCategory(null);
      setColorTag(null);
      setLocation("");
      setNotes("");
      setShowNotes(false);
      setReminderOffset(-1);
      setRepeat({ frequency: "none" });
      return;
    }

    setTitle(existing.title);
    setDescription(existing.description ?? "");
    setDateKey(existing.date);
    setAllDay(existing.allDay);
    setTimeValue(parseTimeOnDate(existing.startTime, existing.date));
    setCategory(existing.category);
    setColorTag(existing.colorTag);
    setLocation(existing.location ?? "");
    setNotes(existing.notes ?? "");
    setShowNotes(!!existing.notes || !!existing.location);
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

  const toggleNotes = () => {
    LayoutAnimation.configureNext({
      duration: 220,
      create: { type: "easeInEaseOut", property: "opacity" },
      update: { type: "spring", springDamping: 0.85 },
      delete: { type: "easeInEaseOut", property: "opacity" },
    });
    setShowNotes((v) => !v);
  };

  const onSave = async () => {
    if (!title.trim()) return;
    setSaving(true);
    try {
      if (existing) {
        await updatePlanItem(existing.id, {
          title: title.trim(),
          description: description.trim() || null,
          date: dateKey,
          allDay,
          startTime,
          category,
          colorTag,
          location: location.trim() || null,
          notes: notes.trim() || null,
          reminderOffset,
          repeat,
        });
      } else {
        await createPlanItem({
          title: title.trim(),
          description: description.trim() || null,
          date: dateKey,
          allDay,
          startTime,
          category,
          colorTag,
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

  const formattedDate = parseDateKey(dateKey).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  const formattedTime = timeValue.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });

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
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Section: What ───────────────────────────────────────── */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            WHAT
          </Text>
          <TextInput
            style={[styles.titleInput, { color: colors.text }]}
            placeholder="Plan title"
            placeholderTextColor={colors.textMuted}
            value={title}
            onChangeText={setTitle}
            autoFocus={!existing}
            maxLength={120}
          />
          <View
            style={[styles.divider, { backgroundColor: colors.separator }]}
          />
          <TextInput
            style={[styles.descInput, { color: colors.text }]}
            placeholder="Short description (optional)"
            placeholderTextColor={colors.textMuted}
            value={description}
            onChangeText={setDescription}
            maxLength={140}
          />

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            Category
          </Text>
          <PlanCategoryPills value={category} onChange={setCategory} />

          <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
            Tag colour
          </Text>
          <View style={styles.colorRow}>
            <ColorTagDot
              selected={colorTag === null}
              color={colors.border}
              showOutline
              onPress={() => setColorTag(null)}
              accessibilityLabel="No colour tag"
            />
            {PLAN_COLOR_TAGS.map((tag) => (
              <ColorTagDot
                key={tag.key}
                selected={colorTag === tag.key}
                color={tag.color}
                onPress={() => setColorTag(tag.key)}
                accessibilityLabel={tag.label}
              />
            ))}
          </View>
        </View>

        {/* ── Section: When ───────────────────────────────────────── */}
        <View
          style={[
            styles.card,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>
            WHEN
          </Text>

          <SettingsRow
            icon="calendar-outline"
            label="Date"
            value={formattedDate}
            onPress={() => setShowDatePicker((v) => !v)}
          />
          {showDatePicker ? (
            <View style={styles.inlinePicker}>
              <DateTimePicker
                mode="date"
                value={parseDateKey(dateKey)}
                display={Platform.OS === "ios" ? "inline" : "default"}
                onChange={(_, next) => {
                  if (Platform.OS !== "ios") setShowDatePicker(false);
                  if (next) setDateKey(toDateKey(next));
                }}
              />
            </View>
          ) : null}

          <SettingsToggleRow
            icon="time-outline"
            label="All day"
            value={allDay}
            onToggle={() => setAllDay((v) => !v)}
          />

          {!allDay ? (
            <>
              <SettingsRow
                icon="alarm-outline"
                label="Time"
                value={formattedTime}
                onPress={() => setShowTimePicker((v) => !v)}
              />
              {showTimePicker ? (
                <View style={styles.inlinePicker}>
                  <DateTimePicker
                    mode="time"
                    value={timeValue}
                    display={Platform.OS === "ios" ? "spinner" : "default"}
                    onChange={(_, next) => {
                      if (Platform.OS !== "ios") setShowTimePicker(false);
                      if (next) setTimeValue(next);
                    }}
                  />
                </View>
              ) : null}
            </>
          ) : null}

          <SettingsRow
            icon="notifications-outline"
            label="Reminder"
            value={reminderLabel}
            onPress={openReminderPicker}
          />
          <SettingsRow
            icon="repeat"
            label="Repeat"
            value={repeatLabel}
            onPress={openRepeatPicker}
          />
        </View>

        {/* ── Section: More details (collapsible) ─────────────────── */}
        <Pressable
          onPress={toggleNotes}
          style={[
            styles.collapseHeader,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
          accessibilityRole="button"
          accessibilityState={{ expanded: showNotes }}
        >
          <Ionicons
            name={showNotes ? "chevron-down" : "chevron-forward"}
            size={16}
            color={colors.textSecondary}
          />
          <Text
            style={[styles.collapseHeaderText, { color: colors.text }]}
          >
            More details
          </Text>
          <Text
            style={[styles.collapseHint, { color: colors.textMuted }]}
            numberOfLines={1}
          >
            Location, notes
          </Text>
        </Pressable>
        {showNotes ? (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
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

            <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>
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
          </View>
        ) : null}

        <IOSButton
          title={existing ? "Save Plan" : "Add Plan"}
          onPress={onSave}
          loading={saving}
          disabled={!canSave}
          variant="filled"
          size="md"
          fullWidth
          style={styles.saveBtn}
        />

        {existing ? (
          <Pressable
            style={[styles.deleteBtn, { borderColor: colors.danger }]}
            onPress={onDelete}
            accessibilityRole="button"
            accessibilityLabel="Delete plan"
          >
            <Ionicons
              name="trash-outline"
              size={16}
              color={colors.danger}
            />
            <Text style={[styles.deleteText, { color: colors.danger }]}>
              Delete Plan
            </Text>
          </Pressable>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Sub-components ────────────────────────────────────────────────────

function SettingsRow({
  icon,
  label,
  value,
  onPress,
}: {
  readonly icon: keyof typeof Ionicons.glyphMap;
  readonly label: string;
  readonly value: string;
  readonly onPress: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onPress}
      style={[styles.settingsRow, { borderColor: colors.separator }]}
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
    >
      <View
        style={[styles.settingsIcon, { backgroundColor: colors.primary + "18" }]}
      >
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={[styles.settingsLabel, { color: colors.text }]}>{label}</Text>
      <Text
        style={[styles.settingsValue, { color: colors.textSecondary }]}
        numberOfLines={1}
      >
        {value}
      </Text>
      <Ionicons
        name="chevron-forward"
        size={16}
        color={colors.textMuted}
      />
    </Pressable>
  );
}

function SettingsToggleRow({
  icon,
  label,
  value,
  onToggle,
}: {
  readonly icon: keyof typeof Ionicons.glyphMap;
  readonly label: string;
  readonly value: boolean;
  readonly onToggle: () => void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      onPress={onToggle}
      style={[styles.settingsRow, { borderColor: colors.separator }]}
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      accessibilityLabel={label}
    >
      <View
        style={[
          styles.settingsIcon,
          { backgroundColor: colors.primary + "18" },
        ]}
      >
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <Text style={[styles.settingsLabel, { color: colors.text }]}>{label}</Text>
      <Text
        style={[
          styles.settingsValue,
          { color: value ? colors.primary : colors.textMuted },
        ]}
      >
        {value ? "On" : "Off"}
      </Text>
    </Pressable>
  );
}

function ColorTagDot({
  selected,
  color,
  onPress,
  showOutline,
  accessibilityLabel,
}: {
  readonly selected: boolean;
  readonly color: string;
  readonly onPress: () => void;
  readonly showOutline?: boolean;
  readonly accessibilityLabel: string;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={styles.colorBtn}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={accessibilityLabel}
      hitSlop={4}
    >
      <View
        style={[
          styles.colorDot,
          {
            backgroundColor: showOutline ? "transparent" : color,
            borderColor: color,
          },
        ]}
      >
        {selected ? (
          <Ionicons
            name="checkmark"
            size={16}
            color={showOutline ? color : "#fff"}
          />
        ) : null}
      </View>
    </Pressable>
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
  sectionLabel: {
    fontFamily: Fonts.bold,
    fontSize: 11,
    letterSpacing: 0.8,
  },
  titleInput: {
    minHeight: 40,
    paddingVertical: 4,
    fontFamily: Fonts.bold,
    fontSize: FontSize.title3,
  },
  descInput: {
    minHeight: 36,
    paddingVertical: 4,
    fontFamily: Fonts.regular,
    fontSize: FontSize.callout,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  fieldLabel: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
    marginTop: 4,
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
  notesInput: {
    minHeight: 92,
    paddingTop: 10,
  },
  colorRow: {
    flexDirection: "row",
    gap: 12,
    alignItems: "center",
    flexWrap: "wrap",
  },
  colorBtn: {
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
  },
  colorDot: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },

  settingsRow: {
    minHeight: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 4,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  settingsIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    alignItems: "center",
    justifyContent: "center",
  },
  settingsLabel: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.callout,
  },
  settingsValue: {
    flex: 1,
    textAlign: "right",
    fontFamily: Fonts.regular,
    fontSize: FontSize.footnote,
  },
  inlinePicker: {
    alignItems: "center",
    marginVertical: 4,
  },

  collapseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
  },
  collapseHeaderText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.callout,
  },
  collapseHint: {
    flex: 1,
    textAlign: "right",
    fontFamily: Fonts.regular,
    fontSize: FontSize.footnote,
  },

  saveBtn: {
    borderRadius: Radius.lg,
  },
  deleteBtn: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 8,
  },
  deleteText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.callout,
  },
});
