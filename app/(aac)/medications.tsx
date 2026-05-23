import { showActionSheet } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import EmptyState from "@/components/EmptyState";
import ErrorAnimation from "@/components/ErrorAnimation";
import NavBar from "@/components/NavBar";
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import SheetGrabber from "@/components/SheetGrabber";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import SuccessAnimation from "@/components/SuccessAnimation";
import SymbolImage from "@/components/SymbolImage";
import {
  FontSize,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { scheduleMedicationReminder } from "@/lib/notifications";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Medication, MedicationLog } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";

const FREQUENCIES = [
  "Once daily",
  "Twice daily",
  "Three times daily",
  "As needed (PRN)",
  "Weekly",
];
const TIMES = ["Morning", "Midday", "Afternoon", "Evening", "Night"];

export default function MedicationsScreen() {
  const styles = useStyles();

  const session = useAppStore((s) => s.session);
  const speak = useAppStore((s) => s.speak);
  const { colors } = useTheme();
  const [medications, setMedications] = useState<Medication[]>([]);
  const [logs, setLogs] = useState<MedicationLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    dosage: "",
    frequency: "Once daily",
    time_of_day: "Morning",
    is_prn: false,
    notes: "",
    reminder_enabled: false,
    reminder_hour: 8,
    reminder_minute: 0,
  });
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);

  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        header: {
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        title: { color: colors.text },
        addBtn: { backgroundColor: colors.primary },
        addBtnText: { color: colors.white },
        progressCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        progressLabel: { color: colors.text },
        progressBar: { backgroundColor: colors.border },
        progressFill: { backgroundColor: colors.primary },
        progressDone: { color: colors.success },
        emptyTitle: { color: colors.textSecondary },
        emptySubtitle: { color: colors.textMuted },
        sectionTitle: { color: colors.text },
        medCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        medCardTaken: { borderColor: colors.success },
        medName: { color: colors.text },
        medDosage: { color: colors.textSecondary },
        medFrequency: { color: colors.textMuted },
        medNotes: { color: colors.textMuted },
        takeBtn: { backgroundColor: colors.primary },
        takeBtnText: { color: colors.white },
        takenBadge: { backgroundColor: colors.successLight },
        takenBadgeText: { color: colors.success },
        prnBtn: { backgroundColor: colors.secondary },
        prnBtnText: { color: colors.white },
        modal: { backgroundColor: colors.background },
        modalTitle: { color: colors.text },
        closeBtnText: { color: colors.textMuted },
        label: { color: colors.textSecondary },
        input: { borderColor: colors.border, color: colors.text },
        pickerText: { color: colors.text },
        chip: { borderColor: colors.border },
        chipActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        chipText: { color: colors.textSecondary },
        chipTextActive: { color: colors.white },
        switchLabel: { color: colors.text },
        saveBtn: { backgroundColor: colors.primary },
        saveBtnText: { color: colors.white },
      }),
    [colors],
  );

  const loadData = useCallback(async () => {
    if (!session?.user.id) return;
    setLoading(true);
    const today = new Date().toISOString().split("T")[0];
    const [medRes, logRes] = await Promise.all([
      supabase
        .from("medications")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("is_active", true)
        .order("time_of_day"),
      supabase
        .from("medication_logs")
        .select("*")
        .eq("user_id", session.user.id)
        .gte("taken_at", `${today}T00:00:00`),
    ]);
    if (medRes.error) {
      toast.error("Could not load medications", {
        description: medRes.error.message,
      });
    } else if (medRes.data) {
      setMedications(medRes.data as Medication[]);
    }
    if (logRes.data) setLogs(logRes.data as MedicationLog[]);
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const addMedication = async () => {
    if (!form.name.trim() || !session?.user.id) return;
    setSaving(true);
    const { data: inserted, error } = await supabase
      .from("medications")
      .insert({
        user_id: session.user.id,
        name: form.name.trim(),
        dosage: form.dosage.trim() || null,
        frequency: form.frequency,
        time_of_day: form.time_of_day,
        is_prn: form.is_prn,
        notes: form.notes.trim() || null,
        is_active: true,
        reminder_enabled: form.reminder_enabled,
        reminder_hour: form.reminder_enabled ? form.reminder_hour : null,
        reminder_minute: form.reminder_enabled ? form.reminder_minute : null,
      })
      .select("id")
      .single();
    if (error) {
      setSaving(false);
      setShowError(true);
      return;
    }
    // Schedule local notification if reminder enabled.
    if (form.reminder_enabled && inserted?.id) {
      try {
        const notifId = await scheduleMedicationReminder({
          medicationId: inserted.id,
          name: form.name.trim(),
          dose: form.dosage.trim() || undefined,
          hour: form.reminder_hour,
          minute: form.reminder_minute,
        });
        await supabase
          .from("medications")
          .update({ notification_id: notifId })
          .eq("id", inserted.id);
      } catch (e) {
        toast.error("Reminder not set", {
          description: "Notification permission may be needed.",
        });
      }
    }
    setSaving(false);
    setShowAdd(false);
    setShowSuccess(true);
  };

  const logDose = async (med: Medication, taken: boolean) => {
    if (!session?.user.id) return;
    await supabase.from("medication_logs").insert({
      user_id: session.user.id,
      medication_id: med.id,
      taken: taken,
      taken_at: new Date().toISOString(),
    });
    speak(taken ? `${med.name} taken` : `${med.name} missed`);
    loadData();
  };

  const isTakenToday = (medId: string) =>
    logs.some((l) => l.medication_id === medId && l.taken);

  const todayDone = medications.filter(
    (m) => !m.is_prn && isTakenToday(m.id),
  ).length;
  const todayTotal = medications.filter((m) => !m.is_prn).length;

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <Modal visible={showSuccess} transparent animationType="fade">
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
          }}
        >
          <SuccessAnimation
            onComplete={() => {
              setShowSuccess(false);
              setForm({
                name: "",
                dosage: "",
                frequency: "Once daily",
                time_of_day: "Morning",
                is_prn: false,
                notes: "",
                reminder_enabled: false,
                reminder_hour: 8,
                reminder_minute: 0,
              });
              loadData();
            }}
          />
        </View>
      </Modal>
      <Modal visible={showError} transparent animationType="none">
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ErrorAnimation onComplete={() => setShowError(false)} />
        </View>
      </Modal>
      <NavBar title="Medications" />
      <View style={[styles.header, themed.header]}>
        <Text
          style={[styles.title, themed.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Medications
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, themed.addBtn]}
          onPress={() => setShowAdd(true)}
          accessibilityRole="button"
          accessibilityLabel="Add medication"
        >
          <Text
            style={[styles.addBtnText, themed.addBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            + Add
          </Text>
        </TouchableOpacity>
      </View>

      {/* Today progress */}
      {todayTotal > 0 && (
        <View style={[styles.progressCard, themed.progressCard]}>
          <Text
            style={[styles.progressLabel, themed.progressLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Today: {todayDone}/{todayTotal} taken
          </Text>
          <View style={[styles.progressBar, themed.progressBar]}>
            <View
              style={[
                styles.progressFill,
                themed.progressFill,
                {
                  width: `${todayTotal > 0 ? (todayDone / todayTotal) * 100 : 0}%`,
                },
              ]}
            />
          </View>
          {todayDone === todayTotal && (
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                marginTop: 4,
              }}
            >
              <Ionicons
                name="checkmark-circle"
                size={16}
                color={colors.success}
              />
              <Text
                style={[styles.progressDone, themed.progressDone]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                All medications taken today!
              </Text>
            </View>
          )}
        </View>
      )}

      {loading ? (
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1, 2, 3].map((i) => (
            <CardRowSkeleton key={i} />
          ))}
        </View>
      ) : medications.length === 0 ? (
        <EmptyState
          icon="medkit-outline"
          title="No medications added"
          subtitle="Add your daily medications so you get a reminder when it's time to take them."
          action={{ label: "Add Medication", onPress: () => setShowAdd(true) }}
        />
      ) : (
        <FlatList
          data={medications}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadData}
              tintColor="transparent"
            />
          }
          ListHeaderComponent={
            <>
              {loading && <PullToRefreshIndicator refreshing={loading} />}
              <Text
                style={[styles.sectionTitle, themed.sectionTitle]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Scheduled Medications
              </Text>
            </>
          }
          renderItem={({ item }) => {
            const taken = isTakenToday(item.id);
            return (
              <View
                style={[
                  styles.medCard,
                  themed.medCard,
                  taken && styles.medCardTaken,
                  taken && themed.medCardTaken,
                ]}
              >
                <View style={styles.medCardIcon}>
                  <SymbolImage
                    word={
                      item.is_prn ? "as needed" : taken ? "done" : "medication"
                    }
                    fallbackIcon={
                      item.is_prn
                        ? "alert-circle"
                        : taken
                          ? "checkmark-circle"
                          : "medkit"
                    }
                    fallbackColor={
                      item.is_prn
                        ? colors.warning
                        : taken
                          ? colors.success
                          : colors.primary
                    }
                    size={44}
                  />
                </View>
                <View style={styles.medInfo}>
                  <Text
                    style={[styles.medName, themed.medName]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {item.name}
                  </Text>
                  <Text
                    style={[styles.medDosage, themed.medDosage]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {item.dosage} · {item.time_of_day}
                  </Text>
                  <Text
                    style={[styles.medFrequency, themed.medFrequency]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {item.is_prn ? "As needed (PRN)" : item.frequency}
                  </Text>
                  {item.notes && (
                    <Text
                      style={[styles.medNotes, themed.medNotes]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {item.notes}
                    </Text>
                  )}
                </View>
                {!item.is_prn && (
                  <View style={styles.logButtons}>
                    {!taken ? (
                      <TouchableOpacity
                        style={[styles.takeBtn, themed.takeBtn]}
                        onPress={() => logDose(item, true)}
                        accessibilityRole="button"
                        accessibilityLabel={`Mark ${item.name} as taken`}
                      >
                        <Ionicons
                          name="checkmark"
                          size={16}
                          color={colors.white}
                        />
                        <Text
                          style={[styles.takeBtnText, themed.takeBtnText]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          Taken
                        </Text>
                      </TouchableOpacity>
                    ) : (
                      <View style={[styles.takenBadge, themed.takenBadge]}>
                        <Text
                          style={[styles.takenBadgeText, themed.takenBadgeText]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          Done
                        </Text>
                      </View>
                    )}
                  </View>
                )}
                {item.is_prn && (
                  <TouchableOpacity
                    style={[styles.prnBtn, themed.prnBtn]}
                    onPress={() => logDose(item, true)}
                    accessibilityRole="button"
                    accessibilityLabel={`Log ${item.name} as taken now`}
                  >
                    <Text
                      style={[styles.prnBtnText, themed.prnBtnText]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      Log
                    </Text>
                  </TouchableOpacity>
                )}
              </View>
            );
          }}
        />
      )}

      {/* Add modal */}
      <Modal
        visible={showAdd}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modal, themed.modal]}>
          <SheetGrabber />
          <KeyboardAvoidingView
            style={{ flex: 1 }}
            behavior={Platform.OS === "ios" ? "padding" : undefined}
          >
            <ScrollView keyboardShouldPersistTaps="handled">
              <View style={styles.modalHeader}>
                <Text
                  style={[styles.modalTitle, themed.modalTitle]}
                  accessibilityRole="header"
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Add Medication
                </Text>
                <TouchableOpacity
                  onPress={() => setShowAdd(false)}
                  style={styles.closeBtn}
                  accessibilityRole="button"
                  accessibilityLabel="Close"
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="close" size={20} color={colors.text} />
                </TouchableOpacity>
              </View>

              {[
                {
                  key: "name",
                  label: "Medication Name *",
                  placeholder: "e.g. Sertraline",
                },
                { key: "dosage", label: "Dose", placeholder: "e.g. 50mg" },
              ].map((field) => (
                <View key={field.key} style={styles.formGroup}>
                  <Text
                    style={[styles.label, themed.label]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {field.label}
                  </Text>
                  <TextInput
                    style={[styles.input, themed.input]}
                    value={String(form[field.key as "name" | "dosage"] ?? "")}
                    onChangeText={(v) =>
                      setForm((f) => ({ ...f, [field.key]: v }))
                    }
                    placeholder={field.placeholder}
                    placeholderTextColor={colors.textMuted}
                    accessibilityLabel={field.label}
                  />
                </View>
              ))}

              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Frequency
              </Text>
              <TouchableOpacity
                style={[styles.input, themed.input, styles.pickerRow]}
                onPress={() => {
                  showActionSheet({
                    title: "Frequency",
                    options: [
                      ...FREQUENCIES.map((freq) => ({
                        label: freq,
                        onPress: () =>
                          setForm((f) => ({ ...f, frequency: freq })),
                      })),
                      { label: "Cancel", style: "cancel" as const },
                    ],
                  });
                }}
                accessibilityRole="button"
                accessibilityLabel={`Frequency: ${form.frequency}`}
                accessibilityHint="Opens frequency picker"
              >
                <Text
                  style={[styles.pickerText, themed.pickerText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {form.frequency}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={colors.textMuted}
                />
              </TouchableOpacity>

              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Time of Day
              </Text>
              <TouchableOpacity
                style={[styles.input, themed.input, styles.pickerRow]}
                onPress={() => {
                  showActionSheet({
                    title: "Time of Day",
                    options: [
                      ...TIMES.map((time) => ({
                        label: time,
                        onPress: () =>
                          setForm((f) => ({ ...f, time_of_day: time })),
                      })),
                      { label: "Cancel", style: "cancel" as const },
                    ],
                  });
                }}
                accessibilityRole="button"
                accessibilityLabel={`Time of day: ${form.time_of_day}`}
                accessibilityHint="Opens time of day picker"
              >
                <Text
                  style={[styles.pickerText, themed.pickerText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {form.time_of_day}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={16}
                  color={colors.textMuted}
                />
              </TouchableOpacity>

              <View style={styles.switchRow}>
                <Text
                  style={[styles.switchLabel, themed.switchLabel]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  PRN (As needed)
                </Text>
                <Switch
                  value={form.is_prn}
                  onValueChange={(v) => setForm((f) => ({ ...f, is_prn: v }))}
                  thumbColor={form.is_prn ? colors.primary : colors.textMuted}
                  trackColor={{
                    false: colors.border,
                    true: colors.primaryLight,
                  }}
                  ios_backgroundColor={colors.border}
                  accessibilityLabel="As needed medication toggle"
                />
              </View>

              {/* Daily reminder toggle */}
              <View style={styles.switchRow}>
                <Text
                  style={[styles.switchLabel, themed.switchLabel]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Daily reminder
                </Text>
                <Switch
                  value={form.reminder_enabled}
                  onValueChange={(v) =>
                    setForm((f) => ({ ...f, reminder_enabled: v }))
                  }
                  thumbColor={
                    form.reminder_enabled ? colors.primary : colors.textMuted
                  }
                  trackColor={{
                    false: colors.border,
                    true: colors.primaryLight,
                  }}
                  ios_backgroundColor={colors.border}
                  accessibilityLabel="Enable daily reminder"
                />
              </View>

              {/* Time picker — only shown when reminder enabled */}
              {form.reminder_enabled && (
                <View style={styles.formGroup}>
                  <Text
                    style={[styles.label, themed.label]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Reminder time
                  </Text>
                  <TouchableOpacity
                    style={[styles.input, themed.input, styles.pickerRow]}
                    onPress={() => {
                      const HOURS = Array.from({ length: 24 }, (_, h) => ({
                        label: `${h.toString().padStart(2, "0")}:${form.reminder_minute.toString().padStart(2, "0")}  (${h < 12 ? `${h === 0 ? 12 : h} AM` : `${h === 12 ? 12 : h - 12} PM`})`,
                        onPress: () =>
                          setForm((f) => ({ ...f, reminder_hour: h })),
                      }));
                      showActionSheet({
                        title: "Reminder hour",
                        options: [
                          ...HOURS,
                          { label: "Cancel", style: "cancel" as const },
                        ],
                      });
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`Reminder time: ${form.reminder_hour.toString().padStart(2, "0")}:${form.reminder_minute.toString().padStart(2, "0")}`}
                    accessibilityHint="Opens time picker"
                  >
                    <Text
                      style={[styles.pickerText, themed.pickerText]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {form.reminder_hour.toString().padStart(2, "0")}:
                      {form.reminder_minute.toString().padStart(2, "0")}
                      {"  "}(
                      {form.reminder_hour < 12
                        ? `${form.reminder_hour === 0 ? 12 : form.reminder_hour} AM`
                        : `${form.reminder_hour === 12 ? 12 : form.reminder_hour - 12} PM`}
                      )
                    </Text>
                    <Ionicons
                      name="time-outline"
                      size={16}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                </View>
              )}

              <View style={styles.formGroup}>
                <Text
                  style={[styles.label, themed.label]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Notes
                </Text>
                <TextInput
                  style={[
                    styles.input,
                    themed.input,
                    { minHeight: 80, textAlignVertical: "top" },
                  ]}
                  value={form.notes}
                  onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
                  placeholder="Any special instructions…"
                  placeholderTextColor={colors.textMuted}
                  multiline
                  accessibilityLabel="Medication notes"
                />
              </View>

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  themed.saveBtn,
                  (!form.name.trim() || saving) && styles.saveBtnDisabled,
                ]}
                onPress={addMedication}
                disabled={!form.name.trim() || saving}
                accessibilityRole="button"
                accessibilityLabel="Save medication"
              >
                {saving ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text
                    style={[styles.saveBtnText, themed.saveBtnText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Save Medication
                  </Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        header: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: Spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        title: {
          fontSize: FontSize.xxl,
          fontWeight: "800",
          color: colors.text,
        },
        addBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.md,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        addBtnText: { color: colors.white, fontWeight: "700" },
        progressCard: {
          margin: Spacing.md,
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
        },
        progressLabel: {
          fontSize: FontSize.md,
          fontWeight: "700",
          color: colors.text,
          marginBottom: Spacing.sm,
        },
        progressBar: {
          height: 8,
          backgroundColor: colors.border,
          borderRadius: 4,
          overflow: "hidden",
          marginBottom: 4,
        },
        progressFill: {
          height: 8,
          backgroundColor: colors.primary,
          borderRadius: 4,
        },
        progressDone: {
          fontSize: FontSize.sm,
          color: colors.success,
          fontWeight: "600",
          marginTop: 4,
        },
        empty: {
          flex: 1,
          justifyContent: "center",
          alignItems: "center",
          padding: Spacing.xl,
        },
        emptyIcon: { fontSize: 64, marginBottom: Spacing.md },
        emptyTitle: {
          fontSize: FontSize.xl,
          fontWeight: "700",
          color: colors.textSecondary,
          marginBottom: Spacing.sm,
        },
        emptySubtitle: {
          fontSize: FontSize.md,
          color: colors.textMuted,
          textAlign: "center",
          lineHeight: 22,
        },
        sectionTitle: {
          fontSize: FontSize.lg,
          fontWeight: "800",
          color: colors.text,
          marginBottom: Spacing.sm,
        },
        listContent: {
          padding: Spacing.md,
          gap: Spacing.sm,
          paddingBottom: 140,
        },
        medCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          flexDirection: "row",
          alignItems: "flex-start",
          gap: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          minHeight: MIN_TOUCH_TARGET + 24,
        },
        medCardTaken: {
          borderColor: colors.success,
          backgroundColor: "#f0fdf4",
        },
        medCardIcon: {
          width: 44,
          height: 44,
          justifyContent: "center",
          alignItems: "center",
        },
        medCardIconText: { fontSize: 28 },
        medInfo: { flex: 1 },
        medName: {
          fontSize: FontSize.md,
          fontWeight: "700",
          color: colors.text,
        },
        medDosage: {
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          marginTop: 2,
        },
        medFrequency: { fontSize: FontSize.xs, color: colors.textMuted },
        medNotes: {
          fontSize: FontSize.xs,
          color: colors.textMuted,
          marginTop: 2,
          fontStyle: "italic",
        },
        logButtons: { justifyContent: "center" },
        takeBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.sm,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        takeBtnText: {
          color: colors.white,
          fontWeight: "700",
          fontSize: FontSize.sm,
        },
        takenBadge: {
          backgroundColor: colors.successLight,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.sm,
          minHeight: 32,
          justifyContent: "center",
        },
        takenBadgeText: {
          color: colors.success,
          fontWeight: "700",
          fontSize: FontSize.sm,
        },
        prnBtn: {
          backgroundColor: colors.secondary,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.sm,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        prnBtnText: {
          color: colors.white,
          fontWeight: "700",
          fontSize: FontSize.sm,
        },
        modal: {
          flex: 1,
          backgroundColor: colors.background,
          padding: Spacing.xl,
        },
        modalHeader: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: Spacing.lg,
        },
        modalTitle: {
          fontSize: FontSize.xxl,
          fontWeight: "800",
          color: colors.text,
        },
        closeBtn: {
          minWidth: MIN_TOUCH_TARGET,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        closeBtnText: { fontSize: 20, color: colors.textMuted },
        formGroup: { marginBottom: Spacing.md },
        label: {
          fontSize: FontSize.sm,
          fontWeight: "700",
          color: colors.textSecondary,
          marginBottom: 6,
          marginTop: Spacing.sm,
        },
        input: {
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.md,
          padding: Spacing.md,
          fontSize: FontSize.md,
          color: colors.text,
          minHeight: MIN_TOUCH_TARGET,
        },
        pickerRow: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: Spacing.md,
        },
        pickerText: {
          fontSize: FontSize.md,
          color: colors.text,
          fontWeight: "600",
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: Spacing.xs,
          marginBottom: Spacing.md,
        },
        chip: {
          borderRadius: Radius.full,
          borderWidth: 1.5,
          borderColor: colors.border,
          paddingHorizontal: Spacing.md,
          minHeight: 36,
          justifyContent: "center",
        },
        chipActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        chipText: {
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          fontWeight: "600",
        },
        chipTextActive: { color: colors.white },
        switchRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingVertical: Spacing.md,
          marginBottom: Spacing.sm,
        },
        switchLabel: {
          fontSize: FontSize.md,
          fontWeight: "600",
          color: colors.text,
        },
        saveBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          justifyContent: "center",
          alignItems: "center",
          marginTop: Spacing.lg,
          marginBottom: Spacing.xl,
        },
        saveBtnDisabled: { opacity: 0.5 },
        saveBtnText: {
          color: colors.white,
          fontWeight: "700",
          fontSize: FontSize.lg,
        },
      }),
    [colors],
  );
}
