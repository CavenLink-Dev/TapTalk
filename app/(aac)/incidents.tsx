import { showActionSheet } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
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
import { CRISIS_NUMBERS } from "@/constants/data";
import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Incident } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";

// iOS system semantic palette - red/orange/green/maroon equivalents.
const SEVERITIES: {
  id: string;
  label: string;
  colorKey: "success" | "warning" | "danger" | "critical";
}[] = [
  { id: "low", label: "Low", colorKey: "success" },
  { id: "medium", label: "Medium", colorKey: "warning" },
  { id: "high", label: "High", colorKey: "danger" },
  { id: "critical", label: "Critical", colorKey: "critical" },
];

export default function IncidentsScreen() {
  const styles = useStyles();

  const session = useAppStore((s) => s.session);
  const { colors } = useTheme();
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    description: "",
    severity: "medium",
    location: "",
    witnesses: "",
  });
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);

  const severityColor = useCallback(
    (key: (typeof SEVERITIES)[number]["colorKey"]) => {
      switch (key) {
        case "success":
          return colors.success;
        case "warning":
          return colors.warning;
        case "danger":
          return colors.danger;
        case "critical":
          return colors.emergency;
      }
    },
    [colors],
  );

  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        header: {
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        title: { color: colors.text },
        subtitle: { color: colors.textMuted },
        addBtn: { backgroundColor: colors.emergency },
        addBtnText: { color: colors.white },
        commissionBanner: { borderLeftColor: colors.warning },
        commissionText: { color: colors.text },
        commissionLink: { color: colors.warning },
        emptyTitle: { color: colors.textSecondary },
        emptySubtitle: { color: colors.textMuted },
        incidentCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        severityBadgeText: { color: colors.white },
        incidentDate: { color: colors.textMuted },
        incidentDesc: { color: colors.text },
        incidentMeta: { color: colors.textMuted },
        statusBadgeResolved: { backgroundColor: colors.successLight },
        statusBadgeText: { color: colors.text },
        modal: { backgroundColor: colors.background },
        modalTitle: { color: colors.text },
        closeBtnText: { color: colors.textMuted },
        label: { color: colors.textSecondary },
        input: { borderColor: colors.border, color: colors.text },
        severityChipText: { color: colors.text },
        saveBtn: { backgroundColor: colors.emergency },
        saveBtnText: { color: colors.white },
      }),
    [colors],
  );

  const loadIncidents = useCallback(async () => {
    if (!session?.user.id) return;
    setLoading(true);
    const { data } = await supabase
      .from("incidents")
      .select("*")
      .eq("user_id", session.user.id)
      .order("occurred_at", { ascending: false });
    if (data) setIncidents(data as Incident[]);
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const addIncident = async () => {
    if (!form.description.trim() || !session?.user.id) return;
    setSaving(true);
    const { error } = await supabase.from("incidents").insert({
      user_id: session.user.id,
      description: form.description.trim(),
      severity: form.severity,
      location: form.location.trim() || null,
      witnesses: form.witnesses.trim() || null,
      status: "reported",
    });
    setSaving(false);
    if (error) {
      setShowError(true);
      return;
    }
    setShowAdd(false);
    setShowSuccess(true);
  };

  const getSeverity = (id: string) => {
    const match = SEVERITIES.find((s) => s.id === id) ?? SEVERITIES[0];
    return {
      ...match,
      color: severityColor(match.colorKey),
    };
  };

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
                description: "",
                severity: "medium",
                location: "",
                witnesses: "",
              });
              loadIncidents();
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
      <NavBar title="Incidents" />
      <View style={[styles.header, themed.header]}>
        <View>
          <Text
            style={[styles.title, themed.title]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Incidents
          </Text>
          <Text
            style={[styles.subtitle, themed.subtitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            NDIS reportable incidents
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.addBtn, themed.addBtn]}
          onPress={() => setShowAdd(true)}
          accessibilityRole="button"
          accessibilityLabel="Report incident"
        >
          <Text
            style={[styles.addBtnText, themed.addBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            + Report
          </Text>
        </TouchableOpacity>
      </View>

      {/* NDIS Commission notice */}
      <View style={[styles.commissionBanner, themed.commissionBanner]}>
        <View
          style={{ flexDirection: "row", alignItems: "flex-start", gap: 8 }}
        >
          <Ionicons
            name="business"
            size={18}
            color={colors.text}
            style={{ marginTop: 2 }}
          />
          <Text
            style={[styles.commissionText, themed.commissionText, { flex: 1 }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Serious incidents must be reported to the NDIS Quality & Safeguards
            Commission within 24 hours.
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => {
            const ndis = CRISIS_NUMBERS.find(
              (c) => c.label === "NDIS Quality & Safeguards",
            );
            if (ndis)
              showActionSheet({
                title: "NDIS Commission",
                message: ndis.number,
                options: [
                  {
                    label: "Call",
                    onPress: () =>
                      Linking.openURL(`tel:${ndis.number.replace(/\s/g, "")}`),
                  },
                  { label: "Cancel", style: "cancel" },
                ],
              });
          }}
          accessibilityRole="button"
          accessibilityLabel="Contact NDIS Commission"
        >
          <Text
            style={[styles.commissionLink, themed.commissionLink]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Contact Commission →
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1, 2].map((i) => (
            <CardRowSkeleton key={i} />
          ))}
        </View>
      ) : incidents.length === 0 ? (
        <EmptyState
          icon="checkmark-done-circle-outline"
          title="No incidents recorded"
          subtitle="Good news - no incidents logged. Use this to safely report anything involving you or your supports."
          action={{ label: "Report Incident", onPress: () => setShowAdd(true) }}
        />
      ) : (
        <FlatList
          data={incidents}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadIncidents}
              tintColor="transparent"
            />
          }
          ListHeaderComponent={
            loading ? (
              <PullToRefreshIndicator refreshing={loading} />
            ) : undefined
          }
          renderItem={({ item }) => {
            const sev = getSeverity(item.severity);
            return (
              <View
                style={[
                  styles.incidentCard,
                  themed.incidentCard,
                  { borderLeftColor: sev.color },
                ]}
              >
                <View style={styles.incidentCardHeader}>
                  <View
                    style={[
                      styles.severityBadge,
                      { backgroundColor: sev.color },
                    ]}
                  >
                    <Text
                      style={[
                        styles.severityBadgeText,
                        themed.severityBadgeText,
                      ]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {sev.label}
                    </Text>
                  </View>
                  <Text
                    style={[styles.incidentDate, themed.incidentDate]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {new Date(item.occurred_at).toLocaleDateString("en-AU")}
                  </Text>
                </View>
                <Text
                  style={[styles.incidentDesc, themed.incidentDesc]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {item.description}
                </Text>
                {item.location && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Ionicons
                      name="location"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <Text
                      style={[styles.incidentMeta, themed.incidentMeta]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {item.location}
                    </Text>
                  </View>
                )}
                {item.witnesses && (
                  <View
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Ionicons
                      name="eye"
                      size={14}
                      color={colors.textSecondary}
                    />
                    <Text
                      style={[styles.incidentMeta, themed.incidentMeta]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {item.witnesses}
                    </Text>
                  </View>
                )}
                <View
                  style={[
                    styles.statusBadge,
                    item.status === "resolved" && styles.statusBadgeResolved,
                    item.status === "resolved" && themed.statusBadgeResolved,
                  ]}
                >
                  <Text
                    style={[styles.statusBadgeText, themed.statusBadgeText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {item.status}
                  </Text>
                </View>
              </View>
            );
          }}
        />
      )}

      {/* Add incident modal */}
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
                  Report Incident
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

              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                What happened? *
              </Text>
              <TextInput
                style={[styles.input, themed.input, styles.inputMultiline]}
                value={form.description}
                onChangeText={(v) => setForm((f) => ({ ...f, description: v }))}
                placeholder="Describe what happened clearly and factually…"
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
                accessibilityLabel="Incident description"
              />

              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Severity
              </Text>
              {(() => {
                const current =
                  SEVERITIES.find((s) => s.id === form.severity) ??
                  SEVERITIES[1];
                const currentColor = severityColor(current.colorKey);
                const pickSeverity = () => {
                  showActionSheet({
                    title: "Severity",
                    options: [
                      ...SEVERITIES.map((s) => ({
                        label: s.label,
                        onPress: () =>
                          setForm((f) => ({ ...f, severity: s.id })),
                      })),
                      { label: "Cancel", style: "cancel" as const },
                    ],
                  });
                };
                return (
                  <TouchableOpacity
                    onPress={pickSeverity}
                    style={[
                      styles.severityChip,
                      {
                        borderColor: currentColor,
                        backgroundColor: currentColor,
                        alignSelf: "flex-start",
                        flexDirection: "row",
                        gap: 6,
                      },
                    ]}
                    accessibilityRole="button"
                    accessibilityLabel={`Severity ${current.label}`}
                    accessibilityHint="Opens severity picker"
                  >
                    <Text
                      style={[
                        styles.severityChipText,
                        themed.severityChipText,
                        { color: colors.white },
                      ]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {current.label}
                    </Text>
                    <Ionicons
                      name="chevron-down"
                      size={16}
                      color={colors.white}
                    />
                  </TouchableOpacity>
                );
              })()}

              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Location
              </Text>
              <TextInput
                style={[styles.input, themed.input]}
                value={form.location}
                onChangeText={(v) => setForm((f) => ({ ...f, location: v }))}
                placeholder="Where did this happen?"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Incident location"
              />

              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Witnesses
              </Text>
              <TextInput
                style={[styles.input, themed.input]}
                value={form.witnesses}
                onChangeText={(v) => setForm((f) => ({ ...f, witnesses: v }))}
                placeholder="Names of anyone who witnessed this"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Witnesses"
              />

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  themed.saveBtn,
                  (!form.description.trim() || saving) &&
                    styles.saveBtnDisabled,
                ]}
                onPress={addIncident}
                disabled={!form.description.trim() || saving}
                accessibilityRole="button"
                accessibilityLabel="Submit incident report"
              >
                {saving ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text
                    style={[styles.saveBtnText, themed.saveBtnText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Submit Report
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
        subtitle: { fontSize: FontSize.sm, color: colors.textMuted },
        addBtn: {
          backgroundColor: colors.emergency,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.md,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        addBtnText: { color: colors.white, fontWeight: "700" },
        commissionBanner: {
          backgroundColor: "rgba(255,159,10,0.12)",
          borderLeftWidth: 4,
          borderLeftColor: colors.warning,
          padding: Spacing.md,
          marginHorizontal: Spacing.md,
          marginTop: Spacing.md,
          borderRadius: Radius.md,
        },
        commissionText: {
          fontSize: FontSize.sm,
          color: colors.text,
          lineHeight: 18,
          fontFamily: Fonts.regular,
        },
        commissionLink: {
          color: colors.warning,
          fontFamily: Fonts.bold,
          fontSize: FontSize.sm,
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
        listContent: {
          padding: Spacing.md,
          gap: Spacing.sm,
          paddingBottom: 140,
        },
        incidentCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          borderLeftWidth: 4,
          borderLeftColor: colors.border,
          borderWidth: 1,
          borderColor: colors.border,
          ...Shadow.sm,
        },
        incidentCardHeader: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: Spacing.xs,
        },
        severityBadge: {
          borderRadius: Radius.sm,
          paddingHorizontal: Spacing.sm,
          paddingVertical: 3,
        },
        severityBadgeText: {
          color: colors.white,
          fontSize: FontSize.xs,
          fontWeight: "700",
        },
        incidentDate: { fontSize: FontSize.xs, color: colors.textMuted },
        incidentDesc: {
          fontSize: FontSize.md,
          color: colors.text,
          lineHeight: 22,
          marginBottom: Spacing.xs,
        },
        incidentMeta: {
          fontSize: FontSize.sm,
          color: colors.textMuted,
          marginBottom: 2,
        },
        statusBadge: {
          alignSelf: "flex-start",
          backgroundColor: "rgba(255,159,10,0.16)",
          borderRadius: Radius.sm,
          paddingHorizontal: Spacing.sm,
          paddingVertical: 2,
          marginTop: 4,
        },
        statusBadgeResolved: { backgroundColor: colors.successLight },
        statusBadgeText: {
          fontSize: FontSize.xs,
          fontWeight: "600",
          color: colors.text,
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
        label: {
          fontSize: FontSize.sm,
          fontWeight: "700",
          color: colors.textSecondary,
          marginBottom: 6,
          marginTop: Spacing.md,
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
        inputMultiline: { minHeight: 120, textAlignVertical: "top" },
        severityChip: {
          borderRadius: Radius.full,
          borderWidth: 2,
          paddingHorizontal: Spacing.md,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        severityChipText: {
          fontSize: FontSize.sm,
          fontWeight: "700",
          color: colors.text,
        },
        saveBtn: {
          backgroundColor: colors.emergency,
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
