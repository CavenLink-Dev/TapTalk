// app/(aac)/first-then.tsx
// First-Then + Visual Schedule — TEACCH-style picture sequences.
//
// Evidence base:
// • TEACCH structured teaching: First-Then reduces transition anxiety
// • Pictorial schedules increase on-task behaviour for autism/ADHD
// • Visual schedules reduce challenging behaviour during transitions
//
// Two modes:
//   1. First-Then   — classic two-step (legacy behaviour preserved)
//   2. Schedule     — 3–5 step visual strip with drag-reorder via up/down arrows
//
// All animations gated by Reduce Motion. Accessibility roles on every element.

import React, { useMemo, useRef, useState, useCallback } from "react";
import {
  View, Text, StyleSheet, TouchableOpacity, ScrollView,
  Animated, Modal, TextInput, FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  Spacing, FontSize, Radius, MIN_TOUCH_TARGET,
  Fonts, Shadow, MaxFontScale,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useAppStore } from "@/store/appStore";
import SheetGrabber from "@/components/SheetGrabber";

type IoniconName = keyof typeof Ionicons.glyphMap;
type Choice = { label: string; icon: IoniconName; color: string };
type ScheduleMode = "firstthen" | "schedule";

const SUGGESTIONS: Choice[] = [
  { label: "brush teeth",  icon: "happy-outline",    color: "#5E5CE6" },
  { label: "get dressed",  icon: "shirt",            color: "#FF9F0A" },
  { label: "breakfast",    icon: "cafe",             color: "#30D158" },
  { label: "school",       icon: "school",           color: "#007AFF" },
  { label: "play",         icon: "game-controller",  color: "#FF375F" },
  { label: "walk",         icon: "walk",             color: "#34C759" },
  { label: "medicine",     icon: "medkit",           color: "#64D2FF" },
  { label: "doctor",       icon: "medical",          color: "#FF453A" },
  { label: "shower",       icon: "water",            color: "#5AC8FA" },
  { label: "bedtime",      icon: "moon",             color: "#5856D6" },
  { label: "snack",        icon: "fast-food",        color: "#FF9F0A" },
  { label: "reading",      icon: "book",             color: "#BF5AF2" },
  { label: "TV time",      icon: "tv",               color: "#007AFF" },
  { label: "car ride",     icon: "car",              color: "#5AC8FA" },
  { label: "shopping",     icon: "cart",             color: "#FF9F0A" },
  { label: "visit family", icon: "people",           color: "#BF5AF2" },
  { label: "therapy",      icon: "fitness",          color: "#30D158" },
  { label: "haircut",      icon: "cut",              color: "#FF375F" },
  { label: "lunch",        icon: "restaurant",       color: "#FF6B35" },
  { label: "homework",     icon: "pencil",           color: "#007AFF" },
  { label: "exercise",     icon: "bicycle",          color: "#30D158" },
  { label: "music",        icon: "musical-notes",    color: "#BF5AF2" },
];

export default function FirstThenScreen() {
  const styles = useStyles();
  const { colors } = useTheme();
  const speak = useAppStore((s) => s.speak);
  const reduceMotion = useReduceMotion();

  const [mode, setMode] = useState<ScheduleMode>("firstthen");

  // ── First-Then state ──────────────────────────────────────────────────
  const [first, setFirst]   = useState<Choice | null>(null);
  const [then, setThen]     = useState<Choice | null>(null);
  const [running, setRunning] = useState(false);
  const [ftStage, setFtStage] = useState<"first" | "then" | "done">("first");
  const stamp = useRef(new Animated.Value(0)).current;

  // ── Schedule state ────────────────────────────────────────────────────
  const [steps, setSteps]         = useState<(Choice | null)[]>([null, null, null]);
  const [currentStep, setCurrentStep] = useState(0);
  const [schedRunning, setSchedRunning] = useState(false);
  const [schedDone, setSchedDone] = useState(false);

  // ── Shared picker state ───────────────────────────────────────────────
  const [pickingSlot, setPickingSlot] = useState<number | null>(null);

  // ─────────────────────────────────────────────────────────────────────
  // First-Then handlers
  // ─────────────────────────────────────────────────────────────────────
  const startFT = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setRunning(true);
    setFtStage("first");
    if (first) speak(`First, ${first.label}.`);
  };
  const finishFirst = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    if (!reduceMotion) {
      Animated.spring(stamp, { toValue: 1, useNativeDriver: true, damping: 8, stiffness: 140 }).start();
    } else { stamp.setValue(1); }
    setFtStage("then");
    if (then) setTimeout(() => speak(`Now, ${then.label}.`), 600);
  };
  const finishThen = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setFtStage("done");
    speak("All done. Great work!");
  };
  const resetFT = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setRunning(false);
    setFtStage("first");
    stamp.setValue(0);
  };
  const clearFT = () => { setFirst(null); setThen(null); resetFT(); };

  // ─────────────────────────────────────────────────────────────────────
  // Schedule handlers
  // ─────────────────────────────────────────────────────────────────────
  const filledSteps = steps.filter(Boolean) as Choice[];
  const startSchedule = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    setSchedRunning(true);
    setSchedDone(false);
    setCurrentStep(0);
    if (filledSteps[0]) speak(`First, ${filledSteps[0].label}.`);
  };
  const advanceStep = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    const next = currentStep + 1;
    if (next >= filledSteps.length) {
      setSchedDone(true);
      speak("All done! Amazing work today!");
      return;
    }
    setCurrentStep(next);
    if (filledSteps[next]) speak(`Next, ${filledSteps[next].label}.`);
  };
  const resetSchedule = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    setSchedRunning(false);
    setSchedDone(false);
    setCurrentStep(0);
  };
  const addStep = () => { if (steps.length < 5) setSteps([...steps, null]); };
  const removeStep = (i: number) => {
    const next = steps.filter((_, idx) => idx !== i);
    setSteps(next.length >= 2 ? next : [null, null]);
  };
  const moveUp = (i: number) => {
    if (i === 0) return;
    const next = [...steps];
    [next[i - 1], next[i]] = [next[i], next[i - 1]];
    setSteps(next);
    Haptics.selectionAsync();
  };
  const moveDown = (i: number) => {
    if (i === steps.length - 1) return;
    const next = [...steps];
    [next[i], next[i + 1]] = [next[i + 1], next[i]];
    setSteps(next);
    Haptics.selectionAsync();
  };

  const STEP_COLORS = ["#007AFF", "#34C759", "#FF9F0A", "#FF375F", "#BF5AF2"];

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]} edges={["bottom"]}>
      {/* Nav */}
      <View style={[styles.navBar, { backgroundColor: colors.surface, borderBottomColor: colors.separator }]}>
        <TouchableOpacity
          onPress={() => router.canGoBack() ? router.back() : router.replace("/(aac)/more")}
          style={styles.navBtn}
          accessibilityRole="button" accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color={colors.primary} />
          <Text style={[styles.navBackText, { color: colors.primary }]} maxFontSizeMultiplier={1.4}>Back</Text>
        </TouchableOpacity>
        <Text style={[styles.navTitle, { color: colors.text }]} maxFontSizeMultiplier={1.4}>
          {mode === "firstthen" ? "First, Then" : "Today's Schedule"}
        </Text>
        <TouchableOpacity
          onPress={() => { clearFT(); resetSchedule(); setSteps([null, null, null]); }}
          accessibilityRole="button" accessibilityLabel="Clear all"
        >
          <Text style={[styles.navClearText, { color: colors.danger }]} maxFontSizeMultiplier={1.4}>Clear</Text>
        </TouchableOpacity>
      </View>

      {/* Mode toggle */}
      <View style={[styles.modeBar, { backgroundColor: colors.surface, borderBottomColor: colors.separator }]}>
        {(["firstthen", "schedule"] as ScheduleMode[]).map((m) => (
          <TouchableOpacity
            key={m}
            style={[
              styles.modeTab,
              mode === m && { borderBottomWidth: 2, borderBottomColor: colors.primary },
            ]}
            onPress={() => { setMode(m); Haptics.selectionAsync(); }}
            accessibilityRole="tab"
            accessibilityState={{ selected: mode === m }}
            accessibilityLabel={m === "firstthen" ? "First Then mode" : "Schedule mode"}
          >
            <Ionicons
              name={m === "firstthen" ? "arrow-forward" : "list"}
              size={16}
              color={mode === m ? colors.primary : colors.textSecondary}
              style={{ marginRight: 6 }}
            />
            <Text style={{ color: mode === m ? colors.primary : colors.textSecondary, fontFamily: Fonts.semibold, fontSize: FontSize.sm }}>
              {m === "firstthen" ? "First, Then" : "Schedule (3 to 5 steps)"}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ══════════════ FIRST-THEN MODE ══════════════ */}
        {mode === "firstthen" && (
          <>
            <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header" accessibilityLiveRegion="polite" maxFontSizeMultiplier={MaxFontScale.body}>
              Plan a simple sequence
            </Text>
            <Text style={[styles.subheading, { color: colors.textSecondary }]} maxFontSizeMultiplier={MaxFontScale.body}>
              TEACCH-based visual schedule. Supports autism, ADHD, and intellectual disability transitions.
            </Text>

            {/* FIRST */}
            <View style={[styles.sectionBanner, { backgroundColor: colors.primary }]}>
              <Text style={styles.sectionBannerText}>FIRST</Text>
              <Text style={styles.sectionBannerSub}>Do this first</Text>
            </View>
            <FTSlot
              choice={first} accent={colors.primary}
              highlighted={running && ftStage === "first"}
              completed={running && ftStage !== "first"}
              onPress={() => !running && setPickingSlot(-1)}
              stamp={stamp}
              colors={colors}
            />

            <View style={styles.arrowRow}>
              <Ionicons name="arrow-down-circle" size={52} color={colors.secondary} accessible={false} importantForAccessibility="no-hide-descendants" />
            </View>

            {/* THEN */}
            <View style={[styles.sectionBanner, { backgroundColor: colors.secondary }]}>
              <Text style={styles.sectionBannerText}>THEN</Text>
              <Text style={styles.sectionBannerSub}>After that, do this</Text>
            </View>
            <FTSlot
              choice={then} accent={colors.secondary}
              highlighted={running && ftStage === "then"}
              completed={ftStage === "done"}
              onPress={() => !running && setPickingSlot(-2)}
              stamp={stamp}
              colors={colors}
            />

            <View style={{ height: Spacing.lg }} />

            {!running && (
              <TouchableOpacity
                style={[styles.primaryBtn, { backgroundColor: (!first || !then) ? colors.textMuted : colors.primary }]}
                disabled={!first || !then}
                onPress={startFT}
                accessibilityRole="button" accessibilityLabel="Start First-Then schedule"
              >
                <Ionicons name="play" size={22} color={colors.white} />
                <Text style={[styles.primaryBtnText, { color: colors.white }]} maxFontSizeMultiplier={MaxFontScale.body}>Start</Text>
              </TouchableOpacity>
            )}
            {running && ftStage === "first" && (
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.primary }]} onPress={finishFirst}
                accessibilityRole="button" accessibilityLabel="First task done">
                <Ionicons name="checkmark-circle" size={22} color={colors.white} />
                <Text style={[styles.primaryBtnText, { color: colors.white }]} maxFontSizeMultiplier={MaxFontScale.body}>First is done!</Text>
              </TouchableOpacity>
            )}
            {running && ftStage === "then" && (
              <TouchableOpacity style={[styles.primaryBtn, { backgroundColor: colors.secondary }]} onPress={finishThen}
                accessibilityRole="button" accessibilityLabel="Then task done">
                <Ionicons name="trophy" size={22} color={colors.white} />
                <Text style={[styles.primaryBtnText, { color: colors.white }]} maxFontSizeMultiplier={MaxFontScale.body}>All done!</Text>
              </TouchableOpacity>
            )}
            {running && ftStage === "done" && (
              <CompleteBanner onReset={resetFT} colors={colors} styles={styles} />
            )}
          </>
        )}

        {/* ══════════════ SCHEDULE MODE (3-5 STEPS) ══════════════ */}
        {mode === "schedule" && (
          <>
            <Text style={[styles.heading, { color: colors.text }]} accessibilityRole="header" maxFontSizeMultiplier={MaxFontScale.body}>
              Today's Schedule
            </Text>
            <Text style={[styles.subheading, { color: colors.textSecondary }]} maxFontSizeMultiplier={MaxFontScale.body}>
              Build a 3 to 5 step picture schedule. Tap each slot to choose an activity. Press Start to begin.
            </Text>

            {/* Visual strip — horizontal scroll during run, vertical list when editing */}
            {schedRunning ? (
              // ── Running: show horizontal strip with current step highlighted ──
              <View>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{ gap: 12, paddingHorizontal: Spacing.md, paddingVertical: Spacing.md }}
                >
                  {filledSteps.map((step, i) => {
                    const isCurrent = i === currentStep;
                    const isDone = i < currentStep;
                    const accentColor = STEP_COLORS[i % STEP_COLORS.length];
                    return (
                      <View
                        key={i}
                        style={[
                          styles.schedStepCard,
                          { borderColor: isCurrent ? accentColor : (isDone ? colors.success : colors.border) },
                          isCurrent && { ...Shadow.md, borderWidth: 3 },
                          isDone && { opacity: 0.55 },
                          { backgroundColor: colors.surface },
                        ]}
                        accessible
                        accessibilityLabel={`${isDone ? "Done" : isCurrent ? "Current" : "Upcoming"}: ${step.label}`}
                      >
                        <View style={{ alignItems: "center", gap: 6 }}>
                          <View style={[styles.schedIcon, { backgroundColor: accentColor + "22" }]}>
                            <Ionicons name={step.icon} size={36} color={isDone ? colors.success : accentColor} />
                          </View>
                          <Text style={[styles.schedLabel, { color: colors.text }]} maxFontSizeMultiplier={1.3} numberOfLines={2}>{step.label}</Text>
                          {isDone && (
                            <View style={styles.schedDoneBadge}>
                              <Ionicons name="checkmark-circle" size={20} color={colors.success} />
                            </View>
                          )}
                          {isCurrent && (
                            <View style={[styles.schedCurrentBadge, { backgroundColor: accentColor }]}>
                              <Text style={{ color: "#FFF", fontFamily: Fonts.bold, fontSize: 10 }}>NOW</Text>
                            </View>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>

                {/* Progress bar */}
                <View style={[styles.progressBar, { backgroundColor: colors.border }]}>
                  <View style={[styles.progressFill, {
                    backgroundColor: colors.primary,
                    width: `${Math.round((currentStep / filledSteps.length) * 100)}%`,
                  }]} />
                </View>
                <Text style={[styles.progressLabel, { color: colors.textSecondary }]} maxFontSizeMultiplier={MaxFontScale.body}>
                  Step {currentStep + 1} of {filledSteps.length}
                </Text>

                {!schedDone && (
                  <TouchableOpacity
                    style={[styles.primaryBtn, { backgroundColor: STEP_COLORS[currentStep % STEP_COLORS.length], marginTop: Spacing.md }]}
                    onPress={advanceStep}
                    accessibilityRole="button"
                    accessibilityLabel={currentStep < filledSteps.length - 1 ? "Mark done, go to next step" : "All done"}
                  >
                    <Ionicons name="checkmark-circle" size={22} color={colors.white} />
                    <Text style={[styles.primaryBtnText, { color: colors.white }]} maxFontSizeMultiplier={MaxFontScale.body}>
                      {currentStep < filledSteps.length - 1 ? "Done! Next" : "All done!"}
                    </Text>
                  </TouchableOpacity>
                )}
                {schedDone && (
                  <CompleteBanner onReset={resetSchedule} colors={colors} styles={styles} />
                )}
              </View>
            ) : (
              // ── Editing: vertical list of slot rows ──
              <>
                {steps.map((step, i) => (
                  <View key={i} style={[styles.schedSlotRow, { backgroundColor: colors.surface, borderColor: colors.border }]}>
                    {/* Step number pill */}
                    <View style={[styles.schedStepNum, { backgroundColor: STEP_COLORS[i % STEP_COLORS.length] }]}>
                      <Text style={{ color: "#FFF", fontFamily: Fonts.bold, fontSize: FontSize.sm }}>{i + 1}</Text>
                    </View>

                    {/* Tap to choose activity */}
                    <TouchableOpacity
                      style={{ flex: 1, flexDirection: "row", alignItems: "center", gap: Spacing.sm }}
                      onPress={() => setPickingSlot(i)}
                      accessibilityRole="button"
                      accessibilityLabel={step ? `Step ${i + 1}: ${step.label}. Tap to change.` : `Step ${i + 1}: Tap to choose activity`}
                    >
                      {step ? (
                        <>
                          <View style={[styles.schedSlotIcon, { backgroundColor: STEP_COLORS[i % STEP_COLORS.length] + "22" }]}>
                            <Ionicons name={step.icon} size={26} color={STEP_COLORS[i % STEP_COLORS.length]} />
                          </View>
                          <Text style={[styles.schedSlotLabel, { color: colors.text }]} maxFontSizeMultiplier={MaxFontScale.body}>{step.label}</Text>
                        </>
                      ) : (
                        <>
                          <View style={[styles.schedSlotIcon, { backgroundColor: colors.searchBg }]}>
                            <Ionicons name="add" size={22} color={colors.textMuted} />
                          </View>
                          <Text style={{ color: colors.textMuted, fontFamily: Fonts.regular, fontSize: FontSize.md }} maxFontSizeMultiplier={MaxFontScale.body}>
                            Tap to choose activity
                          </Text>
                        </>
                      )}
                    </TouchableOpacity>

                    {/* Reorder + remove buttons */}
                    <View style={{ flexDirection: "row", gap: 4 }}>
                      <TouchableOpacity style={styles.schedCtrlBtn} onPress={() => moveUp(i)} disabled={i === 0}
                        accessibilityRole="button" accessibilityLabel={`Move step ${i + 1} up`}>
                        <Ionicons name="chevron-up" size={18} color={i === 0 ? colors.textMuted : colors.primary} />
                      </TouchableOpacity>
                      <TouchableOpacity style={styles.schedCtrlBtn} onPress={() => moveDown(i)} disabled={i === steps.length - 1}
                        accessibilityRole="button" accessibilityLabel={`Move step ${i + 1} down`}>
                        <Ionicons name="chevron-down" size={18} color={i === steps.length - 1 ? colors.textMuted : colors.primary} />
                      </TouchableOpacity>
                      {steps.length > 2 && (
                        <TouchableOpacity style={styles.schedCtrlBtn} onPress={() => removeStep(i)}
                          accessibilityRole="button" accessibilityLabel={`Remove step ${i + 1}`}>
                          <Ionicons name="close" size={18} color={colors.danger} />
                        </TouchableOpacity>
                      )}
                    </View>
                  </View>
                ))}

                {/* Add step button (max 5) */}
                {steps.length < 5 && (
                  <TouchableOpacity
                    style={[styles.addStepBtn, { borderColor: colors.primary + "50", backgroundColor: colors.primaryLight }]}
                    onPress={addStep}
                    accessibilityRole="button" accessibilityLabel="Add a step to the schedule"
                  >
                    <Ionicons name="add-circle" size={20} color={colors.primary} />
                    <Text style={{ color: colors.primary, fontFamily: Fonts.semibold, fontSize: FontSize.md }} maxFontSizeMultiplier={MaxFontScale.body}>
                      Add Step ({steps.length}/5)
                    </Text>
                  </TouchableOpacity>
                )}

                {/* Start button */}
                <TouchableOpacity
                  style={[styles.primaryBtn, {
                    backgroundColor: filledSteps.length < 2 ? colors.textMuted : colors.primary,
                    marginTop: Spacing.md,
                  }]}
                  disabled={filledSteps.length < 2}
                  onPress={startSchedule}
                  accessibilityRole="button" accessibilityLabel="Start visual schedule"
                >
                  <Ionicons name="play" size={22} color={colors.white} />
                  <Text style={[styles.primaryBtnText, { color: colors.white }]} maxFontSizeMultiplier={MaxFontScale.body}>
                    Start Schedule
                  </Text>
                </TouchableOpacity>
              </>
            )}
          </>
        )}
      </ScrollView>

      {/* Unified activity picker sheet */}
      <PickerSheet
        visible={pickingSlot !== null}
        onClose={() => setPickingSlot(null)}
        onPick={(choice) => {
          if (pickingSlot === -1) setFirst(choice);
          else if (pickingSlot === -2) setThen(choice);
          else {
            const next = [...steps];
            next[pickingSlot!] = choice;
            setSteps(next);
          }
          setPickingSlot(null);
        }}
        colors={colors}
      />
    </SafeAreaView>
  );
}

// ─── First-Then Slot ─────────────────────────────────────────────────────────
function FTSlot({ choice, accent, onPress, highlighted, completed, stamp, colors }: {
  choice: Choice | null; accent: string; onPress: () => void;
  highlighted: boolean; completed: boolean;
  stamp: Animated.Value; colors: ReturnType<typeof useTheme>["colors"];
}) {
  const styles = useStyles();
  const stampScale = stamp.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] });
  const stampOpacity = stamp.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  return (
    <TouchableOpacity
      style={[styles.slot, { backgroundColor: colors.surface, borderColor: choice ? accent : colors.border },
        highlighted && { borderWidth: 3, ...Shadow.md }]}
      onPress={onPress} activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel={choice ? choice.label : "Tap to choose an activity"}
    >
      {choice ? (
        <View style={styles.slotInner}>
          <View style={[styles.slotIcon, { backgroundColor: accent + "22" }]}>
            <Ionicons name={choice.icon} size={48} color={accent} />
          </View>
          <Text style={[styles.slotLabel, { color: colors.text }]} maxFontSizeMultiplier={1.6}>{choice.label}</Text>
          {completed && (
            <Animated.View style={[styles.stamp, { opacity: stampOpacity, transform: [{ scale: stampScale }] }]}>
              <Ionicons name="checkmark-circle" size={56} color={colors.success} />
            </Animated.View>
          )}
        </View>
      ) : (
        <View style={styles.slotEmpty}>
          <Ionicons name="add-circle-outline" size={42} color={colors.textMuted} />
          <Text style={{ color: colors.textMuted, fontFamily: Fonts.regular, fontSize: FontSize.md }} maxFontSizeMultiplier={1.4}>
            Choose an activity
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );
}

// ─── Completion banner ────────────────────────────────────────────────────────
function CompleteBanner({ onReset, colors, styles }: {
  onReset: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  styles: ReturnType<typeof useStyles>;
}) {
  return (
    <View style={[styles.completeBanner, { backgroundColor: colors.successLight }]}>
      <Ionicons name="ribbon" size={48} color={colors.success} />
      <Text style={[styles.completeTitle, { color: colors.success }]} maxFontSizeMultiplier={1.4}>Great work!</Text>
      <Text style={[styles.completeBody, { color: colors.success }]} maxFontSizeMultiplier={MaxFontScale.body}>
        Amazing! All steps completed!
      </Text>
      <TouchableOpacity
        style={[styles.outlineBtn, { borderColor: colors.border }]}
        onPress={onReset} accessibilityRole="button" accessibilityLabel="Plan another schedule"
      >
        <Text style={{ color: colors.primary, fontFamily: Fonts.semibold, fontSize: FontSize.md }} maxFontSizeMultiplier={MaxFontScale.body}>
          Plan Another
        </Text>
      </TouchableOpacity>
    </View>
  );
}

// ─── Activity Picker Sheet ────────────────────────────────────────────────────
function PickerSheet({ visible, onClose, onPick, colors }: {
  visible: boolean; onClose: () => void;
  onPick: (c: Choice) => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const styles = useStyles();
  const [custom, setCustom] = useState("");

  const submitCustom = () => {
    const trimmed = custom.trim();
    if (!trimmed) return;
    onPick({ label: trimmed, icon: "star", color: colors.primary });
    setCustom("");
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={[styles.sheet, { backgroundColor: colors.background }]}>
        <SheetGrabber />
        <View style={[styles.sheetHeader, { backgroundColor: colors.surface, borderBottomColor: colors.separator }]}>
          <Text style={[styles.sheetTitle, { color: colors.text }]} accessibilityRole="header" maxFontSizeMultiplier={1.4}>
            Choose Activity
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={22} color={colors.text} />
          </TouchableOpacity>
        </View>

        <View style={styles.customRow}>
          <TextInput
            style={[styles.customInput, { borderColor: colors.border, color: colors.text, backgroundColor: colors.surface }]}
            value={custom} onChangeText={setCustom}
            placeholder="Or type your own…" placeholderTextColor={colors.textMuted}
            returnKeyType="done" onSubmitEditing={submitCustom}
            accessibilityLabel="Type a custom activity"
          />
          <TouchableOpacity
            style={[styles.customBtn, { backgroundColor: colors.primary }, !custom.trim() && { opacity: 0.4 }]}
            onPress={submitCustom} disabled={!custom.trim()}
            accessibilityRole="button" accessibilityLabel="Add custom activity"
          >
            <Ionicons name="checkmark" size={20} color={colors.white} />
          </TouchableOpacity>
        </View>

        <FlatList
          data={SUGGESTIONS} keyExtractor={(item) => item.label}
          numColumns={3}
          contentContainerStyle={{ padding: Spacing.md, gap: Spacing.sm }}
          columnWrapperStyle={{ gap: Spacing.sm }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[styles.suggestion, { backgroundColor: colors.surface }]}
              onPress={() => { Haptics.selectionAsync().catch(() => {}); onPick(item); }}
              accessibilityRole="button" accessibilityLabel={item.label}
            >
              <View style={[styles.suggestionIcon, { backgroundColor: item.color + "22" }]}>
                <Ionicons name={item.icon} size={28} color={item.color} />
              </View>
              <Text style={[styles.suggestionText, { color: colors.text }]} maxFontSizeMultiplier={1.3} numberOfLines={2}>
                {item.label}
              </Text>
            </TouchableOpacity>
          )}
        />
      </SafeAreaView>
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
    container: { flex: 1 },
    navBar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: Spacing.md, height: 44, borderBottomWidth: StyleSheet.hairlineWidth },
    navBtn: { flexDirection: "row", alignItems: "center", minWidth: 64 },
    navBackText: { fontSize: FontSize.lg, fontFamily: Fonts.regular },
    navClearText: { fontSize: FontSize.md, fontFamily: Fonts.semibold },
    navTitle: { fontSize: FontSize.lg, fontFamily: Fonts.semibold },
    modeBar: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth },
    modeTab: { flex: 1, flexDirection: "row", alignItems: "center", justifyContent: "center", paddingVertical: 12, paddingHorizontal: Spacing.sm },
    scroll: { padding: Spacing.md, paddingBottom: 120 },
    heading: { fontSize: FontSize.xxl, fontFamily: Fonts.bold, marginBottom: Spacing.xs },
    subheading: { fontSize: FontSize.md, fontFamily: Fonts.regular, lineHeight: 22, marginBottom: Spacing.lg },
    slot: { borderRadius: Radius.card, borderWidth: 2, minHeight: 180, padding: Spacing.lg, justifyContent: "center", alignItems: "center", ...Shadow.sm },
    slotInner: { alignItems: "center", gap: Spacing.sm, position: "relative" },
    slotIcon: { width: 96, height: 96, borderRadius: 28, justifyContent: "center", alignItems: "center" },
    slotLabel: { fontSize: FontSize.xl, fontFamily: Fonts.bold, textAlign: "center" },
    slotEmpty: { alignItems: "center", gap: Spacing.xs },
    stamp: { position: "absolute", top: -8, right: -8 },
    arrowRow: { alignItems: "center", paddingVertical: Spacing.sm },
    sectionBanner: { borderRadius: 16, paddingVertical: 14, paddingHorizontal: 20, marginBottom: 10, alignItems: "center" },
    sectionBannerText: { fontSize: 28, fontWeight: "900", color: "#FFFFFF", letterSpacing: 2 },
    sectionBannerSub: { fontSize: 13, color: "rgba(255,255,255,0.85)", marginTop: 2, fontWeight: "600" },
    primaryBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.sm, height: 56, borderRadius: Radius.lg, ...Shadow.md },
    primaryBtnText: { fontFamily: Fonts.bold, fontSize: FontSize.lg },
    outlineBtn: { marginTop: Spacing.md, borderWidth: 1.5, borderRadius: Radius.lg, paddingHorizontal: Spacing.xl, height: 44, justifyContent: "center", alignItems: "center" },
    completeBanner: { borderRadius: Radius.card, padding: Spacing.lg, alignItems: "center", gap: Spacing.xs, ...Shadow.sm },
    completeTitle: { fontSize: FontSize.xl, fontFamily: Fonts.bold },
    completeBody: { fontSize: FontSize.md, fontFamily: Fonts.regular, textAlign: "center" },
    // Schedule styles
    schedStepCard: { width: 120, borderRadius: Radius.lg, borderWidth: 2, padding: Spacing.md, alignItems: "center", gap: Spacing.xs, ...Shadow.sm },
    schedIcon: { width: 64, height: 64, borderRadius: 20, justifyContent: "center", alignItems: "center" },
    schedLabel: { fontSize: FontSize.sm, fontFamily: Fonts.semibold, textAlign: "center" },
    schedDoneBadge: { position: "absolute", top: -6, right: -6 },
    schedCurrentBadge: { borderRadius: 8, paddingHorizontal: 8, paddingVertical: 3 },
    progressBar: { height: 6, borderRadius: 3, marginHorizontal: Spacing.md, marginTop: Spacing.md, overflow: "hidden" },
    progressFill: { height: "100%", borderRadius: 3 },
    progressLabel: { textAlign: "center", fontSize: FontSize.sm, fontFamily: Fonts.semibold, marginTop: 4 },
    schedSlotRow: { flexDirection: "row", alignItems: "center", borderRadius: Radius.md, borderWidth: 1, padding: Spacing.sm, marginBottom: Spacing.sm, gap: Spacing.sm, minHeight: 64 },
    schedStepNum: { width: 28, height: 28, borderRadius: 14, justifyContent: "center", alignItems: "center" },
    schedSlotIcon: { width: 44, height: 44, borderRadius: 12, justifyContent: "center", alignItems: "center" },
    schedSlotLabel: { fontSize: FontSize.md, fontFamily: Fonts.semibold, flex: 1 },
    schedCtrlBtn: { width: 32, height: 32, justifyContent: "center", alignItems: "center", borderRadius: 8 },
    addStepBtn: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: Spacing.sm, borderWidth: 1.5, borderRadius: Radius.lg, height: 48, marginBottom: Spacing.sm, borderStyle: "dashed" },
    // Picker sheet
    sheet: { flex: 1 },
    sheetHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth },
    sheetTitle: { fontSize: FontSize.lg, fontFamily: Fonts.bold },
    closeBtn: { width: MIN_TOUCH_TARGET, height: MIN_TOUCH_TARGET, justifyContent: "center", alignItems: "flex-end" },
    customRow: { flexDirection: "row", gap: Spacing.sm, paddingHorizontal: Spacing.md, paddingTop: Spacing.md, paddingBottom: Spacing.sm },
    customInput: { flex: 1, borderWidth: 1.5, borderRadius: Radius.lg, paddingHorizontal: Spacing.md, height: 48, fontSize: FontSize.md, fontFamily: Fonts.regular },
    customBtn: { width: 48, height: 48, borderRadius: Radius.lg, justifyContent: "center", alignItems: "center", ...Shadow.sm },
    suggestion: { flex: 1, padding: Spacing.sm, alignItems: "center", gap: Spacing.xs, minHeight: 110, justifyContent: "center", borderRadius: Radius.md, ...Shadow.sm },
    suggestionIcon: { width: 56, height: 56, borderRadius: 16, justifyContent: "center", alignItems: "center" },
    suggestionText: { fontSize: FontSize.sm, fontFamily: Fonts.semibold, textAlign: "center" },
  }), [colors]);
}
