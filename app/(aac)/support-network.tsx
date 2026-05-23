import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { showActionSheet } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Animated,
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
import SheetGrabber from "@/components/SheetGrabber";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import SuccessAnimation from "@/components/SuccessAnimation";
import {
  FontSize,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { usePressableScale } from "@/hooks/usePressableScale";
import { confirmDestructive } from "@/lib/actionSheet";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { SupportWorker } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";

const ROLES = [
  "Support Worker",
  "Plan Manager",
  "Support Coordinator",
  "OT",
  "Allied Health",
  "Carer",
];

export default function SupportNetworkScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const [workers, setWorkers] = useState<SupportWorker[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [form, setForm] = useState({
    name: "",
    role: "",
    agency: "",
    phone: "",
    email: "",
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
        emptyTitle: { color: colors.textSecondary },
        emptySubtitle: { color: colors.textMuted },
        modal: { backgroundColor: colors.background },
        modalTitle: { color: colors.text },
        label: { color: colors.textSecondary },
        input: { borderColor: colors.border, color: colors.text },
        saveBtn: { backgroundColor: colors.primary },
        saveBtnText: { color: colors.white },
      }),
    [colors],
  );

  const loadWorkers = useCallback(async () => {
    if (!session?.user.id) return;
    setLoading(true);
    const { data } = await supabase
      .from("support_workers")
      .select("*")
      .eq("user_id", session.user.id)
      .order("name");
    if (data) setWorkers(data as SupportWorker[]);
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    loadWorkers();
  }, [loadWorkers]);

  const addWorker = async () => {
    if (!form.name.trim() || !session?.user.id) return;
    setSaving(true);
    const { error } = await supabase.from("support_workers").insert({
      user_id: session.user.id,
      name: form.name.trim(),
      role: form.role || null,
      agency: form.agency.trim() || null,
      phone: form.phone.trim() || null,
      email: form.email.trim() || null,
    });
    setSaving(false);
    if (error) {
      setShowError(true);
      return;
    }
    setShowAdd(false);
    setShowSuccess(true);
  };

  const removeWorker = (worker: SupportWorker) => {
    confirmDestructive({
      title: "Remove Contact",
      message: `Remove ${worker.name}?`,
      destructiveLabel: "Remove",
      onConfirm: async () => {
        await supabase.from("support_workers").delete().eq("id", worker.id);
        setWorkers((ws) => ws.filter((w) => w.id !== worker.id));
      },
    });
  };

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom"]}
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
              setForm({ name: "", role: "", agency: "", phone: "", email: "" });
              loadWorkers();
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
      <NavBar title="Support Network" />
      <View style={[styles.header, themed.header]}>
        <Text
          style={[styles.title, themed.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Support Network
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, themed.addBtn]}
          onPress={() => setShowAdd(true)}
          accessibilityRole="button"
          accessibilityLabel="Add support worker"
        >
          <Text
            style={[styles.addBtnText, themed.addBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            + Add
          </Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View style={{ padding: 16, gap: 14 }}>
          {[0, 1, 2, 3].map((i) => (
            <CardRowSkeleton key={i} />
          ))}
        </View>
      ) : workers.length === 0 ? (
        <EmptyState
          icon="people-outline"
          title="No contacts yet"
          subtitle="Add your support workers, plan manager, and carers so you can call them quickly."
          action={{ label: "Add Contact", onPress: () => setShowAdd(true) }}
        />
      ) : (
        <FlatList
          data={workers}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl
              refreshing={loading}
              onRefresh={loadWorkers}
              tintColor="transparent"
            />
          }
          ListHeaderComponent={
            loading ? (
              <PullToRefreshIndicator refreshing={loading} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <WorkerCard
              worker={item}
              onCall={
                item.phone
                  ? () => Linking.openURL(`tel:${item.phone}`)
                  : undefined
              }
              onEmail={
                item.email
                  ? () => Linking.openURL(`mailto:${item.email}`)
                  : undefined
              }
              onRemove={() => removeWorker(item)}
            />
          )}
        />
      )}

      {/* Add worker modal */}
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
                  Add Contact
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
                  label: "Full Name *",
                  placeholder: "e.g. Sarah Johnson",
                  keyboard: "default" as const,
                },
                {
                  key: "agency",
                  label: "Agency / Organisation",
                  placeholder: "e.g. Minda, Novita",
                  keyboard: "default" as const,
                },
                {
                  key: "phone",
                  label: "Phone",
                  placeholder: "04xx xxx xxx",
                  keyboard: "phone-pad" as const,
                },
                {
                  key: "email",
                  label: "Email",
                  placeholder: "worker@agency.com.au",
                  keyboard: "email-address" as const,
                },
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
                    value={(form as Record<string, string>)[field.key]}
                    onChangeText={(v) =>
                      setForm((f) => ({ ...f, [field.key]: v }))
                    }
                    placeholder={field.placeholder}
                    placeholderTextColor={colors.textMuted}
                    keyboardType={field.keyboard}
                    accessibilityLabel={field.label}
                  />
                </View>
              ))}

              {/* Role picker */}
              <Text
                style={[styles.label, themed.label]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Role
              </Text>
              <TouchableOpacity
                onPress={() => {
                  showActionSheet({
                    title: "Role",
                    options: [
                      ...ROLES.map((r) => ({
                        label: r,
                        onPress: () => setForm((f) => ({ ...f, role: r })),
                      })),
                      {
                        label: "Clear",
                        style: "destructive" as const,
                        onPress: () => setForm((f) => ({ ...f, role: "" })),
                      },
                      { label: "Cancel", style: "cancel" as const },
                    ],
                  });
                }}
                style={[
                  styles.input,
                  themed.input,
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel={
                  form.role ? `Role ${form.role}` : "Select role"
                }
                accessibilityHint="Opens role picker"
              >
                <Text
                  style={{
                    color: form.role ? colors.text : colors.textMuted,
                    fontSize: FontSize.md,
                  }}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {form.role || "Select role"}
                </Text>
                <Ionicons
                  name="chevron-down"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  themed.saveBtn,
                  (!form.name.trim() || saving) && styles.saveBtnDisabled,
                ]}
                onPress={addWorker}
                disabled={!form.name.trim() || saving}
                accessibilityRole="button"
                accessibilityLabel="Save contact"
              >
                {saving ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text
                    style={[styles.saveBtnText, themed.saveBtnText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Save Contact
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

// ─── iOS-style pressable worker card ──────────────────────────
function WorkerCard({
  worker,
  onCall,
  onEmail,
  onRemove,
}: {
  worker: SupportWorker;
  onCall?: () => void;
  onEmail?: () => void;
  onRemove: () => void;
}) {
  const styles = useStyles();

  const { colors } = useTheme();
  const press = usePressableScale({ pressedScale: 0.98 });
  const primaryAction = onCall ?? onEmail ?? (() => {});
  return (
    <Animated.View style={{ transform: press.transform }}>
      <TouchableOpacity
        style={styles.workerCard}
        onPress={primaryAction}
        onPressIn={press.onPressIn}
        onPressOut={press.onPressOut}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={`${worker.name}${worker.role ? ", " + worker.role : ""}`}
      >
        <View style={styles.workerAvatar}>
          <Text
            style={styles.workerInitial}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {worker.name.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View style={styles.workerInfo}>
          <Text
            style={styles.workerName}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {worker.name}
          </Text>
          {worker.role && (
            <Text
              style={styles.workerRole}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {worker.role}
            </Text>
          )}
          {worker.agency && (
            <Text
              style={styles.workerAgency}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {worker.agency}
            </Text>
          )}
        </View>
        <View style={styles.workerActions}>
          {onCall && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onCall}
              accessibilityRole="button"
              accessibilityLabel={`Call ${worker.name}`}
            >
              <Ionicons name="call" size={18} color={colors.primary} />
            </TouchableOpacity>
          )}
          {onEmail && (
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={onEmail}
              accessibilityRole="button"
              accessibilityLabel={`Email ${worker.name}`}
            >
              <Ionicons name="mail" size={18} color={colors.primary} />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionBtn, styles.removeBtn]}
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${worker.name}`}
          >
            <Ionicons name="trash" size={16} color={colors.danger} />
          </TouchableOpacity>
        </View>
      </TouchableOpacity>
    </Animated.View>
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
        workerCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          minHeight: MIN_TOUCH_TARGET + 24,
        },
        workerAvatar: {
          width: 48,
          height: 48,
          borderRadius: 24,
          backgroundColor: colors.primary,
          justifyContent: "center",
          alignItems: "center",
        },
        workerInitial: {
          color: colors.white,
          fontSize: FontSize.xl,
          fontWeight: "800",
        },
        workerInfo: { flex: 1 },
        workerName: {
          fontSize: FontSize.md,
          fontWeight: "700",
          color: colors.text,
        },
        workerRole: {
          fontSize: FontSize.sm,
          color: colors.primary,
          fontWeight: "600",
          marginTop: 2,
        },
        workerAgency: { fontSize: FontSize.sm, color: colors.textMuted },
        workerActions: { flexDirection: "row", gap: 4 },
        actionBtn: {
          width: MIN_TOUCH_TARGET,
          height: MIN_TOUCH_TARGET,
          borderRadius: Radius.md,
          backgroundColor: colors.primaryLight,
          justifyContent: "center",
          alignItems: "center",
        },
        actionBtnText: { fontSize: 18 },
        removeBtn: { backgroundColor: colors.errorLight },
        removeBtnText: { fontSize: 14, color: colors.error },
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
        saveBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          justifyContent: "center",
          alignItems: "center",
          marginTop: Spacing.sm,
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
