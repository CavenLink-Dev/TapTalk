/**
 * app/(aac)/settings/passcode-set.tsx — First-time setup and Change Passcode.
 *
 * Two-step flow: enter new code, then confirm it. If the two match the code
 * is saved encrypted to the device keychain via lib/passcode.ts and we go
 * back to data-privacy. On mismatch the dots shake and both inputs clear.
 *
 * This screen is intentionally unguarded — entering it from data-privacy
 * is itself only reachable through the gated buttons, and during initial
 * setup there is no passcode to gate against.
 */
import AppBackground from "@/components/AppBackground";
import NavBar from "@/components/NavBar";
import PasscodeDots from "@/components/PasscodeDots";
import PasscodeKeypad from "@/components/PasscodeKeypad";
import { Fonts, FontSize, MaxFontScale, Spacing } from "@/constants/theme";
import { PASSCODE_LENGTH, isPasscodeActive, savePasscode } from "@/lib/passcode";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PasscodeSetScreen() {
  const { colors } = useTheme();
  const [step, setStep] = useState<"enter" | "confirm">("enter");
  const [firstCode, setFirstCode] = useState("");
  const [digits, setDigits] = useState("");
  const [shakeKey, setShakeKey] = useState(0);
  const [isChange, setIsChange] = useState(false);

  useEffect(() => {
    isPasscodeActive().then(setIsChange);
  }, []);

  const handleDigit = useCallback(
    async (d: string) => {
      const next = (digits + d).slice(0, PASSCODE_LENGTH);
      setDigits(next);
      if (next.length === PASSCODE_LENGTH) {
        if (step === "enter") {
          setTimeout(() => {
            setFirstCode(next);
            setDigits("");
            setStep("confirm");
          }, 180);
        } else {
          if (next === firstCode) {
            try {
              await savePasscode(next);
              Haptics.notificationAsync(
                Haptics.NotificationFeedbackType.Success,
              );
              toast.success(
                isChange ? "Passcode updated" : "Passcode set",
                { description: "Your private data is now protected." },
              );
              router.back();
            } catch (e) {
              toast.error("Could not save passcode", {
                description: (e as Error).message,
              });
            }
          } else {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            setShakeKey((k) => k + 1);
            setTimeout(() => {
              setDigits("");
              setFirstCode("");
              setStep("enter");
            }, 320);
          }
        }
      }
    },
    [digits, step, firstCode, isChange],
  );

  const handleDelete = useCallback(() => {
    setDigits((d) => d.slice(0, -1));
  }, []);

  const handleCancel = useCallback(() => {
    setDigits("");
    setFirstCode("");
    setStep("enter");
    if (router.canGoBack()) router.back();
  }, []);

  const title =
    step === "enter"
      ? isChange
        ? "Enter New Passcode"
        : "Create Your Passcode"
      : "Re-enter Passcode";
  const description =
    step === "enter"
      ? "Choose a six-digit code that only you and trusted carers will know."
      : "Enter the same six digits again to confirm.";

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom", "left", "right"]}
    >
      <AppBackground />
      <NavBar title={isChange ? "Change Passcode" : "Set Passcode"} />
      <View style={styles.inner}>
        <View style={styles.header}>
          <Text
            style={[styles.title, { color: colors.text }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {title}
          </Text>
          <Text
            style={[styles.description, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {description}
          </Text>
        </View>

        <PasscodeDots filledCount={digits.length} shakeKey={shakeKey} />

        <View style={styles.spacer} />

        <PasscodeKeypad
          onDigit={handleDigit}
          onDelete={handleDelete}
          leftSlot={
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={handleCancel}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityRole="button"
              accessibilityLabel="Cancel passcode setup"
              accessibilityHint="Goes back without saving any passcode"
            >
              <Text
                style={[styles.cancelText, { color: colors.primary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          }
        />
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
    maxWidth: 320,
    lineHeight: 22,
  },
  spacer: { height: FontSize.subheadline },
  cancelBtn: {
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  cancelText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },
});
