/**
 * components/TalkSearch.tsx - TapTalk Symbol Search (Proloquo-style)
 *
 * Features:
 *  ① Full-screen modal (never a tiny bottom-sheet)
 *  ② Smart sentence prediction pills (type "angry" → "I am angry", etc.)
 *  ③ Phrase synthesis card — always visible when query has text:
 *       • "Hear it" → speaks the typed phrase immediately
 *       • "Add to Board" → saves a new cell to the current board
 *  ④ Animated entrance (spring slide-up + fade)
 *  ⑤ Idle-state quick-start word chips
 *  ⑥ All existing symbol search & speak-now behaviour preserved
 */

import AutoCorrectHint from "@/components/AutoCorrectHint";
import SymbolImage from "@/components/SymbolImage";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { getSearchCorrectedQuery } from "@/lib/autocorrect";
import { ensureDefaultBoard, isValidUUID } from "@/lib/boards";
import { invalidateOfflineSync } from "@/lib/offlineSyncDiff";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import { ensureVocabPackReady } from "@/lib/vocab/vocab-pack";
import { useAppStore } from "@/store/appStore";
import { Cell } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  Animated,
  FlatList,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// ─── Public types ─────────────────────────────────────────────────────────────

export interface TalkSearchResult {
  target: Cell;
  path: Cell[];
  breadcrumb: string;
}

interface TalkSearchProps {
  visible: boolean;
  onClose: () => void;
  onSelect: (result: TalkSearchResult) => void;
  /** Speaks a single symbol word and appends it to the sentence bar. */
  onSpeakNow?: (result: TalkSearchResult) => void;
  /** Speaks and appends a full predicted sentence (from sentence templates). */
  onSentencePrediction?: (sentence: string) => void;
  /** Speaks the raw typed phrase without saving it. */
  onSpeakPhrase?: (phrase: string) => void;
  /** Called after a phrase is saved, so the Talk screen can refresh cells. */
  onPhraseAdded?: () => void;
}

// ─── Sentence prediction templates ───────────────────────────────────────────

const SENTENCE_TEMPLATES: Record<string, string[]> = {
  angry: [
    "I am angry",
    "I feel angry",
    "I am very angry",
    "That made me angry",
    "Please stop making me angry",
  ],
  mad: ["I am mad", "I feel mad", "I am very mad", "That made me mad"],
  sad: [
    "I am sad",
    "I feel sad",
    "I am very sad",
    "I want a hug",
    "Please help me",
  ],
  upset: ["I am upset", "I feel upset", "That upset me", "I need to calm down"],
  happy: [
    "I am happy",
    "I feel happy",
    "I am very happy",
    "That makes me happy",
  ],
  excited: [
    "I am excited",
    "I feel excited",
    "I am very excited",
    "I cannot wait",
  ],
  scared: [
    "I am scared",
    "I feel scared",
    "I am frightened",
    "I need help",
    "Please stay with me",
  ],
  worried: [
    "I am worried",
    "I feel worried",
    "I am nervous",
    "I need reassurance",
  ],
  tired: [
    "I am tired",
    "I feel tired",
    "I need to rest",
    "I want to sleep",
    "I need a break",
  ],
  bored: [
    "I am bored",
    "I feel bored",
    "I want to do something",
    "I need something to do",
  ],
  hurt: [
    "I am hurt",
    "I feel hurt",
    "I am in pain",
    "I need help",
    "Please be gentle",
  ],
  sick: [
    "I feel sick",
    "I am not well",
    "I need help",
    "I need to lie down",
    "I feel unwell",
  ],
  fine: ["I am fine", "I feel fine", "I am okay", "Everything is okay"],
  okay: ["I am okay", "I feel okay", "Everything is okay", "I am doing okay"],
  hungry: [
    "I am hungry",
    "I want to eat",
    "I need food",
    "What is for lunch",
    "Can I have a snack",
  ],
  thirsty: [
    "I am thirsty",
    "I want water",
    "I want a drink",
    "Can I have water please",
  ],
  hot: [
    "I am hot",
    "I feel hot",
    "Can I have water",
    "Can we cool down",
    "I need to cool down",
  ],
  cold: [
    "I am cold",
    "I feel cold",
    "I need a blanket",
    "Can we go inside",
    "I need to warm up",
  ],
  pain: [
    "I am in pain",
    "It hurts",
    "I need help",
    "Please get a nurse",
    "My body hurts",
  ],
  headache: [
    "I have a headache",
    "My head hurts",
    "I need medicine",
    "I need to rest",
  ],
  toilet: [
    "I need the toilet",
    "I need the bathroom",
    "Bathroom please",
    "I need to go urgently",
  ],
  help: [
    "I need help",
    "Please help me",
    "Can you help me",
    "I cannot do this alone",
    "I need support",
  ],
  stop: [
    "Please stop",
    "I want to stop",
    "Stop that please",
    "I need a break",
    "That is enough",
  ],
  more: [
    "I want more",
    "More please",
    "Can I have more",
    "I need more time",
    "I want more help",
  ],
  finished: [
    "I am finished",
    "I am done",
    "All done",
    "I have finished",
    "That is complete",
  ],
  wait: [
    "Please wait",
    "I need a moment",
    "Give me a minute",
    "I am not ready yet",
  ],
  yes: [
    "Yes please",
    "Yes I want that",
    "Yes that is right",
    "Yes I agree",
    "Yes I understand",
  ],
  no: [
    "No thank you",
    "No I do not want that",
    "No stop please",
    "No that is wrong",
    "No I disagree",
  ],
  want: [
    "I want to go",
    "I want to eat",
    "I want help",
    "I want more",
    "I want to rest",
  ],
  need: [
    "I need help",
    "I need water",
    "I need to rest",
    "I need the toilet",
    "I need medicine",
  ],
  hello: [
    "Hello there",
    "Hello how are you",
    "Good to see you",
    "Hello I am happy to see you",
  ],
  bye: [
    "Goodbye",
    "See you later",
    "Bye bye",
    "I will miss you",
    "See you soon",
  ],
  please: [
    "Please help me",
    "Please stop",
    "Please wait",
    "Please be gentle",
    "Please listen",
    "Please come here",
    "Please listen to me",
  ],
  sorry: [
    "I am sorry",
    "I did not mean that",
    "I am very sorry",
    "Please forgive me",
  ],
  thankyou: [
    "Thank you",
    "Thank you so much",
    "Thank you for helping me",
    "I appreciate your help",
  ],
  love: [
    "I love you",
    "I love this",
    "I really love that",
    "I love spending time with you",
  ],
  like: [
    "I like this",
    "I really like that",
    "I do not like this",
    "I like you",
  ],
  play: [
    "I want to play",
    "Can we play",
    "Let us play outside",
    "I want to play a game",
  ],
  go: ["I want to go", "Let us go", "I need to go now", "I want to go home"],
  home: [
    "I want to go home",
    "Take me home",
    "I miss home",
    "I need to go home now",
  ],
  school: [
    "I need to go to school",
    "I am at school",
    "School is finished",
    "I do not want school today",
  ],
  eat: [
    "I want to eat",
    "I am hungry",
    "Can I eat something",
    "What can I eat",
  ],
  drink: [
    "I want a drink",
    "I am thirsty",
    "Can I have a drink",
    "I need water",
  ],
  sleep: [
    "I want to sleep",
    "I am tired",
    "I need to sleep now",
    "I cannot sleep",
  ],
  outside: [
    "I want to go outside",
    "Can we go outside",
    "I want fresh air",
    "Let us play outside",
  ],
  music: ["I want to listen to music", "Can we play music", "I like this song"],
  book: ["I want to read a book", "Can you read to me", "I like reading"],
  support: [
    "I need support",
    "I need my support worker",
    "Please get my support worker",
  ],
  medicine: [
    "I need my medicine",
    "It is time for medicine",
    "I forgot my medicine",
  ],
  doctor: [
    "I need a doctor",
    "I need to see a doctor",
    "Please call a doctor",
    "I need medical help",
  ],
  emergency: [
    "This is an emergency",
    "I need help now",
    "Please call for help",
    "Emergency please",
  ],
  come: [
    "Can you please come here",
    "Please come with me",
    "Come here please",
    "Can you come now",
  ],
  here: [
    "Can you please come here",
    "I am here",
    "Come here please",
    "Meet me here",
  ],
  can: [
    "Can you please come here",
    "Can you help me",
    "Can I have some water",
    "Can we go outside",
  ],
};

function findPredictionMatches(query: string): string[] {
  const q = query.trim().toLowerCase();
  if (!q || q.length < 2) return [];
  const results: string[] = [];
  const seen = new Set<string>();
  for (const [trigger, sentences] of Object.entries(SENTENCE_TEMPLATES)) {
    if (trigger.startsWith(q) || q.includes(trigger) || trigger.includes(q)) {
      for (const s of sentences) {
        if (!seen.has(s)) {
          seen.add(s);
          results.push(s);
        }
      }
    }
  }
  return results.slice(0, 6);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function getFolderIconName(cell: Cell): keyof typeof Ionicons.glyphMap {
  const raw = cell.emoji?.trim();
  if (raw?.startsWith("icon:")) {
    const icon = raw.slice("icon:".length).trim();
    if (icon in Ionicons.glyphMap)
      return icon as keyof typeof Ionicons.glyphMap;
  }
  return "folder";
}

function fuzzyMatch(label: string, query: string): boolean {
  const haystack = label.toLowerCase();
  const needle = query.trim().toLowerCase();
  if (!needle) return false;
  if (haystack.includes(needle)) return true;
  let nextIndex = 0;
  for (const char of needle) {
    nextIndex = haystack.indexOf(char, nextIndex);
    if (nextIndex === -1) return false;
    nextIndex += 1;
  }
  return true;
}

function buildPath(target: Cell, parentByBoard: Map<string, Cell>): Cell[] {
  const path: Cell[] = [];
  const seen = new Set<string>();
  let boardId: string | null = target.board_id;
  while (boardId && !seen.has(boardId)) {
    seen.add(boardId);
    const folder = parentByBoard.get(boardId);
    if (!folder) break;
    path.unshift(folder);
    boardId = folder.board_id;
  }
  return path;
}

function formatBreadcrumb(path: Cell[], target: Cell): string {
  const segments = [
    ...path.map((f) => f.label),
    target.sub_board_id ? `📁 ${target.label}` : target.label,
  ];
  return segments.join(" › ");
}

// ─── Sentence prediction pill ─────────────────────────────────────────────────

function PredictionPill({
  sentence,
  onPress,
  colors,
}: {
  sentence: string;
  onPress: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const scale = useRef(new Animated.Value(1)).current;
  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={() =>
          Animated.spring(scale, {
            toValue: 0.94,
            useNativeDriver: true,
            damping: 12,
            stiffness: 300,
          }).start()
        }
        onPressOut={() =>
          Animated.spring(scale, {
            toValue: 1,
            useNativeDriver: true,
            damping: 12,
            stiffness: 300,
          }).start()
        }
        activeOpacity={0.9}
        style={[
          pp.pill,
          {
            backgroundColor: colors.primary + "15",
            borderColor: colors.primary + "50",
          },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Sentence suggestion: ${sentence}. Tap to speak and add.`}
      >
        <Ionicons name="chatbubble-outline" size={13} color={colors.primary} />
        <Text
          style={[pp.text, { color: colors.primary }]}
          maxFontSizeMultiplier={MaxFontScale.compact}
          numberOfLines={1}
        >
          {sentence}
        </Text>
        <Ionicons
          name="return-down-forward"
          size={12}
          color={colors.primary + "90"}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

const pp = StyleSheet.create({
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
    marginRight: 8,
    maxWidth: 290,
  },
  text: { fontFamily: Fonts.semibold, fontSize: FontSize.sm, flexShrink: 1 },
});

// ─── Phrase synthesis card (Proloquo-style) ───────────────────────────────────
/**
 * Always appears at the top when the user has typed something.
 * Shows the typed phrase with two action buttons:
 *   • Hear it  — speaks the phrase without saving
 *   • Add      — saves a new cell to the current board, then closes
 */

function PhraseSynthesisCard({
  phrase,
  onHear,
  onAdd,
  adding,
  colors,
  isDark,
}: {
  phrase: string;
  onHear: () => void;
  onAdd: () => void;
  adding: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  isDark: boolean;
}) {
  const hearScale = useRef(new Animated.Value(1)).current;
  const addScale = useRef(new Animated.Value(1)).current;

  const press = (anim: Animated.Value) =>
    Animated.spring(anim, {
      toValue: 0.93,
      useNativeDriver: true,
      damping: 10,
      stiffness: 300,
    }).start();
  const release = (anim: Animated.Value) =>
    Animated.spring(anim, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 260,
    }).start();

  return (
    <View
      style={[
        psc.card,
        {
          backgroundColor: isDark ? "rgba(255,255,255,0.06)" : colors.surface,
          borderColor: isDark
            ? "rgba(255,255,255,0.12)"
            : "rgba(60,60,67,0.14)",
        },
        Shadow.sm,
      ]}
      accessibilityLabel={`Phrase: ${phrase}`}
    >
      {/* Phrase text + icon */}
      <View style={psc.header}>
        <View
          style={[psc.iconWrap, { backgroundColor: colors.primary + "18" }]}
        >
          <Ionicons
            name="chatbubble-ellipses"
            size={20}
            color={colors.primary}
          />
        </View>
        <View style={psc.textWrap}>
          <Text
            style={[psc.phraseLabel, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            Your phrase
          </Text>
          <Text
            style={[psc.phraseText, { color: colors.text }]}
            numberOfLines={3}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            "{phrase}"
          </Text>
        </View>
      </View>

      {/* Action buttons */}
      <View style={psc.actions}>
        {/* Hear it */}
        <Animated.View
          style={[psc.actionBtn, { transform: [{ scale: hearScale }] }]}
        >
          <TouchableOpacity
            style={[
              psc.hearBtn,
              {
                backgroundColor: colors.primary + "14",
                borderColor: colors.primary + "50",
              },
            ]}
            onPress={onHear}
            onPressIn={() => press(hearScale)}
            onPressOut={() => release(hearScale)}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Hear the phrase: ${phrase}`}
            accessibilityHint="Speaks the phrase out loud"
          >
            <Ionicons name="volume-high" size={20} color={colors.primary} />
            <Text
              style={[psc.actionText, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              Hear it
            </Text>
          </TouchableOpacity>
        </Animated.View>

        {/* Add to Board */}
        <Animated.View
          style={[psc.actionBtn, { transform: [{ scale: addScale }] }]}
        >
          <TouchableOpacity
            style={[psc.addBtn, { backgroundColor: colors.primary }]}
            onPress={onAdd}
            onPressIn={() => press(addScale)}
            onPressOut={() => release(addScale)}
            disabled={adding}
            activeOpacity={0.85}
            accessibilityRole="button"
            accessibilityLabel={`Add ${phrase} to your board`}
            accessibilityHint="Saves this phrase as a new symbol on your board"
          >
            {adding ? (
              <ActivityIndicator color="#fff" size="small" />
            ) : (
              <>
                <Ionicons name="add-circle" size={20} color="#fff" />
                <Text
                  style={[psc.actionText, { color: "#fff" }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Add to Board
                </Text>
              </>
            )}
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const psc = StyleSheet.create({
  card: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: Radius.xl,
    borderWidth: 1,
    overflow: "hidden",
    padding: Spacing.md,
  },
  header: {
    flexDirection: "row",
    alignItems: "flex-start",
    gap: Spacing.sm,
    marginBottom: Spacing.md,
  },
  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textWrap: { flex: 1 },
  phraseLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.4,
    textTransform: "uppercase",
    marginBottom: 3,
  },
  phraseText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
    lineHeight: 22,
  },
  actions: {
    flexDirection: "row",
    gap: Spacing.sm,
  },
  actionBtn: { flex: 1 },
  hearBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    minHeight: 46,
  },
  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingVertical: 11,
    borderRadius: Radius.lg,
    minHeight: 46,
  },
  actionText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.bold,
  },
});

// ─── Main component ───────────────────────────────────────────────────────────

export default function TalkSearch({
  visible,
  onClose,
  onSelect,
  onSpeakNow,
  onSentencePrediction,
  onSpeakPhrase,
  onPhraseAdded,
}: Readonly<TalkSearchProps>) {
  const { colors, scheme } = useTheme();
  const isDark = scheme === "dark";
  const session = useAppStore((s) => s.session);
  const currentBoardId = useAppStore((s) => s.currentBoardId);
  const defaultBoardId = useAppStore((s) => s.defaultBoardId);
  const insets = useSafeAreaInsets();

  const [query, setQuery] = useState("");
  const [allCells, setAllCells] = useState<Cell[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [addingPhrase, setAddingPhrase] = useState(false);
  const [skipSearchCorrection, setSkipSearchCorrection] = useState(false);
  const fetchedForUser = useRef<string | null>(null);
  const inputRef = useRef<TextInput>(null);

  // ── Entrance animation ──
  const slideY = useRef(new Animated.Value(80)).current;
  const opacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const userId = session?.user?.id;
    if (!visible || !userId) return;
    void ensureVocabPackReady({ userId });
  }, [visible, session?.user?.id]);

  useEffect(() => {
    if (visible) {
      slideY.setValue(80);
      opacity.setValue(0);
      Animated.parallel([
        Animated.spring(slideY, {
          toValue: 0,
          useNativeDriver: true,
          damping: 24,
          stiffness: 280,
        }),
        Animated.timing(opacity, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start(() => setTimeout(() => inputRef.current?.focus(), 60));
    } else {
      setQuery("");
      setAddingPhrase(false);
      setSkipSearchCorrection(false);
    }
  }, [visible, slideY, opacity]);

  useEffect(() => {
    setSkipSearchCorrection(false);
  }, [query]);

  // ── Fetch all cells once per user (stale-while-revalidate) ──
  useEffect(() => {
    if (!visible || !session?.user.id) return;
    if (fetchedForUser.current === session.user.id && allCells) return;

    let cancelled = false;
    const fetchCells = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("cells")
        .select("*")
        .eq("user_id", session.user.id)
        .order("position");
      if (cancelled) return;
      setAllCells((data ?? []) as Cell[]);
      fetchedForUser.current = session.user.id;
      setLoading(false);
    };

    fetchCells().catch(() => {
      if (!cancelled) setLoading(false);
    });
    return () => {
      cancelled = true;
    };
  }, [visible, session?.user.id, allCells]);

  // ── Search results + sentence predictions ──
  const searchCorrection = useMemo(() => {
    if (skipSearchCorrection) {
      return {
        correctedQuery: query,
        corrections: [] as Array<{ original: string; corrected: string }>,
      };
    }
    return getSearchCorrectedQuery(query);
  }, [query, skipSearchCorrection]);
  const hasQueryCorrection =
    query.trim().length > 0 &&
    searchCorrection.correctedQuery.trim().toLowerCase() !==
      query.trim().toLowerCase();

  const { results, predictions } = useMemo(() => {
    const cells = (allCells ?? []).filter((c) => !c.is_hidden);
    const trimmed = searchCorrection.correctedQuery.trim();
    if (!trimmed) return { results: [], predictions: [] };

    const parentByBoard = new Map<string, Cell>();
    for (const cell of cells) {
      if (cell.sub_board_id) parentByBoard.set(cell.sub_board_id, cell);
    }

    const searchResults = cells
      .filter((cell) => fuzzyMatch(cell.label, trimmed))
      .map((target) => {
        const path = buildPath(target, parentByBoard);
        return { target, path, breadcrumb: formatBreadcrumb(path, target) };
      })
      .sort((a, b) => a.target.label.localeCompare(b.target.label))
      .slice(0, 40);

    return {
      results: searchResults,
      predictions: findPredictionMatches(trimmed),
    };
  }, [allCells, searchCorrection]);

  // ── Phrase synthesis: Add to Board ──
  const handleAddPhrase = useCallback(async () => {
    const phrase = query.trim();
    if (!phrase || !session?.user.id) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setAddingPhrase(true);
    try {
      const userId = session.user.id;
      let boardId =
        (isValidUUID(currentBoardId) ? currentBoardId : null) ??
        (isValidUUID(defaultBoardId) ? defaultBoardId : null) ??
        (await ensureDefaultBoard(userId));
      if (!boardId) throw new Error("Could not resolve board");

      // Get current max position
      const { data: existing } = await supabase
        .from("cells")
        .select("position")
        .eq("board_id", boardId)
        .eq("user_id", userId)
        .order("position", { ascending: false })
        .limit(1);
      const maxPos = existing?.[0]?.position ?? -1;

      const { error } = await supabase.from("cells").insert({
        board_id: boardId,
        user_id: userId,
        label: phrase,
        symbol_url: null,
        emoji: null,
        color: null,
        category: "core",
        position: maxPos + 1,
        is_hidden: false,
        sub_board_id: null,
      });

      if (error) throw error;
      invalidateOfflineSync().catch(() => undefined);

      // Remove the manual optimistic store update — let onPhraseAdded trigger
      // a proper loadCells() in the parent which gives the real DB cell with
      // its correct id, created_at, etc.

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success("Added to board", {
        description: `"${phrase}" is now on your board.`,
      });
      onPhraseAdded?.();
      onClose();
    } catch (err: unknown) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const msg = err instanceof Error ? err.message : "Unknown error";
      toast.error("Could not add phrase", { description: msg });
    } finally {
      setAddingPhrase(false);
    }
  }, [query, session?.user.id, currentBoardId, defaultBoardId, onClose]);

  // ── Phrase synthesis: Hear it ──
  const handleHearPhrase = useCallback(() => {
    const phrase = query.trim();
    if (!phrase) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onSpeakPhrase?.(phrase);
  }, [query, onSpeakPhrase]);

  // ── Sentence prediction tap ──
  const handlePredictionTap = useCallback(
    (sentence: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      onSentencePrediction?.(sentence);
      onClose();
    },
    [onClose, onSentencePrediction],
  );

  // ── Styles (memoised so they don't rebuild unless theme changes) ──
  const s = useMemo(
    () =>
      StyleSheet.create({
        backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.50)" },
        container: { flex: 1, justifyContent: "flex-end" },
        sheet: {
          height: "94%",
          borderTopLeftRadius: Radius.xxl,
          borderTopRightRadius: Radius.xxl,
          backgroundColor: isDark ? "#0C0C0E" : "#F2F2F7",
          overflow: "hidden",
        },
        topBar: {
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.md,
          paddingBottom: Spacing.sm,
          gap: Spacing.sm,
        },
        searchBar: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          paddingHorizontal: Spacing.md,
          minHeight: 48,
          borderRadius: Radius.full,
          backgroundColor: isDark
            ? "rgba(255,255,255,0.10)"
            : "rgba(0,0,0,0.07)",
          borderWidth: 1,
          borderColor: isDark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.10)",
        },
        input: {
          flex: 1,
          color: colors.text,
          fontFamily: Fonts.regular,
          fontSize: FontSize.md,
          paddingVertical: 0,
        },
        closeBtn: {
          width: 44,
          height: 44,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: Radius.full,
          backgroundColor: isDark
            ? "rgba(255,255,255,0.10)"
            : "rgba(0,0,0,0.07)",
        },
        sectionLabel: {
          fontSize: FontSize.caption1,
          fontFamily: Fonts.semibold,
          letterSpacing: 0.5,
          textTransform: "uppercase",
          color: colors.textMuted,
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.sm,
          paddingBottom: 8,
        },
        predictionsScroll: {
          paddingLeft: Spacing.md,
          paddingBottom: Spacing.sm,
        },
        divider: {
          height: StyleSheet.hairlineWidth,
          marginHorizontal: Spacing.md,
          marginVertical: Spacing.xs,
          backgroundColor: colors.separator,
        },
        resultRow: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          paddingHorizontal: Spacing.md,
          marginBottom: 8,
        },
        result: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.md,
          paddingVertical: 12,
          paddingHorizontal: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(0,0,0,0.08)",
          backgroundColor: isDark ? "rgba(255,255,255,0.06)" : colors.surface,
          ...Shadow.sm,
        },
        speakNowBtn: {
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: 3,
          paddingHorizontal: Spacing.sm,
          paddingVertical: Spacing.sm,
          borderRadius: Radius.lg,
          minHeight: 64,
          minWidth: 52,
          backgroundColor: colors.primary + "18",
          borderWidth: 1,
          borderColor: colors.primary + "40",
        },
        speakNowText: {
          color: colors.primary,
          fontFamily: Fonts.bold,
          fontSize: FontSize.xs,
          textAlign: "center",
        },
        thumb: {
          width: 48,
          height: 48,
          borderRadius: Radius.md,
          alignItems: "center",
          justifyContent: "center",
        },
        resultText: { flex: 1, gap: 2 },
        label: {
          color: colors.text,
          fontFamily: Fonts.bold,
          fontSize: FontSize.md,
        },
        breadcrumb: {
          color: colors.textSecondary,
          fontFamily: Fonts.regular,
          fontSize: FontSize.sm,
        },
        empty: {
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: Spacing.xl,
          paddingVertical: Spacing.xl,
          gap: Spacing.sm,
        },
        emptyTitle: {
          color: colors.text,
          fontFamily: Fonts.bold,
          fontSize: FontSize.lg,
          textAlign: "center",
        },
        emptyTip: {
          color: colors.textSecondary,
          fontFamily: Fonts.regular,
          fontSize: FontSize.md,
          textAlign: "center",
          lineHeight: 22,
        },
        loading: { paddingVertical: Spacing.xl, alignItems: "center" },
        idleHint: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingHorizontal: Spacing.xl,
          gap: Spacing.md,
        },
        idleTitle: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.bold,
          color: colors.text,
          textAlign: "center",
        },
        idleBody: {
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          textAlign: "center",
          lineHeight: 22,
        },
        idleChipsRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 8,
          justifyContent: "center",
          marginTop: Spacing.sm,
        },
        idleChip: {
          paddingHorizontal: 12,
          paddingVertical: 7,
          borderRadius: Radius.full,
          backgroundColor: colors.primary + "15",
          borderWidth: 1,
          borderColor: colors.primary + "30",
        },
        idleChipText: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.medium,
          color: colors.primary,
        },
      }),
    [colors, isDark],
  );

  const IDLE_SUGGESTIONS = ["happy", "hungry", "help", "tired", "sad", "play"];
  const trimmedQuery = query.trim();

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={s.backdrop}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={() => {
            Keyboard.dismiss();
            onClose();
          }}
        />
        <KeyboardAvoidingView
          style={s.container}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <Animated.View
            style={[s.sheet, { transform: [{ translateY: slideY }], opacity }]}
          >
            <SafeAreaView edges={["bottom"]} style={{ flex: 1 }}>
              {/* ── Search bar + close ── */}
              <View style={s.topBar}>
                <View style={s.searchBar}>
                  <Ionicons name="search" size={20} color={colors.textMuted} />
                  <TextInput
                    ref={inputRef}
                    value={query}
                    onChangeText={setQuery}
                    autoCorrect
                    autoCapitalize="none"
                    placeholder="Say something… e.g. 'can you come here'"
                    placeholderTextColor={colors.textMuted}
                    style={s.input}
                    returnKeyType="search"
                    accessibilityLabel="Search symbols or type a phrase"
                  />
                  {query.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setQuery("")}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                      accessibilityLabel="Clear search"
                    >
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={colors.textMuted}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                <TouchableOpacity
                  style={s.closeBtn}
                  onPress={onClose}
                  accessibilityRole="button"
                  accessibilityLabel="Close search"
                >
                  <Ionicons
                    name="close"
                    size={22}
                    color={colors.textSecondary}
                  />
                </TouchableOpacity>
              </View>
              {hasQueryCorrection && searchCorrection.corrections[0] && (
                <View style={{ paddingHorizontal: Spacing.md }}>
                  <AutoCorrectHint
                    original={searchCorrection.corrections[0].original}
                    label={`searching for “${searchCorrection.correctedQuery.trim()}”`}
                    onUndo={() => setSkipSearchCorrection(true)}
                  />
                </View>
              )}

              {loading ? (
                <View style={s.loading}>
                  <ActivityIndicator color={colors.primary} size="large" />
                </View>
              ) : !trimmedQuery ? (
                /* ── Idle state ── */
                <View style={s.idleHint}>
                  <Ionicons
                    name="chatbubble-ellipses"
                    size={48}
                    color={colors.primary + "70"}
                  />
                  <Text
                    style={s.idleTitle}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    What do you want to say?
                  </Text>
                  <Text
                    style={s.idleBody}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Type any word or phrase.{"\n"}Find symbols, get sentence
                    ideas, or create a new phrase card.
                  </Text>
                  <View style={s.idleChipsRow}>
                    {IDLE_SUGGESTIONS.map((word) => (
                      <TouchableOpacity
                        key={word}
                        style={s.idleChip}
                        onPress={() => {
                          Haptics.selectionAsync();
                          setQuery(word);
                        }}
                        accessibilityRole="button"
                        accessibilityLabel={`Try: ${word}`}
                      >
                        <Text
                          style={s.idleChipText}
                          maxFontSizeMultiplier={MaxFontScale.compact}
                        >
                          {word}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ) : (
                /* ── Results list ── */
                <FlatList
                  data={results}
                  keyExtractor={(item) => item.target.id}
                  keyboardShouldPersistTaps="handled"
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={{ paddingBottom: insets.bottom + 24 }}
                  ListHeaderComponent={
                    <>
                      {/* ① Phrase synthesis card — always at the top */}
                      <Text
                        style={s.sectionLabel}
                        maxFontSizeMultiplier={MaxFontScale.compact}
                      >
                        Your phrase
                      </Text>
                      <PhraseSynthesisCard
                        phrase={trimmedQuery}
                        onHear={handleHearPhrase}
                        onAdd={handleAddPhrase}
                        adding={addingPhrase}
                        colors={colors}
                        isDark={isDark}
                      />

                      {/* ② Sentence suggestions */}
                      {predictions.length > 0 && (
                        <>
                          <View style={s.divider} />
                          <Text
                            style={s.sectionLabel}
                            maxFontSizeMultiplier={MaxFontScale.compact}
                          >
                            Sentence suggestions
                          </Text>
                          <ScrollView
                            horizontal
                            showsHorizontalScrollIndicator={false}
                            contentContainerStyle={s.predictionsScroll}
                            keyboardShouldPersistTaps="always"
                          >
                            {predictions.map((sentence) => (
                              <PredictionPill
                                key={sentence}
                                sentence={sentence}
                                onPress={() => handlePredictionTap(sentence)}
                                colors={colors}
                              />
                            ))}
                          </ScrollView>
                        </>
                      )}

                      {/* ③ Symbol results header */}
                      {results.length > 0 && (
                        <>
                          <View style={s.divider} />
                          <Text
                            style={s.sectionLabel}
                            maxFontSizeMultiplier={MaxFontScale.compact}
                          >
                            Symbols on your boards
                          </Text>
                        </>
                      )}
                    </>
                  }
                  ListEmptyComponent={
                    // No symbol results — the phrase card above is already helpful,
                    // just add a gentle note.
                    <View style={s.empty}>
                      <Ionicons
                        name="albums-outline"
                        size={40}
                        color={colors.textMuted}
                      />
                      <Text
                        style={s.emptyTitle}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        No existing symbols match
                      </Text>
                      <Text
                        style={s.emptyTip}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        Use the phrase card above to{"\n"}speak or add this to
                        your board.
                      </Text>
                    </View>
                  }
                  renderItem={({ item }) => {
                    const isFolder = Boolean(item.target.sub_board_id);
                    const color = item.target.color ?? colors.primary;
                    const thumbnail = isFolder ? (
                      <Ionicons
                        name={getFolderIconName(item.target)}
                        size={28}
                        color={color}
                      />
                    ) : (
                      <SymbolImage
                        word={item.target.label}
                        fallbackIcon="chatbubble-outline"
                        fallbackColor={color}
                        size={34}
                      />
                    );

                    return (
                      <View style={s.resultRow}>
                        <TouchableOpacity
                          style={s.result}
                          onPress={() => {
                            Haptics.selectionAsync();
                            onClose();
                            onSelect(item);
                          }}
                          activeOpacity={0.85}
                          accessibilityRole="button"
                          accessibilityLabel={`Navigate to ${item.target.label}. ${item.breadcrumb}`}
                          accessibilityHint="Opens the board and highlights this symbol"
                        >
                          <View
                            style={[s.thumb, { backgroundColor: color + "22" }]}
                          >
                            {thumbnail}
                          </View>
                          <View style={s.resultText}>
                            <Text
                              style={s.label}
                              maxFontSizeMultiplier={MaxFontScale.body}
                            >
                              {item.target.label}
                            </Text>
                            <Text
                              style={s.breadcrumb}
                              numberOfLines={2}
                              maxFontSizeMultiplier={MaxFontScale.body}
                            >
                              {item.breadcrumb}
                            </Text>
                          </View>
                          <Ionicons
                            name="chevron-forward"
                            size={18}
                            color={colors.textTertiary}
                          />
                        </TouchableOpacity>

                        {!isFolder && onSpeakNow != null && (
                          <TouchableOpacity
                            style={s.speakNowBtn}
                            onPress={() => {
                              Haptics.impactAsync(
                                Haptics.ImpactFeedbackStyle.Medium,
                              );
                              onSpeakNow(item);
                            }}
                            accessibilityRole="button"
                            accessibilityLabel={`Speak ${item.target.label} now`}
                            accessibilityHint="Adds this word to your sentence and speaks it immediately"
                          >
                            <Ionicons
                              name="volume-high-outline"
                              size={20}
                              color={colors.primary}
                            />
                            <Text
                              style={s.speakNowText}
                              maxFontSizeMultiplier={MaxFontScale.body}
                            >
                              Speak
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    );
                  }}
                />
              )}
            </SafeAreaView>
          </Animated.View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
