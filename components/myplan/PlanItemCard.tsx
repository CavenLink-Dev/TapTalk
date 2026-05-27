import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useTheme } from "@/lib/theme";
import type { PlanItem } from "@/lib/myplan/plan-types";
import { Ionicons } from "@expo/vector-icons";
import React, { useRef } from "react";
import { Animated, Pressable, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { Swipeable } from "react-native-gesture-handler";

type PlanItemCardProps = {
  item: PlanItem;
  canEdit: boolean;
  canDelete: boolean;
  canReorder: boolean;
  onToggleComplete: () => void;
  onEdit: () => void;
  onDelete: () => void;
  onSkip?: () => void;
};

function formatTime(item: PlanItem): string {
  if (item.allDay) return "All day";
  if (!item.startTime) return "No time";
  const [hour, minute] = item.startTime.split(":").map(Number);
  const date = new Date();
  date.setHours(hour ?? 0, minute ?? 0, 0, 0);
  return date.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

export default function PlanItemCard({
  item,
  canEdit,
  canDelete,
  canReorder,
  onToggleComplete,
  onEdit,
  onDelete,
  onSkip,
}: PlanItemCardProps) {
  const { colors } = useTheme();
  const haptics = useAppHaptics();
  const swipeRef = useRef<Swipeable>(null);
  const done = item.completionStatus === "done" || item.completionStatus === "skipped";
  const cardOpacity = done ? 0.45 : 1;
  const accent = (() => {
    switch (item.category) {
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
      default:
        return colors.categoryCustom;
    }
  })();

  const pressScale = useRef(new Animated.Value(1)).current;
  const onPressIn = () => {
    Animated.spring(pressScale, { toValue: 0.98, useNativeDriver: true }).start();
  };
  const onPressOut = () => {
    Animated.spring(pressScale, { toValue: 1, useNativeDriver: true }).start();
  };

  const renderLeftActions = () => {
    if (!canEdit) return <View />;
    return (
      <TouchableOpacity
        onPress={() => {
          swipeRef.current?.close();
          haptics.tap();
          onEdit();
        }}
        style={[styles.swipeAction, { backgroundColor: colors.primary }]}
      >
        <Ionicons name="create-outline" size={18} color={colors.white} />
        <Text style={[styles.swipeText, { color: colors.white }]}>Edit</Text>
      </TouchableOpacity>
    );
  };

  const renderRightActions = () => {
    if (!canDelete) return <View />;
    return (
      <TouchableOpacity
        onPress={() => {
          swipeRef.current?.close();
          haptics.warn();
          onDelete();
        }}
        style={[styles.swipeAction, { backgroundColor: colors.danger }]}
      >
        <Ionicons name="trash-outline" size={18} color={colors.white} />
        <Text style={[styles.swipeText, { color: colors.white }]}>Delete</Text>
      </TouchableOpacity>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      overshootLeft={false}
      overshootRight={false}
    >
      <Animated.View style={{ transform: [{ scale: pressScale }], opacity: cardOpacity }}>
        <Pressable
          onPress={() => {
            haptics.press();
            onToggleComplete();
          }}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}
        >
          <View style={[styles.accent, { backgroundColor: accent }]} />
          <View style={styles.body}>
            <Text style={[styles.title, { color: colors.text }]} maxFontSizeMultiplier={MaxFontScale.body}>
              {item.title}
            </Text>
            <Text style={[styles.meta, { color: colors.textSecondary }]} maxFontSizeMultiplier={MaxFontScale.compact}>
              {formatTime(item)}
            </Text>
          </View>
          <View style={styles.trailing}>
            <View
              style={[
                styles.circle,
                { borderColor: done ? colors.success : colors.border, backgroundColor: done ? colors.success + "1A" : "transparent" },
              ]}
            >
              <Ionicons
                name={done ? "checkmark" : "ellipse-outline"}
                size={18}
                color={done ? colors.success : colors.textSecondary}
              />
            </View>
            {onSkip ? (
              <TouchableOpacity
                onPress={onSkip}
                style={[
                  styles.smallAction,
                  { borderColor: colors.border, backgroundColor: colors.surfaceSecondary, opacity: canReorder ? 1 : 0.75 },
                ]}
              >
                <Ionicons name="play-forward-outline" size={14} color={colors.textSecondary} />
              </TouchableOpacity>
            ) : null}
          </View>
        </Pressable>
      </Animated.View>
    </Swipeable>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 72,
    borderRadius: Radius.card,
    borderWidth: 1,
    overflow: "hidden",
    flexDirection: "row",
    alignItems: "center",
  },
  accent: {
    width: 6,
    alignSelf: "stretch",
  },
  body: {
    flex: 1,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  title: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.callout,
  },
  meta: {
    marginTop: 2,
    fontFamily: Fonts.regular,
    fontSize: FontSize.footnote,
  },
  trailing: {
    paddingRight: Spacing.sm,
    gap: 8,
    alignItems: "center",
  },
  circle: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  smallAction: {
    width: 32,
    height: 32,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  swipeAction: {
    width: 88,
    justifyContent: "center",
    alignItems: "center",
    gap: 4,
  },
  swipeText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
});
