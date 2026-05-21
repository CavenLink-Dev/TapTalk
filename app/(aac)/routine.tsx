/**
 * app/(aac)/routine.tsx — My Plan
 *
 * Full HIG-compliant implementation per IOS_design_help_template.md
 *
 * Features:
 *   CALENDAR-01  Clean empty state — animated plus, two CTA buttons
 *   CALENDAR-02  Add Task full screen form — scrollable fields, tag colour,
 *                iOS drum-roll time picker (haptic tick), date picker, reminders
 *   CALENDAR-03  Steps list — completable circles, up/down arrows, trash, auto-compact
 *   CALENDAR-04  iOS Calendar — monthly grid, coloured dots, day detail sheet
 *                with time-left vertical dotted line layout
 *   CALENDAR-05  No top chrome bar; inline List/Calendar toggle; FAB add; clean padding
 *
 *   HIG extras   Spring animations on all state changes, PanResponder swipe-dismiss,
 *                Haptics.selectionAsync on every picker scroll tick,
 *                Reduce Motion respected, Dynamic Type maxFontSizeMultiplier set,
 *                44pt minimum touch targets, dark/light mode via theme tokens,
 *                empty state pulsing scale animation, section fade-in on mount,
 *                keyboard avoidance, scroll-to-active-field, accessibility labels.
 */

import AppBackground from "@/components/AppBackground";
import IOSSettingsRow from "@/components/IOSSettingsRow";
import SymbolImage from "@/components/SymbolImage";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { Spring, Duration } from "@/constants/motion";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import {
  groupRoutinesByScheduleTime,
  goalDeadlineProgress,
  goalDueLabel,
  inferPlanKind,
  progressFraction,
  reminderCardLabel,
  routineTimeLabel,
  type RoutinePlanFields,
} from "@/lib/services/routine-planning";
import {
  loadCompletionsForDay,
  loadLastViewedDay,
  saveLastViewedDay,
  setPlanCompletedForDay,
} from "@/lib/plan-completions";
import {
  cancelRoutineReminder,
  ensureNotificationPermission,
  formatNextReminderLabel,
  getScheduledRoutineReminderLabel,
  scheduleRoutineReminder,
} from "@/lib/notifications";
import {
  getSymbolById,
  getSymbolUrl,
  resolveSymbolSource,
} from "@/lib/mulberry";
import { ensureProfileExists } from "@/lib/profiles";
import { supabase } from "@/lib/supabase";
import { useTheme, useThemedShadow } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { Routine, RoutineStep as RoutineStepType } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActionSheetIOS,
  ActivityIndicator,
  Alert,
  Animated,
  Dimensions,
  Image,
  KeyboardAvoidingView,
  Modal,
  PanResponder,
  PixelRatio,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Swipeable } from "react-native-gesture-handler";
import Svg, { Circle } from "react-native-svg";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const { height: SCREEN_H, width: SCREEN_W } = Dimensions.get("window");

/** Calendar grid width: screen padding + card inset on each side. */
const PLAN_EDGE_PAD = Spacing.md * 2;
const CAL_CARD_PAD = Spacing.md * 2;
const CAL_GRID_W = SCREEN_W - PLAN_EDGE_PAD - CAL_CARD_PAD;
const CAL_CELL_W = Math.floor(CAL_GRID_W / 7);
const CAL_CELL_H = 46;
const CAL_GRID_H = CAL_CELL_H * 6;

// ─── Constants ────────────────────────────────────────────────────────────────

/** Spec tag colours for new tasks (CALENDAR-02). */
const TASK_TAG_COLORS = [
  { id: "red", hex: "#FF3B30", label: "Red" },
  { id: "blue", hex: "#007AFF", label: "Blue" },
  { id: "yellow", hex: "#FFCC00", label: "Yellow" },
  { id: "green", hex: "#34C759", label: "Green" },
] as const;

/** Includes legacy colours for existing saved tasks. */
const TAG_COLORS = [
  ...TASK_TAG_COLORS,
  { id: "orange", hex: "#FF9500", label: "Orange" },
  { id: "purple", hex: "#AF52DE", label: "Purple" },
] as const;

const REMINDER_FREQUENCIES = [
  { hours: 0, label: "No reminder" },
  { hours: 2, label: "Every 2 hours" },
  { hours: 5, label: "Every 5 hours" },
  { hours: 12, label: "Every 12 hours" },
  { hours: 24, label: "Once a day" },
] as const;

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];
const WEEKDAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

// Drum-roll wheel geometry (HIG: each item 44pt for touch target compliance)
const WHEEL_ITEM_H = 44;
const WHEEL_VISIBLE = 5;
const WHEEL_H = WHEEL_ITEM_H * WHEEL_VISIBLE;

// ─── Helpers ─────────────────────────────────────────────────────────────────

const pad = (n: number) => n.toString().padStart(2, "0");

function toISODate(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function parseISODate(s: string | null | undefined): Date | null {
  if (!s) return null;
  const m = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

/** Normalises Supabase date / timestamptz strings to YYYY-MM-DD for calendar dots. */
function routineDateKey(s: string | null | undefined): string | null {
  const parsed = parseISODate(s);
  if (parsed) return toISODate(parsed);
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return toISODate(d);
}

function sameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function formatTime(h: number, m: number): string {
  const period = h >= 12 ? "PM" : "AM";
  const dh = h === 0 ? 12 : h > 12 ? h - 12 : h;
  return `${dh}:${pad(m)} ${period}`;
}

function formatLongDate(d: Date): string {
  return d.toLocaleDateString("en-AU", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

type MonthCell = { date: Date; inMonth: boolean };

/** 6-week iOS-style grid including muted leading/trailing month days. */
function buildMonthGrid(year: number, month: number): MonthCell[] {
  const first = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells: MonthCell[] = [];

  for (let i = 0; i < first.getDay(); i++) {
    cells.push({
      date: new Date(year, month, -first.getDay() + i + 1),
      inMonth: false,
    });
  }
  for (let d = 1; d <= daysInMonth; d++) {
    cells.push({ date: new Date(year, month, d), inMonth: true });
  }
  let trailing = 1;
  while (cells.length < 42) {
    cells.push({ date: new Date(year, month + 1, trailing++), inMonth: false });
  }
  return cells;
}

function routinesOnDate(routines: Routine[], day: Date): Routine[] {
  const iso = toISODate(day);
  return routines.filter((r) => routineDateKey(r.time_of_day) === iso);
}

function weekRange(anchor: Date): Date[] {
  const start = new Date(anchor);
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - start.getDay());
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    return d;
  });
}

function addDays(d: Date, days: number): Date {
  const next = new Date(d);
  next.setDate(next.getDate() + days);
  return next;
}

function planRowMinHeight(): number {
  const scale = PixelRatio.getFontScale();
  return Math.max(76, Math.round(MIN_TOUCH_TARGET * 1.35 * scale));
}

const PLAN_STARTERS: Array<{
  id: string;
  label: string;
  kind: "goal" | "routine";
  name: string;
  hour: number;
  minute: number;
}> = [
  {
    id: "medication",
    label: "Take medication",
    kind: "goal",
    name: "Take medication",
    hour: 8,
    minute: 0,
  },
  {
    id: "morning",
    label: "Morning routine",
    kind: "routine",
    name: "Morning routine",
    hour: 7,
    minute: 30,
  },
  {
    id: "exercise",
    label: "Exercise",
    kind: "goal",
    name: "Exercise",
    hour: 16,
    minute: 0,
  },
];

function taskThumbUri(task: Routine): string | null {
  const icon = task.icon;
  if (!icon) return null;
  const resolved = resolveSymbolSource(icon);
  if (resolved && typeof resolved === "object" && "uri" in resolved) {
    return typeof resolved.uri === "string" ? resolved.uri : null;
  }
  if (icon.startsWith("http") || icon.startsWith("file:")) return icon;
  return null;
}

function supabaseErrMsg(error: unknown): string {
  if (error && typeof error === "object" && "message" in error) {
    return String((error as { message: string }).message);
  }
  return "";
}

/** PostgREST error when a column is absent from the remote schema cache. */
function isMissingColumnError(error: unknown): boolean {
  const msg = supabaseErrMsg(error).toLowerCase();
  return (
    msg.includes("schema cache") ||
    msg.includes("could not find") ||
    (error as { code?: string })?.code === "PGRST204"
  );
}

async function writeRoutineRecord(
  op: "insert" | "update",
  userId: string,
  routineId: string | undefined,
  payloads: Record<string, unknown>[],
): Promise<Routine> {
  let lastError: unknown = null;
  for (const payload of payloads) {
    const query =
      op === "insert"
        ? supabase
            .from("routines")
            .insert({ user_id: userId, ...payload })
            .select()
            .single()
        : supabase
            .from("routines")
            .update(payload)
            .eq("id", routineId!)
            .select()
            .single();
    const { data, error } = await query;
    if (!error && data) return data as Routine;
    if (!isMissingColumnError(error)) throw error;
    lastError = error;
  }
  throw lastError ?? new Error(migrationHintMessage());
}

function migrationHintMessage(): string {
  return (
    "Your Supabase project is missing My Plan columns. " +
    "Open the SQL Editor and run supabase/migrations/009_routine_plan_fields.sql " +
    "and 010_plan_kind.sql, then reload the API schema."
  );
}

function formatSaveError(err: unknown): string {
  if (isMissingColumnError(err)) return migrationHintMessage();
  const msg = supabaseErrMsg(err);
  return msg || "Please try again.";
}

// ─── Types ────────────────────────────────────────────────────────────────────

interface StepDraft {
  id?: string;
  clientKey?: string;
  title: string;
  emoji: string;
  step_hour: number;
  step_minute: number;
}

/** Encodes step time in routine_steps.duration_minutes (minutes from midnight). */
function stepMinutesFromTime(hour: number, minute: number): number {
  return hour * 60 + minute;
}

function stepTimeFromMinutes(total: number | null | undefined): {
  hour: number;
  minute: number;
} | null {
  if (total == null || total < 0) return null;
  return { hour: Math.floor(total / 60) % 24, minute: total % 60 };
}

const STEP_ICON_PRESETS: (keyof typeof Ionicons.glyphMap)[] = [
  "checkmark-circle-outline",
  "walk-outline",
  "water-outline",
  "restaurant-outline",
  "heart-outline",
  "book-outline",
  "home-outline",
  "time-outline",
];

function emptyStepDraft(hour = 9, minute = 0): StepDraft {
  return {
    clientKey: `draft-${Date.now()}`,
    title: "",
    emoji: "checkmark-circle-outline",
    step_hour: hour,
    step_minute: minute,
  };
}

function stepListDensity(count: number) {
  if (count <= 2) {
    return {
      scale: 1,
      compact: false,
      rowPad: 10,
      iconSize: 22,
      titleSize: FontSize.body,
    };
  }
  if (count <= 4) {
    return {
      scale: 0.94,
      compact: true,
      rowPad: 8,
      iconSize: 20,
      titleSize: FontSize.subheadline,
    };
  }
  if (count <= 6) {
    return {
      scale: 0.88,
      compact: true,
      rowPad: 6,
      iconSize: 18,
      titleSize: FontSize.subheadline,
    };
  }
  return {
    scale: 0.82,
    compact: true,
    rowPad: 5,
    iconSize: 16,
    titleSize: FontSize.footnote,
  };
}

function formatStepScheduledTime(
  storedMinutes: number | null | undefined,
): string | null {
  const t = stepTimeFromMinutes(storedMinutes);
  if (!t) return null;
  return formatTime(t.hour, t.minute);
}

function StepIconGlyph({
  emoji,
  size,
  color,
}: {
  emoji: string;
  size: number;
  color: string;
}) {
  const icon = emoji.trim();
  if (icon && icon in Ionicons.glyphMap) {
    return (
      <Ionicons
        name={icon as keyof typeof Ionicons.glyphMap}
        size={size}
        color={color}
      />
    );
  }
  if (icon) {
    return (
      <Text style={{ fontSize: size * 0.9, lineHeight: size + 2 }}>{icon}</Text>
    );
  }
  return <Ionicons name="ellipse-outline" size={size} color={color} />;
}

// ─── Wheel — single drum-roll column ─────────────────────────────────────────

interface WheelProps<T> {
  items: T[];
  selectedIndex: number;
  onChange: (index: number) => void;
  renderItem: (v: T) => string;
  textColor: string;
  mutedColor: string;
  skipAnim: boolean;
}

function Wheel<T>({
  items,
  selectedIndex,
  onChange,
  renderItem,
  textColor,
  mutedColor,
  skipAnim,
}: WheelProps<T>) {
  const scrollRef = useRef<ScrollView>(null);
  const lastIdx = useRef(selectedIndex);

  useEffect(() => {
    // Scroll to initial position without animation after mount
    setTimeout(() => {
      scrollRef.current?.scrollTo({
        y: selectedIndex * WHEEL_ITEM_H,
        animated: false,
      });
    }, 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const emitIndex = useCallback(
    (rawIdx: number) => {
      const clamped = Math.max(0, Math.min(items.length - 1, rawIdx));
      if (clamped !== lastIdx.current) {
        lastIdx.current = clamped;
        onChange(clamped);
      }
    },
    [items.length, onChange, skipAnim],
  );

  const onScrollTick = useCallback(
    (e: { nativeEvent: { contentOffset: { y: number } } }) => {
      emitIndex(Math.round(e.nativeEvent.contentOffset.y / WHEEL_ITEM_H));
    },
    [emitIndex],
  );

  return (
    <View style={wh.col}>
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        snapToInterval={WHEEL_ITEM_H}
        snapToAlignment="start"
        decelerationRate="fast"
        bounces={false}
        nestedScrollEnabled
        scrollEventThrottle={16}
        contentContainerStyle={{ paddingVertical: WHEEL_ITEM_H * 2 }}
        onScroll={onScrollTick}
        onMomentumScrollEnd={onScrollTick}
        accessibilityRole="adjustable"
      >
        {items.map((v, i) => {
          const dist = Math.abs(i - selectedIndex);
          const opacity =
            dist === 0 ? 1 : dist === 1 ? 0.5 : dist === 2 ? 0.28 : 0.12;
          const scale = dist === 0 ? 1 : dist === 1 ? 0.92 : 0.82;
          return (
            <TouchableOpacity
              key={i}
              style={wh.item}
              onPress={() => {
                scrollRef.current?.scrollTo({
                  y: i * WHEEL_ITEM_H,
                  animated: true,
                });
                lastIdx.current = i;
                onChange(i);
              }}
              activeOpacity={0.6}
            >
              <Animated.Text
                style={[
                  wh.text,
                  {
                    color: dist === 0 ? textColor : mutedColor,
                    opacity,
                    transform: [{ scale }],
                    fontFamily: dist === 0 ? Fonts.semibold : Fonts.regular,
                  },
                ]}
                maxFontSizeMultiplier={1.1}
              >
                {renderItem(v)}
              </Animated.Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

// ─── IOSTimePicker — three-column drum-roll wheel ─────────────────────────────

function IOSTimePicker({
  hour,
  minute,
  onChange,
}: {
  hour: number;
  minute: number;
  onChange: (h: number, m: number) => void;
}) {
  const { colors } = useTheme();
  const skipAnim = useReduceMotion();

  const hour12 = hour === 0 ? 12 : hour > 12 ? hour - 12 : hour;
  const isPM = hour >= 12;
  const hours = useMemo(() => Array.from({ length: 12 }, (_, i) => i + 1), []);
  const minutes = useMemo(() => Array.from({ length: 60 }, (_, i) => i), []);

  const handleHour = useCallback(
    (newH12: number) => {
      let h24 = newH12 === 12 ? 0 : newH12;
      if (isPM) h24 = h24 === 0 ? 12 : h24 + 12;
      onChange(h24, minute);
    },
    [isPM, minute, onChange],
  );

  const handleMinute = useCallback(
    (m: number) => {
      onChange(hour, m);
    },
    [hour, onChange],
  );

  const handlePeriod = useCallback(
    (pm: boolean) => {
      let h = hour12 === 12 ? 0 : hour12;
      if (pm) h += 12;
      onChange(h, minute);
    },
    [hour12, minute, onChange],
  );

  return (
    <View style={wh.picker}>
      {/* HIG selection band — horizontal lines flanking the active item */}
      <View
        pointerEvents="none"
        style={[wh.band, { borderColor: colors.separator }]}
      />
      <Wheel
        items={hours}
        selectedIndex={hour12 - 1}
        onChange={(i) => handleHour(hours[i])}
        renderItem={(v) => v.toString()}
        textColor={colors.text}
        mutedColor={colors.textTertiary}
        skipAnim={skipAnim}
      />
      <Text
        style={[wh.colon, { color: colors.text }]}
        maxFontSizeMultiplier={1}
      >
        :
      </Text>
      <Wheel
        items={minutes}
        selectedIndex={minute}
        onChange={(i) => handleMinute(minutes[i])}
        renderItem={(v) => pad(v)}
        textColor={colors.text}
        mutedColor={colors.textTertiary}
        skipAnim={skipAnim}
      />
      <Wheel
        items={["AM", "PM"]}
        selectedIndex={isPM ? 1 : 0}
        onChange={(i) => handlePeriod(i === 1)}
        renderItem={(v) => v}
        textColor={colors.text}
        mutedColor={colors.textTertiary}
        skipAnim={skipAnim}
      />
    </View>
  );
}

// ─── IOSCalendarPicker — modal calendar for date selection ───────────────────

function IOSCalendarPicker({
  visible,
  initialDate,
  onSelect,
  onClose,
}: {
  visible: boolean;
  initialDate: Date;
  onSelect: (d: Date) => void;
  onClose: () => void;
}) {
  const { colors } = useTheme();
  const skipAnim = useReduceMotion();
  const [vy, setVy] = useState(initialDate.getFullYear());
  const [vm, setVm] = useState(initialDate.getMonth());
  const [sel, setSel] = useState(initialDate);
  const scaleAnim = useRef(new Animated.Value(0.92)).current;
  const opacAnim = useRef(new Animated.Value(0)).current;
  const today = new Date();

  useEffect(() => {
    if (visible) {
      setVy(initialDate.getFullYear());
      setVm(initialDate.getMonth());
      setSel(initialDate);
      // HIG spring entrance
      Animated.parallel([
        Animated.spring(scaleAnim, {
          toValue: 1,
          useNativeDriver: true,
          ...Spring.bouncy,
        }),
        Animated.timing(opacAnim, {
          toValue: 1,
          duration: Duration.fast,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(scaleAnim, {
          toValue: 0.92,
          duration: Duration.fast,
          useNativeDriver: true,
        }),
        Animated.timing(opacAnim, {
          toValue: 0,
          duration: Duration.fast,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible, initialDate]);

  const cells = useMemo(() => buildMonthGrid(vy, vm), [vy, vm]);
  const prev = () => {
    if (!skipAnim) Haptics.selectionAsync();
    if (vm === 0) {
      setVm(11);
      setVy((y) => y - 1);
    } else setVm((m) => m - 1);
  };
  const next = () => {
    if (!skipAnim) Haptics.selectionAsync();
    if (vm === 11) {
      setVm(0);
      setVy((y) => y + 1);
    } else setVm((m) => m + 1);
  };

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <Pressable style={cp.backdrop} onPress={onClose}>
        <Animated.View
          style={[
            cp.card,
            {
              backgroundColor: colors.surface,
              transform: [{ scale: scaleAnim }],
              opacity: opacAnim,
            },
          ]}
        >
          {/* Month nav */}
          <View style={[cp.header, { borderBottomColor: colors.separator }]}>
            <Text
              style={[cp.monthTitle, { color: colors.text }]}
              maxFontSizeMultiplier={1.2}
            >
              {MONTH_NAMES[vm]} {vy}
            </Text>
            <View style={cp.navRow}>
              <TouchableOpacity
                onPress={prev}
                style={cp.navBtn}
                hitSlop={10}
                accessibilityLabel="Previous month"
              >
                <Ionicons
                  name="chevron-back"
                  size={22}
                  color={colors.primary}
                />
              </TouchableOpacity>
              <TouchableOpacity
                onPress={next}
                style={cp.navBtn}
                hitSlop={10}
                accessibilityLabel="Next month"
              >
                <Ionicons
                  name="chevron-forward"
                  size={22}
                  color={colors.primary}
                />
              </TouchableOpacity>
            </View>
          </View>

          {/* Day-of-week headers */}
          <View style={cp.dowRow}>
            {WEEKDAY_LABELS.map((d, i) => (
              <Text
                key={i}
                style={[cp.dow, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={1}
              >
                {d}
              </Text>
            ))}
          </View>

          {/* Day grid */}
          <View style={cp.grid}>
            {cells.map((cell, i) => {
              const d = cell.date;
              const isSel = sameDay(d, sel);
              const isToday = sameDay(d, today);
              const muted = !cell.inMonth;
              return (
                <TouchableOpacity
                  key={i}
                  style={cp.cell}
                  onPress={() => {
                    if (!skipAnim) Haptics.selectionAsync();
                    setSel(d);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: isSel }}
                  accessibilityLabel={`${d.getDate()} ${MONTH_NAMES[d.getMonth()]}`}
                >
                  <View
                    style={[
                      cp.circle,
                      isSel && { backgroundColor: colors.primary },
                    ]}
                  >
                    <Text
                      style={[
                        cp.dayNum,
                        {
                          color: isSel
                            ? "#fff"
                            : muted
                              ? colors.textTertiary
                              : colors.text,
                        },
                        isToday &&
                          !isSel && {
                            color: colors.primary,
                            fontFamily: Fonts.bold,
                          },
                        muted && !isSel && { opacity: 0.55 },
                      ]}
                      maxFontSizeMultiplier={1}
                    >
                      {d.getDate()}
                    </Text>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Footer */}
          <View style={[cp.footer, { borderTopColor: colors.separator }]}>
            <TouchableOpacity
              onPress={onClose}
              style={cp.footerBtn}
              accessibilityRole="button"
            >
              <Text
                style={[cp.footerCancel, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={1.2}
              >
                Cancel
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => {
                if (!skipAnim) Haptics.selectionAsync();
                onSelect(sel);
              }}
              style={cp.footerBtn}
              accessibilityRole="button"
            >
              <Text
                style={[cp.footerDone, { color: colors.primary }]}
                maxFontSizeMultiplier={1.2}
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Pressable>
    </Modal>
  );
}

// ─── PlanFormSection — iOS Settings inset grouped block (HIG) ───────────────

function PlanFormSection({
  title,
  children,
  colors,
}: {
  title: string;
  children: React.ReactNode;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  return (
    <View style={pf.section}>
      <Text
        style={[pf.sectionHeader, { color: colors.textSecondary }]}
        maxFontSizeMultiplier={MaxFontScale.compact}
      >
        {title.toUpperCase()}
      </Text>
      <View
        style={[pf.sectionCard, { backgroundColor: colors.surface }, Shadow.sm]}
      >
        {children}
      </View>
    </View>
  );
}

// ─── DropdownRow — collapsible row inside a grouped card (HIG) ─────────────

function DropdownRow({
  label,
  icon,
  iconColor,
  value,
  open,
  onToggle,
  colors,
  showBorder = true,
  children,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  value: React.ReactNode;
  open: boolean;
  onToggle: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  showBorder?: boolean;
  children?: React.ReactNode;
}) {
  return (
    <>
      <TouchableOpacity
        style={[
          dr.row,
          showBorder && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.separator,
          },
        ]}
        onPress={onToggle}
        activeOpacity={0.65}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={label}
        accessibilityHint={open ? "Collapse" : "Expand"}
      >
        <View style={[dr.iconWrap, { backgroundColor: iconColor }]}>
          <Ionicons
            name={icon}
            size={17}
            color="#fff"
            importantForAccessibility="no"
          />
        </View>
        <Text
          style={[dr.label, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          {label}
        </Text>
        <View style={dr.right}>
          {value}
          <Ionicons
            name={open ? "chevron-up" : "chevron-down"}
            size={14}
            color={colors.textMuted}
            importantForAccessibility="no"
          />
        </View>
      </TouchableOpacity>
      {open && children ? (
        <View
          style={[
            dr.body,
            {
              borderTopColor: colors.separator,
              borderTopWidth: StyleSheet.hairlineWidth,
            },
          ]}
        >
          {children}
        </View>
      ) : null}
    </>
  );
}

// ─── CALENDAR-03 — Steps list inside Add Task ────────────────────────────────

function TaskStepsSection({
  steps,
  setSteps,
  colors,
  scheduleHour,
  scheduleMinute,
}: {
  steps: StepDraft[];
  setSteps: React.Dispatch<React.SetStateAction<StepDraft[]>>;
  colors: ReturnType<typeof useTheme>["colors"];
  scheduleHour: number;
  scheduleMinute: number;
}) {
  const skipAnim = useReduceMotion();
  const [draft, setDraft] = useState<StepDraft>(() =>
    emptyStepDraft(scheduleHour, scheduleMinute),
  );
  const [composerOpen, setComposerOpen] = useState(false);
  const [draftTimeOpen, setDraftTimeOpen] = useState(false);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const dragY = useRef(new Animated.Value(0)).current;
  const draggingRef = useRef<number | null>(null);
  const stepsRef = useRef(steps);

  useEffect(() => {
    stepsRef.current = steps;
  }, [steps]);

  const density = useMemo(() => stepListDensity(steps.length), [steps.length]);
  const canCommit = draft.title.trim().length > 0;

  const moveStep = useCallback(
    (from: number, to: number) => {
      if (to < 0 || to >= stepsRef.current.length || from === to) return;
      if (!skipAnim) Haptics.selectionAsync();
      setSteps((prev) => {
        const next = [...prev];
        const [item] = next.splice(from, 1);
        next.splice(to, 0, item);
        return next;
      });
    },
    [setSteps, skipAnim],
  );

  const moveStepRef = useRef(moveStep);
  moveStepRef.current = moveStep;

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: () => draggingRef.current !== null,
        onPanResponderMove: (_, gesture) => {
          dragY.setValue(gesture.dy);
        },
        onPanResponderRelease: (_, gesture) => {
          const from = draggingRef.current;
          if (from === null) return;
          const rowH = density.compact ? 50 : 64;
          const delta = Math.round(gesture.dy / rowH);
          const to = Math.max(
            0,
            Math.min(stepsRef.current.length - 1, from + delta),
          );
          moveStepRef.current(from, to);
          draggingRef.current = null;
          setDraggingIndex(null);
          dragY.setValue(0);
          if (!skipAnim) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        },
        onPanResponderTerminate: () => {
          draggingRef.current = null;
          setDraggingIndex(null);
          dragY.setValue(0);
        },
      }),
    [density.compact, dragY, skipAnim],
  );

  const beginDrag = (index: number) => {
    draggingRef.current = index;
    setDraggingIndex(index);
    dragY.setValue(0);
    if (!skipAnim) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
  };

  const openComposer = () => {
    if (!skipAnim) Haptics.selectionAsync();
    setDraft(emptyStepDraft(scheduleHour, scheduleMinute));
    setDraftTimeOpen(false);
    setComposerOpen(true);
  };

  const commitDraft = () => {
    const title = draft.title.trim();
    if (!title) {
      if (!skipAnim)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      return;
    }
    if (!skipAnim)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setSteps((prev) => [
      ...prev,
      {
        ...draft,
        title,
        clientKey: draft.clientKey ?? `step-${Date.now()}`,
      },
    ]);
    setDraft(emptyStepDraft(scheduleHour, scheduleMinute));
    setDraftTimeOpen(false);
    setComposerOpen(true);
  };

  const removeStep = (index: number) => {
    if (!skipAnim) Haptics.selectionAsync();
    setSteps((prev) => prev.filter((_, i) => i !== index));
  };

  return (
    <PlanFormSection title="Steps" colors={colors}>
      {steps.length === 0 && !composerOpen ? (
        <Text
          style={[sh.stepsEmpty, { color: colors.textTertiary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Break your task into small steps. Tap Add Step to begin.
        </Text>
      ) : null}

      <View
        style={[
          st.listWrap,
          {
            transform: [{ scale: density.scale }],
          },
        ]}
      >
        {steps.map((step, index) => {
          const durationLabel = formatStepScheduledTime(
            stepMinutesFromTime(step.step_hour, step.step_minute),
          );
          const isDragging = draggingIndex === index;
          const rowKey = step.id ?? step.clientKey ?? `step-${index}`;

          return (
            <Animated.View
              key={rowKey}
              {...(isDragging ? panResponder.panHandlers : {})}
              style={[
                st.savedRow,
                {
                  borderBottomColor: colors.separator,
                  paddingVertical: density.rowPad,
                  opacity: isDragging ? 0.92 : 1,
                  zIndex: isDragging ? 2 : 0,
                  transform: isDragging ? [{ translateY: dragY }] : undefined,
                },
                isDragging && {
                  backgroundColor: colors.surfaceSecondary,
                  borderRadius: Radius.md,
                  ...Shadow.sm,
                },
              ]}
            >
              <Pressable
                onLongPress={() => beginDrag(index)}
                delayLongPress={420}
                style={st.dragHandle}
                accessibilityRole="button"
                accessibilityLabel={`Reorder step ${index + 1}, ${step.title}`}
                accessibilityHint="Hold and drag to reorder"
              >
                <Ionicons
                  name="reorder-three"
                  size={density.compact ? 20 : 22}
                  color={colors.textTertiary}
                />
              </Pressable>

              <View
                style={[st.circle, { borderColor: colors.border }]}
                accessible
                accessibilityLabel="Step not completed"
              />

              <View style={st.savedBody}>
                <View style={st.savedTitleRow}>
                  <View style={st.iconSlot}>
                    <StepIconGlyph
                      emoji={step.emoji}
                      size={density.iconSize}
                      color={colors.primary}
                    />
                  </View>
                  <Text
                    style={[
                      st.savedTitle,
                      {
                        color: colors.text,
                        fontSize: density.titleSize,
                      },
                    ]}
                    numberOfLines={density.compact ? 1 : 2}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {step.title}
                  </Text>
                </View>
                {durationLabel ? (
                  <Text
                    style={[st.savedTime, { color: colors.textSecondary }]}
                    maxFontSizeMultiplier={1.1}
                  >
                    {durationLabel}
                  </Text>
                ) : null}
              </View>

              <View style={st.actions}>
                <TouchableOpacity
                  onPress={() => moveStep(index, index - 1)}
                  disabled={index === 0}
                  style={st.arrowBtn}
                  hitSlop={6}
                  accessibilityLabel="Move step up"
                >
                  <Ionicons
                    name="chevron-up"
                    size={17}
                    color={
                      index === 0 ? colors.textTertiary : colors.textSecondary
                    }
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => moveStep(index, index + 1)}
                  disabled={index === steps.length - 1}
                  style={st.arrowBtn}
                  hitSlop={6}
                  accessibilityLabel="Move step down"
                >
                  <Ionicons
                    name="chevron-down"
                    size={17}
                    color={
                      index === steps.length - 1
                        ? colors.textTertiary
                        : colors.textSecondary
                    }
                  />
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => removeStep(index)}
                  style={st.arrowBtn}
                  hitSlop={6}
                  accessibilityLabel="Remove step"
                >
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color={colors.danger ?? "#FF3B30"}
                  />
                </TouchableOpacity>
              </View>
            </Animated.View>
          );
        })}

        {composerOpen ? (
          <View
            style={[
              st.composer,
              {
                borderTopColor: colors.separator,
                borderTopWidth: steps.length > 0 ? StyleSheet.hairlineWidth : 0,
              },
            ]}
          >
            <View
              style={[st.circle, { borderColor: colors.border, opacity: 0.45 }]}
            />
            <View style={{ flex: 1, gap: 6 }}>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={st.iconPicker}
              >
                {STEP_ICON_PRESETS.map((icon) => {
                  const active = draft.emoji === icon;
                  return (
                    <TouchableOpacity
                      key={icon}
                      style={[
                        st.iconPickBtn,
                        {
                          borderColor: active ? colors.primary : colors.border,
                          backgroundColor: active
                            ? colors.primaryLight
                            : colors.surfaceSecondary,
                        },
                      ]}
                      onPress={() => {
                        if (!skipAnim) Haptics.selectionAsync();
                        setDraft((d) => ({ ...d, emoji: icon }));
                      }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: active }}
                      accessibilityLabel={`Step icon ${icon}`}
                    >
                      <Ionicons
                        name={icon}
                        size={20}
                        color={active ? colors.primary : colors.textSecondary}
                      />
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>

              <TextInput
                style={[st.composerTitle, { color: colors.text }]}
                value={draft.title}
                onChangeText={(v) => setDraft((d) => ({ ...d, title: v }))}
                placeholder="Short description"
                placeholderTextColor={colors.textTertiary}
                maxLength={80}
                maxFontSizeMultiplier={MaxFontScale.body}
                returnKeyType="done"
                onSubmitEditing={commitDraft}
              />

              <DropdownRow
                label="Time"
                icon="time"
                iconColor={colors.primary}
                value={
                  <Text
                    style={[st.stepTimeValue, { color: colors.textSecondary }]}
                    maxFontSizeMultiplier={MaxFontScale.compact}
                  >
                    {formatTime(draft.step_hour, draft.step_minute)}
                  </Text>
                }
                open={draftTimeOpen}
                onToggle={() => setDraftTimeOpen((o) => !o)}
                colors={colors}
                showBorder={false}
              >
                <IOSTimePicker
                  hour={draft.step_hour}
                  minute={draft.step_minute}
                  onChange={(h, m) =>
                    setDraft((prev) => ({
                      ...prev,
                      step_hour: h,
                      step_minute: m,
                    }))
                  }
                />
              </DropdownRow>
              <Text
                style={[st.stepTimeHint, { color: colors.textTertiary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                What time will you get this done?
              </Text>
            </View>

            <TouchableOpacity
              style={[
                st.tickBtn,
                {
                  backgroundColor: canCommit ? colors.primary : colors.border,
                },
              ]}
              onPress={commitDraft}
              disabled={!canCommit}
              accessibilityRole="button"
              accessibilityLabel="Add step to list"
              accessibilityState={{ disabled: !canCommit }}
            >
              <Ionicons
                name="checkmark"
                size={22}
                color={canCommit ? "#fff" : colors.textTertiary}
              />
            </TouchableOpacity>
          </View>
        ) : null}
      </View>

      <TouchableOpacity
        style={[sh.addStepBar, { backgroundColor: colors.primaryLight }]}
        onPress={openComposer}
        activeOpacity={0.75}
        accessibilityRole="button"
        accessibilityLabel="Add step"
      >
        <Ionicons
          name="add"
          size={20}
          color={colors.primary}
          importantForAccessibility="no"
        />
        <Text
          style={[sh.addStepText, { color: colors.primary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Add Step
        </Text>
      </TouchableOpacity>
    </PlanFormSection>
  );
}

// ─── AddTaskSheet — full-featured bottom sheet ───────────────────────────────

type PlanKind = "goal" | "routine";

interface AddTaskSheetProps {
  visible: boolean;
  userId: string;
  initialDate: Date;
  planKind: PlanKind;
  preset?: { name: string; hour: number; minute: number } | null;
  editRoutine?: Routine | null;
  editSteps?: RoutineStepType[];
  onClose: () => void;
  onSaved: () => void;
}

function AddTaskSheet({
  visible,
  userId,
  initialDate,
  planKind,
  preset,
  editRoutine,
  editSteps,
  onClose,
  onSaved,
}: AddTaskSheetProps) {
  const { colors } = useTheme();
  const skipAnim = useReduceMotion();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const symbolPickerResult = useAppStore((s) => s.symbolPickerResult);
  const setSymbolPickerResult = useAppStore((s) => s.setSymbolPickerResult);
  const isEdit = !!editRoutine;
  const isRoutine = planKind === "routine";
  const initialIso = toISODate(initialDate);

  // Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [imageUri, setImageUri] = useState<string | null>(null);
  const [taskIcon, setTaskIcon] = useState<string | null>(null);
  const [tagColor, setTagColor] = useState<string>(TASK_TAG_COLORS[1].hex);
  const [hour, setHour] = useState(9);
  const [minute, setMinute] = useState(0);
  const [scheduledDate, setScheduledDate] = useState<Date>(initialDate);
  const [reminderHours, setReminderHours] = useState(0);
  const [steps, setSteps] = useState<StepDraft[]>([]);
  const [saving, setSaving] = useState(false);
  const [openSection, setOpenSection] = useState<
    "tag" | "time" | "reminder" | null
  >(null);
  const [showCalendar, setShowCalendar] = useState(false);
  const [deadlineDate, setDeadlineDate] = useState<Date | null>(null);
  const [showDeadlineCal, setShowDeadlineCal] = useState(false);

  // Populate / reset on open
  useEffect(() => {
    if (!visible) return;
    if (editRoutine) {
      setName(editRoutine.name ?? "");
      setDescription(editRoutine.description ?? "");
      const icon = editRoutine.icon ?? null;
      setTaskIcon(icon);
      const resolved = icon ? resolveSymbolSource(icon) : null;
      const previewUri =
        resolved &&
        typeof resolved === "object" &&
        "uri" in resolved &&
        typeof resolved.uri === "string"
          ? resolved.uri
          : icon && !icon.startsWith("mulberry:")
            ? icon
            : null;
      setImageUri(previewUri);
      setTagColor(editRoutine.color ?? TASK_TAG_COLORS[1].hex);
      setHour(editRoutine.reminder_hour ?? 9);
      setMinute(editRoutine.reminder_minute ?? 0);
      const parsed = parseISODate(editRoutine.time_of_day);
      setScheduledDate(parsed ?? initialDate);
      const ext = editRoutine as RoutinePlanFields;
      setDeadlineDate(parseISODate(ext.deadline_date ?? null));
      const freq = editRoutine.reminder_weekdays?.[0];
      setReminderHours(editRoutine.reminder_enabled ? (freq ?? 0) : 0);
      setSteps(
        editSteps?.length
          ? editSteps.map((s) => {
              const t = stepTimeFromMinutes(s.duration_minutes);
              return {
                id: s.id,
                clientKey: s.id,
                title: s.title ?? s.instruction ?? "",
                emoji: s.emoji?.trim() || "checkmark-circle-outline",
                step_hour: t?.hour ?? editRoutine.reminder_hour ?? 9,
                step_minute: t?.minute ?? editRoutine.reminder_minute ?? 0,
              };
            })
          : [],
      );
    } else {
      setName("");
      setDescription("");
      setImageUri(null);
      setTaskIcon(null);
      setTagColor(TASK_TAG_COLORS[1].hex);
      setHour(preset?.hour ?? 9);
      setMinute(preset?.minute ?? 0);
      setName(preset?.name ?? "");
      setScheduledDate(initialDate);
      setReminderHours(0);
      setSteps([]);
      setDeadlineDate(null);
    }
    setOpenSection(null);
    setShowCalendar(false);
    setShowDeadlineCal(false);
    setSaving(false);
  }, [visible, editRoutine, editSteps, initialIso, planKind, preset]);

  useEffect(() => {
    if (!visible || !symbolPickerResult) return;
    const sym = getSymbolById(symbolPickerResult);
    if (sym) {
      setTaskIcon(`mulberry:${sym.id}`);
      setImageUri(getSymbolUrl(sym));
    }
    setSymbolPickerResult(null);
  }, [visible, symbolPickerResult, setSymbolPickerResult]);

  const toggle = (id: "tag" | "time" | "reminder") => {
    setOpenSection((prev) => (prev === id ? null : id));
  };

  const pickImage = async () => {
    if (!skipAnim) Haptics.selectionAsync();
    const r = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (!r.canceled && r.assets[0]) {
      setImageUri(r.assets[0].uri);
      setTaskIcon(r.assets[0].uri);
    }
  };
  const takePhoto = async () => {
    if (!skipAnim) Haptics.selectionAsync();
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      toast.error("Camera permission required.");
      return;
    }
    const r = await ImagePicker.launchCameraAsync({
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (!r.canceled && r.assets[0]) {
      setImageUri(r.assets[0].uri);
      setTaskIcon(r.assets[0].uri);
    }
  };
  const openSymbolPicker = () => {
    if (!skipAnim) Haptics.selectionAsync();
    router.push("/(aac)/symbol-picker");
  };
  const showAttachOptions = () => {
    if (!skipAnim) Haptics.selectionAsync();
    const options = ["Cancel", "Photo library", "Camera", "AAC symbol"];
    const run = (index: number) => {
      if (index === 1) pickImage();
      else if (index === 2) takePhoto();
      else if (index === 3) openSymbolPicker();
    };
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        { options, cancelButtonIndex: 0, title: "Attach image" },
        run,
      );
    } else {
      Alert.alert("Attach image", undefined, [
        { text: "Photo library", onPress: pickImage },
        { text: "Camera", onPress: takePhoto },
        { text: "AAC symbol", onPress: openSymbolPicker },
        { text: "Cancel", style: "cancel" },
      ]);
    }
  };

  const selectReminder = (hours: number) => {
    if (!skipAnim) Haptics.selectionAsync();
    setReminderHours(hours);
  };

  const openReminderPicker = () => {
    if (!skipAnim) Haptics.selectionAsync();
    const labels = REMINDER_FREQUENCIES.map((f) => f.label);
    if (Platform.OS === "ios") {
      ActionSheetIOS.showActionSheetWithOptions(
        {
          options: [...labels, "Cancel"],
          cancelButtonIndex: labels.length,
          title: "Reminders",
        },
        (idx) => {
          if (idx != null && idx < REMINDER_FREQUENCIES.length) {
            selectReminder(REMINDER_FREQUENCIES[idx].hours);
          }
        },
      );
      return;
    }
    Alert.alert("Reminders", undefined, [
      ...REMINDER_FREQUENCIES.map((f) => ({
        text: f.label,
        onPress: () => selectReminder(f.hours),
      })),
      { text: "Cancel", style: "cancel" },
    ]);
  };

  // Save
  const handleSave = async () => {
    const trimmed = name.trim();
    if (!trimmed) {
      toast.error("Please enter a task name.");
      return;
    }
    setSaving(true);
    try {
      const profileOk = await ensureProfileExists(userId);
      if (!profileOk) {
        throw new Error(
          "Your account profile is not set up yet. Sign out and sign in again, then try once more.",
        );
      }

      let reminderEnabled = reminderHours > 0;
      let reminderBlocked = false;
      if (reminderEnabled) {
        const granted = await ensureNotificationPermission();
        if (!granted) {
          reminderEnabled = false;
          reminderBlocked = true;
        }
      }
      const coreRow = {
        name: trimmed,
        description: description.trim() || null,
        time_of_day: toISODate(scheduledDate),
        plan_kind: isRoutine ? "routine" : "goal",
        deadline_date:
          !isRoutine && deadlineDate ? toISODate(deadlineDate) : null,
      };
      const styledRow = {
        ...coreRow,
        icon: taskIcon,
        color: tagColor,
      };
      const reminderRow = {
        reminder_hour: hour,
        reminder_minute: minute,
        reminder_enabled: reminderEnabled,
        reminder_weekdays: reminderEnabled ? [reminderHours] : null,
      };
      const savePayloads = [
        { ...styledRow, ...reminderRow },
        { ...styledRow },
        { ...coreRow },
      ];

      let routine: Routine;
      if (isEdit && editRoutine) {
        routine = await writeRoutineRecord(
          "update",
          userId,
          editRoutine.id,
          savePayloads,
        );
        await supabase
          .from("routine_steps")
          .delete()
          .eq("routine_id", editRoutine.id);
      } else {
        routine = await writeRoutineRecord(
          "insert",
          userId,
          undefined,
          savePayloads,
        );
      }
      const validSteps = steps.filter((s) => s.title.trim());
      if (validSteps.length > 0) {
        const stepRows = validSteps.map((s, i) => {
          const title = s.title.trim();
          return {
            routine_id: routine.id,
            user_id: userId,
            title,
            instruction: title,
            emoji: s.emoji.trim() || null,
            duration_minutes: stepMinutesFromTime(s.step_hour, s.step_minute),
            position: i,
            step_number: i,
            is_done: false,
          };
        });
        const { error: se } = await supabase
          .from("routine_steps")
          .insert(stepRows);
        if (se) throw se;
      }
      if (reminderEnabled) {
        try {
          const nid = await scheduleRoutineReminder({
            routineId: routine.id,
            title: trimmed,
            body: description.trim() || trimmed,
            hour,
            minute,
          });
          const { error: nidErr } = await supabase
            .from("routines")
            .update({ reminder_notification_id: nid })
            .eq("id", routine.id);
          if (nidErr && !isMissingColumnError(nidErr)) {
            console.warn("[MyPlan] reminder_notification_id:", nidErr.message);
          }
        } catch {
          /* non-fatal */
        }
      } else if (isEdit && editRoutine?.reminder_enabled) {
        try {
          await cancelRoutineReminder(routine.id);
        } catch {
          /* non-fatal */
        }
      }
      if (!skipAnim)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      let nextRemDesc: string | undefined;
      if (reminderEnabled) {
        const scheduled = await getScheduledRoutineReminderLabel(routine.id);
        nextRemDesc = scheduled ?? formatNextReminderLabel(hour, minute);
      }
      toast.success(isEdit ? "Task updated." : "Task added to your plan.", {
        description: nextRemDesc,
      });
      if (reminderBlocked) {
        toast.error(
          "Reminders need notifications. Enable them in Settings to get alerts.",
        );
      }
      onSaved();
      onClose();
    } catch (err) {
      if (!skipAnim)
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const description = formatSaveError(err);
      console.warn("[MyPlan] save failed:", description, err);
      toast.error("Could not save task", { description });
    } finally {
      setSaving(false);
    }
  };

  const selTag =
    TAG_COLORS.find((t) => t.hex === tagColor) ?? TASK_TAG_COLORS[1];
  const selFreq =
    REMINDER_FREQUENCIES.find((f) => f.hours === reminderHours) ??
    REMINDER_FREQUENCIES[0];

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      animationType="none"
      presentationStyle="fullScreen"
      statusBarTranslucent
      onRequestClose={onClose}
    >
      <View style={[sh.fullScreen, { backgroundColor: colors.background }]}>
        <View
          style={[
            sh.header,
            {
              borderBottomColor: colors.separator,
              paddingTop: Math.max(insets.top, 8),
            },
          ]}
        >
          <View style={sh.headerSide} />
          <Text
            style={[sh.title, { color: colors.text }]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            {isEdit ? "Edit Task" : isRoutine ? "New Routine" : "New Goal"}
          </Text>
          <TouchableOpacity
            onPress={() => {
              if (!saving) onClose();
            }}
            style={sh.closeBtn}
            hitSlop={10}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Ionicons
              name="close"
              size={22}
              color={colors.textSecondary}
              importantForAccessibility="no"
            />
          </TouchableOpacity>
        </View>

        <KeyboardAvoidingView
          style={sh.body}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
          keyboardVerticalOffset={Platform.OS === "ios" ? insets.top : 0}
        >
          <ScrollView
            style={sh.formScroll}
            contentContainerStyle={[sh.scroll, { paddingBottom: Spacing.xl }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator
            nestedScrollEnabled
          >
            <PlanFormSection title="Task details" colors={colors}>
              <View style={sh.nameRow}>
                <TouchableOpacity
                  style={[
                    sh.imageBtn,
                    {
                      backgroundColor: colors.surfaceSecondary,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={showAttachOptions}
                  accessibilityRole="button"
                  accessibilityLabel="Attach image from library, camera, or AAC symbol"
                >
                  {imageUri ? (
                    <Image
                      source={{ uri: imageUri }}
                      style={sh.imageThumb}
                      accessibilityIgnoresInvertColors
                    />
                  ) : (
                    <Ionicons
                      name="image-outline"
                      size={26}
                      color={colors.textSecondary}
                      importantForAccessibility="no"
                    />
                  )}
                </TouchableOpacity>
                <TextInput
                  style={[sh.nameInput, { color: colors.text }]}
                  value={name}
                  onChangeText={setName}
                  placeholder="Task name"
                  placeholderTextColor={colors.textTertiary}
                  maxLength={80}
                  returnKeyType="next"
                  maxFontSizeMultiplier={MaxFontScale.body}
                  accessibilityLabel="Task name"
                />
              </View>
              <View
                style={[sh.divider, { backgroundColor: colors.separator }]}
              />
              <TextInput
                style={[sh.descInput, { color: colors.text }]}
                value={description}
                onChangeText={setDescription}
                placeholder="Short description"
                placeholderTextColor={colors.textTertiary}
                multiline
                maxLength={200}
                maxFontSizeMultiplier={MaxFontScale.body}
                accessibilityLabel="Short description"
              />
            </PlanFormSection>

            <PlanFormSection title="Tag colour" colors={colors}>
              <DropdownRow
                label="Tag colour"
                icon="pricetag"
                iconColor={selTag.hex}
                value={
                  <View style={sh.tagValueRow}>
                    <View
                      style={[sh.tagSwatch, { backgroundColor: selTag.hex }]}
                    />
                    <Text
                      style={[sh.dropValue, { color: colors.textSecondary }]}
                      maxFontSizeMultiplier={MaxFontScale.compact}
                    >
                      {selTag.label}
                    </Text>
                  </View>
                }
                open={openSection === "tag"}
                onToggle={() => toggle("tag")}
                colors={colors}
                showBorder={false}
              >
                <View style={sh.tagOptions}>
                  {TASK_TAG_COLORS.map((t) => {
                    const active = t.hex === tagColor;
                    return (
                      <TouchableOpacity
                        key={t.id}
                        style={sh.tagOption}
                        onPress={() => {
                          if (!skipAnim) Haptics.selectionAsync();
                          setTagColor(t.hex);
                          setOpenSection(null);
                        }}
                        accessibilityRole="radio"
                        accessibilityState={{ checked: active }}
                        accessibilityLabel={t.label}
                      >
                        <View
                          style={[
                            sh.tagCircle,
                            { backgroundColor: t.hex },
                            active && {
                              borderWidth: 3,
                              borderColor: colors.surface,
                            },
                          ]}
                        />
                        <Text
                          style={[sh.tagLabel, { color: colors.text }]}
                          maxFontSizeMultiplier={MaxFontScale.compact}
                        >
                          {t.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </DropdownRow>
            </PlanFormSection>

            <PlanFormSection title="Schedule" colors={colors}>
              <DropdownRow
                label="Time"
                icon="time"
                iconColor={colors.primary}
                value={
                  <Text
                    style={[sh.dropValue, { color: colors.textSecondary }]}
                    maxFontSizeMultiplier={MaxFontScale.compact}
                  >
                    {formatTime(hour, minute)}
                  </Text>
                }
                open={openSection === "time"}
                onToggle={() => toggle("time")}
                colors={colors}
              >
                <IOSTimePicker
                  hour={hour}
                  minute={minute}
                  onChange={(h, m) => {
                    setHour(h);
                    setMinute(m);
                  }}
                />
              </DropdownRow>

              <IOSSettingsRow
                variant="value"
                icon="calendar"
                iconColor={colors.primary}
                label="Date"
                value={scheduledDate.toLocaleDateString("en-AU", {
                  weekday: "short",
                  day: "numeric",
                  month: "short",
                })}
                onPress={() => setShowCalendar(true)}
                showBorder={isRoutine}
              />

              {!isRoutine ? (
                <IOSSettingsRow
                  variant="value"
                  icon="flag"
                  iconColor={colors.warning}
                  label="Target date"
                  value={
                    deadlineDate
                      ? deadlineDate.toLocaleDateString("en-AU", {
                          weekday: "short",
                          day: "numeric",
                          month: "short",
                        })
                      : "Optional"
                  }
                  onPress={() => setShowDeadlineCal(true)}
                  showBorder
                />
              ) : null}

              <IOSSettingsRow
                variant="value"
                icon="notifications"
                iconColor={colors.warning}
                label="Reminders"
                value={selFreq.label}
                onPress={openReminderPicker}
                showBorder={false}
              />
            </PlanFormSection>

            {isRoutine || (isEdit && (editSteps?.length ?? 0) > 0) ? (
              <TaskStepsSection
                key={isEdit ? `edit-${editRoutine?.id}` : "new-task"}
                steps={steps}
                setSteps={setSteps}
                colors={colors}
                scheduleHour={hour}
                scheduleMinute={minute}
              />
            ) : null}
          </ScrollView>

          <View
            style={[
              sh.saveBar,
              {
                backgroundColor: colors.background,
                borderTopColor: colors.separator,
                paddingBottom: Math.max(insets.bottom, 16),
              },
            ]}
          >
            <TouchableOpacity
              style={[
                sh.saveBtn,
                { backgroundColor: colors.primary },
                saving && { opacity: 0.6 },
              ]}
              onPress={handleSave}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel={isEdit ? "Save changes" : "Add task"}
            >
              {saving ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <Text
                  style={sh.saveBtnText}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {isEdit ? "Save Changes" : "Add Task"}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </KeyboardAvoidingView>
      </View>

      <IOSCalendarPicker
        visible={showCalendar}
        initialDate={scheduledDate}
        onSelect={(d) => {
          setScheduledDate(d);
          setShowCalendar(false);
        }}
        onClose={() => setShowCalendar(false)}
      />
      <IOSCalendarPicker
        visible={showDeadlineCal}
        initialDate={deadlineDate ?? scheduledDate}
        onSelect={(d) => {
          setDeadlineDate(d);
          setShowDeadlineCal(false);
        }}
        onClose={() => setShowDeadlineCal(false)}
      />
    </Modal>
  );
}

// ─── Goal progress ring ───────────────────────────────────────────────────────

function GoalProgressRing({
  progress,
  size,
  color,
  trackColor,
}: {
  progress: number;
  size: number;
  color: string;
  trackColor: string;
}) {
  const stroke = 3;
  const r = (size - stroke) / 2;
  const cx = size / 2;
  const circ = 2 * Math.PI * r;
  const filled = circ * Math.min(1, Math.max(0, progress));
  return (
    <Svg width={size} height={size}>
      <Circle
        cx={cx}
        cy={cx}
        r={r}
        stroke={trackColor}
        strokeWidth={stroke}
        fill="none"
      />
      <Circle
        cx={cx}
        cy={cx}
        r={r}
        stroke={color}
        strokeWidth={stroke}
        fill="none"
        strokeDasharray={`${filled} ${circ}`}
        strokeLinecap="round"
        rotation={-90}
        origin={`${cx}, ${cx}`}
      />
    </Svg>
  );
}

function isTaskCompletedForDay(
  steps: RoutineStepType[] | undefined,
  completedIds: Set<string>,
  taskId: string,
): boolean {
  if (steps && steps.length > 0) {
    return steps.every((s) => s.is_done);
  }
  return completedIds.has(taskId);
}

// ─── Plan task row (list + sheet) ─────────────────────────────────────────────

function PlanTaskRow({
  task,
  steps,
  colors,
  shadow,
  completed,
  scheduledReminderLabel,
  onPress,
  onLongPress,
}: {
  task: RoutinePlanFields;
  steps?: RoutineStepType[];
  colors: ReturnType<typeof useTheme>["colors"];
  shadow: ReturnType<typeof useThemedShadow>;
  completed?: boolean;
  scheduledReminderLabel?: string | null;
  onPress: () => void;
  onLongPress?: () => void;
}) {
  const tagColor = task.color ?? colors.primary;
  const timeLabel = routineTimeLabel(task) || "All day";
  const remLabel = reminderCardLabel(task, scheduledReminderLabel);
  const kind = inferPlanKind(task, steps?.length ?? 0);
  const thumb = taskThumbUri(task);
  const rowH = planRowMinHeight();
  const deadline = parseISODate(task.deadline_date ?? null);
  const dueLabel = kind === "goal" ? goalDueLabel(task.deadline_date) : "";
  const stepDone =
    steps && steps.length > 0 ? steps.filter((s) => s.is_done).length : 0;
  const ringProgress =
    kind === "goal"
      ? completed
        ? 1
        : goalDeadlineProgress(task.deadline_date)
      : progressFraction(stepDone, steps?.length ?? 0);

  return (
    <TouchableOpacity
      style={[
        sc.taskCard,
        shadow.md as object,
        {
          backgroundColor: colors.surface,
          borderColor: colors.separator,
          minHeight: rowH,
          opacity: completed ? 0.72 : 1,
        },
      ]}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={500}
      activeOpacity={0.75}
      accessibilityRole="button"
      accessibilityLabel={`${task.name}, ${timeLabel}${completed ? ", completed" : ""}${remLabel ? `, ${remLabel}` : ""}`}
    >
      <View style={[sc.taskStrip, { backgroundColor: tagColor }]} />
      {kind === "goal" ? (
        <View style={sc.taskThumbRing}>
          <GoalProgressRing
            progress={ringProgress}
            size={48}
            color={completed ? colors.accent : tagColor}
            trackColor={colors.surfaceSecondary}
          />
          {completed ? (
            <View style={sc.ringCheck}>
              <Ionicons name="checkmark" size={18} color={colors.accent} />
            </View>
          ) : null}
        </View>
      ) : thumb ? (
        <Image
          source={{ uri: thumb }}
          style={sc.taskThumb}
          accessibilityIgnoresInvertColors
        />
      ) : (
        <View
          style={[sc.taskThumb, { backgroundColor: colors.surfaceSecondary }]}
        >
          <SymbolImage
            word={task.name ?? "task"}
            size={40}
            fallbackColor={tagColor}
          />
        </View>
      )}
      <View style={sc.taskContent}>
        <View style={sc.taskMetaRow}>
          <Text
            style={[sc.taskTime, { color: colors.textTertiary }]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            {timeLabel}
          </Text>
          <View
            style={[
              sc.kindPill,
              {
                backgroundColor:
                  kind === "routine"
                    ? colors.primaryLight
                    : colors.surfaceSecondary,
              },
            ]}
          >
            <Text
              style={[
                sc.kindPillText,
                {
                  color:
                    kind === "routine" ? colors.primary : colors.textSecondary,
                },
              ]}
              maxFontSizeMultiplier={1}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
            >
              {kind === "routine" ? "Routine" : "Goal"}
            </Text>
          </View>
        </View>
        <Text
          style={[
            sc.taskTitle,
            {
              color: colors.text,
              textDecorationLine: completed ? "line-through" : "none",
            },
          ]}
          numberOfLines={2}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          {task.name}
        </Text>
        {kind === "goal" && dueLabel ? (
          <Text
            style={[
              sc.taskDesc,
              {
                color:
                  dueLabel === "Overdue" ? colors.danger : colors.textSecondary,
              },
            ]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {dueLabel}
          </Text>
        ) : null}
        {kind === "goal" && deadline && !dueLabel ? (
          <Text
            style={[sc.taskDesc, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Target by{" "}
            {deadline.toLocaleDateString("en-AU", {
              day: "numeric",
              month: "short",
            })}
          </Text>
        ) : null}
        {remLabel ? (
          <Text
            style={[sc.taskReminder, { color: colors.primary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {remLabel}
          </Text>
        ) : null}
        {kind === "routine" && steps && steps.length > 0 ? (
          <View style={sc.stepPreview}>
            {steps.slice(0, 3).map((s, i) => (
              <View key={s.id ?? i} style={sc.stepPreviewRow}>
                <View
                  style={[
                    sc.stepDot,
                    {
                      borderColor: s.is_done ? colors.accent : colors.border,
                      backgroundColor: s.is_done
                        ? colors.accent
                        : "transparent",
                    },
                  ]}
                />
                <Text
                  style={[sc.stepPreviewText, { color: colors.textSecondary }]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {s.title ?? s.instruction}
                </Text>
              </View>
            ))}
            {steps.length > 3 ? (
              <Text
                style={[sc.stepMore, { color: colors.textTertiary }]}
                maxFontSizeMultiplier={1.1}
              >
                +{steps.length - 3} more
              </Text>
            ) : null}
          </View>
        ) : null}
        {task.description && kind === "goal" ? (
          <Text
            style={[sc.taskDesc, { color: colors.textSecondary }]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {task.description}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

function SwipeablePlanTaskRow({
  task,
  steps,
  colors,
  shadow,
  completed,
  scheduledReminderLabel,
  onPress,
  onComplete,
  onDelete,
}: {
  task: RoutinePlanFields;
  steps?: RoutineStepType[];
  colors: ReturnType<typeof useTheme>["colors"];
  shadow: ReturnType<typeof useThemedShadow>;
  completed: boolean;
  scheduledReminderLabel?: string | null;
  onPress: () => void;
  onComplete: () => void;
  onDelete: () => void;
}) {
  const swipeRef = useRef<Swipeable>(null);

  const renderRightActions = (
    _prog: Animated.AnimatedInterpolation<number>,
    drag: Animated.AnimatedInterpolation<number>,
  ) => {
    const translateX = drag.interpolate({
      inputRange: [-168, 0],
      outputRange: [0, 168],
      extrapolate: "clamp",
    });
    return (
      <Animated.View style={[sc.swipeActions, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={[sc.swipeBtn, { backgroundColor: colors.danger }]}
          onPress={() => {
            swipeRef.current?.close();
            onDelete();
          }}
          accessibilityRole="button"
          accessibilityLabel="Delete task"
        >
          <Ionicons name="trash" size={22} color="#fff" />
          <Text style={sc.swipeBtnText} maxFontSizeMultiplier={1.1}>
            Delete
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  const renderLeftActions = (
    _prog: Animated.AnimatedInterpolation<number>,
    drag: Animated.AnimatedInterpolation<number>,
  ) => {
    const translateX = drag.interpolate({
      inputRange: [0, 168],
      outputRange: [-168, 0],
      extrapolate: "clamp",
    });
    return (
      <Animated.View style={[sc.swipeActions, { transform: [{ translateX }] }]}>
        <TouchableOpacity
          style={[sc.swipeBtn, { backgroundColor: colors.accent }]}
          onPress={() => {
            swipeRef.current?.close();
            onComplete();
          }}
          accessibilityRole="button"
          accessibilityLabel={completed ? "Mark not done" : "Mark done"}
        >
          <Ionicons
            name={completed ? "arrow-undo" : "checkmark"}
            size={22}
            color="#fff"
          />
          <Text style={sc.swipeBtnText} maxFontSizeMultiplier={1.1}>
            {completed ? "Undo" : "Done"}
          </Text>
        </TouchableOpacity>
      </Animated.View>
    );
  };

  return (
    <Swipeable
      ref={swipeRef}
      renderRightActions={renderRightActions}
      renderLeftActions={renderLeftActions}
      overshootRight={false}
      overshootLeft={false}
      friction={2}
    >
      <PlanTaskRow
        task={task}
        steps={steps}
        colors={colors}
        shadow={shadow}
        completed={completed}
        scheduledReminderLabel={scheduledReminderLabel}
        onPress={onPress}
      />
    </Swipeable>
  );
}

// ─── DayDetailSheet — bottom-to-mid pop-up for a day's tasks ─────────────────

const DAY_SHEET_REST_OFFSET = SCREEN_H * 0.22;

function DayDetailSheet({
  visible,
  date,
  tasks,
  stepsByRoutine,
  completedIds,
  reminderLabels,
  onClose,
  onSelectTask,
  onChangeDay,
  onAddOnDay,
  onCompleteTask,
  onDeleteTask,
}: {
  visible: boolean;
  date: Date | null;
  tasks: Routine[];
  stepsByRoutine: Map<string, RoutineStepType[]>;
  completedIds: Set<string>;
  reminderLabels: Map<string, string>;
  onClose: () => void;
  onSelectTask: (r: Routine) => void;
  onChangeDay: (d: Date) => void;
  onAddOnDay: (d: Date) => void;
  onCompleteTask: (r: Routine) => void;
  onDeleteTask: (r: Routine) => void;
}) {
  const { colors } = useTheme();
  const shadow = useThemedShadow();
  const skipAnim = useReduceMotion();
  const translateY = useRef(new Animated.Value(SCREEN_H)).current;
  const backdropOpacity = useRef(new Animated.Value(0)).current;
  const dragY = useRef(0);
  const isOpen = visible && date != null;

  const snapOpen = useCallback(() => {
    if (skipAnim) {
      translateY.setValue(0);
      backdropOpacity.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        ...Spring.smooth,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 1,
        duration: Duration.base,
        useNativeDriver: true,
      }),
    ]).start();
  }, [skipAnim, translateY, backdropOpacity]);

  const snapClosed = useCallback(() => {
    if (skipAnim) {
      translateY.setValue(SCREEN_H);
      backdropOpacity.setValue(0);
      onClose();
      return;
    }
    Animated.parallel([
      Animated.spring(translateY, {
        toValue: SCREEN_H,
        useNativeDriver: true,
        ...Spring.smooth,
      }),
      Animated.timing(backdropOpacity, {
        toValue: 0,
        duration: Duration.fast,
        useNativeDriver: true,
      }),
    ]).start(() => onClose());
  }, [skipAnim, translateY, backdropOpacity, onClose]);

  const daySwipe = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 14 && Math.abs(g.dy) < 24,
      onPanResponderRelease: (_, g) => {
        if (!date) return;
        if (g.dx < -48) {
          if (!skipAnim) Haptics.selectionAsync();
          onChangeDay(addDays(date, 1));
        } else if (g.dx > 48) {
          if (!skipAnim) Haptics.selectionAsync();
          onChangeDay(addDays(date, -1));
        }
      },
    }),
  ).current;

  const dismissPan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => g.dy > 10 && Math.abs(g.dx) < 24,
      onPanResponderMove: (_, g) => {
        if (g.dy > 0) {
          dragY.current = g.dy;
          translateY.setValue(g.dy);
        }
      },
      onPanResponderRelease: (_, g) => {
        if (g.dy > 90 || g.vy > 0.75) {
          snapClosed();
        } else {
          dragY.current = 0;
          snapOpen();
        }
      },
    }),
  ).current;

  useEffect(() => {
    if (!isOpen) {
      translateY.setValue(SCREEN_H);
      backdropOpacity.setValue(0);
      return;
    }
    snapOpen();
  }, [isOpen, snapOpen, translateY, backdropOpacity]);

  if (!isOpen || !date) return null;

  const sorted = [...tasks].sort((a, b) => {
    const at = (a.reminder_hour ?? 24) * 60 + (a.reminder_minute ?? 0);
    const bt = (b.reminder_hour ?? 24) * 60 + (b.reminder_minute ?? 0);
    return at - bt;
  });

  return (
    <Modal
      visible={isOpen}
      transparent
      animationType="none"
      onRequestClose={onClose}
    >
      <View style={dd.backdrop}>
        <Animated.View
          style={[
            StyleSheet.absoluteFill,
            dd.backdropDim,
            { opacity: backdropOpacity },
          ]}
          pointerEvents="none"
        />
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={snapClosed}
          accessibilityLabel="Dismiss day details"
        />
        <Animated.View
          style={[
            dd.sheet,
            {
              backgroundColor: colors.surface,
              transform: [{ translateY }],
              marginBottom: DAY_SHEET_REST_OFFSET,
            },
          ]}
        >
          <View style={dd.handleWrap} {...dismissPan.panHandlers}>
            <View
              style={[dd.handle, { backgroundColor: colors.textTertiary }]}
              accessibilityLabel="Drag down to close"
            />
          </View>
          <View style={[dd.header, { borderBottomColor: colors.separator }]}>
            <Text
              style={[dd.headerDate, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {formatLongDate(date)}
            </Text>
            <Text
              style={[dd.headerCount, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {sorted.length} {sorted.length === 1 ? "task" : "tasks"}
            </Text>
          </View>
          <View {...daySwipe.panHandlers}>
            <ScrollView
              contentContainerStyle={{ paddingBottom: 16, paddingTop: 8 }}
              showsVerticalScrollIndicator={false}
            >
              {sorted.length === 0 ? (
                <Text
                  style={[dd.emptyDay, { color: colors.textSecondary }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Nothing planned for this day yet.
                </Text>
              ) : (
                <View style={{ gap: 10, paddingHorizontal: Spacing.md }}>
                  {sorted.map((t) => {
                    const steps = stepsByRoutine.get(t.id);
                    const done = isTaskCompletedForDay(
                      steps,
                      completedIds,
                      t.id,
                    );
                    return (
                      <SwipeablePlanTaskRow
                        key={t.id}
                        task={t as RoutinePlanFields}
                        steps={steps}
                        colors={colors}
                        shadow={shadow}
                        completed={done}
                        scheduledReminderLabel={reminderLabels.get(t.id)}
                        onPress={() => onSelectTask(t)}
                        onComplete={() => onCompleteTask(t)}
                        onDelete={() => onDeleteTask(t)}
                      />
                    );
                  })}
                </View>
              )}
            </ScrollView>
          </View>
          <View style={[dd.footer, { borderTopColor: colors.separator }]}>
            <TouchableOpacity
              style={[dd.addBtn, { backgroundColor: colors.primary }]}
              onPress={() => {
                if (!skipAnim) Haptics.selectionAsync();
                if (date) onAddOnDay(date);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add task on this day"
            >
              <Ionicons name="add" size={22} color="#fff" />
              <Text
                style={dd.addBtnText}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Add on this day
              </Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </View>
    </Modal>
  );
}

// ─── CalendarView — full iOS-style monthly grid ───────────────────────────────

function CalendarView({
  tasks,
  focusDate,
  onFocusDateChange,
  onSelectDay,
  skipAnim,
}: {
  tasks: Routine[];
  focusDate: Date;
  onFocusDateChange: (d: Date) => void;
  onSelectDay: (d: Date, dayTasks: Routine[]) => void;
  skipAnim: boolean;
}) {
  const { colors } = useTheme();
  const shadow = useThemedShadow();
  const today = new Date();
  const [vy, setVy] = useState(focusDate.getFullYear());
  const [vm, setVm] = useState(focusDate.getMonth());
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const monthSwipeRef = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: () => false,
      onPanResponderRelease: () => {},
    }),
  );

  const tasksByDay = useMemo(() => {
    const map = new Map<string, Routine[]>();
    for (const t of tasks) {
      const iso = routineDateKey(t.time_of_day);
      if (!iso) continue;
      const arr = map.get(iso) ?? [];
      arr.push(t);
      map.set(iso, arr);
    }
    return map;
  }, [tasks]);

  const cells = useMemo(() => buildMonthGrid(vy, vm), [vy, vm]);

  const animateChange = (fn: () => void) => {
    if (skipAnim) {
      fn();
      return;
    }
    Animated.timing(fadeAnim, {
      toValue: 0,
      duration: 120,
      useNativeDriver: true,
    }).start(() => {
      fn();
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
    });
  };

  useEffect(() => {
    if (focusDate.getFullYear() !== vy || focusDate.getMonth() !== vm) {
      setVy(focusDate.getFullYear());
      setVm(focusDate.getMonth());
    }
  }, [focusDate, vy, vm]);

  const shiftFocusDay = (delta: number) => {
    const d = addDays(focusDate, delta);
    if (d.getFullYear() !== vy || d.getMonth() !== vm) {
      animateChange(() => {
        setVy(d.getFullYear());
        setVm(d.getMonth());
        onFocusDateChange(d);
      });
    } else {
      if (!skipAnim) Haptics.selectionAsync();
      onFocusDateChange(d);
    }
  };

  monthSwipeRef.current = PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) =>
      Math.abs(g.dx) > 16 && Math.abs(g.dy) < 28,
    onPanResponderRelease: (_, g) => {
      if (g.dx < -50) shiftFocusDay(1);
      else if (g.dx > 50) shiftFocusDay(-1);
    },
  });

  const selectCalendarDay = (d: Date) => {
    const iso = toISODate(d);
    const dayTasks = tasksByDay.get(iso) ?? [];
    if (d.getFullYear() !== vy || d.getMonth() !== vm) {
      setVy(d.getFullYear());
      setVm(d.getMonth());
    }
    onFocusDateChange(d);
    if (!skipAnim) Haptics.selectionAsync();
    onSelectDay(d, dayTasks);
  };

  return (
    <View style={{ width: "100%", marginBottom: Spacing.lg }}>
      {/* Month header: Year + Month name left, Today + ‹ › right */}
      <View
        style={{
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          marginBottom: Spacing.md,
          paddingHorizontal: Spacing.xs,
        }}
      >
        <View>
          <Text
            style={[cv.yearText, { color: colors.textTertiary }]}
            maxFontSizeMultiplier={1}
          >
            {vy}
          </Text>
          <Text
            style={[cv.monthText, { color: colors.text }]}
            maxFontSizeMultiplier={MaxFontScale.body}
            accessibilityRole="header"
          >
            {MONTH_NAMES[vm]}
          </Text>
        </View>
        <View style={cv.controls}>
          <TouchableOpacity
            style={[cv.todayBtn, { backgroundColor: colors.primaryLight }]}
            onPress={() => {
              if (!skipAnim) Haptics.selectionAsync();
              const t = new Date();
              animateChange(() => {
                setVy(t.getFullYear());
                setVm(t.getMonth());
              });
              onFocusDateChange(t);
            }}
            accessibilityLabel="Go to today"
          >
            <Text style={[cv.todayText, { color: colors.primary }]}>Today</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={cv.navBtn}
            onPress={() => {
              if (!skipAnim) Haptics.selectionAsync();
              animateChange(() => {
                if (vm === 0) { setVm(11); setVy((y) => y - 1); }
                else setVm((m) => m - 1);
              });
            }}
            hitSlop={8}
            accessibilityLabel="Previous month"
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            style={cv.navBtn}
            onPress={() => {
              if (!skipAnim) Haptics.selectionAsync();
              animateChange(() => {
                if (vm === 11) { setVm(0); setVy((y) => y + 1); }
                else setVm((m) => m + 1);
              });
            }}
            hitSlop={8}
            accessibilityLabel="Next month"
          >
            <Ionicons name="chevron-forward" size={22} color={colors.primary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Weekday labels */}
      <View style={[cv.weekdays, { borderBottomColor: colors.separator }]}>
        {WEEKDAY_LABELS.map((d, i) => (
          <View key={i} style={cv.weekCell}>
            <Text
              style={[
                cv.weekLabel,
                {
                  color: i === 0 ? colors.danger : colors.textSecondary,
                },
              ]}
              maxFontSizeMultiplier={1}
            >
              {d}
            </Text>
          </View>
        ))}
      </View>

      {/* Day grid — swipe left/right to change day */}
      <View style={cv.gridWrap} {...monthSwipeRef.current.panHandlers}>
        <Animated.View
          style={[cv.grid, { opacity: fadeAnim, height: CAL_GRID_H }]}
        >
          {cells.map((cell, i) => {
            const d = cell.date;
            const iso = toISODate(d);
            const dayTasks = tasksByDay.get(iso) ?? [];
            const isToday = sameDay(d, today);
            const muted = !cell.inMonth;
            const hasTasks = dayTasks.length > 0;
            const isSelected = sameDay(d, focusDate);
            const dotColors = dayTasks
              .slice(0, 4)
              .map((t) => t.color ?? colors.primary);

            return (
              <Pressable
                key={iso}
                style={({ pressed }) => [
                  cv.cell,
                  hasTasks && pressed && { opacity: 0.65 },
                  isSelected && { backgroundColor: colors.primaryLight },
                ]}
                onPress={() => selectCalendarDay(d)}
                accessibilityRole="button"
                accessibilityLabel={`${d.getDate()} ${MONTH_NAMES[d.getMonth()]}${hasTasks ? `, ${dayTasks.length} tasks` : ", no tasks"}`}
              >
                <View
                  style={[
                    cv.dayCircle,
                    isSelected && { backgroundColor: colors.primary },
                    isToday &&
                      !isSelected && {
                        borderWidth: 2,
                        borderColor: colors.primary,
                      },
                  ]}
                >
                  <Text
                    style={[
                      cv.dayNum,
                      {
                        color:
                          isToday || isSelected
                            ? "#fff"
                            : muted
                              ? colors.textTertiary
                              : colors.text,
                      },
                      (isToday || isSelected) && { fontFamily: Fonts.bold },
                      muted && !isToday && !isSelected && { opacity: 0.55 },
                    ]}
                    maxFontSizeMultiplier={1}
                  >
                    {d.getDate()}
                  </Text>
                </View>
                <View style={cv.dotsRow}>
                  {dotColors.map((c, di) => (
                    <View
                      key={`${iso}-${di}`}
                      style={[cv.dot, { backgroundColor: c }]}
                    />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </Animated.View>
      </View>
    </View>
  );
}

// ─── Day stepper (calendar + list) ───────────────────────────────────────────

function DayNavigatorBar({
  focusDate,
  onFocusDateChange,
  colors,
  skipAnim,
}: {
  focusDate: Date;
  onFocusDateChange: (d: Date) => void;
  colors: ReturnType<typeof useTheme>["colors"];
  skipAnim: boolean;
}) {
  const today = new Date();
  const onToday = sameDay(focusDate, today);

  const shiftDay = (delta: number) => {
    if (!skipAnim) Haptics.selectionAsync();
    onFocusDateChange(addDays(focusDate, delta));
  };

  const goToday = () => {
    if (!skipAnim) Haptics.selectionAsync();
    onFocusDateChange(today);
  };

  return (
    <View style={sc.dayNavRow}>
      <TouchableOpacity
        onPress={() => shiftDay(-1)}
        style={sc.dayNavBtn}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Previous day"
      >
        <Ionicons name="chevron-back" size={22} color={colors.primary} />
      </TouchableOpacity>
      <Text
        style={[sc.dayNavLabel, { color: colors.text }]}
        maxFontSizeMultiplier={MaxFontScale.body}
        accessibilityRole="header"
      >
        {focusDate.toLocaleDateString("en-AU", {
          weekday: "short",
          day: "numeric",
          month: "short",
        })}
      </Text>
      <TouchableOpacity
        onPress={() => shiftDay(1)}
        style={sc.dayNavBtn}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel="Next day"
      >
        <Ionicons name="chevron-forward" size={22} color={colors.primary} />
      </TouchableOpacity>
      <TouchableOpacity
        onPress={goToday}
        style={[
          sc.todayCheck,
          {
            backgroundColor: onToday
              ? colors.primaryLight
              : colors.surfaceSecondary,
            borderColor: colors.separator,
          },
        ]}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: onToday }}
        accessibilityLabel={onToday ? "Today, selected" : "Go to today"}
      >
        <Ionicons
          name={onToday ? "checkmark-circle" : "ellipse-outline"}
          size={20}
          color={onToday ? colors.primary : colors.textSecondary}
        />
        <Text
          style={[
            sc.todayCheckText,
            { color: onToday ? colors.primary : colors.textSecondary },
          ]}
          maxFontSizeMultiplier={1.1}
          numberOfLines={1}
        >
          Today
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Week date strip (HIG checklist / calendar context) ─────────────────────

function WeekDateStrip({
  focusDate,
  routines,
  onSelectDay,
  colors,
  skipAnim,
}: {
  focusDate: Date;
  routines: Routine[];
  onSelectDay: (d: Date) => void;
  colors: ReturnType<typeof useTheme>["colors"];
  skipAnim: boolean;
}) {
  const today = new Date();
  const days = useMemo(() => weekRange(focusDate), [focusDate]);

  return (
    <View style={sc.weekStripWrap}>
      <View style={sc.weekDaysRow}>
        {days.map((d) => {
          const selected = sameDay(d, focusDate);
          const isToday = sameDay(d, today);
          const hasTasks = routinesOnDate(routines, d).length > 0;
          const dots = routinesOnDate(routines, d)
            .slice(0, 3)
            .map((t) => t.color ?? colors.primary);
          return (
            <TouchableOpacity
              key={toISODate(d)}
              style={sc.weekDayCell}
              onPress={() => {
                if (!skipAnim) Haptics.selectionAsync();
                onSelectDay(d);
              }}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              accessibilityLabel={`${d.toLocaleDateString("en-AU", { weekday: "long", day: "numeric", month: "long" })}${hasTasks ? ", has tasks" : ""}`}
            >
              <Text
                style={[sc.weekDayLabel, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={1}
              >
                {d.toLocaleDateString("en-AU", { weekday: "narrow" })}
              </Text>
              <View
                style={[
                  sc.weekDayCircle,
                  selected && { backgroundColor: colors.primary },
                  !selected &&
                    isToday && { borderWidth: 2, borderColor: colors.primary },
                ]}
              >
                <Text
                  style={[
                    sc.weekDayNum,
                    {
                      color: selected
                        ? "#fff"
                        : isToday
                          ? colors.primary
                          : colors.text,
                    },
                  ]}
                  maxFontSizeMultiplier={1}
                >
                  {d.getDate()}
                </Text>
              </View>
              <View style={sc.weekDotsRow}>
                {dots.map((c, i) => (
                  <View key={i} style={[sc.weekDot, { backgroundColor: c }]} />
                ))}
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

// ─── Plan chrome (CALENDAR-05: no top bar; controls live in content / FAB) ───

const TAB_BAR_INNER_H = 62;

function PlanScreenHeader({
  showCalendar,
  showToggle,
  onBack,
  onSelectList,
  onSelectCalendar,
  colors,
  skipAnim,
}: {
  showCalendar: boolean;
  showToggle: boolean;
  onBack: () => void;
  onSelectList: () => void;
  onSelectCalendar: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  skipAnim: boolean;
}) {
  return (
    <View style={sc.planHeader}>
      <View style={sc.planNavRow}>
        {showCalendar ? (
          <TouchableOpacity
            onPress={() => {
              if (!skipAnim) Haptics.selectionAsync();
              onBack();
            }}
            style={sc.planBackBtn}
            accessibilityRole="button"
            accessibilityLabel="Back to My Plan list"
          >
            <Ionicons name="chevron-back" size={22} color={colors.primary} />
            <Text
              style={[sc.planBackText, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              My Plan
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={sc.planNavSide} />
        )}
        <Text
          style={[sc.planNavTitle, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.display}
          accessibilityRole="header"
        >
          My Plan
        </Text>
        <View style={sc.planNavSide} />
      </View>
      {showToggle ? (
        <PlanViewToggle
          showCalendar={showCalendar}
          onSelectList={onSelectList}
          onSelectCalendar={onSelectCalendar}
          colors={colors}
          skipAnim={skipAnim}
        />
      ) : null}
    </View>
  );
}

type ScheduleSection = ReturnType<typeof groupRoutinesByScheduleTime>[number];

function FocusDayAgenda({
  focusDate,
  sections,
  stepsByRoutine,
  completedIds,
  reminderLabels,
  colors,
  shadow,
  onEditTask,
  onAddForDay,
  onCompleteTask,
  onDeleteTask,
}: {
  focusDate: Date;
  sections: ScheduleSection[];
  stepsByRoutine: Map<string, RoutineStepType[]>;
  completedIds: Set<string>;
  reminderLabels: Map<string, string>;
  colors: ReturnType<typeof useTheme>["colors"];
  shadow: ReturnType<typeof useThemedShadow>;
  onEditTask: (task: Routine) => void;
  onAddForDay: () => void;
  onCompleteTask: (task: Routine) => void;
  onDeleteTask: (task: Routine) => void;
}) {
  const taskCount = sections.reduce((n, s) => n + s.data.length, 0);

  return (
    <View style={sc.agendaBlock}>
      <View style={sc.agendaHeaderRow}>
        <Text
          style={[
            sc.dateHeader,
            { color: colors.textSecondary, marginBottom: 0 },
          ]}
          maxFontSizeMultiplier={1.1}
        >
          {focusDate
            .toLocaleDateString("en-AU", {
              weekday: "long",
              day: "numeric",
              month: "long",
            })
            .toUpperCase()}
        </Text>
        <Text
          style={[sc.agendaCount, { color: colors.textTertiary }]}
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          {taskCount} {taskCount === 1 ? "item" : "items"}
        </Text>
      </View>
      {taskCount === 0 ? (
        <View
          style={[
            sc.agendaEmptyCard,
            {
              backgroundColor: colors.surface,
              borderColor: colors.separator,
            },
            shadow.sm as object,
          ]}
        >
          <Text
            style={[
              sc.dayEmpty,
              { color: colors.textSecondary, paddingVertical: 0 },
            ]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Nothing scheduled for this day yet.
          </Text>
          <TouchableOpacity
            style={[sc.agendaAddLink, { borderColor: colors.primary }]}
            onPress={onAddForDay}
            accessibilityRole="button"
            accessibilityLabel="Add a task for this day"
          >
            <Ionicons name="add" size={18} color={colors.primary} />
            <Text
              style={[sc.agendaAddLinkText, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Add for this day
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        sections.map((section) => (
          <View key={section.key} style={sc.sectionBlock}>
            <Text
              style={[sc.sectionHeader, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
              accessibilityRole="header"
            >
              {section.title.toUpperCase()}
            </Text>
            {section.data.map((task) => {
              const steps = stepsByRoutine.get(task.id);
              const done = isTaskCompletedForDay(steps, completedIds, task.id);
              return (
                <SwipeablePlanTaskRow
                  key={task.id}
                  task={task as RoutinePlanFields}
                  steps={steps}
                  colors={colors}
                  shadow={shadow}
                  completed={done}
                  scheduledReminderLabel={reminderLabels.get(task.id)}
                  onPress={() => onEditTask(task)}
                  onComplete={() => onCompleteTask(task)}
                  onDelete={() => onDeleteTask(task)}
                />
              );
            })}
          </View>
        ))
      )}
    </View>
  );
}

function PlanViewToggle({
  showCalendar,
  onSelectList,
  onSelectCalendar,
  colors,
  skipAnim,
}: {
  showCalendar: boolean;
  onSelectList: () => void;
  onSelectCalendar: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  skipAnim: boolean;
}) {
  return (
    <View
      style={[sc.viewToggle, { backgroundColor: colors.surfaceSecondary, borderColor: colors.separator }]}
      accessibilityRole="tablist"
    >
      <TouchableOpacity
        style={[
          sc.viewToggleSegment,
          !showCalendar && { backgroundColor: colors.surface, ...Shadow.sm },
        ]}
        onPress={() => {
          if (!skipAnim) Haptics.selectionAsync();
          onSelectList();
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: !showCalendar }}
      >
        <Ionicons
          name="list-outline"
          size={16}
          color={!showCalendar ? colors.primary : colors.textSecondary}
        />
        <Text
          style={[
            sc.viewToggleText,
            {
              color: !showCalendar ? colors.primary : colors.textSecondary,
              fontFamily: !showCalendar ? Fonts.semibold : Fonts.regular,
            },
          ]}
          maxFontSizeMultiplier={1}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          My Plan
        </Text>
      </TouchableOpacity>
      <TouchableOpacity
        style={[
          sc.viewToggleSegment,
          showCalendar && { backgroundColor: colors.surface, ...Shadow.sm },
        ]}
        onPress={() => {
          if (!skipAnim) Haptics.selectionAsync();
          onSelectCalendar();
        }}
        accessibilityRole="tab"
        accessibilityState={{ selected: showCalendar }}
      >
        <Ionicons
          name="calendar-outline"
          size={16}
          color={showCalendar ? colors.primary : colors.textSecondary}
        />
        <Text
          style={[
            sc.viewToggleText,
            {
              color: showCalendar ? colors.primary : colors.textSecondary,
              fontFamily: showCalendar ? Fonts.semibold : Fonts.regular,
            },
          ]}
          maxFontSizeMultiplier={1}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.85}
        >
          Calendar
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function PlanAddFab({
  onPress,
  bottom,
  colors,
  skipAnim,
}: {
  onPress: () => void;
  bottom: number;
  colors: ReturnType<typeof useTheme>["colors"];
  skipAnim: boolean;
}) {
  return (
    <TouchableOpacity
      style={[sc.fab, { bottom, backgroundColor: colors.primary }, Shadow.md]}
      onPress={() => {
        if (!skipAnim) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
        onPress();
      }}
      activeOpacity={0.88}
      accessibilityRole="button"
      accessibilityLabel="Add new task"
    >
      <Ionicons
        name="add"
        size={28}
        color="#fff"
        importantForAccessibility="no"
      />
    </TouchableOpacity>
  );
}

// ─── EmptyState — animated centred layout with pulsing plus button ────────────

function EmptyState({
  onAddGoal,
  onAddRoutine,
  onCalendar,
  onStarter,
  colors,
  skipAnim,
}: {
  onAddGoal: () => void;
  onAddRoutine: () => void;
  onCalendar: () => void;
  onStarter: (starter: (typeof PLAN_STARTERS)[number]) => void;
  colors: ReturnType<typeof useTheme>["colors"];
  skipAnim: boolean;
}) {
  const shadow = useThemedShadow();
  const pulse = useRef(new Animated.Value(1)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideIn = useRef(new Animated.Value(24)).current;
  const scale = useRef(new Animated.Value(0.88)).current;

  useEffect(() => {
    if (skipAnim) {
      pulse.setValue(1);
      fadeIn.setValue(1);
      slideIn.setValue(0);
      scale.setValue(1);
      return;
    }
    // Entrance: scale + fade + slide
    Animated.parallel([
      Animated.spring(scale, {
        toValue: 1,
        useNativeDriver: true,
        ...Spring.bouncy,
      }),
      Animated.timing(fadeIn, {
        toValue: 1,
        duration: Duration.medium,
        useNativeDriver: true,
      }),
      Animated.spring(slideIn, {
        toValue: 0,
        useNativeDriver: true,
        ...Spring.smooth,
      }),
    ]).start();
    if (skipAnim) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, {
          toValue: 1.05,
          duration: 950,
          useNativeDriver: true,
        }),
        Animated.timing(pulse, {
          toValue: 1.0,
          duration: 950,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [skipAnim]);

  return (
    <Animated.View
      style={[
        em.container,
        { opacity: fadeIn, transform: [{ scale }, { translateY: slideIn }] },
      ]}
    >
      <View
        style={[
          em.heroCard,
          shadow.md as object,
          {
            backgroundColor: colors.surface,
            borderColor: colors.separator,
          },
        ]}
      >
        {/* Pulsing plus — outline on solid card (matches Goal / Calendar buttons) */}
        <Animated.View style={{ transform: [{ scale: pulse }] }}>
          <TouchableOpacity
            style={[
              em.plusBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.primary,
              },
            ]}
            onPress={onAddRoutine}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add a routine with steps"
          >
            <Ionicons
              name="add"
              size={42}
              color={colors.primary}
              importantForAccessibility="no"
            />
          </TouchableOpacity>
        </Animated.View>

        <Text
          style={[em.sub, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Add a goal to work toward, or a routine with steps for your day.
        </Text>

        <View style={em.starterRow}>
          {PLAN_STARTERS.map((s) => (
            <TouchableOpacity
              key={s.id}
              style={[
                em.starterChip,
                {
                  backgroundColor: colors.surfaceSecondary,
                  borderColor: colors.separator,
                },
              ]}
              onPress={() => {
                if (!skipAnim) Haptics.selectionAsync();
                onStarter(s);
              }}
              accessibilityRole="button"
              accessibilityLabel={`Quick start: ${s.label}`}
            >
              <Text
                style={[em.starterText, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {s.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={em.btnRow}>
          <TouchableOpacity
            style={[
              em.actionBtnSecondary,
              {
                backgroundColor: colors.surface,
                borderColor: colors.separator,
              },
            ]}
            onPress={onAddGoal}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add a goal"
          >
            <Ionicons
              name="flag-outline"
              size={20}
              color={colors.primary}
              importantForAccessibility="no"
            />
            <Text
              style={[em.actionBtnText, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              New Goal
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              em.actionBtnPrimary,
              { backgroundColor: colors.primary, borderColor: colors.primary },
            ]}
            onPress={onAddRoutine}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel="Add a routine with steps"
          >
            <Ionicons
              name="list-outline"
              size={20}
              color="#fff"
              importantForAccessibility="no"
            />
            <Text
              style={[em.actionBtnText, { color: "#fff" }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              New Routine
            </Text>
          </TouchableOpacity>
        </View>
        <TouchableOpacity
          style={[
            em.actionBtnSecondary,
            em.calendarBtn,
            {
              backgroundColor: colors.surface,
              borderColor: colors.separator,
            },
          ]}
          onPress={onCalendar}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Open calendar view"
        >
          <Ionicons
            name="calendar"
            size={20}
            color={colors.primary}
            importantForAccessibility="no"
          />
          <Text
            style={[em.actionBtnText, { color: colors.primary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Calendar
          </Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

// ─── MyPlanScreen — root screen component ─────────────────────────────────────

export default function MyPlanScreen() {
  const { colors } = useTheme();
  const shadow = useThemedShadow();
  const session = useAppStore((s) => s.session);
  const insets = useSafeAreaInsets();
  const skipAnim = useReduceMotion();

  const [routines, setRoutines] = useState<Routine[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [addPlanKind, setAddPlanKind] = useState<PlanKind>("routine");
  const [addPreset, setAddPreset] = useState<{
    name: string;
    hour: number;
    minute: number;
  } | null>(null);
  const [editRoutine, setEditRoutine] = useState<Routine | null>(null);
  const [editSteps, setEditSteps] = useState<RoutineStepType[]>([]);
  const [stepsByRoutine, setStepsByRoutine] = useState<
    Map<string, RoutineStepType[]>
  >(() => new Map());
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [showDaySheet, setShowDaySheet] = useState(false);
  const [todayDate] = useState(new Date());
  const [focusDate, setFocusDate] = useState(() => new Date());
  const [completedIds, setCompletedIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [reminderLabels, setReminderLabels] = useState<Map<string, string>>(
    () => new Map(),
  );

  const focusIso = useMemo(() => toISODate(focusDate), [focusDate]);

  const setFocusDatePersisted = useCallback((d: Date) => {
    setFocusDate(d);
    void saveLastViewedDay(toISODate(d));
  }, []);

  const load = useCallback(async () => {
    if (!session?.user.id) return;
    const { data, error } = await supabase
      .from("routines")
      .select("*")
      .eq("user_id", session.user.id)
      .order("reminder_hour");
    if (!error && data) setRoutines(data as Routine[]);
    setLoading(false);
  }, [session?.user.id]);

  const loadSteps = useCallback(async () => {
    if (!session?.user.id) return;
    const { data } = await supabase
      .from("routine_steps")
      .select("*")
      .eq("user_id", session.user.id)
      .order("position");
    const map = new Map<string, RoutineStepType[]>();
    for (const s of (data ?? []) as RoutineStepType[]) {
      const list = map.get(s.routine_id) ?? [];
      list.push(s);
      map.set(s.routine_id, list);
    }
    setStepsByRoutine(map);
  }, [session?.user.id]);

  const loadDayMeta = useCallback(async () => {
    if (!session?.user.id) return;
    const ids = await loadCompletionsForDay(session.user.id, focusIso);
    setCompletedIds(ids);
    const labels = new Map<string, string>();
    await Promise.all(
      routines
        .filter((r) => r.reminder_enabled)
        .map(async (r) => {
          const scheduled = await getScheduledRoutineReminderLabel(r.id);
          if (scheduled) {
            labels.set(r.id, scheduled);
            return;
          }
          if (r.reminder_hour != null && r.reminder_minute != null) {
            labels.set(
              r.id,
              formatNextReminderLabel(r.reminder_hour, r.reminder_minute),
            );
          }
        }),
    );
    setReminderLabels(labels);
  }, [session?.user.id, focusIso, routines]);

  useEffect(() => {
    load();
    loadSteps();
  }, [load, loadSteps]);

  useEffect(() => {
    void loadLastViewedDay().then((iso) => {
      if (!iso) return;
      const d = parseISODate(iso);
      if (d) setFocusDate(d);
    });
  }, []);

  useEffect(() => {
    void loadDayMeta();
  }, [loadDayMeta]);

  const handleDayPress = (d: Date, _dayTasks?: Routine[]) => {
    void saveLastViewedDay(toISODate(d));
    setSelectedDate(d);
    setFocusDate(d);
    setShowDaySheet(true);
  };

  const completeTask = useCallback(
    async (task: Routine) => {
      if (!session?.user.id) return;
      const steps = stepsByRoutine.get(task.id) ?? [];
      const currentlyDone = isTaskCompletedForDay(steps, completedIds, task.id);
      if (!skipAnim) {
        await Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        );
      }
      if (steps.length > 0) {
        const markDone = !currentlyDone;
        const { error } = await supabase
          .from("routine_steps")
          .update({ is_done: markDone })
          .eq("routine_id", task.id);
        if (error) {
          toast.error("Could not update steps", {
            description: formatSaveError(error),
          });
          return;
        }
        await loadSteps();
      } else {
        await setPlanCompletedForDay(
          session.user.id,
          task.id,
          focusIso,
          !currentlyDone,
        );
      }
      await loadDayMeta();
    },
    [
      session?.user.id,
      stepsByRoutine,
      completedIds,
      skipAnim,
      focusIso,
      loadSteps,
      loadDayMeta,
    ],
  );

  const deleteTask = useCallback(
    (task: Routine) => {
      Alert.alert("Delete task", `Remove "${task.name}" from your plan?`, [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              await cancelRoutineReminder(task.id);
              const { error } = await supabase
                .from("routines")
                .delete()
                .eq("id", task.id);
              if (error) throw error;
              if (!skipAnim) {
                await Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
              }
              toast.success("Task removed.");
              load();
              loadSteps();
              loadDayMeta();
            } catch (err) {
              toast.error("Could not delete task", {
                description: formatSaveError(err),
              });
            }
          },
        },
      ]);
    },
    [skipAnim, load, loadSteps, loadDayMeta],
  );

  const openEdit = async (task: Routine) => {
    if (!skipAnim) Haptics.selectionAsync();
    const steps = stepsByRoutine.get(task.id) ?? [];
    const { data } = await supabase
      .from("routine_steps")
      .select("*")
      .eq("routine_id", task.id)
      .order("position");
    const loaded = (data ?? steps) as RoutineStepType[];
    setAddPlanKind(inferPlanKind(task as RoutinePlanFields, loaded.length));
    setEditRoutine(task);
    setEditSteps(loaded);
    setShowAdd(true);
  };

  const dayTasks = useMemo(() => {
    if (!selectedDate) return [];
    return routinesOnDate(routines, selectedDate);
  }, [selectedDate, routines]);

  const focusDayTasks = useMemo(() => {
    return routinesOnDate(routines, focusDate);
  }, [routines, focusDate]);

  const groupedFocusTasks = useMemo(
    () => groupRoutinesByScheduleTime(focusDayTasks),
    [focusDayTasks],
  );

  const contentTop = insets.top + Spacing.md;
  const contentBottom = insets.bottom + TAB_BAR_INNER_H + 56 + Spacing.lg;

  if (loading) {
    return (
      <SafeAreaView
        style={[sc.container, { backgroundColor: colors.background }]}
      >
        <AppBackground />
        <ActivityIndicator
          style={{ marginTop: 100 }}
          size="large"
          color={colors.primary}
        />
      </SafeAreaView>
    );
  }

  const isEmpty = routines.length === 0;

  return (
    <SafeAreaView
      style={[sc.container, { backgroundColor: colors.background }]}
      edges={["top", "bottom", "left", "right"]}
    >
      <StatusBar
        barStyle={
          colors.background === "#000000" ? "light-content" : "dark-content"
        }
        translucent
        backgroundColor="transparent"
      />
      {isEmpty ? <AppBackground /> : <AppBackground />}

      <View
        style={[
          sc.content,
          {
            backgroundColor: "transparent",
          },
        ]}
      >
        {showCalendar ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={sc.planScroll}
            contentContainerStyle={{
              paddingTop: contentTop,
              paddingBottom: insets.bottom + TAB_BAR_INNER_H + 72,
              paddingHorizontal: Spacing.md,
            }}
          >
            <PlanScreenHeader
              showCalendar
              showToggle={!isEmpty}
              onBack={() => setShowCalendar(false)}
              onSelectList={() => setShowCalendar(false)}
              onSelectCalendar={() => setShowCalendar(true)}
              colors={colors}
              skipAnim={skipAnim}
            />
            <DayNavigatorBar
              focusDate={focusDate}
              onFocusDateChange={setFocusDatePersisted}
              colors={colors}
              skipAnim={skipAnim}
            />
            <WeekDateStrip
              focusDate={focusDate}
              routines={routines}
              onSelectDay={setFocusDatePersisted}
              colors={colors}
              skipAnim={skipAnim}
            />
            <CalendarView
              tasks={routines}
              focusDate={focusDate}
              onFocusDateChange={setFocusDatePersisted}
              onSelectDay={handleDayPress}
              skipAnim={skipAnim}
            />
            {!isEmpty ? (
              <FocusDayAgenda
                focusDate={focusDate}
                sections={groupedFocusTasks}
                stepsByRoutine={stepsByRoutine}
                completedIds={completedIds}
                reminderLabels={reminderLabels}
                colors={colors}
                shadow={shadow}
                onEditTask={openEdit}
                onAddForDay={() => {
                  setSelectedDate(focusDate);
                  setAddPlanKind("routine");
                  setEditRoutine(null);
                  setEditSteps([]);
                  setShowAdd(true);
                }}
                onCompleteTask={completeTask}
                onDeleteTask={deleteTask}
              />
            ) : null}
          </ScrollView>
        ) : isEmpty ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: contentTop,
              paddingBottom: contentBottom,
              paddingHorizontal: Spacing.md,
              flexGrow: 1,
            }}
          >
            <Text
              style={[sc.screenTitle, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.display}
              accessibilityRole="header"
            >
              My Plan
            </Text>
            <View style={sc.emptyWrap}>
              <EmptyState
                onAddGoal={() => {
                  setAddPlanKind("goal");
                  setEditRoutine(null);
                  setEditSteps([]);
                  setShowAdd(true);
                }}
                onAddRoutine={() => {
                  setAddPlanKind("routine");
                  setEditRoutine(null);
                  setEditSteps([]);
                  setShowAdd(true);
                }}
                onCalendar={() => {
                  setShowAdd(false);
                  setShowCalendar(true);
                }}
                onStarter={(s) => {
                  setAddPlanKind(s.kind);
                  setAddPreset({
                    name: s.name,
                    hour: s.hour,
                    minute: s.minute,
                  });
                  setEditRoutine(null);
                  setEditSteps([]);
                  setShowAdd(true);
                }}
                colors={colors}
                skipAnim={skipAnim}
              />
            </View>
          </ScrollView>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={sc.planScroll}
            contentContainerStyle={{
              paddingTop: contentTop,
              paddingBottom: contentBottom,
              paddingHorizontal: Spacing.md,
            }}
          >
            <PlanScreenHeader
              showCalendar={false}
              showToggle
              onBack={() => setShowCalendar(false)}
              onSelectList={() => setShowCalendar(false)}
              onSelectCalendar={() => setShowCalendar(true)}
              colors={colors}
              skipAnim={skipAnim}
            />
            <DayNavigatorBar
              focusDate={focusDate}
              onFocusDateChange={setFocusDatePersisted}
              colors={colors}
              skipAnim={skipAnim}
            />
            <WeekDateStrip
              focusDate={focusDate}
              routines={routines}
              onSelectDay={setFocusDatePersisted}
              colors={colors}
              skipAnim={skipAnim}
            />
            <FocusDayAgenda
              focusDate={focusDate}
              sections={groupedFocusTasks}
              stepsByRoutine={stepsByRoutine}
              completedIds={completedIds}
              reminderLabels={reminderLabels}
              colors={colors}
              shadow={shadow}
              onEditTask={openEdit}
              onAddForDay={() => {
                setSelectedDate(focusDate);
                setAddPlanKind("routine");
                setEditRoutine(null);
                setEditSteps([]);
                setShowAdd(true);
              }}
              onCompleteTask={completeTask}
              onDeleteTask={deleteTask}
            />
          </ScrollView>
        )}
      </View>

      {!isEmpty ? (
        <PlanAddFab
          onPress={() => {
            setAddPlanKind("routine");
            setEditRoutine(null);
            setEditSteps([]);
            setShowAdd(true);
          }}
          bottom={insets.bottom + TAB_BAR_INNER_H + Spacing.md}
          colors={colors}
          skipAnim={skipAnim}
        />
      ) : null}

      {/* Add / Edit sheet */}
      <AddTaskSheet
        visible={showAdd}
        userId={session?.user.id ?? ""}
        initialDate={selectedDate ?? todayDate}
        planKind={
          editRoutine
            ? inferPlanKind(editRoutine as RoutinePlanFields, editSteps.length)
            : addPlanKind
        }
        preset={addPreset}
        editRoutine={editRoutine}
        editSteps={editSteps}
        onClose={() => {
          setShowAdd(false);
          setEditRoutine(null);
          setEditSteps([]);
          setAddPreset(null);
        }}
        onSaved={() => {
          load();
          loadSteps();
          loadDayMeta();
        }}
      />

      {/* Day detail pop-up */}
      <DayDetailSheet
        visible={showDaySheet}
        date={selectedDate}
        tasks={dayTasks}
        stepsByRoutine={stepsByRoutine}
        completedIds={completedIds}
        reminderLabels={reminderLabels}
        onClose={() => setShowDaySheet(false)}
        onChangeDay={(d) => {
          void saveLastViewedDay(toISODate(d));
          setSelectedDate(d);
          setFocusDate(d);
        }}
        onAddOnDay={(d) => {
          setShowDaySheet(false);
          void saveLastViewedDay(toISODate(d));
          setSelectedDate(d);
          setFocusDate(d);
          setAddPlanKind("routine");
          setEditRoutine(null);
          setEditSteps([]);
          setShowAdd(true);
        }}
        onSelectTask={(task) => {
          setShowDaySheet(false);
          openEdit(task);
        }}
        onCompleteTask={completeTask}
        onDeleteTask={deleteTask}
      />
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const wh = StyleSheet.create({
  col: { width: 72, height: WHEEL_H, overflow: "hidden" },
  item: {
    height: WHEEL_ITEM_H,
    alignItems: "center",
    justifyContent: "center",
  },
  text: { fontSize: 22, textAlign: "center" },
  picker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    height: WHEEL_H,
    gap: 2,
  },
  band: {
    position: "absolute",
    left: 0,
    right: 0,
    top: WHEEL_ITEM_H * 2,
    height: WHEEL_ITEM_H,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  colon: {
    fontSize: 22,
    fontFamily: Fonts.semibold,
    marginHorizontal: 2,
    lineHeight: WHEEL_H,
  },
});

const cp = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "center",
    padding: Spacing.lg,
  },
  card: {
    borderRadius: Radius.xl,
    overflow: "hidden",
    maxWidth: 360,
    alignSelf: "center",
    width: "100%",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    padding: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  monthTitle: { fontSize: FontSize.headline, fontFamily: Fonts.semibold },
  navRow: { flexDirection: "row", gap: 4 },
  navBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  dowRow: {
    flexDirection: "row",
    paddingHorizontal: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  dow: {
    flex: 1,
    textAlign: "center",
    fontSize: 12,
    fontFamily: Fonts.semibold,
  },
  grid: { flexDirection: "row", flexWrap: "wrap", padding: Spacing.sm },
  cell: {
    width: `${100 / 7}%` as any,
    aspectRatio: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNum: { fontSize: 16, fontFamily: Fonts.regular },
  footer: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  footerBtn: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 14,
    minHeight: MIN_TOUCH_TARGET,
  },
  footerCancel: { fontSize: FontSize.body, fontFamily: Fonts.regular },
  footerDone: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
});

const st = StyleSheet.create({
  listWrap: {},
  savedRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 8,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  dragHandle: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 8,
    minHeight: MIN_TOUCH_TARGET,
  },
  circle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    marginTop: 8,
  },
  savedBody: { flex: 1, gap: 2, paddingTop: 2 },
  savedTitleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  iconSlot: {
    width: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  savedTitle: { flex: 1, fontFamily: Fonts.regular },
  savedTime: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.medium,
    marginLeft: 36,
  },
  composer: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
  },
  iconPicker: { gap: 8, paddingVertical: 2 },
  iconPickBtn: {
    width: 40,
    height: 40,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  composerTitle: {
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    paddingVertical: 8,
    minHeight: MIN_TOUCH_TARGET,
  },
  stepTimeValue: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
  },
  stepTimeHint: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    marginTop: 4,
    marginBottom: 2,
  },
  tickBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  actions: { flexDirection: "column", gap: 2, paddingTop: 2 },
  arrowBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
});

const pf = StyleSheet.create({
  section: { marginBottom: 28 },
  sectionHeader: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.4,
    marginBottom: 8,
    marginLeft: Spacing.xs,
  },
  sectionCard: {
    borderRadius: Radius.lg,
    overflow: "hidden",
  },
});

const dr = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    minHeight: MIN_TOUCH_TARGET,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    flex: 1,
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
  },
  right: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    maxWidth: "46%",
  },
  body: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingBottom: Spacing.sm,
  },
});

const sh = StyleSheet.create({
  fullScreen: { flex: 1 },
  body: { flex: 1 },
  formScroll: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.lg,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerSide: { width: MIN_TOUCH_TARGET },
  title: {
    flex: 1,
    textAlign: "center",
    fontSize: FontSize.headline,
    fontFamily: Fonts.semibold,
  },
  closeBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  scroll: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
  },
  nameRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  imageBtn: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  imageThumb: { width: 64, height: 64 },
  nameInput: {
    flex: 1,
    fontSize: FontSize.headline,
    fontFamily: Fonts.semibold,
    paddingVertical: 10,
    minHeight: MIN_TOUCH_TARGET,
  },
  divider: { height: StyleSheet.hairlineWidth, marginHorizontal: Spacing.md },
  descInput: {
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.md,
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    minHeight: MIN_TOUCH_TARGET + 12,
    textAlignVertical: "top",
  },
  tagValueRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  tagSwatch: { width: 16, height: 16, borderRadius: 8 },
  dropValue: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },
  tagOptions: {
    flexDirection: "row",
    justifyContent: "space-around",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.sm,
  },
  tagOption: { alignItems: "center", gap: 8, minWidth: 64 },
  tagCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  tagLabel: { fontSize: FontSize.caption1, fontFamily: Fonts.medium },
  remOption: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    minHeight: MIN_TOUCH_TARGET,
  },
  remText: { fontSize: FontSize.body, fontFamily: Fonts.regular },
  stepsEmpty: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.sm,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
  },
  addStepBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: Spacing.md,
    marginVertical: Spacing.md,
    paddingVertical: 14,
    borderRadius: Radius.lg,
    minHeight: MIN_TOUCH_TARGET,
  },
  addStepText: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  saveBar: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingTop: 12,
  },
  saveBtn: {
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 50,
    ...Shadow.sm,
  },
  saveBtnText: {
    fontSize: FontSize.body,
    fontFamily: Fonts.bold,
    color: "#fff",
  },
});

const dd = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: "flex-end",
  },
  backdropDim: {
    backgroundColor: "rgba(0,0,0,0.45)",
  },
  sheet: {
    maxHeight: SCREEN_H * 0.62,
    width: "100%",
    borderTopLeftRadius: Radius.xl,
    borderTopRightRadius: Radius.xl,
    overflow: "hidden",
    ...Shadow.lg,
  },
  handleWrap: { alignItems: "center", paddingTop: 10, paddingBottom: 6 },
  handle: { width: 36, height: 5, borderRadius: 2.5 },
  header: {
    paddingHorizontal: Spacing.lg,
    paddingBottom: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerDate: { fontSize: FontSize.title3, fontFamily: Fonts.bold },
  headerCount: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },
  timeline: {
    position: "relative",
    paddingHorizontal: Spacing.lg,
  },
  timelineRail: {
    position: "absolute",
    left: Spacing.lg + 72 + 18,
    top: 20,
    bottom: 28,
    width: 0,
    borderLeftWidth: 2,
    borderStyle: "dashed",
    opacity: 0.45,
  },
  taskRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    paddingVertical: 12,
    gap: 10,
  },
  timeCol: { width: 72, alignItems: "flex-end", paddingTop: 2 },
  timeText: { fontSize: 12, fontFamily: Fonts.medium },
  connectorCol: {
    width: 20,
    alignItems: "center",
    paddingTop: 6,
  },
  eventDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    borderWidth: 2,
    zIndex: 1,
  },
  card: {
    flex: 1,
    borderLeftWidth: 3,
    borderRadius: Radius.md,
    padding: Spacing.md,
  },
  cardName: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  cardDesc: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    marginTop: 4,
  },
  emptyDay: {
    textAlign: "center",
    paddingVertical: Spacing.lg,
    paddingHorizontal: Spacing.lg,
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
  },
  footer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: Radius.md,
    minHeight: MIN_TOUCH_TARGET,
    paddingVertical: 14,
  },
  addBtnText: {
    fontSize: FontSize.body,
    fontFamily: Fonts.semibold,
    color: "#fff",
  },
});

const cv = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    overflow: "hidden",
    width: "100%",
    marginBottom: Spacing.lg,
  },
  gridWrap: {
    height: CAL_GRID_H,
    width: "100%",
    alignItems: "center",
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.xs,
  },
  yearText: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  monthText: {
    fontSize: FontSize.title1,
    fontFamily: Fonts.bold,
    marginTop: 1,
    letterSpacing: -0.3,
  },
  controls: { flexDirection: "row", alignItems: "center", gap: 4 },
  todayBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
    marginRight: 4,
  },
  todayText: { fontSize: FontSize.subheadline, fontFamily: Fonts.semibold },
  navBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  weekdays: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingBottom: 8,
    marginBottom: 4,
    width: CAL_CELL_W * 7,
    alignSelf: "center",
  },
  weekCell: { width: CAL_CELL_W, alignItems: "center" },
  weekLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.bold,
    letterSpacing: 0.4,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    width: CAL_CELL_W * 7,
  },
  cell: {
    width: CAL_CELL_W,
    height: CAL_CELL_H,
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 4,
    borderRadius: Radius.sm,
  },
  dayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNum: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  dotsRow: {
    flexDirection: "row",
    gap: 3,
    marginTop: 3,
    minHeight: 6,
    justifyContent: "center",
    alignItems: "center",
  },
  dot: { width: 5, height: 5, borderRadius: 2.5 },
});

const em = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.lg,
  },
  heroCard: {
    width: "100%",
    maxWidth: 360,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.xl,
    alignItems: "center",
  },
  plusBtn: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.lg,
  },
  sub: {
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: 24,
    marginBottom: Spacing.xl,
    maxWidth: 320,
  },
  btnRow: {
    width: "100%",
    maxWidth: 340,
    gap: 12,
    flexDirection: "row",
  },
  calendarBtn: {
    width: "100%",
    maxWidth: 340,
    marginTop: 12,
  },
  actionBtnPrimary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 16,
    minHeight: 50,
    ...Shadow.sm,
  },
  actionBtnSecondary: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    paddingVertical: 16,
    minHeight: MIN_TOUCH_TARGET,
  },
  actionBtnText: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  starterRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 8,
    marginBottom: Spacing.lg,
    width: "100%",
  },
  starterChip: {
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: "center",
  },
  starterText: { fontSize: FontSize.subheadline, fontFamily: Fonts.medium },
});

const sc = StyleSheet.create({
  container: { flex: 1 },
  content: { flex: 1 },
  planScroll: { flex: 1 },
  emptyWrap: { flex: 1, minHeight: 400 },
  planHeader: { marginBottom: Spacing.sm },
  planNavRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.xs,
    paddingHorizontal: 2,
  },
  planNavSide: { width: 88 },
  planBackBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 2,
    minHeight: MIN_TOUCH_TARGET,
    paddingRight: Spacing.sm,
    width: 88,
  },
  planBackText: { fontSize: FontSize.body, fontFamily: Fonts.medium },
  planNavTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: FontSize.title2,
    fontFamily: Fonts.bold,
    letterSpacing: 0.2,
  },
  agendaBlock: { marginTop: Spacing.sm },
  agendaHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    marginBottom: Spacing.md,
    paddingHorizontal: 2,
  },
  agendaCount: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.medium,
  },
  agendaEmptyCard: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    alignItems: "center",
    gap: Spacing.md,
  },
  agendaAddLink: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: MIN_TOUCH_TARGET,
  },
  agendaAddLinkText: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
  },
  screenTitle: {
    fontSize: FontSize.largeTitle,
    fontFamily: Fonts.bold,
    marginBottom: Spacing.md,
    letterSpacing: 0.2,
  },
  weekStripWrap: {
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
  },
  weekDaysRow: {
    flex: 1,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  weekDayCell: {
    flex: 1,
    alignItems: "center",
    gap: 5,
    minHeight: MIN_TOUCH_TARGET + 20,
    justifyContent: "center",
    paddingVertical: 8,
  },
  weekDayLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.bold,
    textTransform: "uppercase",
    letterSpacing: 0.3,
  },
  weekDayCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: "center",
    justifyContent: "center",
  },
  weekDayNum: {
    fontSize: FontSize.body,
    fontFamily: Fonts.semibold,
  },
  weekDotsRow: {
    flexDirection: "row",
    gap: 3,
    minHeight: 6,
    justifyContent: "center",
  },
  weekDot: { width: 5, height: 5, borderRadius: 2.5 },
  dayEmpty: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    textAlign: "center",
    paddingVertical: Spacing.xl,
  },
  inlineBack: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginBottom: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    alignSelf: "flex-start",
  },
  inlineBackText: { fontSize: FontSize.body, fontFamily: Fonts.medium },
  viewToggle: {
    flexDirection: "row",
    borderRadius: Radius.lg,
    padding: 3,
    marginBottom: Spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
  },
  viewToggleSegment: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingVertical: 9,
    paddingHorizontal: 6,
    borderRadius: Radius.md,
    minHeight: MIN_TOUCH_TARGET - 4,
  },
  viewToggleText: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
    flexShrink: 1,
  },
  dayNavRow: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: Spacing.sm,
    gap: 6,
  },
  dayNavBtn: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: "center",
    justifyContent: "center",
  },
  dayNavLabel: {
    flex: 1,
    textAlign: "center",
    fontSize: FontSize.headline,
    fontFamily: Fonts.semibold,
  },
  todayCheck: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    minHeight: MIN_TOUCH_TARGET - 4,
    maxWidth: 108,
  },
  todayCheckText: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    flexShrink: 1,
  },
  fab: {
    position: "absolute",
    right: Spacing.lg,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: "center",
    justifyContent: "center",
  },
  dateHeader: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.bold,
    letterSpacing: 0.6,
    marginBottom: 8,
    textTransform: "uppercase",
  },
  sectionBlock: { marginBottom: Spacing.lg },
  sectionHeader: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.bold,
    letterSpacing: 1.0,
    marginBottom: Spacing.sm,
    marginLeft: 2,
    textTransform: "uppercase",
  },
  taskCard: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 12,
    borderRadius: Radius.lg,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    paddingRight: Spacing.md,
    gap: Spacing.sm,
  },
  taskStrip: {
    width: 6,
    alignSelf: "stretch",
    borderTopLeftRadius: Radius.lg,
    borderBottomLeftRadius: Radius.lg,
  },
  taskThumb: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    marginTop: Spacing.sm,
    overflow: "hidden",
  },
  taskContent: {
    flex: 1,
    paddingVertical: 14,
    paddingRight: Spacing.xs,
    gap: 3,
  },
  taskMetaRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  taskTime: { fontSize: 12, fontFamily: Fonts.medium, letterSpacing: 0.2 },
  kindPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radius.full,
    minHeight: 24,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  kindPillText: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.semibold,
    lineHeight: 14,
  },
  taskTitle: { fontSize: FontSize.body, fontFamily: Fonts.semibold },
  taskDesc: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },
  taskReminder: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.medium,
    marginTop: 2,
  },
  stepPreview: { marginTop: 6, gap: 4 },
  stepPreviewRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  stepDot: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 2,
  },
  stepPreviewText: {
    flex: 1,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
  },
  stepMore: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.regular,
    marginLeft: 22,
    marginTop: 2,
  },
  statusBadge: {
    alignSelf: "center",
    marginRight: Spacing.md,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radius.full,
    borderWidth: 1,
    minHeight: 28,
    justifyContent: "center",
  },
  statusBadgeText: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
  },
  swipeActions: {
    flexDirection: "row",
    width: 168,
    marginBottom: 10,
  },
  swipeBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    borderRadius: Radius.lg,
    marginHorizontal: 2,
    minHeight: MIN_TOUCH_TARGET,
  },
  swipeBtnText: {
    color: "#fff",
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
  },
  taskThumbRing: {
    width: 48,
    height: 48,
    marginTop: Spacing.sm,
    alignItems: "center",
    justifyContent: "center",
  },
  ringCheck: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
});
