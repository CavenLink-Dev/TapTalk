/**
 * app/(aac)/settings/passcode-forgot.tsx — Email entry for forgot passcode.
 *
 * Step 1 of the recovery flow:
 *   1. User enters their registered email.
 *   2. Supabase Auth sends a one-time email OTP (six digits).
 *   3. We navigate to passcode-otp with the email as a route param.
 *
 * Defaults the field to the currently signed-in user's email so most
 * users only need to confirm and tap Send Code. We pass shouldCreateUser
 * false so this can never accidentally create a new account.
 */
import AppBackground from "@/components/AppBackground";
import NavBar from "@/components/NavBar";
import {
  Fonts,
  FontSize,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PasscodeForgotScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const [email, setEmail] = useState<string>(session?.user.email ?? "");
  const [sending, setSending] = useState(false);

  const handleSend = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!trimmed?.includes("@")) {
      toast.error("Enter your email", {
        description: "We send the verification code to your registered email.",
      });
      return;
    }
    setSending(true);
    const { error } = await supabase.auth.signInWithOtp({
      email: trimmed,
      options: { shouldCreateUser: false },
    });
    setSending(false);
    if (error) {
      toast.error("Could not send code", { description: error.message });
      return;
    }
    toast.success("Code sent", {
      description: "Check your inbox for a six-digit code.",
    });
    router.push({
      pathname: "/(aac)/settings/passcode-otp",
      params: { email: trimmed },
    });
  };

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom", "left", "right"]}
    >
      <AppBackground />
      <NavBar title="Forgot Passcode" />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.inner}>
          <View style={styles.header}>
            <Text
              style={[styles.title, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Reset your passcode
            </Text>
            <Text
              style={[styles.description, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              We will send a six-digit verification code to your registered
              email address.
            </Text>
          </View>

          <View style={styles.field}>
            <Text
              style={[styles.label, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Email address
            </Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
              placeholder="you@example.com"
              placeholderTextColor={colors.textMuted}
              style={[
                styles.input,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                  color: colors.text,
                },
              ]}
              accessibilityLabel="Email address"
            />
          </View>

          <TouchableOpacity
            style={[
              styles.primaryBtn,
              { backgroundColor: colors.primary, opacity: sending ? 0.6 : 1 },
            ]}
            onPress={handleSend}
            disabled={sending}
            accessibilityRole="button"
            accessibilityLabel="Send verification code"
            accessibilityState={{ disabled: sending }}
          >
            {sending ? (
              <ActivityIndicator color={colors.white} />
            ) : (
              <Text
                style={[styles.primaryBtnText, { color: colors.white }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Send Code
              </Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inner: {
    flex: 1,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.xl,
    gap: Spacing.lg,
  },
  header: { gap: 8 },
  title: { fontSize: FontSize.title2, fontFamily: Fonts.bold },
  description: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    lineHeight: 22,
  },
  field: { gap: 8 },
  label: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    minHeight: MIN_TOUCH_TARGET,
  },
  primaryBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
  },
  primaryBtnText: {
    fontSize: FontSize.body,
    fontFamily: Fonts.bold,
  },
});
