import SymbolImage from "@/components/SymbolImage";
import SpeechRateButton from "@/components/SpeechRateButton";
import AutoCorrectHint from "@/components/AutoCorrectHint";
import SuggestionStrip from "@/components/SuggestionStrip";
import {
  Fonts,
  FontSize,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { ensureVocabPackReady } from "@/lib/vocab/vocab-pack";
import { formatForNaturalSpeech } from "@/lib/speakNormalize";
import { getPredictions, type Prediction } from "@/lib/prediction";
import { applyAutoCorrectOnDelimiter } from "@/lib/autocorrect";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type IoniconName = keyof typeof Ionicons.glyphMap;

const QUICK_PHRASES: { text: string; icon: IoniconName }[] = [
  { text: "I need help", icon: "hand-right" },
  { text: "Please wait", icon: "time" },
  { text: "Yes please", icon: "checkmark-circle" },
  { text: "No thank you", icon: "close-circle" },
  { text: "I feel sick", icon: "thermometer" },
  { text: "Call my carer", icon: "call" },
  { text: "I need a break", icon: "pause-circle" },
  { text: "I am in pain", icon: "medkit" },
];

// ─── ActionPill - shared premium pill button (Clear / Speak / Stop) ────────────

function ActionPill({
  label,
  iconName,
  variant,
  disabled,
  onPress,
  skipAnim,
  colors,
  glowOpacity,
  glowScale,
  showGlow,
}: {
  label: string;
  iconName: keyof typeof Ionicons.glyphMap;
  variant: "clear" | "speak" | "stop";
  disabled?: boolean;
  onPress: () => void;
  skipAnim: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  glowOpacity?: Animated.AnimatedInterpolation<number>;
  glowScale?: Animated.AnimatedInterpolation<number>;
  showGlow?: boolean;
}) {
  const pressAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const handleIn = () => {
    if (disabled) return;
    if (skipAnim) {
      pressAnim.setValue(1);
      scaleAnim.setValue(0.96);
      return;
    }
    Animated.parallel([
      Animated.timing(pressAnim, {
        toValue: 1,
        duration: 90,
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 0.96,
        useNativeDriver: true,
        damping: 14,
        stiffness: 320,
      }),
    ]).start();
  };
  const handleOut = () => {
    if (skipAnim) {
      pressAnim.setValue(0);
      scaleAnim.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.timing(pressAnim, {
        toValue: 0,
        duration: 220,
        useNativeDriver: false,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        useNativeDriver: true,
        damping: 14,
        stiffness: 320,
      }),
    ]).start();
  };

  // Visual config by variant
  const RED = "#FF3B30";
  const ACTION = colors.primary; // main CTA = primary brand colour
  const ACTION_DARK = colors.primaryDark;

  let bg: Animated.AnimatedInterpolation<string> | string;
  let borderColor: string;
  let restColor: string;
  let pressedColor: string;
  let useShadow = true;

  if (variant === "clear") {
    const restBg = "rgba(255,59,48,0.14)";
    bg = pressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [restBg, RED],
    });
    borderColor = disabled ? colors.border : RED;
    restColor = disabled ? colors.textMuted : RED;
    pressedColor = "#ffffff";
    useShadow = false;
  } else if (variant === "speak") {
    bg = pressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [ACTION, ACTION_DARK],
    });
    borderColor = "transparent";
    restColor = "#ffffff";
    pressedColor = "#ffffff";
  } else {
    bg = pressAnim.interpolate({
      inputRange: [0, 1],
      outputRange: [RED, "#D32A22"],
    });
    borderColor = "transparent";
    restColor = "#ffffff";
    pressedColor = "#ffffff";
  }

  const contentColor = pressAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [restColor, pressedColor],
  });

  return (
    <Animated.View
      style={[styles.pillWrap, { transform: [{ scale: scaleAnim }] }]}
    >
      {showGlow && glowOpacity && glowScale && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: "absolute",
            top: -10,
            bottom: -10,
            left: -10,
            right: -10,
            borderRadius: 999,
            backgroundColor: RED,
            opacity: glowOpacity,
            transform: [{ scale: glowScale }],
          }}
        />
      )}
      <Animated.View
        style={[
          styles.pill,
          useShadow && Shadow.md,
          { backgroundColor: bg, borderColor },
        ]}
      >
        <TouchableOpacity
          onPress={onPress}
          onPressIn={handleIn}
          onPressOut={handleOut}
          disabled={disabled}
          activeOpacity={1}
          style={styles.pillInner}
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          <View style={styles.pillContent}>
            <Ionicons name={iconName} size={20} color={restColor} />
            <Animated.Text style={[styles.pillText, { color: contentColor }]}>
              {label}
            </Animated.Text>
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

export default function KeyboardScreen() {
  const [text, setText] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [scanMode, setScanMode] = useState(false);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  // #12 Personal phrase history from communication_logs
  const [personalPhrases, setPersonalPhrases] = useState<string[]>([]);
  const [personalWordHistory, setPersonalWordHistory] = useState<string[]>([]);
  const [lastAutoCorrect, setLastAutoCorrect] = useState<{
    originalText: string;
    correctedText: string;
    replacement: {
      original: string;
      corrected: string;
      start: number;
      end: number;
    };
    alternatives: string[];
  } | null>(null);
  const inputRef = useRef<TextInput>(null);
  const speakScale = useRef(new Animated.Value(1)).current;
  const speakGlow = useRef(new Animated.Value(0)).current;
  const glowAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  const speak = useAppStore((s) => s.speak);
  const isSpeaking = useAppStore((s) => s.isSpeaking);
  const stop = useAppStore((s) => s.stop);
  const append = useAppStore((s) => s.append);
  const session = useAppStore((s) => s.session);
  const logEnabled = useAppStore((s) => s.communicationLoggingEnabled);
  const userReduceMotion = useAppStore((s) => s.reduceMotionEnabled);
  const currentEmotion = useAppStore((s) => s.currentEmotion);
  const osReduceMotion = useReduceMotion();
  const skipAnim = osReduceMotion || userReduceMotion;
  const { colors } = useTheme();

  // #12 Load personal phrases from the last 30 days of communication history
  const loadPersonalPhrases = useCallback(async () => {
    if (!session?.user.id || !logEnabled) return;
    try {
      const since = new Date(
        Date.now() - 30 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const { data } = await supabase
        .from("communication_logs")
        .select("utterance")
        .eq("user_id", session.user.id)
        .gte("timestamp", since)
        .order("timestamp", { ascending: false })
        .limit(300);
      if (!data) return;
      // Count multi-word phrase frequencies (single words handled by WORD_SUGGESTIONS)
      const freq: Record<string, number> = {};
      for (const { utterance } of data) {
        const trimmed = utterance.trim();
        if (trimmed.split(/\s+/).length >= 2) {
          freq[trimmed] = (freq[trimmed] ?? 0) + 1;
        }
      }
      const top = Object.entries(freq)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 12)
        .map(([phrase]) => phrase);
      setPersonalPhrases(top);
    } catch {
      /* non-fatal */
    }
  }, [session?.user.id, logEnabled]);

  useEffect(() => {
    loadPersonalPhrases();
  }, [loadPersonalPhrases]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    void ensureVocabPackReady({ userId });
  }, [session?.user?.id]);

  // ── Load flat personal word history for the prediction engine ────────────
  useEffect(() => {
    if (!session?.user.id || !logEnabled) return;
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    supabase
      .from("communication_logs")
      .select("utterance")
      .eq("user_id", session.user.id)
      .gte("timestamp", since)
      .limit(500)
      .then(({ data }) => {
        if (!data) return;
        const words: string[] = [];
        for (const { utterance } of data)
          words.push(...utterance.trim().split(/\s+/));
        setPersonalWordHistory(words);
      });
  }, [session?.user.id, logEnabled]);

  const handleTextChange = useCallback((nextText: string) => {
    const correction = applyAutoCorrectOnDelimiter(nextText);
    if (correction.applied && correction.replacement) {
      setText(correction.text);
      setLastAutoCorrect({
        originalText: nextText,
        correctedText: correction.text,
        replacement: correction.replacement,
        alternatives: correction.alternatives,
      });
      return;
    }
    setText(nextText);
    setLastAutoCorrect((prev) =>
      prev && nextText === prev.correctedText ? prev : null,
    );
  }, []);

  // ── Recompute predictions whenever text changes ───────────────────────────
  useEffect(() => {
    const trimmed = text.trim();
    if (!trimmed) {
      setPredictions([]);
      setLastAutoCorrect(null);
      return;
    }
    const words = trimmed.split(/\s+/).filter(Boolean);
    const generated = getPredictions(words, {
      emotion: currentEmotion,
      personalHistory: personalWordHistory,
    });
    const correctionSuggestions =
      lastAutoCorrect && text === lastAutoCorrect.correctedText
        ? [
            lastAutoCorrect.replacement.original.toLowerCase(),
            ...lastAutoCorrect.alternatives,
          ]
            .filter(
              (candidate) =>
                candidate.toLowerCase() !==
                lastAutoCorrect.replacement.corrected.toLowerCase(),
            )
            .slice(0, 3)
            .map((candidate, index) => ({
              text: candidate,
              mode: "next-word" as const,
              score: 1.3 - index * 0.1,
            }))
        : [];

    const deduped = [...correctionSuggestions, ...generated].filter(
      (item, index, arr) =>
        arr.findIndex((candidate) => candidate.text === item.text) === index,
    );
    setPredictions(deduped);
  }, [text, currentEmotion, personalWordHistory, lastAutoCorrect]);

  // Pulsing glow ring while speaking - kid-friendly cue, mirrors home screen.
  useEffect(() => {
    if (skipAnim || !isSpeaking) {
      glowAnimRef.current?.stop();
      speakGlow.setValue(0);
      return;
    }
    glowAnimRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(speakGlow, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(speakGlow, {
          toValue: 0,
          duration: 700,
          useNativeDriver: true,
        }),
      ]),
    );
    glowAnimRef.current.start();
    return () => {
      glowAnimRef.current?.stop();
      speakGlow.setValue(0);
    };
  }, [isSpeaking, skipAnim]);
  const speakGlowOpacity = speakGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.0, 0.35],
  });
  const speakGlowScale = speakGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.06],
  });

  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        largeTitle: { color: colors.text },
        inputCard: { backgroundColor: colors.surface },
        textInput: { color: colors.text },
        clearBtnText: { color: "#FF3B30" },
        clearBtnTextDisabled: { color: colors.textMuted },
        speakBtn: { backgroundColor: colors.secondary },
        speakBtnStop: { backgroundColor: colors.danger },
        speakBtnText: { color: colors.white },
        sectionHeader: { color: colors.textSecondary },
        phraseBtn: { backgroundColor: colors.surface },
        phraseText: { color: colors.text },
        scanRow: { backgroundColor: colors.surface },
        scanLabel: { color: colors.text },
        historyChip: { backgroundColor: colors.surface },
        historyText: { color: colors.textSecondary },
      }),
    [colors],
  );

  const handleAddToBoard = () => {
    const trimmed = text.trim();
    if (!trimmed) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push({ pathname: "/(aac)/cell-edit", params: { label: trimmed } });
  };

  const handleSpeak = async () => {
    if (!text.trim()) return;
    if (!skipAnim) {
      Animated.sequence([
        Animated.spring(speakScale, {
          toValue: 0.93,
          useNativeDriver: true,
          damping: 8,
        }),
        Animated.spring(speakScale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 8,
        }),
      ]).start();
    }
    if (isSpeaking) {
      stop();
      return;
    }
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    // Helper 12: insert prosody pauses in long sentences before TTS
    speak(formatForNaturalSpeech(text));
    if (!history.includes(text.trim()))
      setHistory((h) => [text.trim(), ...h].slice(0, 20));
    if (logEnabled && session?.user.id) {
      supabase
        .from("communication_logs")
        .insert({
          user_id: session.user.id,
          utterance: text,
          input_type: "keyboard",
        })
        .then(({ error }) => {
          if (error && __DEV__)
            console.warn("[comms-log] insert failed:", error.message);
        });
    }
  };

  const appendWord = (word: string) => {
    setText((t) => (t.trim() ? `${t.trim()} ${word}` : word));
    append(word);
  };

  /** Prediction strip: tap a next-word chip → append to input */
  const handlePredictionWord = (word: string) => {
    if (
      lastAutoCorrect &&
      text === lastAutoCorrect.correctedText &&
      lastAutoCorrect.alternatives.includes(word)
    ) {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      setText(
        `${text.slice(0, lastAutoCorrect.replacement.start)}${word}${text.slice(lastAutoCorrect.replacement.end)}`,
      );
      setLastAutoCorrect(null);
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    appendWord(word);
  };

  /**
   * Prediction strip: tap a sentence chip → replace whole input then speak.
   * On keyboard screen we replace the text (not bar) since the user is typing.
   */
  const handlePredictionSentence = (sentence: string) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    setText(sentence);
    speak(formatForNaturalSpeech(sentence));
  };

  const insertQuick = (phrase: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setText(phrase);
    speak(phrase);
  };

  return (
    <SafeAreaView style={[styles.container, themed.container]}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        keyboardVerticalOffset={0}
      >
        <TouchableWithoutFeedback onPress={Keyboard.dismiss} accessible={false}>
          <ScrollView
            style={{ flex: 1 }}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: Spacing.xxl,
              paddingTop: 5,
            }}
          >
            {/* Text Input Card */}
            <View style={[styles.inputCard, themed.inputCard]}>
              <TextInput
                ref={inputRef}
                style={[styles.textInput, themed.textInput]}
                value={text}
                onChangeText={handleTextChange}
                multiline
                placeholder="Type here to speak…"
                placeholderTextColor={colors.textMuted}
                returnKeyType="default"
                maxFontSizeMultiplier={1.4}
                accessibilityLabel="Text input"
                accessibilityHint="Type text then press Speak"
                accessibilityLiveRegion="polite"
              />
              {/* Prediction strip — replaces the old static word suggestion chips */}
              <SuggestionStrip
                predictions={predictions}
                visible={text.trim().length > 0}
                onWordTap={handlePredictionWord}
                onSentenceTap={handlePredictionSentence}
              />
              {lastAutoCorrect && text === lastAutoCorrect.correctedText && (
                <AutoCorrectHint
                  original={lastAutoCorrect.replacement.original}
                  onUndo={() => {
                    setText(lastAutoCorrect.originalText);
                    setLastAutoCorrect(null);
                  }}
                />
              )}
              {/* Action row */}
              <View style={styles.inputActions}>
                <ActionPill
                  variant="clear"
                  label="Clear"
                  iconName="close-circle"
                  disabled={!text}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                    setText("");
                  }}
                  skipAnim={skipAnim}
                  colors={colors}
                />
                {text.trim().length > 0 && (
                  <TouchableOpacity
                    style={[
                      styles.addBoardBtn,
                      {
                        borderColor: colors.primary + "55",
                        backgroundColor: colors.primary + "12",
                      },
                    ]}
                    onPress={handleAddToBoard}
                    accessibilityRole="button"
                    accessibilityLabel="Add typed text to your symbol board"
                  >
                    <Ionicons
                      name="add-circle-outline"
                      size={20}
                      color={colors.primary}
                    />
                    <Text
                      style={[styles.addBoardText, { color: colors.primary }]}
                      maxFontSizeMultiplier={MaxFontScale.compact}
                    >
                      Add
                    </Text>
                  </TouchableOpacity>
                )}
                {/* Speech rate — tap to cycle 1× / 1.5× / 0.5× */}
                <SpeechRateButton size={56} />
                <ActionPill
                  variant={isSpeaking ? "stop" : "speak"}
                  label={isSpeaking ? "Stop" : "Speak"}
                  iconName={isSpeaking ? "stop-circle" : "volume-high"}
                  onPress={handleSpeak}
                  skipAnim={skipAnim}
                  colors={colors}
                  glowOpacity={speakGlowOpacity}
                  glowScale={speakGlowScale}
                  showGlow={isSpeaking}
                />
              </View>
            </View>

            {/* Quick Phrase Grid */}
            <View style={styles.section}>
              <Text
                style={[styles.sectionHeader, themed.sectionHeader]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                QUICK PHRASES
              </Text>
              <View style={styles.phraseGrid}>
                {QUICK_PHRASES.map((item) => (
                  <TouchableOpacity
                    key={item.text}
                    style={[styles.phraseBtn, themed.phraseBtn]}
                    onPress={() => insertQuick(item.text)}
                    accessibilityRole="button"
                    accessibilityLabel={item.text}
                    accessibilityHint="Tap to speak this phrase immediately"
                  >
                    <SymbolImage
                      word={item.text}
                      fallbackIcon={item.icon}
                      fallbackColor={colors.primary}
                      size={56}
                    />
                    <Text
                      style={[styles.phraseText, themed.phraseText]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {item.text}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Scan Mode */}
            <View style={[styles.scanRow, themed.scanRow]}>
              <Ionicons
                name="scan"
                size={25}
                color={colors.primary}
                accessible={false}
                importantForAccessibility="no-hide-descendants"
              />
              <Text
                style={[styles.scanLabel, themed.scanLabel]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Switch Access (Scan Mode)
              </Text>
              <View
                style={{
                  marginBottom: 1,
                }}
              >
                <Switch
                  value={scanMode}
                  onValueChange={setScanMode}
                  thumbColor={colors.white}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  ios_backgroundColor={colors.border}
                  accessibilityRole="switch"
                  accessibilityLabel="Toggle scan mode for switch access"
                  accessibilityHint="Enables row-by-column scanning of the keyboard"
                  accessibilityState={{ checked: scanMode }}
                />
              </View>
            </View>

            {/* Recent history */}
            {history.length > 0 && (
              <View style={styles.section}>
                <Text
                  style={[styles.sectionHeader, themed.sectionHeader]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  RECENT
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    gap: Spacing.sm,
                    paddingHorizontal: Spacing.md,
                  }}
                >
                  {history.slice(0, 6).map((item) => (
                    <TouchableOpacity
                      key={item}
                      style={[styles.historyChip, themed.historyChip]}
                      onPress={() => setText(item)}
                      accessibilityRole="button"
                      accessibilityLabel={`Reuse: ${item}`}
                    >
                      <Text
                        style={[styles.historyText, themed.historyText]}
                        numberOfLines={1}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* #12 Personal phrases from communication history */}
            {personalPhrases.length > 0 && (
              <View style={styles.section}>
                <Text
                  style={[styles.sectionHeader, themed.sectionHeader]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  MY PHRASES
                </Text>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={{
                    gap: Spacing.sm,
                    paddingHorizontal: Spacing.md,
                  }}
                >
                  {personalPhrases.map((phrase) => (
                    <TouchableOpacity
                      key={phrase}
                      style={[
                        styles.historyChip,
                        themed.historyChip,
                        {
                          backgroundColor: colors.primaryLight,
                          borderWidth: 1,
                          borderColor: colors.primary + "40",
                        },
                      ]}
                      onPress={() => insertQuick(phrase)}
                      accessibilityRole="button"
                      accessibilityLabel={phrase}
                      accessibilityHint="Tap to speak this phrase"
                    >
                      <Ionicons
                        name="star"
                        size={11}
                        color={colors.primary}
                        style={{ marginRight: 4 }}
                        accessible={false}
                      />
                      <Text
                        style={[
                          styles.historyText,
                          { color: colors.primary, fontFamily: Fonts.semibold },
                        ]}
                        numberOfLines={1}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {phrase}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}
          </ScrollView>
        </TouchableWithoutFeedback>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  largeTitle: {
    fontSize: FontSize.display,
    fontFamily: Fonts.bold,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },

  // Input card
  inputCard: {
    borderRadius: Radius.card,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.md,
    ...Shadow.sm,
  },
  textInput: {
    minHeight: 100,
    maxHeight: 180,
    fontSize: FontSize.xl,
    fontFamily: Fonts.regular,
    lineHeight: 28,
    textAlignVertical: "top",
  },
  inputActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginTop: Spacing.sm,
  },
  addBoardBtn: {
    minHeight: 56,
    minWidth: 72,
    borderRadius: 28,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.sm,
    gap: 2,
  },
  addBoardText: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.bold,
  },
  autocorrectRow: {
    marginTop: 6,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: Spacing.sm,
  },
  autocorrectLabel: {
    flex: 1,
    fontSize: FontSize.xs,
    fontFamily: Fonts.medium,
  },
  autocorrectUndoBtn: {
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    justifyContent: "center",
    alignItems: "center",
  },
  autocorrectUndoText: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.semibold,
  },
  pillWrap: {
    flex: 1,
    height: 56,
  },
  pill: {
    flex: 1,
    height: 56,
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  pillInner: {
    flex: 1,
    height: 56,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: Spacing.md,
  },
  pillContent: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  pillText: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.md,
    letterSpacing: 0.2,
    textAlignVertical: "center",
    includeFontPadding: false,
  },

  // Sections
  section: { marginBottom: Spacing.md },
  sectionHeader: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.semibold,
    paddingHorizontal: Spacing.md + 4,
    paddingBottom: 10,
    letterSpacing: 1,
  },
  phraseGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: Spacing.md,
    gap: Spacing.sm,
  },
  phraseBtn: {
    width: "47%",
    borderRadius: Radius.lg,
    padding: Spacing.sm,
    minHeight: MIN_TOUCH_TARGET + 4,
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    ...Shadow.sm,
  },
  phraseEmoji: { fontSize: 28, lineHeight: 36 },
  phraseText: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.semibold,
    textAlign: "center",
  },

  // Scan
  scanRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    borderRadius: Radius.card,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.md,
    paddingHorizontal: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
    ...Shadow.sm,
  },
  scanLabel: { flex: 1, fontSize: FontSize.md, fontFamily: Fonts.medium },

  // History
  historyChip: {
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.md,
    minHeight: 40,
    justifyContent: "center",
    maxWidth: 200,
    ...Shadow.sm,
    flexDirection: "row",
    alignItems: "center",
  },
  historyText: { fontSize: FontSize.sm, fontFamily: Fonts.regular },
});
