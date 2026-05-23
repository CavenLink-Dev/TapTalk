import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import ErrorAnimation from "@/components/ErrorAnimation";
import NavBar from "@/components/NavBar";
import SuccessAnimation from "@/components/SuccessAnimation";
import {
  FontSize,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";

interface ServiceAgreement {
  id: string;
  user_id: string;
  provider_name: string;
  services: string;
  start_date: string;
  end_date: string;
  signed: boolean;
  notes: string | null;
  created_at: string;
}

export default function ServiceAgreementsScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const [items, setItems] = useState<ServiceAgreement[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [form, setForm] = useState({
    provider_name: "",
    services: "",
    start_date: "",
    end_date: "",
    signed: false,
    notes: "",
  });

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        title: {
          fontSize: FontSize.xxl,
          fontWeight: "800",
          color: colors.text,
          padding: Spacing.md,
        },
        banner: {
          backgroundColor: colors.primaryLight,
          margin: Spacing.md,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          flexDirection: "row",
          gap: Spacing.sm,
        },
        bannerText: {
          flex: 1,
          color: colors.primaryDark,
          fontSize: FontSize.sm,
          lineHeight: 18,
        },
        card: {
          backgroundColor: colors.surface,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
        },
        cardTitle: {
          fontSize: FontSize.md,
          fontWeight: "700",
          color: colors.text,
          marginBottom: 4,
        },
        cardMeta: {
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          marginBottom: 2,
        },
        badge: {
          paddingHorizontal: 8,
          paddingVertical: 2,
          borderRadius: Radius.sm,
          alignSelf: "flex-start",
          marginTop: 4,
        },
        badgeText: { fontSize: FontSize.xs, fontWeight: "700" },
        addBtn: {
          backgroundColor: colors.primary,
          margin: Spacing.md,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          alignItems: "center",
          minHeight: MIN_TOUCH_TARGET,
        },
        addBtnText: {
          color: colors.white,
          fontWeight: "700",
          fontSize: FontSize.md,
        },
        input: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: Radius.md,
          padding: Spacing.md,
          color: colors.text,
          fontSize: FontSize.md,
          marginBottom: Spacing.sm,
        },
        label: {
          fontSize: FontSize.sm,
          fontWeight: "700",
          color: colors.text,
          marginBottom: 4,
          paddingHorizontal: Spacing.md,
        },
        empty: {
          color: colors.textMuted,
          textAlign: "center",
          padding: Spacing.lg,
        },
        toggleRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          paddingHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
        },
        saveBtn: {
          backgroundColor: colors.primary,
          margin: Spacing.md,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          alignItems: "center",
          minHeight: MIN_TOUCH_TARGET,
        },
        saveBtnText: { color: colors.white, fontWeight: "700" },
      }),
    [colors],
  );

  const load = async () => {
    if (!session?.user.id) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("service_agreements")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: false });
    setItems((data as ServiceAgreement[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [session?.user.id]);

  const save = async () => {
    if (!session?.user.id || !form.provider_name.trim()) {
      toast.error("Provider name is required");
      return;
    }
    const { error } = await supabase.from("service_agreements").insert({
      user_id: session.user.id,
      provider_name: form.provider_name.trim(),
      services: form.services.trim(),
      start_date: form.start_date || new Date().toISOString().slice(0, 10),
      end_date:
        form.end_date ||
        new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10),
      signed: form.signed,
      notes: form.notes.trim() || null,
    });
    if (error) {
      setShowError(true);
      return;
    }
    setShowAdd(false);
    setShowSuccess(true);
  };

  const isExpiring = (endDate: string) => {
    const days = Math.floor(
      (new Date(endDate).getTime() - Date.now()) / 86400000,
    );
    return days <= 30 && days >= 0;
  };
  const isExpired = (endDate: string) =>
    new Date(endDate).getTime() < Date.now();

  return (
    <SafeAreaView style={styles.container} edges={["bottom", "left", "right"]}>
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
                provider_name: "",
                services: "",
                start_date: "",
                end_date: "",
                signed: false,
                notes: "",
              });
              load();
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
      <NavBar title="Service Agreements" />
      {showAdd ? (
        <KeyboardAvoidingView
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          style={{ flex: 1 }}
        >
          <ScrollView keyboardShouldPersistTaps="handled">
            <Text
              style={styles.title}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              New Service Agreement
            </Text>
            <Text
              style={styles.label}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Provider Name
            </Text>
            <TextInput
              style={[styles.input, { marginHorizontal: Spacing.md }]}
              value={form.provider_name}
              onChangeText={(v) => setForm({ ...form, provider_name: v })}
              placeholder="e.g. Cara, Bedford Group"
              placeholderTextColor={colors.textMuted}
            />
            <Text
              style={styles.label}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Services Covered
            </Text>
            <TextInput
              style={[
                styles.input,
                { marginHorizontal: Spacing.md, minHeight: 80 },
              ]}
              value={form.services}
              onChangeText={(v) => setForm({ ...form, services: v })}
              placeholder="e.g. Daily support, transport"
              placeholderTextColor={colors.textMuted}
              multiline
            />
            <Text
              style={styles.label}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Start Date (YYYY-MM-DD)
            </Text>
            <TextInput
              style={[styles.input, { marginHorizontal: Spacing.md }]}
              value={form.start_date}
              onChangeText={(v) => setForm({ ...form, start_date: v })}
              placeholder="2025-01-01"
              placeholderTextColor={colors.textMuted}
            />
            <Text
              style={styles.label}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              End Date (YYYY-MM-DD)
            </Text>
            <TextInput
              style={[styles.input, { marginHorizontal: Spacing.md }]}
              value={form.end_date}
              onChangeText={(v) => setForm({ ...form, end_date: v })}
              placeholder="2026-01-01"
              placeholderTextColor={colors.textMuted}
            />
            <View style={styles.toggleRow}>
              <TouchableOpacity
                onPress={() => setForm({ ...form, signed: !form.signed })}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: form.signed }}
              >
                <Ionicons
                  name={form.signed ? "checkbox" : "square-outline"}
                  size={28}
                  color={colors.primary}
                />
              </TouchableOpacity>
              <Text
                style={{ color: colors.text }}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Agreement signed
              </Text>
            </View>
            <Text
              style={styles.label}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Notes
            </Text>
            <TextInput
              style={[
                styles.input,
                { marginHorizontal: Spacing.md, minHeight: 80 },
              ]}
              value={form.notes}
              onChangeText={(v) => setForm({ ...form, notes: v })}
              multiline
              placeholderTextColor={colors.textMuted}
            />
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={save}
              accessibilityRole="button"
            >
              <Text
                style={styles.saveBtnText}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Save
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.saveBtn,
                {
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setShowAdd(false)}
              accessibilityRole="button"
            >
              <Text
                style={{ color: colors.text, fontWeight: "700" }}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          </ScrollView>
        </KeyboardAvoidingView>
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: 140 }}>
          <View style={styles.banner}>
            <Ionicons
              name="document-text"
              size={22}
              color={colors.primaryDark}
            />
            <Text
              style={styles.bannerText}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              NDIS Service Agreements set out the services your provider will
              deliver. Both parties should sign. Review annually or when your
              plan changes.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => setShowAdd(true)}
            accessibilityRole="button"
            accessibilityLabel="Add service agreement"
          >
            <Text
              style={styles.addBtnText}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              + Add Agreement
            </Text>
          </TouchableOpacity>
          {loading ? null : items.length === 0 ? (
            <Text
              style={styles.empty}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              No agreements yet. Add one to keep track.
            </Text>
          ) : (
            items.map((a) => {
              const expired = isExpired(a.end_date);
              const expiring = !expired && isExpiring(a.end_date);
              return (
                <View key={a.id} style={styles.card}>
                  <Text
                    style={styles.cardTitle}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {a.provider_name}
                  </Text>
                  {!!a.services && (
                    <Text
                      style={styles.cardMeta}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {a.services}
                    </Text>
                  )}
                  <Text
                    style={styles.cardMeta}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {a.start_date} → {a.end_date}
                  </Text>
                  <View
                    style={{ flexDirection: "row", gap: 6, flexWrap: "wrap" }}
                  >
                    <View
                      style={[
                        styles.badge,
                        {
                          backgroundColor: a.signed
                            ? colors.success + "22"
                            : colors.warning + "22",
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.badgeText,
                          { color: a.signed ? colors.success : colors.warning },
                        ]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {a.signed ? "Signed" : "Unsigned"}
                      </Text>
                    </View>
                    {expired && (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: colors.danger + "22" },
                        ]}
                      >
                        <Text
                          style={[styles.badgeText, { color: colors.danger }]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          Expired
                        </Text>
                      </View>
                    )}
                    {expiring && (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: colors.warning + "22" },
                        ]}
                      >
                        <Text
                          style={[styles.badgeText, { color: colors.warning }]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          Expiring soon
                        </Text>
                      </View>
                    )}
                  </View>
                  {!!a.notes && (
                    <Text
                      style={[styles.cardMeta, { marginTop: 6 }]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {a.notes}
                    </Text>
                  )}
                </View>
              );
            })
          )}
          <TouchableOpacity
            style={[styles.card, { alignItems: "center" }]}
            onPress={() =>
              Linking.openURL(
                "https://www.ndis.gov.au/participants/working-providers/service-agreements-and-service-bookings",
              )
            }
            accessibilityRole="link"
          >
            <Text
              style={{ color: colors.primary, fontWeight: "700" }}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              NDIS guidance on Service Agreements →
            </Text>
          </TouchableOpacity>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}
