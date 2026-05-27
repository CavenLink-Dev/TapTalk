/**
 * app/(aac)/settings/passcode-otp.tsx — Enter the email OTP code.
 *
 * Step 2 of the forgot-passcode recovery flow. Uses the same six-dot +
 * keypad UI as the lock screen so the experience feels consistent. On
 * successful verification we navigate to passcode-reset so the user can
 * set a new passcode. The email is passed in via route params.
 *
 * Supabase verifyOtp will refresh the user's auth session as a side
 * effect — acceptable here since they were signed in already.
 */
import AppBackground from "@/components/AppBackground";
import NavBar from "@/components/NavBar";
import PasscodeDots from "@/components/PasscodeDots";
import PasscodeKeypad from "@/components/PasscodeKeypad";
import { Fonts, FontSize, MaxFontScale, Spacing } from "@/constants/theme";
import { PASSCODE_LENGTH } from "@/lib/passcode";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useCallback, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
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
      location: "app/(aac)/settings/passcode-otp.tsx",
      message,
      data,
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion
};

export default function PasscodeOtpScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ email?: string }>();
  const email = (params.email ?? "").trim().toLowerCase();
  const [digits, setDigits] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [successKey, setSuccessKey] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [resending, setResending] = useState(false);

  React.useEffect(() => {
    debugLog("H3", "OTP screen mounted", { hasEmailParam: Boolean(email) });
  }, [email]);

  const handleDigit = useCallback(
    async (d: string) => {
      if (verifying) return;
      const next = (digits + d).slice(0, PASSCODE_LENGTH);
      setDigits(next);
      if (next.length === PASSCODE_LENGTH) {
        if (!email) {
          toast.error("Missing email", {
            description: "Go back and re-enter your email address.",
          });
          setDigits("");
          return;
        }
        setVerifying(true);
        const { error } = await supabase.auth.verifyOtp({
          email,
          token: next,
          type: "email",
        });
        setVerifying(false);
        debugLog("H3", "OTP verify result", {
          success: !error,
          hasError: Boolean(error),
        });
        if (error) {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
          setShakeKey((k) => k + 1);
          setTimeout(() => setDigits(""), 220);
          return;
        }
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSuccessKey((k) => k + 1);
        setTimeout(() => {
          setDigits("");
          router.replace("/(aac)/settings/passcode-reset");
        }, 220);
      }
    },
    [digits, email, verifying],
  );

  const handleDelete = useCallback(() => {
    if (verifying) return;
    setDigits((d) => d.slice(0, -1));
  }, [verifying]);

  const handleResend = async () => {
    if (!email) return;
    setResending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    setResending(false);
    if (error) {
      toast.error("Could not resend", { description: error.message });
      return;
    }
    toast.success("New code sent", {
      description: "Check your inbox for the new six-digit code.",
    });
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom", "left", "right"]}
    >
      <AppBackground />
      <NavBar title="Enter Code" />
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text
            style={[styles.title, { color: colors.text }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Enter the code we emailed
          </Text>
          <Text
            style={[styles.description, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {email
              ? `Six-digit code sent to ${email}. Codes expire after 10 minutes.`
              : "Six-digit code sent to your email. Codes expire after 10 minutes."}
          </Text>
        </View>

        <PasscodeDots
          filledCount={digits.length}
          shakeKey={shakeKey}
          successKey={successKey}
        />

        <View style={styles.spacer} />

        <PasscodeKeypad
          onDigit={handleDigit}
          onDelete={handleDelete}
          disabled={verifying}
        />

        <TouchableOpacity
          style={styles.resendBtn}
          onPress={handleResend}
          disabled={resending}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          accessibilityRole="button"
          accessibilityLabel="Resend code"
          accessibilityHint="Sends a new verification code to your email"
          accessibilityState={{ disabled: resending }}
        >
          <Text
            style={[
              styles.resendText,
              { color: colors.primary, opacity: resending ? 0.5 : 1 },
            ]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {resending ? "Resending…" : "Resend code"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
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
    maxWidth: 340,
    lineHeight: 22,
  },
  spacer: { height: FontSize.subheadline },
  resendBtn: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  resendText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },
});
