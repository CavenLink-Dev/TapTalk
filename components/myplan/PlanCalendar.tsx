import {
  FontSize,
  Fonts,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { useTheme } from "@/lib/theme";
import type { PlanDateMarker } from "@/lib/myplan/plan-index";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import React, { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";

type PlanCalendarProps = {
  readonly selectedDateKey: string;
  readonly viewMode: "month" | "week";
  readonly markers: PlanDateMarker[];
  readonly collapsed: boolean;
  readonly onSelectDate: (dateKey: string) => void;
  readonly onChangeMonth: (delta: -1 | 1) => void;
  readonly onToggleView: (mode: "month" | "week") => void;
  readonly onExpandCalendar: () => void;
};

type DayCell = { dateKey: string; day: number; inMonth: boolean };

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function mondayStartOffset(day: number): number {
  return (day + 6) % 7;
}

function monthGrid(anchor: Date): DayCell[] {
  const year = anchor.getFullYear();
  const month = anchor.getMonth();
  const first = new Date(year, month, 1);
  const start = new Date(first);
  start.setDate(first.getDate() - mondayStartOffset(first.getDay()));
  const cells: DayCell[] = [];
  for (let i = 0; i < 42; i += 1) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    cells.push({
      dateKey: toDateKey(d),
      day: d.getDate(),
      inMonth: d.getMonth() === month,
    });
  }
  return cells;
}

function weekSlice(cells: DayCell[], selectedDateKey: string): DayCell[] {
  const idx = cells.findIndex((cell) => cell.dateKey === selectedDateKey);
  const start = idx >= 0 ? Math.floor(idx / 7) * 7 : 0;
  return cells.slice(start, start + 7);
}

const WEEKDAYS = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

export default function PlanCalendar({
  selectedDateKey,
  viewMode,
  markers,
  collapsed,
  onSelectDate,
  onChangeMonth,
  onToggleView,
  onExpandCalendar,
}: PlanCalendarProps) {
  const { colors, scheme } = useTheme();
  const reduceTransparency = useReduceTransparency();
  const haptics = useAppHaptics();

  const selectedDate = useMemo(
    () => parseDateKey(selectedDateKey),
    [selectedDateKey],
  );
  const grid = useMemo(() => monthGrid(selectedDate), [selectedDate]);
  const visibleCells =
    viewMode === "week" || collapsed ? weekSlice(grid, selectedDateKey) : grid;
  const markerMap = useMemo(() => {
    const map = new Map<string, string | null>();
    for (const m of markers) map.set(m.date, m.color);
    return map;
  }, [markers]);

  const monthLabel = selectedDate.toLocaleDateString(undefined, {
    month: "long",
    year: "numeric",
  });

  return (
    <View style={[styles.outer, { borderColor: colors.border }]}>
      {!reduceTransparency ? (
        <BlurView
          style={StyleSheet.absoluteFill}
          intensity={scheme === "dark" ? 90 : 75}
          tint={scheme === "dark" ? "systemMaterialDark" : "systemMaterial"}
        />
      ) : null}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: reduceTransparency ? colors.surface : colors.glass,
          },
        ]}
      />

      <View style={styles.headerRow}>
        <View style={styles.segmentWrap}>
          {(["month", "week"] as const).map((mode) => {
            const active = viewMode === mode;
            return (
              <Pressable
                key={mode}
                onPress={() => {
                  haptics.select();
                  onToggleView(mode);
                }}
                style={[
                  styles.segmentBtn,
                  {
                    backgroundColor: active
                      ? colors.primary + "22"
                      : "transparent",
                    borderColor: active ? colors.primary : colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? colors.primary : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {mode === "month" ? "Month" : "Week"}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <View style={styles.monthNav}>
          <Pressable
            onPress={() => {
              haptics.select();
              onChangeMonth(-1);
            }}
            style={[styles.iconBtn, { borderColor: colors.border }]}
          >
            <Ionicons
              name="chevron-back"
              size={16}
              color={colors.textSecondary}
            />
          </Pressable>
          <Text style={[styles.monthText, { color: colors.text }]}>
            {monthLabel}
          </Text>
          <Pressable
            onPress={() => {
              haptics.select();
              onChangeMonth(1);
            }}
            style={[styles.iconBtn, { borderColor: colors.border }]}
          >
            <Ionicons
              name="chevron-forward"
              size={16}
              color={colors.textSecondary}
            />
          </Pressable>
        </View>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((label) => (
          <Text
            key={label}
            style={[styles.weekdayText, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            {label}
          </Text>
        ))}
      </View>

      <View style={styles.grid}>
        {visibleCells.map((cell) => {
          const active = cell.dateKey === selectedDateKey;
          const hasMarker = markerMap.has(cell.dateKey);
          const markerColor = markerMap.get(cell.dateKey) ?? colors.primary;
          let dotBg: string = "transparent";
          if (hasMarker) dotBg = markerColor;
          return (
            <Pressable
              key={cell.dateKey}
              onPress={() => {
                haptics.select();
                onSelectDate(cell.dateKey);
                if (collapsed) onExpandCalendar();
              }}
              style={[
                styles.dayCell,
                {
                  borderColor: active ? colors.primary : "transparent",
                  backgroundColor: active
                    ? colors.primary + "1F"
                    : "transparent",
                  opacity: cell.inMonth ? 1 : 0.45,
                },
              ]}
            >
              <Text
                style={[
                  styles.dayText,
                  { color: active ? colors.primary : colors.text },
                ]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                {cell.day}
              </Text>
              <View style={[styles.dot, { backgroundColor: dotBg }]} />
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  outer: {
    borderWidth: 1,
    borderRadius: Radius.card,
    overflow: "hidden",
    padding: Spacing.sm,
    gap: Spacing.sm,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  segmentWrap: {
    flexDirection: "row",
    gap: 6,
  },
  segmentBtn: {
    minHeight: 44,
    minWidth: 72,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
  },
  segmentText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
  monthNav: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  monthText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.subheadline,
  },
  weekdayRow: {
    flexDirection: "row",
  },
  weekdayText: {
    flex: 1,
    textAlign: "center",
    fontFamily: Fonts.medium,
    fontSize: FontSize.caption2,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: `${100 / 7}%`,
    minHeight: 48,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderRadius: Radius.md,
    marginVertical: 2,
  },
  dayText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.footnote,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    marginTop: 4,
  },
});
