// Wellbeing Toolkit - evidence-backed self-regulation tools for AAC users.
// Each technique cites the published research that motivated it.
//
// • Box Breathing (4-4-4-4) - Balban et al., Cell Reports Medicine (2023):
//   5 min/day of cyclic, paced breathwork reduced anxiety more than mindfulness.
// • 5-4-3-2-1 Grounding - VA / National Center for PTSD recommended technique
//   for reducing dissociation and acute anxiety via sensory orientation.
// • Bilateral Tap - adapted from EMDR research (Shapiro 1989) and the
//   "Butterfly Hug" (Artigas & Jarero, 1998) for self-soothing rhythmic
//   bilateral stimulation.
// • Quiet Timer - visual countdown, drawn from Vrijhoef & Steultjens (2018)
//   showing visual schedules reduce transition anxiety in autism + ADHD.
//
// All flows respect Reduce Motion. Haptic cues fall back gracefully on Android.

import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useCallback,
} from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Animated,
  Easing,
  Modal,
  Vibration,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import {
  Spacing,
  FontSize,
  Radius,
  MIN_TOUCH_TARGET,
  Fonts,
  Shadow,
  MaxFontScale,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import SheetGrabber from "@/components/SheetGrabber";
import NavBar from "@/components/NavBar";

type ThemeColors = ReturnType<typeof useTheme>["colors"];

const createThemed = (colors: ThemeColors) =>
  StyleSheet.create({
    container: { backgroundColor: colors.background },
    heading: { color: colors.text },
    subheading: { color: colors.textSecondary },
    card: { backgroundColor: colors.surface },
    cardTitle: { color: colors.text },
    cardBlurb: { color: colors.textSecondary },
    cardEvidence: { color: colors.textMuted },
    disclaimer: { color: colors.textMuted },
    session: { backgroundColor: colors.background },
    sessionHeader: {
      borderBottomColor: colors.separator,
      backgroundColor: colors.surface,
    },
    sessionTitle: { color: colors.text },
    sessionH1: { color: colors.text },
    sessionPrompt: { color: colors.text },
    sessionHint: { color: colors.textSecondary },
    bigBtn: { backgroundColor: colors.primary },
    bigBtnText: { color: colors.white },
    outlineBtn: { borderColor: colors.border },
    outlineBtnText: { color: colors.primary },
    breathLabel: { color: colors.text },
    breathCounter: { color: colors.textSecondary },
    groundNumber: { color: colors.primary },
    groundSense: { color: colors.textSecondary },
    completeBadge: { backgroundColor: colors.secondary },
    timerStage: { backgroundColor: colors.surface, borderColor: colors.border },
    timerCount: { color: colors.text },
    presetChip: { borderColor: colors.border, backgroundColor: colors.surface },
    presetChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    presetText: { color: colors.text },
    presetTextActive: { color: colors.white },
  });

type IoniconName = keyof typeof Ionicons.glyphMap;

interface Tool {
  id: "breathing" | "grounding" | "bilateral" | "timer";
  title: string;
  blurb: string;
  evidence: string;
  icon: IoniconName;
  color: string;
  bg: string;
}

const TOOLS: Tool[] = [
  {
    id: "breathing",
    title: "Box Breathing",
    blurb: "Slow, paced 4-4-4-4 breath cycle to calm the body.",
    evidence: "Stanford 2023 - Cyclic Sighing study, Cell Reports Medicine.",
    icon: "leaf",
    color: "#30D158",
    bg: "rgba(48,209,88,0.14)",
  },
  {
    id: "grounding",
    title: "5-4-3-2-1 Grounding",
    blurb:
      "Notice 5 things you see, 4 you feel, 3 you hear, 2 you smell, 1 you taste.",
    evidence: "VA / National Center for PTSD - sensory grounding for anxiety.",
    icon: "eye",
    color: "#007AFF",
    bg: "rgba(0,122,255,0.12)",
  },
  {
    id: "bilateral",
    title: "Bilateral Tap",
    blurb:
      "Gentle alternating left-right rhythm to settle your nervous system.",
    evidence: "Adapted from EMDR (Shapiro) & Butterfly Hug (Artigas & Jarero).",
    icon: "swap-horizontal",
    color: "#BF5AF2",
    bg: "rgba(191,90,242,0.14)",
  },
  {
    id: "timer",
    title: "Quiet Timer",
    blurb: "A visual countdown to manage transitions, breaks, or focus.",
    evidence: "Visual schedules reduce transition anxiety (autism / ADHD).",
    icon: "timer",
    color: "#FF9F0A",
    bg: "rgba(255,159,10,0.14)",
  },
];

export default function WellbeingScreen() {
  const styles = useStyles();

  const [active, setActive] = useState<Tool["id"] | null>(null);
  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);

  const open = useCallback((id: Tool["id"]) => {
    Haptics.selectionAsync();
    setActive(id);
  }, []);

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom"]}
    >
      <NavBar title="Wellbeing" />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        <Text
          style={[styles.heading, themed.heading]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Tools to feel calmer
        </Text>
        <Text
          style={[styles.subheading, themed.subheading]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Each tool is backed by published research. Pick whatever feels right
          today.
        </Text>

        {TOOLS.map((tool) => (
          <ToolCard key={tool.id} tool={tool} onPress={() => open(tool.id)} />
        ))}

        <Text
          style={[styles.disclaimer, themed.disclaimer]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          These tools support self-regulation. They do not replace professional
          therapy. If you are in crisis, open More → Emergency or call
          Lifeline 13 11 14.
        </Text>
      </ScrollView>

      {/* Per-tool fullscreen sheets */}
      <Modal
        visible={active === "breathing"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActive(null)}
      >
        <BoxBreathingSession onClose={() => setActive(null)} />
      </Modal>
      <Modal
        visible={active === "grounding"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActive(null)}
      >
        <GroundingSession onClose={() => setActive(null)} />
      </Modal>
      <Modal
        visible={active === "bilateral"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActive(null)}
      >
        <BilateralSession onClose={() => setActive(null)} />
      </Modal>
      <Modal
        visible={active === "timer"}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setActive(null)}
      >
        <QuietTimerSession onClose={() => setActive(null)} />
      </Modal>
    </SafeAreaView>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────
function ToolCard({ tool, onPress }: { tool: Tool; onPress: () => void }) {
  const styles = useStyles();

  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  const onIn = () => {
    if (reduceMotion) {
      scale.setValue(0.97);
      return;
    }
    Animated.spring(scale, {
      toValue: 0.97,
      useNativeDriver: true,
      damping: 14,
    }).start();
  };
  const onOut = () => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 14,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        style={[styles.card, themed.card]}
        onPress={onPress}
        onPressIn={onIn}
        onPressOut={onOut}
        activeOpacity={0.9}
        accessibilityRole="button"
        accessibilityLabel={tool.title}
        accessibilityHint={tool.blurb}
      >
        <View style={[styles.cardIcon, { backgroundColor: tool.bg }]}>
          <Ionicons name={tool.icon} size={26} color={tool.color} />
        </View>
        <View style={{ flex: 1 }}>
          <Text
            style={[styles.cardTitle, themed.cardTitle]}
            numberOfLines={1}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {tool.title}
          </Text>
          <Text
            style={[styles.cardBlurb, themed.cardBlurb]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {tool.blurb}
          </Text>
          <Text
            style={[styles.cardEvidence, themed.cardEvidence]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {tool.evidence}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Box Breathing ────────────────────────────────────────────────────
const BREATH_STEPS: { label: string; seconds: number; scale: number }[] = [
  { label: "Breathe in", seconds: 4, scale: 1.45 },
  { label: "Hold", seconds: 4, scale: 1.45 },
  { label: "Breathe out", seconds: 4, scale: 0.75 },
  { label: "Hold", seconds: 4, scale: 0.75 },
];

function BoxBreathingSession({ onClose }: { onClose: () => void }) {
  const styles = useStyles();

  const [stepIndex, setStepIndex] = useState(0);
  const [cycles, setCycles] = useState(0);
  const [running, setRunning] = useState(false);
  const breath = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);

  const step = BREATH_STEPS[stepIndex];

  // Drive the animation + advance to next step.
  useEffect(() => {
    if (!running) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    if (reduceMotion) {
      breath.setValue(step.scale);
    } else {
      Animated.timing(breath, {
        toValue: step.scale,
        duration: step.seconds * 1000,
        easing: Easing.inOut(Easing.quad),
        useNativeDriver: true,
      }).start();
    }
    timerRef.current = setTimeout(() => {
      setStepIndex((i) => {
        const next = (i + 1) % BREATH_STEPS.length;
        if (next === 0) setCycles((c) => c + 1);
        return next;
      });
    }, step.seconds * 1000);

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [running, stepIndex, step.scale, step.seconds, breath, reduceMotion]);

  const start = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    setStepIndex(0);
    setCycles(0);
    setRunning(true);
  };
  const stop = () => {
    setRunning(false);
    if (timerRef.current) clearTimeout(timerRef.current);
    breath.stopAnimation();
    breath.setValue(1);
  };

  return (
    <SafeAreaView style={[styles.session, themed.session]}>
      <SheetGrabber />
      <SessionHeader
        title="Box Breathing"
        onClose={() => {
          stop();
          onClose();
        }}
      />
      <View style={styles.sessionBody}>
        <View style={styles.breathStage}>
          <Animated.View
            style={[styles.breathCircle, { transform: [{ scale: breath }] }]}
          />
          <Text
            style={[styles.breathLabel, themed.breathLabel]}
            maxFontSizeMultiplier={1.4}
          >
            {running ? step.label : "Tap Start"}
          </Text>
          {running && (
            <Text
              style={[styles.breathCounter, themed.breathCounter]}
              maxFontSizeMultiplier={1.2}
            >
              Cycle {cycles + 1}
            </Text>
          )}
        </View>
        <Text
          style={[styles.sessionHint, themed.sessionHint]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          4 seconds in · 4 hold · 4 out · 4 hold. Aim for 5 minutes.
        </Text>
        <TouchableOpacity
          style={[
            styles.bigBtn,
            themed.bigBtn,
            running && { backgroundColor: colors.danger },
          ]}
          onPress={running ? stop : start}
          accessibilityRole="button"
          accessibilityLabel={
            running ? "Stop breathing exercise" : "Start breathing exercise"
          }
        >
          <Ionicons
            name={running ? "stop" : "play"}
            size={22}
            color={colors.white}
          />
          <Text
            style={[styles.bigBtnText, themed.bigBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {running ? "Stop" : "Start"}
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

// ─── 5-4-3-2-1 Grounding ──────────────────────────────────────────────
const GROUND_STEPS: { count: number; sense: string; prompt: string }[] = [
  {
    count: 5,
    sense: "see",
    prompt: "Look around. Name 5 things you can see right now.",
  },
  {
    count: 4,
    sense: "feel",
    prompt:
      "Notice 4 things you can feel - your feet, the chair, your clothes.",
  },
  {
    count: 3,
    sense: "hear",
    prompt: "Listen for 3 sounds - close or far away.",
  },
  {
    count: 2,
    sense: "smell",
    prompt: "Notice 2 things you can smell - or 2 smells you like.",
  },
  {
    count: 1,
    sense: "taste",
    prompt: "Notice 1 thing you can taste - or 1 taste you enjoy.",
  },
];

function GroundingSession({ onClose }: { onClose: () => void }) {
  const styles = useStyles();

  const [idx, setIdx] = useState(0);
  const [tally, setTally] = useState(0);
  const step = GROUND_STEPS[idx];
  const fade = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);

  const next = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
    if (tally + 1 < step.count) {
      setTally((t) => t + 1);
      return;
    }
    if (idx + 1 >= GROUND_STEPS.length) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
      setIdx(GROUND_STEPS.length); // completion sentinel
      return;
    }
    if (reduceMotion) {
      setIdx((i) => i + 1);
      setTally(0);
    } else {
      Animated.sequence([
        Animated.timing(fade, {
          toValue: 0,
          duration: 180,
          useNativeDriver: true,
        }),
        Animated.timing(fade, {
          toValue: 1,
          duration: 240,
          useNativeDriver: true,
        }),
      ]).start();
      setTimeout(() => {
        setIdx((i) => i + 1);
        setTally(0);
      }, 180);
    }
  };

  const restart = () => {
    setIdx(0);
    setTally(0);
  };

  if (idx >= GROUND_STEPS.length) {
    return (
      <SafeAreaView style={[styles.session, themed.session]}>
        <SheetGrabber />
        <SessionHeader title="5-4-3-2-1 Grounding" onClose={onClose} />
        <View style={styles.sessionBody}>
          <View style={[styles.completeBadge, themed.completeBadge]}>
            <Ionicons name="checkmark" size={48} color={colors.white} />
          </View>
          <Text
            style={[styles.sessionH1, themed.sessionH1]}
            maxFontSizeMultiplier={1.6}
          >
            You did it.
          </Text>
          <Text
            style={[styles.sessionHint, themed.sessionHint]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Take a slow breath. You can do this any time you feel overwhelmed.
          </Text>
          <TouchableOpacity
            style={[styles.bigBtn, themed.bigBtn]}
            onPress={restart}
            accessibilityRole="button"
            accessibilityLabel="Start again"
          >
            <Ionicons name="refresh" size={22} color={colors.white} />
            <Text
              style={[styles.bigBtnText, themed.bigBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Start Again
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.outlineBtn, themed.outlineBtn]}
            onPress={onClose}
          >
            <Text
              style={[styles.outlineBtnText, themed.outlineBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Done
            </Text>
          </TouchableOpacity>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.session, themed.session]}>
      <SheetGrabber />
      <SessionHeader title="5-4-3-2-1 Grounding" onClose={onClose} />
      <Animated.View style={[styles.sessionBody, { opacity: fade }]}>
        <View style={styles.groundCount}>
          <Text
            style={[styles.groundNumber, themed.groundNumber]}
            maxFontSizeMultiplier={1.4}
          >
            {step.count - tally}
          </Text>
          <Text
            style={[styles.groundSense, themed.groundSense]}
            maxFontSizeMultiplier={1.4}
          >
            things you can {step.sense}
          </Text>
        </View>
        <Text
          style={[styles.sessionPrompt, themed.sessionPrompt]}
          maxFontSizeMultiplier={1.6}
        >
          {step.prompt}
        </Text>

        <TouchableOpacity
          style={[styles.bigBtn, themed.bigBtn]}
          onPress={next}
          accessibilityRole="button"
          accessibilityLabel={`Mark one thing I can ${step.sense}`}
        >
          <Ionicons name="checkmark-circle" size={22} color={colors.white} />
          <Text
            style={[styles.bigBtnText, themed.bigBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Got One
          </Text>
        </TouchableOpacity>

        <Text
          style={[styles.sessionHint, themed.sessionHint]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Step {idx + 1} of {GROUND_STEPS.length} · {step.count - tally} left
        </Text>
      </Animated.View>
    </SafeAreaView>
  );
}

// ─── Bilateral Tap ────────────────────────────────────────────────────
function BilateralSession({ onClose }: { onClose: () => void }) {
  const styles = useStyles();

  const [running, setRunning] = useState(false);
  const [side, setSide] = useState<"L" | "R">("L");
  const left = useRef(new Animated.Value(0.5)).current;
  const right = useRef(new Animated.Value(0.5)).current;
  const reduceMotion = useReduceMotion();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setSide((s) => {
        const next: "L" | "R" = s === "L" ? "R" : "L";
        const target = next === "L" ? left : right;
        const other = next === "L" ? right : left;
        if (reduceMotion) {
          target.setValue(1);
          other.setValue(0.4);
        } else {
          Animated.parallel([
            Animated.timing(target, {
              toValue: 1,
              duration: 250,
              useNativeDriver: true,
            }),
            Animated.timing(other, {
              toValue: 0.4,
              duration: 250,
              useNativeDriver: true,
            }),
          ]).start();
        }
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
        if (Platform.OS === "android") Vibration.vibrate(40);
        return next;
      });
    }, 800);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running, left, right, reduceMotion]);

  const start = () => {
    setRunning(true);
  };
  const stop = () => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    left.setValue(0.5);
    right.setValue(0.5);
  };

  return (
    <SafeAreaView style={[styles.session, themed.session]}>
      <SheetGrabber />
      <SessionHeader
        title="Bilateral Tap"
        onClose={() => {
          stop();
          onClose();
        }}
      />
      <View style={styles.sessionBody}>
        <View style={styles.bilateralStage}>
          <Animated.View
            style={[
              styles.bilateralOrb,
              { opacity: left, backgroundColor: "#BF5AF2" },
            ]}
          />
          <Animated.View
            style={[
              styles.bilateralOrb,
              { opacity: right, backgroundColor: "#5E5CE6" },
            ]}
          />
        </View>
        <Text
          style={[styles.sessionPrompt, themed.sessionPrompt]}
          maxFontSizeMultiplier={1.4}
        >
          {running
            ? `Follow the rhythm: ${side === "L" ? "Left" : "Right"}`
            : "Watch the orbs and breathe slowly with the rhythm."}
        </Text>
        <TouchableOpacity
          style={[
            styles.bigBtn,
            themed.bigBtn,
            running && { backgroundColor: colors.danger },
          ]}
          onPress={running ? stop : start}
          accessibilityRole="button"
          accessibilityLabel={running ? "Stop" : "Start bilateral tap"}
        >
          <Ionicons
            name={running ? "stop" : "play"}
            size={22}
            color={colors.white}
          />
          <Text
            style={[styles.bigBtnText, themed.bigBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {running ? "Stop" : "Start"}
          </Text>
        </TouchableOpacity>
        <Text
          style={[styles.sessionHint, themed.sessionHint]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Tip: You can also tap your own knees gently in time with the orbs.
        </Text>
      </View>
    </SafeAreaView>
  );
}

// ─── Quiet Timer (visual schedule) ────────────────────────────────────
const TIMER_PRESETS = [1, 2, 5, 10, 15, 20];

function QuietTimerSession({ onClose }: { onClose: () => void }) {
  const styles = useStyles();

  const [minutes, setMinutes] = useState(5);
  const [remaining, setRemaining] = useState(0);
  const [running, setRunning] = useState(false);
  const sweep = useRef(new Animated.Value(0)).current;
  const reduceMotion = useReduceMotion();
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);

  const start = useCallback(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    const total = minutes * 60;
    setRemaining(total);
    setRunning(true);
    sweep.setValue(0);
    if (!reduceMotion) {
      Animated.timing(sweep, {
        toValue: 1,
        duration: total * 1000,
        easing: Easing.linear,
        useNativeDriver: false,
      }).start();
    }
  }, [minutes, sweep, reduceMotion]);

  const stop = useCallback(() => {
    setRunning(false);
    if (intervalRef.current) clearInterval(intervalRef.current);
    sweep.stopAnimation();
    sweep.setValue(0);
    setRemaining(0);
  }, [sweep]);

  useEffect(() => {
    if (!running) return;
    intervalRef.current = setInterval(() => {
      setRemaining((r) => {
        if (r <= 1) {
          if (intervalRef.current) clearInterval(intervalRef.current);
          setRunning(false);
          Haptics.notificationAsync(
            Haptics.NotificationFeedbackType.Success,
          ).catch(() => {});
          if (Platform.OS === "android") Vibration.vibrate([0, 250, 200, 250]);
          return 0;
        }
        return r - 1;
      });
    }, 1000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [running]);

  const widthInterpolate = sweep.interpolate({
    inputRange: [0, 1],
    outputRange: ["100%", "0%"],
  });

  const mm = Math.floor(remaining / 60)
    .toString()
    .padStart(2, "0");
  const ss = Math.floor(remaining % 60)
    .toString()
    .padStart(2, "0");

  return (
    <SafeAreaView style={[styles.session, themed.session]}>
      <SheetGrabber />
      <SessionHeader
        title="Quiet Timer"
        onClose={() => {
          stop();
          onClose();
        }}
      />
      <View style={styles.sessionBody}>
        <View style={[styles.timerStage, themed.timerStage]}>
          <Animated.View
            style={[styles.timerSweep, { width: widthInterpolate }]}
          />
          <Text
            style={[styles.timerCount, themed.timerCount]}
            maxFontSizeMultiplier={1.4}
          >
            {running ? `${mm}:${ss}` : `${minutes} min`}
          </Text>
        </View>
        {!running && (
          <View style={styles.presetRow}>
            {TIMER_PRESETS.map((m) => (
              <TouchableOpacity
                key={m}
                style={[
                  styles.presetChip,
                  themed.presetChip,
                  minutes === m && [
                    styles.presetChipActive,
                    themed.presetChipActive,
                  ],
                ]}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setMinutes(m);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: minutes === m }}
                accessibilityLabel={`${m} minutes`}
              >
                <Text
                  style={[
                    styles.presetText,
                    themed.presetText,
                    minutes === m && [
                      styles.presetTextActive,
                      themed.presetTextActive,
                    ],
                  ]}
                  maxFontSizeMultiplier={1.3}
                >
                  {m}m
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        )}
        <TouchableOpacity
          style={[
            styles.bigBtn,
            themed.bigBtn,
            running && { backgroundColor: colors.danger },
          ]}
          onPress={running ? stop : start}
          accessibilityRole="button"
          accessibilityLabel={running ? "Stop timer" : "Start timer"}
        >
          <Ionicons
            name={running ? "stop" : "play"}
            size={22}
            color={colors.white}
          />
          <Text
            style={[styles.bigBtnText, themed.bigBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {running ? "Stop" : "Start"}
          </Text>
        </TouchableOpacity>
        <Text
          style={[styles.sessionHint, themed.sessionHint]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          The bar shrinks visually so you (or your support worker) can see how
          long is left without reading numbers.
        </Text>
      </View>
    </SafeAreaView>
  );
}

// ─── Shared session header ────────────────────────────────────────────
function SessionHeader({
  title,
  onClose,
}: {
  title: string;
  onClose: () => void;
}) {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  return (
    <View style={[styles.sessionHeader, themed.sessionHeader]}>
      <Text
        style={[styles.sessionTitle, themed.sessionTitle]}
        accessibilityRole="header"
        maxFontSizeMultiplier={1.4}
      >
        {title}
      </Text>
      <TouchableOpacity
        onPress={onClose}
        style={styles.closeBtn}
        accessibilityRole="button"
        accessibilityLabel="Close"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="close" size={22} color={colors.text} />
      </TouchableOpacity>
    </View>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },

        scroll: { padding: Spacing.md, paddingBottom: 140 },
        heading: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginBottom: Spacing.xs,
        },
        subheading: {
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          lineHeight: 22,
          marginBottom: Spacing.lg,
        },

        card: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.md,
          backgroundColor: colors.surface,
          borderRadius: Radius.card,
          padding: Spacing.md,
          marginBottom: Spacing.sm,
          minHeight: MIN_TOUCH_TARGET + 24,
          ...Shadow.sm,
        },
        cardIcon: {
          width: 48,
          height: 48,
          borderRadius: 14,
          justifyContent: "center",
          alignItems: "center",
        },
        cardTitle: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        cardBlurb: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          marginTop: 2,
          lineHeight: 18,
        },
        cardEvidence: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          color: colors.textMuted,
          marginTop: 4,
          fontStyle: "italic",
        },

        disclaimer: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          color: colors.textMuted,
          lineHeight: 18,
          paddingHorizontal: Spacing.sm,
          paddingTop: Spacing.lg,
          textAlign: "center",
        },

        // ── Session common ───────────────────────────────────────
        session: { flex: 1, backgroundColor: colors.background },
        sessionHeader: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          paddingHorizontal: Spacing.md,
          paddingVertical: Spacing.sm,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.separator,
          backgroundColor: colors.surface,
        },
        sessionTitle: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        closeBtn: {
          width: MIN_TOUCH_TARGET,
          height: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "flex-end",
        },
        sessionBody: {
          flex: 1,
          padding: Spacing.lg,
          alignItems: "center",
          justifyContent: "center",
          gap: Spacing.lg,
        },
        sessionH1: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
          textAlign: "center",
        },
        sessionPrompt: {
          fontSize: FontSize.xl,
          fontFamily: Fonts.semibold,
          color: colors.text,
          textAlign: "center",
          lineHeight: 28,
          paddingHorizontal: Spacing.sm,
        },
        sessionHint: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          textAlign: "center",
          lineHeight: 20,
        },

        bigBtn: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: Spacing.sm,
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          paddingHorizontal: Spacing.xl,
          height: 56,
          minWidth: 200,
          ...Shadow.md,
        },
        bigBtnText: {
          color: colors.white,
          fontFamily: Fonts.bold,
          fontSize: FontSize.lg,
        },
        outlineBtn: {
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.lg,
          paddingHorizontal: Spacing.xl,
          height: 48,
          justifyContent: "center",
          alignItems: "center",
        },
        outlineBtnText: {
          color: colors.primary,
          fontFamily: Fonts.semibold,
          fontSize: FontSize.md,
        },

        // ── Box breathing ────────────────────────────────────────
        breathStage: {
          width: 260,
          height: 260,
          alignItems: "center",
          justifyContent: "center",
        },
        breathCircle: {
          position: "absolute",
          width: 160,
          height: 160,
          borderRadius: 80,
          backgroundColor: "rgba(48,209,88,0.16)",
          borderWidth: 2,
          borderColor: "#30D158",
        },
        breathLabel: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        breathCounter: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          marginTop: Spacing.xs,
        },

        // ── Grounding ────────────────────────────────────────────
        groundCount: { alignItems: "center", gap: 4 },
        groundNumber: {
          fontSize: 96,
          fontFamily: Fonts.heavy,
          color: colors.primary,
          lineHeight: 110,
        },
        groundSense: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.semibold,
          color: colors.textSecondary,
          textTransform: "lowercase",
        },
        completeBadge: {
          width: 96,
          height: 96,
          borderRadius: 48,
          backgroundColor: colors.secondary,
          justifyContent: "center",
          alignItems: "center",
          ...Shadow.lg,
        },

        // ── Bilateral ────────────────────────────────────────────
        bilateralStage: {
          flexDirection: "row",
          justifyContent: "space-between",
          width: "100%",
          paddingHorizontal: Spacing.lg,
        },
        bilateralOrb: {
          width: 120,
          height: 120,
          borderRadius: 60,
          ...Shadow.md,
        },

        // ── Timer ────────────────────────────────────────────────
        timerStage: {
          width: "100%",
          height: 120,
          borderRadius: Radius.card,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: "hidden",
          justifyContent: "center",
          alignItems: "center",
          ...Shadow.sm,
        },
        timerSweep: {
          position: "absolute",
          left: 0,
          top: 0,
          bottom: 0,
          backgroundColor: "rgba(255,159,10,0.20)",
        },
        timerCount: {
          fontSize: 56,
          fontFamily: Fonts.heavy,
          color: colors.text,
        },
        presetRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: Spacing.sm,
          justifyContent: "center",
        },
        presetChip: {
          borderRadius: Radius.full,
          borderWidth: 1.5,
          borderColor: colors.border,
          paddingHorizontal: Spacing.md,
          height: 40,
          justifyContent: "center",
          backgroundColor: colors.surface,
          minWidth: 56,
          alignItems: "center",
        },
        presetChipActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        presetText: {
          fontFamily: Fonts.semibold,
          fontSize: FontSize.md,
          color: colors.text,
        },
        presetTextActive: { color: colors.white },
      }),
    [colors],
  );
}
