import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import type { PlanCategory } from "@/lib/myplan/plan-types";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type PlanCategoryPillsProps = {
  value: PlanCategory | null;
  onChange: (c: PlanCategory | null) => void;
};

const OPTIONS: Array<{ key: PlanCategory | null; label: string }> = [
  { key: null, label: "None" },
  { key: "health", label: "Health" },
  { key: "personal", label: "Personal" },
  { key: "support", label: "Support" },
  { key: "home", label: "Home" },
  { key: "transport", label: "Transport" },
  { key: "other", label: "Other" },
];

export default function PlanCategoryPills({ value, onChange }: PlanCategoryPillsProps) {
  const { colors } = useTheme();

  const colorFor = (key: PlanCategory | null) => {
    switch (key) {
      case "health":
        return colors.categoryMedical;
      case "personal":
        return colors.primary;
      case "support":
        return colors.categorySocial;
      case "home":
        return colors.categoryPlaces;
      case "transport":
        return colors.info;
      case "other":
        return colors.categoryCustom;
      default:
        return colors.textSecondary;
    }
  };

  return (
    <View style={styles.wrap}>
      {OPTIONS.map((opt) => {
        const active = value === opt.key;
        const tint = colorFor(opt.key);
        return (
          <Pressable
            key={opt.label}
            onPress={() => onChange(opt.key)}
            style={[
              styles.pill,
              {
                borderColor: active ? tint : colors.border,
                backgroundColor: active ? tint + "22" : colors.surface,
              },
            ]}
          >
            <Text
              style={[styles.pillText, { color: active ? tint : colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  pill: {
    minHeight: 38,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.sm,
    justifyContent: "center",
  },
  pillText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
});
