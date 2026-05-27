import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useTheme } from "@/lib/theme";
import { getPlanTagColor, type PlanItem } from "@/lib/myplan/plan-types";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useRef } from "react";
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";

type PlanItemCardProps = {
  readonly item: PlanItem;
  readonly canEdit: boolean;
  readonly canDelete: boolean;
  readonly canReorder: boolean;
  readonly onToggleComplete: () => void;
  readonly onEdit: () => void;
  readonly onDelete: () => void;
  readonly onSkip?: () => void;
};

function formatTime(item: PlanItem): string {
  if (item.allDay) return "All day";
  if (!item.startTime) return "No time";
  const [hour, minute] = item.startTime.split(":").map(Number);
  const date = new Date();
  date.setHours(hour ?? 0, minute ?? 0, 0, 0);
  return date.toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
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
  const reduceMotion = useReduceMotion();
  const swipeRef = useRef<Swipeable>(null);
  const done =
    item.completionStatus === "done" || item.completionStatus === "skipped";
  const cardOpacity = done ? 0.5 : 1;
  const tagColor = getPlanTagColor(item.colorTag);
  const accent = (() => {
    if (tagColor) return tagColor;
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

  // ── Press animation for the whole row ─────────────────────────────────
  const pressScale = useRef(new Animated.Value(1)).current;
  const onPressIn = () => {
    Animated.spring(pressScale, {
      toValue: 0.98,
      useNativeDriver: true,
      damping: 18,
      stiffness: 300,
    }).start();
  };
  const onPressOut = () => {
    Animated.spring(pressScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 18,
      stiffness: 300,
    }).start();
  };

  // ── Tick animation for the trailing circle ────────────────────────────
  const tickScale = useRef(new Animated.Value(done ? 1 : 0)).current;
  const fillOpacity = useRef(new Animated.Value(done ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      tickScale.setValue(done ? 1 : 0);
      fillOpacity.setValue(done ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(tickScale, {
        toValue: done ? 1 : 0,
        useNativeDriver: true,
        damping: 12,
        stiffness: 220,
      }),
      Animated.timing(fillOpacity, {
        toValue: done ? 1 : 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();
  }, [done, fillOpacity, reduceMotion, tickScale]);

  const handleToggle = () => {
    haptics.press();
    onToggleComplete();
  };

  // ── Swipe actions with animated slide-in ──────────────────────────────
  const renderLeftActions = (
    _prog: Animated.AnimatedInterpolation<number>,
    drag: Animated.AnimatedInterpolation<number>,
  ) => {
    if (!canEdit) return <View />;
    const translateX = drag.interpolate({
      inputRange: [0, 96],
      outputRange: [-96, 0],
      extrapolate: "clamp",
    });
    return (
      <Animated.View
        style={[
          styles.swipeAction,
          { backgroundColor: colors.primary, transform: [{ translateX }] },
        ]}
      >
        <TouchableOpacity
          onPress={() => {
            swipeRef.current?.close();
            haptics.tap();
            onEdit();
          }}
          style={styles.swipeBtn}
          accessibilityRole="button"
          accessibilityLabel="Edit plan"
        >
          <Ionicons name="create-outline" size={20} color={colors.white} />
          <Text style={[styles.swipeText, { color: colors.white }]}>Edit</Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderRightActions = (
    _prog: Animated.AnimatedInterpolation<number>,
    drag: Animated.AnimatedInterpolation<number>,
  ) => {
    if (!canDelete) return <View />;
    const translateX = drag.interpolate({
      inputRange: [-96, 0],
      outputRange: [0, 96],
      extrapolate: "clamp",
    });
    return (
      <Animated.View
        style={[
          styles.swipeAction,
          { backgroundColor: colors.danger, transform: [{ translateX }] },
        ]}
      >
        <TouchableOpacity
          onPress={() => {
            swipeRef.current?.close();
            haptics.warn();
            onDelete();
          }}
          style={styles.swipeBtn}
          accessibilityRole="button"
          accessibilityLabel="Delete plan"
        >
          <Ionicons name="trash-outline" size={20} color={colors.white} />
          <Text style={[styles.swipeText, { color: colors.white }]}>
            Delete
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderLeftActions={renderLeftActions}
      renderRightActions={renderRightActions}
      overshootLeft={false}
      overshootRight={false}
      friction={2}
      leftThreshold={56}
      rightThreshold={56}
    >
      <Animated.View
        style={{ transform: [{ scale: pressScale }], opacity: cardOpacity }}
      >
        <Pressable
          onPress={() => {
            haptics.tap();
            onEdit();
          }}
          onPressIn={onPressIn}
          onPressOut={onPressOut}
          style={[
            styles.row,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
            },
          ]}
          accessibilityRole="button"
          accessibilityLabel={item.title}
          accessibilityHint="Swipe right to edit, swipe left to delete."
        >
          <View style={[styles.accent, { backgroundColor: accent }]} />
          <View style={styles.body}>
            <View style={styles.titleRow}>
              {tagColor ? (
                <View style={[styles.tagDot, { backgroundColor: tagColor }]} />
              ) : null}
              <Text
                style={[
                  styles.title,
                  {
                    color: colors.text,
                    textDecorationLine: done ? "line-through" : "none",
                  },
                ]}
                numberOfLines={1}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {item.title}
              </Text>
            </View>
            {item.description ? (
              <Text
                style={[styles.description, { color: colors.textSecondary }]}
                numberOfLines={1}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                {item.description}
              </Text>
            ) : null}
            <Text
              style={[styles.meta, { color: colors.textMuted }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {formatTime(item)}
            </Text>
          </View>
          <View style={styles.trailing}>
            <TouchableOpacity
              onPress={handleToggle}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              activeOpacity={0.7}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: done }}
              accessibilityLabel={
                done ? "Mark as not done" : "Mark as complete"
              }
              style={[
                styles.circle,
                {
                  borderColor: done ? colors.success : colors.border,
                  backgroundColor: "transparent",
                },
              ]}
            >
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.circleFill,
                  {
                    backgroundColor: colors.success,
                    opacity: fillOpacity,
                  },
                ]}
              />
              <Animated.View style={{ transform: [{ scale: tickScale }] }}>
                <Ionicons name="checkmark" size={20} color={colors.white} />
              </Animated.View>
            </TouchableOpacity>
            {onSkip ? (
              <TouchableOpacity
                onPress={onSkip}
                style={[
                  styles.smallAction,
                  {
                    borderColor: colors.border,
                    backgroundColor: colors.surfaceSecondary,
                    opacity: canReorder ? 1 : 0.75,
                  },
                ]}
                accessibilityRole="button"
                accessibilityLabel="Skip"
              >
                <Ionicons
                  name="play-forward-outline"
                  size={14}
                  color={colors.textSecondary}
                />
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
    gap: 2,
  },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  tagDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  title: {
    flex: 1,
    fontFamily: Fonts.semibold,
    fontSize: FontSize.callout,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.footnote,
  },
  meta: {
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
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  circleFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: Radius.full,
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
    width: 96,
    justifyContent: "center",
    alignItems: "center",
  },
  swipeBtn: {
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    width: "100%",
    height: "100%",
  },
  swipeText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
});
