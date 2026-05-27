import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import * as Haptics from "expo-haptics";
import React from "react";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

interface AutoCorrectHintProps {
  original: string;
  onUndo: () => void;
  label?: string;
}

export default function AutoCorrectHint({
  original,
  onUndo,
  label,
}: AutoCorrectHintProps) {
  const { colors } = useTheme();

  return (
    <View style={styles.row}>
      <Text
        style={[styles.label, { color: colors.textMuted }]}
        maxFontSizeMultiplier={MaxFontScale.compact}
        numberOfLines={1}
      >
        {label ?? `corrected “${original}”`}
      </Text>
      <TouchableOpacity
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
          onUndo();
        }}
        style={[
          styles.undoBtn,
          {
            borderColor: colors.primary + "44",
            backgroundColor: colors.primary + "12",
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel="Undo autocorrect"
      >
        <Text style={[styles.undoText, { color: colors.primary }]}>Undo</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  label: {
    flex: 1,
    fontSize: FontSize.xs,
    fontFamily: Fonts.medium,
  },
  undoBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    justifyContent: "center",
    alignItems: "center",
  },
  undoText: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.semibold,
  },
});
