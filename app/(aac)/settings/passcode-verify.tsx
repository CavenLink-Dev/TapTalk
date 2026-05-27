/**
 * app/(aac)/settings/passcode-verify.tsx — Standalone lock screen route.
 *
 * Thin wrapper around the shared PasscodeVerifyView. Use when navigating
 * to the lock screen directly (e.g. deep link, push notification). The
 * PasscodeGate component embeds the same view inline.
 */
import NavBar from "@/components/NavBar";
import { PasscodeVerifyView } from "@/components/PasscodeGate";
import { useTheme } from "@/lib/theme";
import { router } from "expo-router";
import React from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PasscodeVerifyScreen() {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="Verify Passcode" />
      <View style={styles.inner}>
        <PasscodeVerifyView
          title="Enter Passcode"
          description="Six-digit code required to view private data."
          onUnlocked={() => {
            if (router.canGoBack()) router.back();
            else router.replace("/(aac)/settings/data-privacy");
          }}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  inner: { flex: 1 },
});
