import NavBar from "@/components/NavBar";
import OrbitalLoader from "@/components/OrbitalLoader";
import ReAuthGate from "@/components/ReAuthGate";
import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import {
  GRACE_PERIOD_DAYS,
  cancelAccountDeletion,
  getPendingDeletion,
  requestAccountDeletion,
  type AccountDeletionRequest,
} from "@/lib/accountDeletion";
import { confirmDestructive, showActionSheet } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { ConsentRecord } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Linking,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IoniconName = keyof typeof Ionicons.glyphMap;
type AuthSession = {
  user: {
    id: string;
    email?: string;
    app_metadata?: {
      provider?: string;
      providers?: string[];
    };
  };
} | null;

function getAuthProviders(session: AuthSession): string[] {
  const providers = session?.user.app_metadata?.providers ?? [];
  const provider = session?.user.app_metadata?.provider
    ? [session.user.app_metadata.provider]
    : [];
  return Array.from(
    new Set([...providers, ...provider].map((p) => p.toLowerCase())),
  );
}

function shouldRequirePasswordReAuth(session: AuthSession): boolean {
  const providers = getAuthProviders(session);
  return providers.length === 1 && providers[0] === "email";
}

const RIGHTS_ROWS: { icon: IoniconName; text: string }[] = [
  {
    icon: "document-text",
    text: "Right to access your data - contact support@TapTalk.com.au",
  },
  {
    icon: "create",
    text: "Right to correct your data - update in app or contact support",
  },
  { icon: "trash", text: "Right to delete your data - use the button below" },
  {
    icon: "cloud-upload",
    text: "Right to data portability - export in History screen",
  },
];

const CONSENT_ITEMS = [
  {
    key: "communication_logging",
    label: "Communication Logging",
    desc: "Your messages are saved to help track progress and share with your support team (if you agree). You can turn this off at any time.",
  },
  {
    key: "analytics",
    label: "App Improvement Data",
    desc: "Anonymous usage data to help improve TapTalk. No personal communication content is included.",
  },
  {
    key: "worker_sharing",
    label: "Share with Support Workers",
    desc: "Allows your support workers to see your communication history and NDIS notes.",
  },
  {
    key: "ndis_information_sharing",
    label: "NDIS Information Sharing",
    desc: "Allow your TapTalk data (goals, progress notes, communication summaries) to be shared with the NDIA during plan reviews. You can revoke this at any time.",
  },
];

const RETENTION_ROWS: { icon: IoniconName; text: string }[] = [
  {
    icon: "time",
    text: "Active account data is kept while your account is open, per Privacy Act 1988 / Australian Privacy Principle 11.",
  },
  {
    icon: "archive",
    text: "NDIS evidence (goals, progress notes, incident reports) is retained for 7 years after deletion to meet NDIS Quality and Safeguards Commission record-keeping rules.",
  },
  {
    icon: "analytics",
    text: "Anonymous analytics are aggregated and cannot be linked back to you. Retained indefinitely.",
  },
  {
    icon: "trash-bin",
    text: "On account deletion, personal data is purged after the grace period. NDIS-required records are kept de-identified for the 7-year window then permanently destroyed.",
  },
];

export default function PrivacySettingsScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        title: { color: colors.text },
        banner: { backgroundColor: colors.primaryLight },
        bannerTitle: { color: colors.primaryDark },
        bannerDesc: { color: colors.primaryDark },
        sectionTitle: { color: colors.textMuted },
        consentList: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        consentRowBorder: { borderBottomColor: colors.border },
        consentLabel: { color: colors.text },
        consentDesc: { color: colors.textSecondary },
        saveBtn: { backgroundColor: colors.primary },
        saveBtnText: { color: colors.white },
        infoBox: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        infoText: { color: colors.textSecondary },
        deleteBtn: { borderColor: colors.emergency },
        deleteBtnText: { color: colors.emergency },
        deleteNote: { color: colors.textMuted },
      }),
    [colors],
  );
  const session = useAppStore((s) => s.session);
  const clearStore = useAppStore((s) => s.clearStore);
  const [consents, setConsents] = useState<Record<string, boolean>>({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showDeleteGate, setShowDeleteGate] = useState(false);

  const loadConsents = async () => {
    if (!session?.user.id) return;
    const { data } = await supabase
      .from("consent_records")
      .select("*")
      .eq("user_id", session.user.id);
    const map: Record<string, boolean> = {};
    for (const row of (data as ConsentRecord[]) ?? []) {
      map[row.consent_type] = row.granted;
    }
    setConsents(map);
    setLoading(false);
  };

  useEffect(() => {
    loadConsents();
  }, [session?.user.id]);

  const toggleConsent = (key: string, value: boolean) => {
    setConsents((prev) => ({ ...prev, [key]: value }));
  };

  const saveConsents = async () => {
    if (!session?.user.id) return;
    setSaving(true);
    for (const key of Object.keys(consents)) {
      await supabase.from("consent_records").upsert(
        {
          user_id: session.user.id,
          consent_type: key,
          granted: consents[key],
          updated_at: new Date().toISOString(),
        },
        { onConflict: "user_id,consent_type" },
      );
    }
    setSaving(false);
    toast.success("Saved", {
      description: "Your privacy settings have been updated.",
    });
  };

  const [pendingDeletion, setPendingDeletion] =
    useState<AccountDeletionRequest | null>(null);
  useEffect(() => {
    getPendingDeletion().then(setPendingDeletion);
  }, [session?.user.id]);

  const deleteAccount = () => setShowDeleteGate(true);
  const requiresPasswordReAuth = shouldRequirePasswordReAuth(
    session as AuthSession,
  );

  const confirmDeleteAccount = () => {
    setShowDeleteGate(false);
    confirmDestructive({
      title: "Delete Account",
      message: `This will schedule your TapTalk account for permanent deletion in ${GRACE_PERIOD_DAYS} days. You can cancel any time before then.\n\nContact your support worker or NDIS plan manager before deleting your account.`,
      destructiveLabel: "Schedule deletion",
      onConfirm: async () => {
        const { data, error } = await requestAccountDeletion();
        if (error) {
          toast.error("Error", { description: error.message });
          return;
        }
        if (!data) {
          toast.error("Could not schedule deletion", {
            description: "Please try again.",
          });
          return;
        }
        setPendingDeletion(data);
        await supabase.auth.signOut();
        clearStore();
        toast.success("Deletion scheduled", {
          description: data?.confirmation_email_sent
            ? `Your account will be permanently deleted on ${new Date(data.scheduled_for).toLocaleDateString()}. A confirmation email has been sent.`
            : `Your account will be permanently deleted on ${new Date(data.scheduled_for).toLocaleDateString()}. To cancel, sign in within ${GRACE_PERIOD_DAYS} days.`,
        });
        router.replace("/(auth)/login");
      },
    });
  };

  const requestDataAccess = () => {
    const email = "support@TapTalk.com.au";
    const subject = encodeURIComponent(
      "Data Access Request - Privacy Act 1988 (APP 12)",
    );
    const body = encodeURIComponent(
      `Hello TapTalk Team,\n\nI am requesting a copy of all personal information you hold about me, under the Privacy Act 1988 (Cth) and Australian Privacy Principle 12.\n\nAccount email: ${session?.user.email ?? "(your account email)"}\nUser ID: ${session?.user.id ?? "(your user ID)"}\n\nPlease confirm receipt and provide an estimated response time.\n\nThank you.`,
    );
    Linking.openURL(`mailto:${email}?subject=${subject}&body=${body}`).catch(
      () =>
        toast.error("Could not open email", {
          description: `Please email ${email} from your preferred email app.`,
        }),
    );
  };

  const manageNominee = () => {
    showActionSheet({
      title: "Authorised Representative / Nominee",
      message:
        "Under the NDIS Act 2013, you can appoint a Nominee (Plan Nominee or Correspondence Nominee) to act on your behalf with the NDIA.\n\nTapTalk will display your registered nominee here once verified by the NDIA.",
      options: [
        {
          label: "Call NDIA (1800 800 110)",
          onPress: () => Linking.openURL("tel:1800800110").catch(() => {}),
        },
        {
          label: "Open NDIS website",
          onPress: () =>
            Linking.openURL(
              "https://www.ndis.gov.au/participants/working-providers/nominees",
            ).catch(() => {}),
        },
        { label: "Close", style: "cancel" },
      ],
    });
  };

  const undoDeletion = () => {
    confirmDestructive({
      title: "Cancel deletion",
      message:
        "Are you sure you want to keep your account and stop the scheduled deletion?",
      destructiveLabel: "Cancel deletion",
      onConfirm: async () => {
        const { error } = await cancelAccountDeletion();
        if (error) {
          toast.error("Error", { description: error.message });
          return;
        }
        setPendingDeletion(null);
        toast.success("Cancelled", {
          description: "Your account deletion has been cancelled.",
        });
      },
    });
  };

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="Privacy" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        <Text
          style={[styles.title, themed.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Privacy & Data
        </Text>

        {/* NDIS privacy banner */}
        <View style={[styles.banner, themed.banner]}>
          <Ionicons
            name="shield-checkmark"
            size={28}
            color={colors.primary}
            style={{ marginRight: Spacing.sm }}
          />
          <View style={styles.bannerInfo}>
            <Text
              style={[styles.bannerTitle, themed.bannerTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              NDIS Privacy Act 1988
            </Text>
            <Text
              style={[styles.bannerDesc, themed.bannerDesc]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Your data is stored in Australia (Sydney) and protected by the
              Privacy Act 1988 and Australian Privacy Principles. You have the
              right to access, correct, and delete your data.
            </Text>
          </View>
        </View>

        {/* Consent toggles */}
        {loading ? (
          <View style={{ alignItems: "center", marginTop: 40 }}>
            <OrbitalLoader size={64} />
          </View>
        ) : (
          <View style={styles.section}>
            <Text
              style={[styles.sectionTitle, themed.sectionTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Your Choices
            </Text>
            <View style={[styles.consentList, themed.consentList]}>
              {CONSENT_ITEMS.map((item, i) => (
                <View
                  key={item.key}
                  style={[
                    styles.consentRow,
                    i < CONSENT_ITEMS.length - 1 && styles.consentRowBorder,
                    i < CONSENT_ITEMS.length - 1 && themed.consentRowBorder,
                  ]}
                >
                  <View style={styles.consentInfo}>
                    <Text
                      style={[styles.consentLabel, themed.consentLabel]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {item.label}
                    </Text>
                    <Text
                      style={[styles.consentDesc, themed.consentDesc]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {item.desc}
                    </Text>
                  </View>
                  <Switch
                    value={consents[item.key] ?? false}
                    onValueChange={(v) => toggleConsent(item.key, v)}
                    trackColor={{ false: colors.border, true: colors.primary }}
                    thumbColor={colors.white}
                    ios_backgroundColor={colors.border}
                    accessibilityLabel={item.label}
                    accessibilityRole="switch"
                  />
                </View>
              ))}
            </View>
          </View>
        )}

        {!loading && (
          <View style={styles.section}>
            <TouchableOpacity
              style={[
                styles.saveBtn,
                themed.saveBtn,
                saving && styles.saveBtnDisabled,
              ]}
              onPress={saveConsents}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Save privacy settings"
            >
              {saving ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text
                  style={[styles.saveBtnText, themed.saveBtnText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Save Preferences
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Data rights */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Your Rights
          </Text>
          <View style={[styles.infoBox, themed.infoBox]}>
            {RIGHTS_ROWS.map((r) => (
              <View
                key={r.text}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <Ionicons
                  name={r.icon}
                  size={16}
                  color={colors.primary}
                  style={{ marginTop: 2 }}
                />
                <Text
                  style={[styles.infoText, themed.infoText, { flex: 1 }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {r.text}
                </Text>
              </View>
            ))}
            <TouchableOpacity
              onPress={requestDataAccess}
              accessibilityRole="button"
              accessibilityLabel="Request a copy of your data"
              accessibilityHint="Opens your email app with a pre-filled data access request to TapTalk support"
              style={{
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "center",
                gap: 6,
                marginTop: Spacing.sm,
                minHeight: MIN_TOUCH_TARGET,
                borderWidth: 1,
                borderColor: colors.primary,
                borderRadius: Radius.md,
                paddingHorizontal: Spacing.md,
              }}
            >
              <Ionicons name="mail" size={16} color={colors.primary} />
              <Text
                style={{
                  color: colors.primary,
                  fontFamily: Fonts.bold,
                  fontSize: FontSize.sm,
                }}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Request a copy of my data
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Data retention */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Data Retention Policy
          </Text>
          <View style={[styles.infoBox, themed.infoBox]}>
            {RETENTION_ROWS.map((r) => (
              <View
                key={r.text}
                style={{
                  flexDirection: "row",
                  alignItems: "flex-start",
                  gap: 8,
                  marginBottom: 8,
                }}
              >
                <Ionicons
                  name={r.icon}
                  size={16}
                  color={colors.primary}
                  style={{ marginTop: 2 }}
                />
                <Text
                  style={[styles.infoText, themed.infoText, { flex: 1 }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {r.text}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Nominee management */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Authorised Representative
          </Text>
          <TouchableOpacity
            onPress={manageNominee}
            accessibilityRole="button"
            accessibilityLabel="Manage authorised representative or nominee"
            accessibilityHint="Information about appointing a Plan Nominee or Correspondence Nominee with the NDIA"
            style={[
              styles.infoBox,
              themed.infoBox,
              { flexDirection: "row", alignItems: "center", gap: Spacing.md },
            ]}
          >
            <Ionicons name="people" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.consentLabel, themed.consentLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Nominee / Authorised Representative
              </Text>
              <Text
                style={[styles.consentDesc, themed.consentDesc]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Appoint someone to act on your behalf with the NDIA under the
                NDIS Act 2013.
              </Text>
            </View>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        </View>

        {/* Delete account */}
        <View style={styles.section}>
          <Text
            style={[styles.sectionTitle, themed.sectionTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Danger Zone
          </Text>
          {pendingDeletion ? (
            <View
              style={[
                styles.infoBox,
                themed.infoBox,
                { borderColor: colors.danger },
              ]}
            >
              <Text
                style={[
                  styles.infoText,
                  { color: colors.danger, fontFamily: Fonts.semibold },
                ]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Account scheduled for deletion on{" "}
                {new Date(pendingDeletion.scheduled_for).toLocaleDateString()}
              </Text>
              <Text
                style={[styles.infoText, themed.infoText, { marginTop: 6 }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                You can cancel any time before that date. After the deletion
                completes, your data cannot be recovered.
              </Text>
              <TouchableOpacity
                style={[
                  styles.deleteBtn,
                  themed.deleteBtn,
                  { borderColor: colors.primary, marginTop: 12 },
                ]}
                onPress={undoDeletion}
                accessibilityRole="button"
                accessibilityLabel="Cancel scheduled account deletion"
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Ionicons
                    name="arrow-undo"
                    size={18}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.deleteBtnText, { color: colors.primary }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Cancel deletion
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              style={[styles.deleteBtn, themed.deleteBtn]}
              onPress={deleteAccount}
              accessibilityRole="button"
              accessibilityLabel="Request account deletion"
              accessibilityHint={
                requiresPasswordReAuth
                  ? "Opens password confirmation before scheduling account deletion"
                  : "Opens a destructive confirmation using your current signed-in session"
              }
              accessibilityState={{ disabled: false }}
            >
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Ionicons name="trash" size={18} color={colors.danger} />
                <Text
                  style={[styles.deleteBtnText, themed.deleteBtnText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Request Account Deletion
                </Text>
              </View>
            </TouchableOpacity>
          )}
          <Text
            style={[styles.deleteNote, themed.deleteNote]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Account deletion is scheduled for {GRACE_PERIOD_DAYS} days from now.
            You will be signed out immediately. To cancel, sign in during the
            grace period and use this Privacy screen before permanent deletion.
            Email confirmation is only sent when the server email provider is
            configured.
          </Text>
        </View>
      </ScrollView>

      <ReAuthGate
        visible={showDeleteGate}
        title="Confirm Identity"
        description={
          requiresPasswordReAuth
            ? "Re-enter your password to request account deletion. This is required to protect your NDIS data."
            : "Your account appears to use Apple, Google, or another sign-in provider. Confirm you understand this will schedule deletion using your current signed-in session."
        }
        mode={requiresPasswordReAuth ? "password" : "session"}
        confirmLabel={
          requiresPasswordReAuth ? "Confirm" : "I understand, continue"
        }
        confirmAccessibilityLabel={
          requiresPasswordReAuth
            ? "Confirm identity"
            : "Confirm account deletion using current signed-in session"
        }
        confirmAccessibilityHint={
          requiresPasswordReAuth
            ? "Verifies your password before account deletion can be scheduled"
            : "Continues to the final destructive account deletion confirmation without requiring a password"
        }
        destructive={!requiresPasswordReAuth}
        onSuccess={confirmDeleteAccount}
        onCancel={() => setShowDeleteGate(false)}
      />
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        title: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.heavy,
          color: colors.text,
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.sm,
          paddingBottom: Spacing.sm,
        },
        banner: {
          flexDirection: "row",
          backgroundColor: colors.primaryLight,
          margin: Spacing.md,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          gap: Spacing.sm,
          alignItems: "flex-start",
        },
        bannerIcon: { fontSize: 24 },
        bannerInfo: { flex: 1 },
        bannerTitle: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.primaryDark,
          marginBottom: 4,
        },
        bannerDesc: {
          fontSize: FontSize.sm,
          color: colors.primaryDark,
          lineHeight: 20,
        },
        section: { paddingHorizontal: Spacing.md, marginBottom: Spacing.md },
        sectionTitle: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.heavy,
          color: colors.textMuted,
          marginBottom: Spacing.sm,
          textTransform: "uppercase",
          letterSpacing: 0.5,
        },
        consentList: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: "hidden",
        },
        consentRow: {
          flexDirection: "row",
          alignItems: "center",
          padding: Spacing.md,
          gap: Spacing.md,
        },
        consentRowBorder: {
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
        },
        consentInfo: { flex: 1 },
        consentLabel: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginBottom: 2,
        },
        consentDesc: {
          fontSize: FontSize.xs,
          color: colors.textSecondary,
          lineHeight: 16,
        },
        saveBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          justifyContent: "center",
          alignItems: "center",
        },
        saveBtnDisabled: { opacity: 0.6 },
        saveBtnText: {
          color: colors.white,
          fontFamily: Fonts.bold,
          fontSize: FontSize.lg,
        },
        infoBox: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          gap: Spacing.sm,
        },
        infoRow: {
          fontSize: FontSize.sm,
          lineHeight: 22,
          color: colors.textSecondary,
        },
        infoText: { color: colors.textSecondary },
        deleteBtn: {
          borderWidth: 2,
          borderColor: colors.emergency,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          justifyContent: "center",
          alignItems: "center",
        },
        deleteBtnText: {
          color: colors.emergency,
          fontFamily: Fonts.bold,
          fontSize: FontSize.md,
        },
        deleteNote: {
          fontSize: FontSize.xs,
          color: colors.textMuted,
          marginTop: Spacing.sm,
          lineHeight: 16,
        },
      }),
    [colors],
  );
}
