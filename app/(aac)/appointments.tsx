import EmptyState from "@/components/EmptyState";
import NavBar from "@/components/NavBar";
import SheetGrabber from "@/components/SheetGrabber";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import {
  Fonts,
  FontSize,
  MIN_TOUCH_TARGET,
  Radius,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { confirmDestructive } from "@/lib/actionSheet";
import { errorMessage } from "@/lib/errors";
import {
  Appointment,
  APPOINTMENT_TYPES,
  AppointmentType,
  deleteAppointment,
  listAppointments,
  makeAppointmentId,
  saveAppointment,
} from "@/lib/appointments";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function pad(n: number): string {
  return n < 10 ? "0" + n : "" + n;
}
function defaultDate(): string {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
}
function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + "T00:00:00");
  return !Number.isNaN(d.getTime());
}
function isValidTime(s: string): boolean {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(s);
}
function formatWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}
function typeLabel(t: AppointmentType): string {
  return APPOINTMENT_TYPES.find((x) => x.type === t)?.label ?? t;
}
function typeIcon(
  t: AppointmentType,
): keyof typeof import("@expo/vector-icons").Ionicons.glyphMap {
  switch (t) {
    case "plan-review":
      return "document-text";
    case "therapy":
      return "medkit";
    case "support-coordinator":
      return "people";
    case "medical":
      return "pulse";
    default:
      return "calendar";
  }
}

export default function AppointmentsScreen() {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const [items, setItems] = useState<Appointment[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [showForm, setShowForm] = useState(false);

  const refresh = useCallback(async () => {
    const list = await listAppointments();
    setItems(list);
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const { upcoming, past } = useMemo(() => {
    const now = Date.now();
    const up: Appointment[] = [];
    const pa: Appointment[] = [];
    for (const a of items) {
      if (new Date(a.startsAt).getTime() >= now) up.push(a);
      else pa.push(a);
    }
    pa.reverse();
    return { upcoming: up, past: pa };
  }, [items]);

  const onDelete = (a: Appointment) => {
    confirmDestructive({
      title: "Delete appointment",
      message: `${a.title} will be removed.`,
      destructiveLabel: "Delete",
      onConfirm: async () => {
        await deleteAppointment(a.id);
        await h.warn();
        refresh();
      },
    });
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
          gap: Spacing.md,
          padding: Spacing.lg,
          minHeight: MIN_TOUCH_TARGET,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        rowLast: { borderBottomWidth: 0 },
        iconWrap: {
          width: 36,
          height: 36,
          borderRadius: 18,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.primaryLight,
        },
        rowMain: { flex: 1 },
        rowTitle: {
          color: colors.text,
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
        },
        rowMeta: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          marginTop: 2,
        },
        rowSub: {
          color: colors.textMuted,
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          marginTop: 2,
        },
        fab: {
          position: "absolute",
          right: Spacing.lg,
          bottom: Spacing.lg,
          backgroundColor: colors.primary,
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          borderRadius: 999,
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          minHeight: MIN_TOUCH_TARGET,
        },
        fabText: {
          color: colors.white,
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
        },
        empty: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          padding: Spacing.lg,
          textAlign: "center",
        },
        deleteBtn: { padding: Spacing.sm },
      }),
    [colors],
  );

  const renderItem = (a: Appointment, isLast: boolean) => (
    <View key={a.id} style={[styles.row, isLast && styles.rowLast]}>
      <View style={styles.iconWrap}>
        <Ionicons name={typeIcon(a.type)} size={20} color={colors.primary} />
      </View>
      <View style={styles.rowMain}>
        <Text style={styles.rowTitle} maxFontSizeMultiplier={1.4}>
          {a.title}
        </Text>
        <Text style={styles.rowMeta} maxFontSizeMultiplier={1.4}>
          {formatWhen(a.startsAt)} · {typeLabel(a.type)}
        </Text>
        {a.location ? (
          <Text style={styles.rowSub} maxFontSizeMultiplier={1.4}>
            {a.location}
          </Text>
        ) : null}
        {a.prepNotes ? (
          <Text
            style={styles.rowSub}
            maxFontSizeMultiplier={1.4}
            numberOfLines={2}
          >
            {a.prepNotes}
          </Text>
        ) : null}
      </View>
      <TouchableOpacity
        onPress={() => onDelete(a)}
        style={styles.deleteBtn}
        accessibilityRole="button"
        accessibilityLabel={"Delete " + a.title}
      >
        <Ionicons name="trash-outline" size={20} color={colors.danger} />
      </TouchableOpacity>
    </View>
  );

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <NavBar title="Appointments" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <View>
          <Text
            style={styles.sectionLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            UPCOMING
          </Text>
          <View style={styles.card}>
            {!loaded ? (
              <View style={{ padding: Spacing.md, gap: Spacing.sm }}>
                {[0, 1, 2].map((i) => (
                  <CardRowSkeleton key={i} />
                ))}
              </View>
            ) : upcoming.length === 0 ? (
              <EmptyState
                icon="calendar-outline"
                title="No upcoming appointments"
                subtitle="Tap Add to schedule a plan review, therapy, or medical visit."
              />
            ) : (
              upcoming.map((a, i) => renderItem(a, i === upcoming.length - 1))
            )}
          </View>
        </View>

        {past.length > 0 && (
          <View>
            <Text
              style={styles.sectionLabel}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              PAST
            </Text>
            <View style={styles.card}>
              {past
                .slice(0, 10)
                .map((a, i) =>
                  renderItem(a, i === Math.min(past.length, 10) - 1),
                )}
            </View>
          </View>
        )}
      </ScrollView>

      <TouchableOpacity
        style={styles.fab}
        onPress={() => {
          h.tap();
          setShowForm(true);
        }}
        accessibilityRole="button"
        accessibilityLabel="Add appointment"
      >
        <Ionicons name="add" size={20} color={colors.white} />
        <Text style={styles.fabText} maxFontSizeMultiplier={MaxFontScale.body}>
          Add
        </Text>
      </TouchableOpacity>

      <AppointmentFormModal
        visible={showForm}
        onClose={() => setShowForm(false)}
        onSaved={() => {
          setShowForm(false);
          refresh();
        }}
      />
    </SafeAreaView>
  );
}

function AppointmentFormModal({
  visible,
  onClose,
  onSaved,
}: {
  visible: boolean;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const [title, setTitle] = useState("");
  const [type, setType] = useState<AppointmentType>("therapy");
  const [date, setDate] = useState(defaultDate());
  const [time, setTime] = useState("10:00");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (visible) {
      setTitle("");
      setType("therapy");
      setDate(defaultDate());
      setTime("10:00");
      setLocation("");
      setNotes("");
      setSaving(false);
    }
  }, [visible]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        scroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: 140 },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        headerTitle: {
          color: colors.text,
          fontSize: FontSize.lg,
          fontFamily: Fonts.semibold,
        },
        headerBtn: {
          color: colors.primary,
          fontSize: FontSize.md,
          fontFamily: Fonts.medium,
        },
        headerBtnDisabled: { color: colors.textMuted },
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
        field: {
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        fieldLast: { borderBottomWidth: 0 },
        label: {
          color: colors.textSecondary,
          fontSize: FontSize.xs,
          fontFamily: Fonts.medium,
          marginBottom: Spacing.xs,
        },
        input: {
          color: colors.text,
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          minHeight: 24,
          padding: 0,
        },
        inputMulti: { minHeight: 72, textAlignVertical: "top" as const },
        chipRow: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
        chip: {
          paddingHorizontal: Spacing.md,
          paddingVertical: Spacing.sm,
          borderRadius: 999,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        chipOn: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        chipText: {
          color: colors.text,
          fontSize: FontSize.sm,
          fontFamily: Fonts.medium,
        },
        chipTextOn: { color: colors.white },
        dateRow: { flexDirection: "row", gap: Spacing.md },
        dateField: { flex: 1 },
      }),
    [colors],
  );

  const canSave =
    title.trim().length > 0 &&
    isValidDate(date) &&
    isValidTime(time) &&
    !saving;

  const onSave = async () => {
    if (!canSave) return;
    setSaving(true);
    const iso = new Date(date + "T" + time + ":00").toISOString();
    const appt: Appointment = {
      id: makeAppointmentId(),
      title: title.trim(),
      type,
      startsAt: iso,
      location: location.trim() || undefined,
      prepNotes: notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    try {
      await saveAppointment(appt);
      await h.success();
      onSaved();
    } catch (e) {
      await h.error();
      toast.error("Could not save", { description: errorMessage(e) });
      setSaving(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <SheetGrabber />
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
          >
            <Text
              style={styles.headerBtn}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Cancel
            </Text>
          </TouchableOpacity>
          <Text
            style={styles.headerTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            New Appointment
          </Text>
          <TouchableOpacity
            onPress={onSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel="Save"
          >
            <Text
              style={[styles.headerBtn, !canSave && styles.headerBtnDisabled]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          <View>
            <Text
              style={styles.sectionLabel}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              TYPE
            </Text>
            <View style={styles.chipRow}>
              {APPOINTMENT_TYPES.map((opt) => {
                const on = opt.type === type;
                return (
                  <TouchableOpacity
                    key={opt.type}
                    style={[styles.chip, on && styles.chipOn]}
                    onPress={() => {
                      h.select();
                      setType(opt.type);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: on }}
                    accessibilityLabel={opt.label}
                  >
                    <Text
                      style={[styles.chipText, on && styles.chipTextOn]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {opt.label}
                    </Text>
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
              DETAILS
            </Text>
            <View style={styles.card}>
              <View style={styles.field}>
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Title
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder="e.g. Speech therapy session"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  accessibilityLabel="Title"
                />
              </View>
              <View style={[styles.field, styles.fieldLast]}>
                <View style={styles.dateRow}>
                  <View style={styles.dateField}>
                    <Text
                      style={styles.label}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      Date (YYYY-MM-DD)
                    </Text>
                    <TextInput
                      value={date}
                      onChangeText={setDate}
                      placeholder="2025-04-15"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                      keyboardType="numbers-and-punctuation"
                      autoCapitalize="none"
                      autoCorrect={false}
                      accessibilityLabel="Date"
                    />
                  </View>
                  <View style={styles.dateField}>
                    <Text
                      style={styles.label}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      Time (HH:MM)
                    </Text>
                    <TextInput
                      value={time}
                      onChangeText={setTime}
                      placeholder="10:00"
                      placeholderTextColor={colors.textMuted}
                      style={styles.input}
                      keyboardType="numbers-and-punctuation"
                      autoCorrect={false}
                      accessibilityLabel="Time"
                    />
                  </View>
                </View>
              </View>
            </View>
          </View>

          <View>
            <Text
              style={styles.sectionLabel}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              LOCATION & PREP
            </Text>
            <View style={styles.card}>
              <View style={styles.field}>
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Location
                </Text>
                <TextInput
                  value={location}
                  onChangeText={setLocation}
                  placeholder="Address or video link"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  accessibilityLabel="Location"
                />
              </View>
              <View style={[styles.field, styles.fieldLast]}>
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Prep notes
                </Text>
                <TextInput
                  value={notes}
                  onChangeText={setNotes}
                  placeholder="Questions, documents, goals to discuss"
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.inputMulti]}
                  multiline
                  accessibilityLabel="Prep notes"
                />
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

import SuccessAnimation from '@/components/SuccessAnimation';
import ErrorAnimation from '@/components/ErrorAnimation';