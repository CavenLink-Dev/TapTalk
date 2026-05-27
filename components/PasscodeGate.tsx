/**
 * components/PasscodeGate.tsx — Wrapper that protects a screen behind the
 * six-digit Data & Privacy passcode.
 *
 * Behaviour:
 *   • If no passcode is set: renders children directly. The host screen
 *     should show its own "Set Up Passcode" CTA above the children.
 *   • If passcode set and unlocked (within 5-minute window): renders
 *     children directly.
 *   • Otherwise: renders <PasscodeVerifyView /> in place of children.
 *
 * The verify view is exported separately so passcode-verify.tsx (the
 * standalone route) can reuse the exact same UI without re-implementing
 * the keypad / dots / error / lockout logic.
 */
import AppBackground from "@/components/AppBackground";
import PasscodeDots from "@/components/PasscodeDots";
import PasscodeKeypad from "@/components/PasscodeKeypad";
import { Fonts, FontSize, MaxFontScale, Spacing } from "@/constants/theme";
import {
  PASSCODE_LENGTH,
  getLockedUntil,
  isPasscodeActive,
  isUnlocked,
  verifyPasscode,
  type VerifyResult,
} from "@/lib/passcode";
import { useTheme } from "@/lib/theme";
import { router } from "expo-router";
import * as Haptics from "expo-haptics";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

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
      location: "components/PasscodeGate.tsx",
      message,
      data,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
};

interface PasscodeGateProps {
  children: React.ReactNode;
  /** Heading above the dots in the verify view. */
  title?: string;
  /** Optional callback fired the moment the user successfully unlocks. */
  onUnlocked?: () => void;
  /** If true, the verify view shows no Forgot link (e.g. inside reset flow). */
  hideForgot?: boolean;
}

export default function PasscodeGate({
  children,
  title = "Enter Passcode",
  onUnlocked,
  hideForgot = false,
}: PasscodeGateProps) {
  const [checked, setChecked] = useState(false);
  const [active, setActive] = useState(false);
  const [unlocked, setUnlocked] = useState(false);

  useEffect(() => {
    let mounted = true;
    isPasscodeActive().then((a) => {
      if (!mounted) return;
      setActive(a);
      setUnlocked(a ? isUnlocked() : true);
      setChecked(true);
      debugLog("H1", "PasscodeGate mount state", {
        active: a,
        unlocked: a ? isUnlocked() : true,
      });
    });
    return () => {
      mounted = false;
    };
  }, []);

  const handleUnlocked = useCallback(() => {
    setUnlocked(true);
    onUnlocked?.();
  }, [onUnlocked]);

  if (!checked) return null;
  if (!active || unlocked) return <>{children}</>;
  return (
    <PasscodeVerifyView
      title={title}
      onUnlocked={handleUnlocked}
      hideForgot={hideForgot}
    />
  );
}

interface PasscodeVerifyViewProps {
  title?: string;
  description?: string;
  onUnlocked: () => void;
  hideForgot?: boolean;
}

/**
 * Standalone six-digit verification UI. Handles entry, error shake,
 * three-strike 30s lockout, and "Forgot your code?" navigation.
 */
export function PasscodeVerifyView({
  title = "Enter Passcode",
  description,
  onUnlocked,
  hideForgot = false,
}: PasscodeVerifyViewProps) {
  const { colors } = useTheme();
  const [digits, setDigits] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [successKey, setSuccessKey] = useState(0);
  const [lockedRemaining, setLockedRemaining] = useState(0);
  const [verifying, setVerifying] = useState(false);

  // Lockout countdown ticker
  useEffect(() => {
    const until = getLockedUntil();
    if (until === null) {
      setLockedRemaining(0);
      return;
    }
    const tick = () => {
      const u = getLockedUntil();
      if (u === null) {
        setLockedRemaining(0);
        return;
      }
      setLockedRemaining(Math.max(0, Math.ceil((u - Date.now()) / 1000)));
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [shakeKey]);

  const handleDigit = useCallback(
    async (d: string) => {
      if (verifying || lockedRemaining > 0) return;
      const next = (digits + d).slice(0, PASSCODE_LENGTH);
      setDigits(next);
      if (next.length === PASSCODE_LENGTH) {
        setVerifying(true);
        const result: VerifyResult = await verifyPasscode(next);
        setVerifying(false);
        debugLog("H2", "PasscodeVerifyView verify result", {
          result,
          lockedRemaining,
        });
        if (result === "ok") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setSuccessKey((k) => k + 1);
          setTimeout(() => {
            setDigits("");
            onUnlocked();
          }, 220);
        } else if (result === "locked") {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setShakeKey((k) => k + 1);
          setTimeout(() => setDigits(""), 220);
        } else {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setShakeKey((k) => k + 1);
          setTimeout(() => setDigits(""), 220);
        }
      }
    },
    [digits, verifying, lockedRemaining, onUnlocked],
  );

  const handleDelete = useCallback(() => {
    if (verifying || lockedRemaining > 0) return;
    setDigits((d) => d.slice(0, -1));
  }, [verifying, lockedRemaining]);

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AppBackground />
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text
            style={[styles.title, { color: colors.text }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {title}
          </Text>
          {description ? (
            <Text
              style={[styles.description, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {description}
            </Text>
          ) : null}
        </View>

        <PasscodeDots
          filledCount={digits.length}
          shakeKey={shakeKey}
          successKey={successKey}
        />

        {lockedRemaining > 0 ? (
          <Text
            style={[styles.lockoutText, { color: colors.danger }]}
            accessibilityLiveRegion="polite"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Too many attempts. Try again in {lockedRemaining}s.
          </Text>
        ) : (
          <View style={styles.lockoutSpacer} />
        )}

        <PasscodeKeypad
          onDigit={handleDigit}
          onDelete={handleDelete}
          disabled={verifying || lockedRemaining > 0}
        />

        {!hideForgot && (
          <TouchableOpacity
            style={styles.forgotBtn}
            onPress={() => router.push("/(aac)/settings/passcode-forgot")}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityRole="link"
            accessibilityLabel="Forgot your code"
            accessibilityHint="Sends a verification code to your email so you can reset your passcode"
          >
            <Text
              style={[styles.forgotText, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Forgot your code?
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  inner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
    gap: 28,
  },
  header: { alignItems: "center", gap: 8 },
  title: {
    fontSize: FontSize.title2,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  description: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: "center",
    maxWidth: 320,
    lineHeight: 22,
  },
  lockoutText: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
    textAlign: "center",
  },
  lockoutSpacer: { height: FontSize.subheadline },
  forgotBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  forgotText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },
});
