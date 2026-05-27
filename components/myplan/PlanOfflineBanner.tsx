import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function PlanOfflineBanner() {
  const { colors } = useTheme();
  return (
    <View style={[styles.banner, { borderColor: colors.warning, backgroundColor: colors.warning + "1A" }]}>
      <Ionicons name="cloud-offline-outline" size={16} color={colors.warning} />
      <Text style={[styles.text, { color: colors.warning }]} maxFontSizeMultiplier={MaxFontScale.compact}>
        You are offline. Changes will sync when you reconnect.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    minHeight: 44,
    borderRadius: Radius.md,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    gap: 8,
  },
  text: {
    flex: 1,
    fontFamily: Fonts.medium,
    fontSize: FontSize.footnote,
  },
});
