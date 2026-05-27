import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { Ionicons } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

export default function PlanEmptyState() {
  const { colors } = useTheme();
  return (
    <View style={[styles.wrap, { borderColor: colors.border, backgroundColor: colors.surface }]}>
      <Ionicons name="calendar-clear-outline" size={24} color={colors.textSecondary} />
      <Text style={[styles.title, { color: colors.text }]} maxFontSizeMultiplier={MaxFontScale.body}>
        Nothing planned yet
      </Text>
      <Text style={[styles.body, { color: colors.textSecondary }]} maxFontSizeMultiplier={MaxFontScale.body}>
        Tap the + button below to add your first plan for this day.
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    borderWidth: 1,
    borderRadius: Radius.card,
    minHeight: 140,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: Spacing.lg,
    gap: 8,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.body,
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.footnote,
    textAlign: "center",
  },
});
