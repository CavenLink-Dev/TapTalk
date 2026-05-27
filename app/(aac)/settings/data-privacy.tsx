/**
 * app/(aac)/settings/data-privacy.tsx — Hub for passcode-gated data actions.
 *
 * Reached from Settings → Data & Privacy. The entire screen body is wrapped
 * in <PasscodeGate>, so the carer sees the keypad lock screen until they
 * enter the six-digit code (or 5-minute unlock window is still live).
 *
 * If no passcode is set yet we render a "Set Up Passcode" CTA instead of
 * the gated buttons — there is nothing to gate against, and forcing setup
 * is part of the flow described in the privacy spec.
 *
 * Gated actions:
 *   • Communication History Export → /(aac)/history
 *   • Support Notes                → /(aac)/support-notes
 *   • NDIS Documents               → /(aac)/ndis
 *   • Change Passcode              → /(aac)/settings/passcode-set
 *   • Delete All Private Data      → second confirmation, then Supabase delete
 *
 * Client-facing screens (Talk, Type, My Words, My Day, Emergency) are not
 * reachable from here and remain completely unaffected by this gate.
 */
import AppBackground from "@/components/AppBackground";
import NavBar from "@/components/NavBar";
import PasscodeGate from "@/components/PasscodeGate";
import {
  Fonts,
  FontSize,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { confirmDestructive } from "@/lib/actionSheet";
import { isPasscodeActive } from "@/lib/passcode";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import React, { useCallback, useState } from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const debugLog = (hypothesisId: string, message: string, data: object) => {
  // #region agent log
  fetch("http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "9e10b7",
    },
    body: JSON.stringify({
      sessionId: "9e10b7",
      runId: "run1",
      hypothesisId,
      location: "app/(aac)/settings/data-privacy.tsx",
      message,
      data,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
};

type IconName = keyof typeof import("@expo/vector-icons").Ionicons.glyphMap;

interface GatedAction {
  icon: IconName;
  label: string;
  caption: string;
  onPress: () => void;
  destructive?: boolean;
}

export default function DataPrivacyScreen() {
  const { colors } = useTheme();
  const [active, setActive] = useState<boolean | null>(null);

  // Recheck whenever this screen regains focus — covers the case where the
  // user just finished passcode-set or passcode-reset and is bouncing back.
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      isPasscodeActive().then((a) => {
        if (mounted) setActive(a);
        debugLog("H1", "DataPrivacy focus isPasscodeActive", { active: a });
      });
      return () => {
        mounted = false;
      };
    }, []),
  );

  if (active === null) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.background }]}
        edges={["bottom", "left", "right"]}
      >
        <AppBackground />
        <NavBar title="Data & Privacy" />
      </SafeAreaView>
    );
  }

  if (!active) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.background }]}
        edges={["bottom", "left", "right"]}
      >
        <AppBackground />
        <NavBar title="Data & Privacy" />
        <View style={styles.setupWrap}>
          <View
            style={[
              styles.setupCard,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View
              style={[
                styles.setupIcon,
                { backgroundColor: colors.primaryLight },
              ]}
            >
              <Ionicons name="lock-closed" size={28} color={colors.primary} />
            </View>
            <Text
              style={[styles.setupTitle, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Set Up Passcode
            </Text>
            <Text
              style={[styles.setupBody, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              A six-digit code keeps Communication History, Support Notes and
              NDIS Documents safe even if your device is unlocked. Clients are
              never asked for this code.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, { backgroundColor: colors.primary }]}
              onPress={() => router.push("/(aac)/settings/passcode-set")}
              accessibilityRole="button"
              accessibilityLabel="Set up passcode"
            >
              <Ionicons name="key" size={18} color={colors.white} />
              <Text
                style={[styles.primaryBtnText, { color: colors.white }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Set Up Passcode
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom", "left", "right"]}
    >
      <AppBackground />
      <NavBar title="Data & Privacy" />
      <PasscodeGate title="Enter Passcode">
        <DataPrivacyContent />
      </PasscodeGate>
    </SafeAreaView>
  );
}

function DataPrivacyContent() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);

  const handleDeleteAll = useCallback(() => {
    confirmDestructive({
      title: "Delete All Private Data?",
      message:
        "This permanently removes your communication history, support notes, and uploaded evidence from this device and TapTalk. This cannot be undone.",
      destructiveLabel: "Delete Everything",
      onConfirm: async () => {
        debugLog("H4", "Delete private data confirm tapped", {
          hasSessionUserId: Boolean(session?.user.id),
        });
        if (!session?.user.id) {
          toast.error("Not signed in", {
            description: "Please sign in again and try.",
          });
          return;
        }
        const userId = session.user.id;
        const tables = [
          "communication_logs",
          "support_notes",
          "evidence_files",
        ] as const;
        const results = await Promise.all(
          tables.map((t) => supabase.from(t).delete().eq("user_id", userId)),
        );
        debugLog("H4", "Delete private data result summary", {
          tableCount: tables.length,
          errorCount: results.filter((r) => Boolean(r.error)).length,
        });
        const failed = results.find((r) => r.error);
        if (failed?.error) {
          toast.error("Could not delete everything", {
            description: failed.error.message,
          });
          return;
        }
        toast.success("Private data deleted", {
          description: "Communication history, notes and evidence removed.",
        });
      },
    });
  }, [session?.user.id]);

  const actions: GatedAction[] = [
    {
      icon: "document-text-outline",
      label: "Communication History Export",
      caption: "Passcode required to access",
      onPress: () => router.push("/(aac)/history"),
    },
    {
      icon: "clipboard-outline",
      label: "Support Notes",
      caption: "Passcode required to access",
      onPress: () => router.push("/(aac)/support-notes"),
    },
    {
      icon: "folder-outline",
      label: "NDIS Documents",
      caption: "Passcode required to access",
      onPress: () => router.push("/(aac)/ndis"),
    },
    {
      icon: "key-outline",
      label: "Change Passcode",
      caption: "Replace your current six-digit code",
      onPress: () => router.push("/(aac)/settings/passcode-set"),
    },
    {
      icon: "trash-outline",
      label: "Delete All Private Data",
      caption: "Permanent — cannot be undone",
      onPress: handleDeleteAll,
      destructive: true,
    },
  ];

  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={styles.scroll}
      showsVerticalScrollIndicator={false}
    >
      <Text
        style={[styles.sectionTitle, { color: colors.textSecondary }]}
        maxFontSizeMultiplier={MaxFontScale.compact}
      >
        PRIVATE DATA
      </Text>
      <View style={styles.list}>
        {actions.map((a) => (
          <ActionButton key={a.label} action={a} />
        ))}
      </View>
      <View style={[styles.infoBox, { backgroundColor: colors.primaryLight }]}>
        <Ionicons name="shield-checkmark" size={20} color={colors.primary} />
        <Text
          style={[styles.infoText, { color: colors.primaryDark }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          The passcode stays on this device only. Clients communicating with
          TapTalk never see this screen.
        </Text>
      </View>
    </ScrollView>
  );
}

function ActionButton({ action }: Readonly<{ action: GatedAction }>) {
  const { colors } = useTheme();
  const tint = action.destructive ? colors.danger : colors.text;
  const iconTint = action.destructive ? colors.danger : colors.primary;

  return (
    <View style={styles.actionWrap}>
      <TouchableOpacity
        style={[
          styles.actionBtn,
          {
            backgroundColor: colors.surface,
            borderColor: action.destructive ? colors.danger : colors.border,
          },
          Shadow.sm,
        ]}
        onPress={action.onPress}
        activeOpacity={0.82}
        accessibilityRole="button"
        accessibilityLabel={action.label}
        accessibilityHint={action.caption}
      >
        <View
          style={[
            styles.actionIcon,
            {
              backgroundColor: action.destructive
                ? colors.errorLight
                : colors.primaryLight,
            },
          ]}
        >
          <Ionicons name={action.icon} size={20} color={iconTint} />
        </View>
        <Text
          style={[styles.actionLabel, { color: tint }]}
          maxFontSizeMultiplier={MaxFontScale.body}
          numberOfLines={1}
        >
          {action.label}
        </Text>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </TouchableOpacity>
      <Text
        style={[styles.actionCaption, { color: colors.textMuted }]}
        maxFontSizeMultiplier={MaxFontScale.compact}
      >
        {action.caption}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.xxl,
  },
  sectionTitle: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.6,
    marginBottom: Spacing.sm,
    paddingLeft: 4,
  },
  list: {
    gap: Spacing.md,
  },
  actionWrap: {
    gap: 4,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.xl,
    borderWidth: 1,
  },
  actionIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  actionLabel: {
    flex: 1,
    fontSize: FontSize.body,
    fontFamily: Fonts.semibold,
  },
  actionCaption: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.regular,
    paddingLeft: Spacing.md + 36 + Spacing.md,
  },
  infoBox: {
    marginTop: Spacing.lg,
    flexDirection: "row",
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    alignItems: "flex-start",
  },
  infoText: {
    flex: 1,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 20,
  },
  setupWrap: {
    flex: 1,
    paddingHorizontal: Spacing.lg,
    justifyContent: "center",
    alignItems: "center",
  },
  setupCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: Radius.xl,
    borderWidth: 1,
    padding: Spacing.lg,
    alignItems: "center",
    gap: Spacing.md,
  },
  setupIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    alignItems: "center",
    justifyContent: "center",
  },
  setupTitle: {
    fontSize: FontSize.title3,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  setupBody: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: 22,
  },
  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    alignSelf: "stretch",
    marginTop: Spacing.sm,
  },
  primaryBtnText: {
    fontSize: FontSize.body,
    fontFamily: Fonts.bold,
  },
});
