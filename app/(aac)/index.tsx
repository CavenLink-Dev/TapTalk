/**
 * app/(aac)/index.tsx - TapTalk Symbol Board (AAC home screen)
 *
 * Layout top → bottom:
 *   1. Speech bar  - word chips · backspace · clear · layout picker · edit toggle · Speak
 *   2. Category pills - pinned horizontal strip (with Back chip when in sub-board)
 *   3. FlatList    - symbol grid (performant with getItemLayout; FlashList
 *                    needs a dev build — swap back once EAS build is live)
 *                    AddTile appears as the final grid item in edit mode.
 *   4. (No content-area FABs.) Emergency FAB lives in the parent layout and
 *      owns the bottom-right corner alone.
 *
 * All AAC core behaviour:
 *   • Symbol tap  → append word + SPEAK that word immediately (instant feedback)
 *   • Folder tap  → push board history, load sub-board
 *   • Word chip tap    → speak just that word
 *   • Word chip long-press → remove that word from bar
 *   • Speak/Stop  → speak joined sentence or stop TTS
 *   • Backspace   → removeLastWord
 *   • Clear       → sweep animation then clear buffer
 *   • Edit mode   → wiggle tiles, show hide-button, block append on tap
 *   • Edit toggle → speech bar icon row
 *   • Add symbol  → "+" tile inline in the grid (edit mode only)
 */

import AppBackground from "@/components/AppBackground";
import DragEditOverlay from "@/components/DragEditOverlay";
import CelebrationBurst from "@/components/CelebrationBurst";
import LoadingScreen from "@/components/LoadingScreen";
import EmptyState from "@/components/EmptyState";
import FloatingAddButton from "@/components/FloatingAddButton";
import { FolderTileShape } from "@/components/FolderTileShape";
import GuidedTour from "@/components/GuidedTour";
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import QuickPhraseStickers from "@/components/QuickPhraseStickers";
import { TileSkeleton } from "@/components/SkeletonLoader";
import SpeechRateButton from "@/components/SpeechRateButton";
import SuggestionStrip from "@/components/SuggestionStrip";
import SymbolImage from "@/components/SymbolImage";
import TalkSearch, { TalkSearchResult } from "@/components/TalkSearch";
import { getPredictions, type Prediction } from "@/lib/prediction";
import { DEFAULT_CATEGORIES } from "@/constants/data";
import { Duration, Scale, Spring } from "@/constants/motion";
import {
  ChipColors,
  FontSize,
  Fonts,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { getTranslation } from "@/lib/aacTranslations";
import {
  ensureDefaultBoard,
  getCachedCells,
  isValidUUID,
  setCachedCells,
} from "@/lib/boards";
import { loadCaldPrefs } from "@/lib/cald";
import { getFolderMulberryWord, resolveCategory } from "@/lib/categories";
import { getSymbolById, resolveSymbolSource } from "@/lib/mulberry";
import { runOfflineSync } from "@/lib/offlineSync";
import {
  CELL_SORT_MODE_LABELS,
  sortCells,
  type CellSortMode,
} from "@/lib/services/cell-sorting";
import { normalizeSpeakSequence, hasLetterRun, getSpokenPreview } from "@/lib/speakNormalize";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore, visibleCells } from "@/store/appStore";
import { Cell } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { router } from "expo-router";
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
  Animated,
  Dimensions,
  FlatList,
  Image,
  Platform,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

// ── Grid geometry ─────────────────────────────────────────────────────────────
// NUM_COLS and TILE_SIZE are computed dynamically in the component from
// the gridColumns store setting (3 = large tiles, 4 = medium, 5 = small/default).
const { width } = Dimensions.get("window");
const GRID_PAD = 10;
const GRID_GAP = 8;

function computeTileSize(numCols: number): number {
  return Math.floor(
    (width - GRID_PAD * 2 - GRID_GAP * (numCols - 1)) / numCols,
  );
}

// (ADD_SENTINEL removed — replaced by FloatingAddButton FAB)

type SearchHighlight = { id: string; color: string } | null;
type BreadcrumbSegment = { boardId: string; label: string };

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function getFolderIconName(cell: Cell): keyof typeof Ionicons.glyphMap {
  const raw = cell.emoji?.trim();
  if (raw?.startsWith("icon:")) {
    const icon = raw.slice("icon:".length).trim();
    if (icon in Ionicons.glyphMap)
      return icon as keyof typeof Ionicons.glyphMap;
  }
  return "folder";
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles - flat StyleSheet (no useStyles hook needed, theme colours injected inline)
// ─────────────────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  safe: { flex: 1 },

  // ── Speech bar ──────────────────────────────────────────
  speechBar: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.md,
    paddingTop: 14,
    paddingBottom: 12,
    overflow: "hidden",
    ...Shadow.sm,
  },
  speechRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 60,
  },
  // Hairline divider between Row A (sentence) and Row B (controls + Speak).
  rowDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: 10,
    marginBottom: 10,
  },
  // Row B: left cluster of secondary controls + right-aligned Speak capsule.
  controlsRow: {
    flexDirection: "row",
    alignItems: "center",
    minHeight: 44,
  },
  controlsLeft: {
    flexDirection: "row",
    alignItems: "center",
    flex: 1,
    gap: 4,
    zIndex: 2,
  },
  chipArea: {
    flex: 1,
    justifyContent: "center",
    minHeight: 56,
  },
  chipAreaAnimated: {
    flex: 1,
    position: "relative",
  },
  placeholderWrap: {
    flexDirection: "row",
    alignItems: "center",
  },
  placeholder: {
    fontSize: FontSize.title3,
    fontFamily: Fonts.regular,
  },
  wordCountBadge: {
    position: "absolute",
    right: 0,
    top: "50%",
    marginTop: -10,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  wordCountText: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: Fonts.bold,
    lineHeight: 12,
  },
  chipRow: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
    paddingVertical: 2,
  },
  wordChip: {
    borderRadius: Radius.lg,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
    minWidth: 60,
    ...Shadow.sm,
  },
  wordChipText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  iconBtn: {
    width: 36,
    height: 36,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: Radius.full,
  },
  searchIconBtn: {
    width: 36,
    height: 36,
    borderWidth: 1.5,
  },
  // Row A holds destructive sentence actions to the right of the chip area.
  sentenceActions: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginLeft: 6,
    marginRight: 6,
    paddingRight: 4,
  },
  // Bigger touch target for the two top-right sentence actions so they
  // feel substantial and stop looking lost next to the chip area.
  sentenceActionBtn: {
    width: 48,
    height: 48,
    justifyContent: "center",
    alignItems: "center",
    borderRadius: Radius.full,
    ...Shadow.md,
  },
  speakRow: {
    position: "relative",
  },
  speakBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: Radius.full,
    paddingVertical: 10,
    paddingHorizontal: 14,
    gap: Spacing.xs,
    minHeight: 44,
    minWidth: 96,
    ...Shadow.md,
  },
  // Kept as empty objects so the conditional JSX doesn't need changing -
  // the speech bar now stays a fixed height regardless of buffer state.
  speakBtnReady: {},
  speakBtnActive: {},
  speakBtnText: {
    fontSize: FontSize.md,
    fontFamily: Fonts.bold,
  },
  speakBtnHint: {
    fontSize: 9,
    fontFamily: Fonts.regular,
    marginTop: 1,
    letterSpacing: 0.2,
  },
  speakGlow: {
    position: "absolute",
    top: -10,
    bottom: -10,
    left: -10,
    right: -10,
    borderRadius: Radius.full,
  },

  // ── Category pills ──────────────────────────────────────
  catWrap: {
    height: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "transparent",
    justifyContent: "center",
  },
  offlineBanner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    paddingVertical: 5,
    paddingHorizontal: Spacing.md,
  },
  offlineBannerText: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.medium,
  },
  catContent: {
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    alignItems: "center",
    gap: 6,
  },
  catPill: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.full,
    borderWidth: 1.5,
    paddingHorizontal: 12,
    height: 34,
    justifyContent: "center",
  },
  folderBackPill: {
    minWidth: 74,
    ...Shadow.sm,
  },
  catPillText: {
    fontSize: 12,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.1,
  },

  // ── Skeleton ────────────────────────────────────────────
  skeletonWrap: {
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    padding: GRID_PAD,
  },

  // ── Grid ────────────────────────────────────────────────
  gridContent: {
    paddingHorizontal: GRID_PAD,
    paddingTop: 6,
    // 56 tab bar + 34 typical safe area + 56 FAB + 12 margin + 20 breathing room
    paddingBottom: 178,
  },
  // ── Symbol tile ─────────────────────────────────────────
  tile: {
    borderRadius: Radius.tile,
    overflow: "hidden",
    alignItems: "stretch",
    borderWidth: 1.5,
    paddingTop: 6,
    paddingBottom: 3,
    paddingHorizontal: 3,
    ...Shadow.tile,
  },
  tileSymbol: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  tileLabelWrap: {
    paddingTop: 2,
    paddingBottom: 1,
    paddingHorizontal: 2,
    alignItems: "center",
  },
  tileLabel: {
    fontSize: 11,
    fontFamily: Fonts.bold,
    textAlign: "center",
    lineHeight: 13,
    // White label with subtle dark shadow keeps text readable on any saturated
    // category fill. (Tiles are now ~80% solid colour - black text would fail
    // contrast on e.g. saturated blue / purple.)
    color: "#FFFFFF",
    textShadowColor: "rgba(0, 0, 0, 0.45)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  folderBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 14,
    height: 14,
    borderRadius: 7,
    justifyContent: "center",
    alignItems: "center",
    ...Shadow.sm,
  },
  folderFlap: {
    position: "absolute",
    top: 0,
    left: 10,
    width: "48%",
    height: 14,
    borderTopLeftRadius: Radius.md,
    borderTopRightRadius: Radius.md,
    opacity: 0.92,
  },
  focusRing: {
    position: "absolute",
    borderRadius: Radius.tile + 6,
    borderWidth: 3,
  },
  searchHighlightRing: {
    position: "absolute",
    borderRadius: Radius.tile + 8,
    borderWidth: 4,
    zIndex: 2,
  },
  hideBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    width: 20,
    height: 20,
    borderRadius: 10,
    justifyContent: "center",
    alignItems: "center",
    zIndex: 10,
    ...Shadow.sm,
  },

  // (addTile / addTileLabel removed — replaced by FloatingAddButton)
});

// HomeScreen
// ─────────────────────────────────────────────────────────────────────────────
export default function HomeScreen() {
  // ── Store ─────────────────────────────────────────────────
  const session = useAppStore((s) => s.session);
  const pendingTour = useAppStore((s) => s.pendingTour);
  const setPendingTour = useAppStore((s) => s.setPendingTour);
  const cells = useAppStore((s) => s.cells);
  const setCells = useAppStore((s) => s.setCells);
  const activeCategory = useAppStore((s) => s.activeCategory);
  const setActiveCategory = useAppStore((s) => s.setActiveCategory);
  const editMode = useAppStore((s) => s.editMode);
  const setEditMode = useAppStore((s) => s.setEditMode);
  // #1 Select on Release
  const selectOnReleaseEnabled = useAppStore((s) => s.selectOnReleaseEnabled);
  // #4 Grid columns (drives tile size)
  const gridColumns = useAppStore((s) => s.gridColumns);
  // #5 Dwell time
  const dwellTimeEnabled = useAppStore((s) => s.dwellTimeEnabled);
  const dwellTimeMs = useAppStore((s) => s.dwellTimeMs);
  // #6 Client mode — hides edit controls when carer has locked the board
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  // #8 Scanning mode
  const scanModeEnabled = useAppStore((s) => s.scanModeEnabled);
  const scanIntervalMs = useAppStore((s) => s.scanIntervalMs);
  // #13 Partner-assisted scanning
  const [partnerScanActive, setPartnerScanActive] = useState(false);
  const [partnerScanIndex, setPartnerScanIndex] = useState(0);
  const boardHistory = useAppStore((s) => s.boardHistory);
  const popBoardHistory = useAppStore((s) => s.popBoardHistory);
  const currentBoardId = useAppStore((s) => s.currentBoardId);
  const setCurrentBoardId = useAppStore((s) => s.setCurrentBoardId);
  const defaultBoardId = useAppStore((s) => s.defaultBoardId);
  const words = useAppStore((s) => s.words);
  const append = useAppStore((s) => s.append);
  const removeLastWord = useAppStore((s) => s.removeLastWord);
  const removeWordAt = useAppStore((s) => s.removeWordAt);
  const clear = useAppStore((s) => s.clear);
  const undoClear = useAppStore((s) => s.undoClear);
  const lastClearedWords = useAppStore((s) => s.lastClearedWords);
  const sessionSentences = useAppStore((s) => s.sessionSentences);
  const pushSessionSentence = useAppStore((s) => s.pushSessionSentence);
  const speak = useAppStore((s) => s.speak);
  const previewSpeak = useAppStore((s) => s.previewSpeak);
  const isSpeaking = useAppStore((s) => s.isSpeaking);
  const stop = useAppStore((s) => s.stop);
  const cellSortMode = useAppStore((s) => s.cellSortMode);
  const setCellSortMode = useAppStore((s) => s.setCellSortMode);
  const communicationLogging = useAppStore(
    (s) => s.communicationLoggingEnabled,
  );
  const userReduceMotion = useAppStore((s) => s.reduceMotionEnabled);
  const symbolPickerMultiResult = useAppStore((s) => s.symbolPickerMultiResult);
  const setSymbolPickerMultiResult = useAppStore(
    (s) => s.setSymbolPickerMultiResult,
  );
  const currentEmotion = useAppStore((s) => s.currentEmotion);

  // ── Local state ───────────────────────────────────────────
  const [loading, setLoading] = useState(true);
  const [bulkSaving, setBulkSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [isOffline, setIsOffline] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchHighlight, setSearchHighlight] = useState<SearchHighlight>(null);
  const [breadcrumbPath, setBreadcrumbPath] = useState<BreadcrumbSegment[]>([]);
  // #18 Bilingual language code for second label on tiles
  const [bilingualLang, setBilingualLang] = useState<string>("en");
  // Prediction strip
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [personalWordHistory, setPersonalWordHistory] = useState<string[]>([]);
  // Celebration burst state
  const [burst, setBurst] = useState<{ x: number; y: number } | null>(null);
  // Helper 1: undo window — shows Undo label on clear button for 3s
  const [showUndo, setShowUndo] = useState(false);
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const undoBtnScale = useRef(new Animated.Value(0)).current;

  // Animate undo button spring-in/out
  useEffect(() => {
    if (skipAnim) { undoBtnScale.setValue(showUndo ? 1 : 0); return; }
    if (showUndo) {
      Animated.spring(undoBtnScale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 12,
        stiffness: 320,
      }).start();
    } else {
      Animated.timing(undoBtnScale, {
        toValue: 0,
        duration: Duration.fast,
        useNativeDriver: true,
      }).start();
    }
  }, [showUndo, skipAnim]);
  // Helper 4: session sentence tray visibility
  const [sentenceTrayOpen, setSentenceTrayOpen] = useState(false);
  // Multi-select edit state
  const [selectedCells, setSelectedCells] = useState<Set<string>>(new Set());
  const glideActive = useRef(false);
  const speakBtnRef = useRef<View>(null);
  // #8 Scanning mode state
  const [scanPhase, setScanPhase] = useState<"row" | "col">("row");
  const [scanRowIndex, setScanRowIndex] = useState(0);
  const [scanColIndex, setScanColIndex] = useState(0);
  const scanTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  // #11 Recent / frequent board
  const [recentUtterances, setRecentUtterances] = useState<string[]>([]);
  const [loadingRecent, setLoadingRecent] = useState(false);
  // Tracks the last spoken sentence so long-pressing Speak repeats it.
  const chipScrollRef = useRef<ScrollView>(null);

  const lastSpokenRef = useRef<string>("");
  const searchBtnScale = useRef(new Animated.Value(1)).current;

  // ── Hooks ─────────────────────────────────────────────────
  const haptics = useAppHaptics();
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const skipAnim = reduceMotion || userReduceMotion;
  const useBlur = Platform.OS === "ios" && !reduceTransparency;
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();

  // #4 Dynamic tile geometry — recomputes when user changes grid size setting
  const TILE_SIZE = useMemo(() => computeTileSize(gridColumns), [gridColumns]);
  const TILE_SYMBOL_SIZE = useMemo(
    () => Math.round(TILE_SIZE * 0.58),
    [TILE_SIZE],
  );
  const NUM_COLS = gridColumns;

  // Auto-scroll chip bar to end when words change
  useEffect(() => {
    if (words.length > 0) {
      setTimeout(
        () => chipScrollRef.current?.scrollToEnd({ animated: !skipAnim }),
        60,
      );
    }
  }, [words, skipAnim]);

  // ── Animation refs ────────────────────────────────────────
  const sweepX = useRef(new Animated.Value(0)).current;
  const sweepOp = useRef(new Animated.Value(1)).current;
  const speakScale = useRef(new Animated.Value(1)).current;
  const speakWiggle = useRef(new Animated.Value(0)).current;
  const speakGlow = useRef(new Animated.Value(0)).current;
  const wiggleRef = useRef<Animated.CompositeAnimation | null>(null);
  const glowRef = useRef<Animated.CompositeAnimation | null>(null);

  const speakRotate = speakWiggle.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-3deg", "0deg", "3deg"],
  });
  const speakGlowOpacity = speakGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.35],
  });
  const speakGlowScale = speakGlow.interpolate({
    inputRange: [0, 1],
    outputRange: [0.92, 1.1],
  });

  // Wiggle icon while TTS active
  useEffect(() => {
    if (skipAnim || !isSpeaking) {
      wiggleRef.current?.stop();
      speakWiggle.setValue(0);
      return;
    }
    wiggleRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(speakWiggle, {
          toValue: 1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(speakWiggle, {
          toValue: -1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(speakWiggle, {
          toValue: 0,
          duration: 110,
          useNativeDriver: true,
        }),
      ]),
    );
    wiggleRef.current.start();
    return () => {
      wiggleRef.current?.stop();
      speakWiggle.setValue(0);
    };
  }, [isSpeaking, skipAnim]);

  // Pulse glow ring while TTS active
  useEffect(() => {
    if (skipAnim || !isSpeaking) {
      glowRef.current?.stop();
      speakGlow.setValue(0);
      return;
    }
    glowRef.current = Animated.loop(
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
    glowRef.current.start();
    return () => {
      glowRef.current?.stop();
      speakGlow.setValue(0);
    };
  }, [isSpeaking, skipAnim]);

  const inSubBoard = boardHistory.length > 0;

  // #2 Offline sync — fires once per session in the background
  useEffect(() => {
    if (session?.user.id) runOfflineSync(session.user.id);
  }, [session?.user.id]);

  // #18 Load CALD language preference for bilingual tile labels
  useEffect(() => {
    loadCaldPrefs().then((p) => setBilingualLang(p.language));
  }, []);

  // ── Prediction: load personal word history once on mount ──────────────────
  useEffect(() => {
    if (!session?.user.id || !communicationLogging) return;
    const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
    supabase
      .from('communication_logs')
      .select('utterance')
      .eq('user_id', session.user.id)
      .gte('timestamp', since)
      .order('timestamp', { ascending: false })
      .limit(500)
      .then(({ data }) => {
        if (!data) return;
        const words: string[] = [];
        for (const { utterance } of data) {
          words.push(...utterance.trim().split(/\s+/));
        }
        setPersonalWordHistory(words);
      });
  }, [session?.user.id, communicationLogging]);

  // ── Prediction: recompute whenever speech bar changes ────────────────────
  useEffect(() => {
    if (words.length === 0) {
      setPredictions([]);
      return;
    }
    const next = getPredictions(words, {
      emotion: currentEmotion,
      personalHistory: personalWordHistory,
    });
    setPredictions(next);
  }, [words, currentEmotion, personalWordHistory]);

  // ── Data loading ──────────────────────────────────────────
  const loadCells = useCallback(async () => {
    if (!session?.user.id) return;
    const startTime = Date.now();
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log("[board] Loading cells...");
    }
    const defaultBoard = await ensureDefaultBoard(session.user.id);
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log(
        `[board] ensureDefaultBoard took ${Date.now() - startTime}ms, boardId: ${defaultBoard}`,
      );
    }
    if (defaultBoard && !useAppStore.getState().currentBoardId) {
      useAppStore.getState().setCurrentBoardId(defaultBoard);
    }
    const rawId = currentBoardId ?? defaultBoard;
    const currentId = isValidUUID(rawId) ? rawId : null;
    if (!currentId) {
      if (__DEV__) {
        // eslint-disable-next-line no-console
        console.warn("[board] No valid board ID found");
      }
      setLoading(false);
      setRefreshing(false);
      return;
    }

    // ── Stale-while-revalidate: show cache instantly, fetch in background ──
    const cached = await getCachedCells(currentId);
    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log(`[board] Cached cells: ${cached?.length ?? 0}`);
    }
    if (cached && cached.length > 0) {
      setCells(cached);
      // Show cached data immediately but keep loading=true so skeleton stays
      // visible for a beat — gives the network fetch time to resolve cleanly.
    }

    const { data, error } = await supabase
      .from("cells")
      .select("*")
      .eq("user_id", session.user.id)
      .eq("board_id", currentId)
      .order("position");

    if (__DEV__) {
      // eslint-disable-next-line no-console
      console.log(
        `[board] Supabase cells query took ${Date.now() - startTime}ms, got ${data?.length ?? 0} cells, error: ${error?.message ?? "none"}`,
      );
    }

    if (error) {
      // Network error — stay on cached data, show offline banner
      setIsOffline(true);
    } else {
      setIsOffline(false);
      if (data) {
        setCells(data as Cell[]);
        setCachedCells(currentId, data as Cell[]).catch(() => undefined);
      }
    }
    setLoading(false);
    setRefreshing(false);
  }, [currentBoardId, session?.user.id, setCells]);

  // ── Bulk-save symbols returned from multi-select picker ──────────────────
  const bulkSaveSymbols = useCallback(
    async (ids: string[]) => {
      const userId = session?.user.id;
      if (!userId || ids.length === 0) return;
      setBulkSaving(true);
      try {
        let boardId = await ensureDefaultBoard(userId);
        if (!boardId) throw new Error("No board");
        const targetId = isValidUUID(currentBoardId) ? currentBoardId : boardId;
        if (!targetId) throw new Error("No target board");

        const maxPos =
          cells.length > 0 ? Math.max(...cells.map((c) => c.position)) : -1;

        const rows = ids.reduce<
          Array<{
            board_id: string;
            user_id: string;
            label: string;
            symbol_url: string;
            emoji: string | null;
            color: string | null;
            category: string;
            position: number;
            is_hidden: boolean;
            sub_board_id: string | null;
          }>
        >((acc, id, i) => {
          const sym = getSymbolById(id);
          if (!sym) return acc;
          acc.push({
            board_id: targetId,
            user_id: userId,
            label: sym.label,
            symbol_url: `mulberry:${sym.id}`,
            emoji: null as string | null,
            color: null as string | null,
            category: "core",
            position: maxPos + 1 + i,
            is_hidden: false,
            sub_board_id: null as string | null,
          });
          return acc;
        }, []);

        if (rows.length === 0) return;

        const { error } = await supabase.from("cells").insert(rows);
        if (error) throw error;

        haptics.success();
        toast.success(
          `${rows.length} symbol${rows.length === 1 ? "" : "s"} added`,
        );
        loadCells();
      } catch {
        toast.error("Could not save symbols", {
          description: "Check your connection and try again.",
        });
      } finally {
        setBulkSaving(false);
      }
    },
    [cells, currentBoardId, haptics, loadCells, session?.user.id],
  );

  useEffect(() => {
    if (!symbolPickerMultiResult || symbolPickerMultiResult.length === 0)
      return;
    setSymbolPickerMultiResult(null);
    bulkSaveSymbols(symbolPickerMultiResult);
  }, [symbolPickerMultiResult, setSymbolPickerMultiResult, bulkSaveSymbols]);

  useEffect(() => {
    loadCells();
    if (!session?.user.id) return;
    const ch = supabase
      .channel("cells_home")
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "cells",
          filter: `user_id=eq.${session.user.id}`,
        },
        () => loadCells(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(ch);
    };
  }, [loadCells, session?.user.id]);

  // ── Multi-select / drag-edit handlers ──────────────────────────────────────

  const handleCellLongPress = useCallback(
    (cell: Cell) => {
      haptics.press();
      if (!editMode) setEditMode(true);
      // Enter glide-select mode and seed with this cell
      glideActive.current = true;
      setSelectedCells(prev => {
        const next = new Set(prev);
        next.add(cell.id);
        return next;
      });
    },
    [editMode, haptics, setEditMode],
  );

  const handleCellGlide = useCallback(
    (cell: Cell) => {
      if (!glideActive.current || !editMode) return;
      setSelectedCells(prev => {
        if (prev.has(cell.id)) return prev;
        haptics.tap();
        const next = new Set(prev);
        next.add(cell.id);
        return next;
      });
    },
    [editMode, haptics],
  );

  const handleGlideEnd = useCallback(() => {
    glideActive.current = false;
  }, []);

  const handleMoveToFolder = useCallback(
    async (cellIds: string[], targetBoardId: string) => {
      if (!session?.user.id) return;
      const { error } = await supabase
        .from('cells')
        .update({ board_id: targetBoardId })
        .in('id', cellIds)
        .eq('user_id', session.user.id);
      if (error) {
        toast.error('Could not move cells', { description: error.message });
      } else {
        toast.success(`Moved ${cellIds.length} item${cellIds.length !== 1 ? 's' : ''}`);
        setSelectedCells(new Set());
        loadCells();
      }
    },
    [session?.user.id, loadCells],
  );

  const handleDeleteSelected = useCallback(
    async (cellIds: string[]) => {
      if (!session?.user.id) return;
      const { error } = await supabase
        .from('cells')
        .delete()
        .in('id', cellIds)
        .eq('user_id', session.user.id);
      if (error) {
        toast.error('Could not delete', { description: error.message });
      } else {
        toast.success(`Deleted ${cellIds.length} item${cellIds.length !== 1 ? 's' : ''}`);
        setSelectedCells(new Set());
        loadCells();
      }
    },
    [session?.user.id, loadCells],
  );

  // ── Handlers ──────────────────────────────────────────────
  const handleCellPress = useCallback(
    async (cell: Cell) => {
      if (editMode) return;
      haptics.tap();
      if (cell.sub_board_id) {
        useAppStore.getState().pushBoardHistory(cell.board_id);
        setBreadcrumbPath((path) => [
          ...path,
          { boardId: cell.sub_board_id as string, label: cell.label },
        ]);
        useAppStore.getState().setCurrentBoardId(cell.sub_board_id);
        return;
      }
      append(cell.label);
      // Preview speak: quieter/faster tap feedback. Full sentence uses speak().
      previewSpeak(cell.label);
      if (communicationLogging && session?.user.id) {
        supabase
          .from("communication_logs")
          .insert({
            user_id: session.user.id,
            utterance: cell.label,
            input_type: "symbol",
          })
          .then(({ error }) => {
            if (error && __DEV__)
              console.warn("[comms-log] insert failed:", error.message);
          });
      }
    },
    [
      editMode,
      append,
      previewSpeak,
      communicationLogging,
      session?.user.id,
      haptics,
    ],
  );

  const fetchBoardCells = useCallback(
    async (boardId: string) => {
      if (!session?.user.id) return [];
      const { data } = await supabase
        .from("cells")
        .select("*")
        .eq("user_id", session.user.id)
        .eq("board_id", boardId)
        .order("position");
      return (data ?? []) as Cell[];
    },
    [session?.user.id],
  );

  const pulseSearchTarget = useCallback(
    async (id: string, color: string, duration = 1300) => {
      setSearchHighlight({ id, color });
      await wait(duration);
      setSearchHighlight((current) => (current?.id === id ? null : current));
    },
    [],
  );

  const handleSearchSelect = useCallback(
    async (result: TalkSearchResult) => {
      const rootBoardId =
        defaultBoardId ?? result.path[0]?.board_id ?? result.target.board_id;

      haptics.tap();
      setActiveCategory("all");
      useAppStore.setState({ boardHistory: [] });
      setBreadcrumbPath([]);
      setCurrentBoardId(rootBoardId);
      await wait(450);

      let boardId = rootBoardId;
      for (const folder of result.path) {
        if (folder.board_id !== boardId) {
          boardId = folder.board_id;
          setCurrentBoardId(boardId);
          await wait(350);
        }

        await pulseSearchTarget(folder.id, "#0A84FF");
        if (folder.sub_board_id) {
          useAppStore.getState().pushBoardHistory(folder.board_id);
          setBreadcrumbPath((path) => [
            ...path,
            { boardId: folder.sub_board_id as string, label: folder.label },
          ]);
          boardId = folder.sub_board_id;
          setCurrentBoardId(folder.sub_board_id);
          const nextCells = await fetchBoardCells(folder.sub_board_id);
          setCells(nextCells);
          await wait(350);
        }
      }

      if (result.target.board_id !== boardId) {
        setCurrentBoardId(result.target.board_id);
        const nextCells = await fetchBoardCells(result.target.board_id);
        setCells(nextCells);
        await wait(350);
      }

      await pulseSearchTarget(result.target.id, "#34C759", 2000);
    },
    [
      defaultBoardId,
      fetchBoardCells,
      haptics,
      pulseSearchTarget,
      setActiveCategory,
      setCells,
      setCurrentBoardId,
    ],
  );

  // Called when user taps a sentence prediction in TalkSearch.
  // Clears the current bar, appends all words individually (so chips show),
  // then speaks the full sentence once.
  const handleSentencePrediction = useCallback(
    (sentence: string) => {
      haptics.success();
      clear();
      const wordsToAppend = sentence.trim().split(/\s+/).filter(Boolean);
      for (const word of wordsToAppend) {
        append(word);
      }
      speak(sentence);
      if (communicationLogging && session?.user.id) {
        supabase
          .from("communication_logs")
          .insert({
            user_id: session.user.id,
            utterance: sentence,
            input_type: "phrase",
          })
          .then(({ error }) => {
            if (error && __DEV__)
              console.warn(
                "[comms-log] prediction insert failed:",
                error.message,
              );
          });
      }
    },
    [append, clear, communicationLogging, haptics, session?.user.id, speak],
  );

  // ── Prediction strip handlers ────────────────────────────────────────────

  /** Tap a next-word chip: append the word with a tiny haptic. */
  const handlePredictionWord = useCallback(
    (word: string) => {
      haptics.tap();
      append(word);
      previewSpeak(word);
    },
    [append, haptics, previewSpeak],
  );

  /**
   * Tap a sentence chip: stagger each word into the bar with 60ms gaps
   * so the chips visually "fly in" one by one, then speak the full sentence.
   */
  const handlePredictionSentence = useCallback(
    (sentence: string) => {
      haptics.success();
      clear();
      const parts = sentence.trim().split(/\s+/).filter(Boolean);
      parts.forEach((word, i) => {
        setTimeout(() => append(word), i * 60);
      });
      // Speak after all chips have landed
      setTimeout(() => speak(sentence), parts.length * 60 + 80);
    },
    [append, clear, haptics, speak],
  );

  // Called when user presses "Hear it" on the phrase synthesis card.
  // Speaks the raw typed phrase without adding to sentence bar.
  const handleSpeakPhrase = useCallback(
    (phrase: string) => {
      haptics.press();
      speak(phrase);
      if (communicationLogging && session?.user.id) {
        supabase
          .from("communication_logs")
          .insert({
            user_id: session.user.id,
            utterance: phrase,
            input_type: "phrase",
          })
          .then(({ error }) => {
            if (error && __DEV__)
              console.warn(
                "[comms-log] speak-phrase insert failed:",
                error.message,
              );
          });
      }
    },
    [communicationLogging, haptics, session?.user.id, speak],
  );

  const handleSearchSpeakNow = useCallback(
    (result: TalkSearchResult) => {
      haptics.tap();
      append(result.target.label);
      previewSpeak(result.target.label);
      if (communicationLogging && session?.user.id) {
        supabase
          .from("communication_logs")
          .insert({
            user_id: session.user.id,
            utterance: result.target.label,
            input_type: "search",
          })
          .then(({ error }) => {
            if (error && __DEV__)
              console.warn(
                "[comms-log] search-speak insert failed:",
                error.message,
              );
          });
      }
    },
    [append, communicationLogging, haptics, session?.user.id, speak],
  );

  // FAB "Add Symbol" → multi-select symbol picker → bulk save on return
  const handleAddPress = useCallback(() => {
    haptics.press();
    if (!editMode) setEditMode(true);
    router.push({ pathname: "/(aac)/symbol-picker", params: { multi: "1" } });
  }, [haptics, editMode, setEditMode]);

  // FAB "Add Folder" → cell-edit in folder mode
  const handleAddFolderPress = useCallback(() => {
    haptics.press();
    if (!editMode) setEditMode(true);
    router.push({ pathname: "/(aac)/cell-edit", params: { type: "folder" } });
  }, [haptics, editMode, setEditMode]);

  const handleBackToParentBoard = useCallback(() => {
    haptics.tap();
    const prev = popBoardHistory();
    if (prev) {
      setCurrentBoardId(prev);
      setBreadcrumbPath((path) => path.slice(0, -1));
      return;
    }

    const root = defaultBoardId ?? currentBoardId;
    if (root) {
      useAppStore.setState({ boardHistory: [] });
      setBreadcrumbPath([]);
      setCurrentBoardId(root);
    }
  }, [
    currentBoardId,
    defaultBoardId,
    haptics,
    popBoardHistory,
    setCurrentBoardId,
  ]);

  // Stable renderItem for the symbol grid. Keeping this referentially stable
  // (together with React.memo on SymbolTile) is what makes the grid skip
  // re-rendering every tile when the speech bar or edit mode flips.
  const renderGridItem = useCallback(
    ({ item, index }: { item: Cell; index: number }) => {
      // #8 Scan highlight: whole-row highlight in row phase, single-cell in col phase
      const itemRow = Math.floor(index / NUM_COLS);
      const itemCol = index % NUM_COLS;
      let scanHighlightColor: string | null = null;
      if (scanModeEnabled && !editMode) {
        if (scanPhase === "row" && itemRow === scanRowIndex)
          scanHighlightColor = "#FFD60A";
        if (
          scanPhase === "col" &&
          itemRow === scanRowIndex &&
          itemCol === scanColIndex
        )
          scanHighlightColor = "#30D158";
      }
      return (
        <SymbolTile
          cell={item}
          size={TILE_SIZE}
          symbolSize={TILE_SYMBOL_SIZE}
          editMode={editMode}
          highlightColor={
            scanHighlightColor ??
            (searchHighlight?.id === item.id ? searchHighlight.color : null)
          }
          selected={selectedCells.has(item.id)}
          onPress={handleCellPress}
          onLongPress={handleCellLongPress}
          onGlide={handleCellGlide}
          selectOnRelease={selectOnReleaseEnabled}
          dwellEnabled={dwellTimeEnabled}
          dwellMs={dwellTimeMs}
          bilingualLang={bilingualLang}
        />
      );
    },
    [
      editMode,
      handleCellPress,
      handleCellLongPress,
      handleCellGlide,
      selectedCells,
      searchHighlight,
      TILE_SIZE,
      TILE_SYMBOL_SIZE,
      selectOnReleaseEnabled,
      dwellTimeEnabled,
      dwellTimeMs,
      scanModeEnabled,
      scanPhase,
      scanRowIndex,
      scanColIndex,
      NUM_COLS,
      bilingualLang,
    ],
  );

  const handleSpeak = () => {
    const text = normalizeSpeakSequence(words);
    if (!text.trim()) return;
    if (!skipAnim) {
      Animated.sequence([
        Animated.spring(speakScale, {
          toValue: Scale.pressedTight,
          useNativeDriver: true,
          ...Spring.press,
        }),
        Animated.spring(speakScale, {
          toValue: Scale.rest,
          useNativeDriver: true,
          ...Spring.press,
        }),
      ]).start();
    }
    if (isSpeaking) {
      haptics.press();
      stop();
      return;
    }
    haptics.success();
    lastSpokenRef.current = text;
    // Helper 4: push full sentence to session tray (only for multi-word utterances)
    if (words.length >= 2) pushSessionSentence(text);
    speak(text);
    // Celebration burst for sentences of 4+ words
    if (words.length >= 4 && speakBtnRef.current) {
      speakBtnRef.current.measure((_x, _y, w, h, pageX, pageY) => {
        setBurst({ x: pageX + w / 2, y: pageY + h / 2 });
      });
    }
  };

  /** Long-press Speak to repeat the last spoken sentence. */
  const handleSpeakLongPress = useCallback(() => {
    const last = lastSpokenRef.current;
    if (!last) return;
    haptics.success();
    speak(last);
  }, [haptics, speak]);

  const handleClear = useCallback(() => {
    haptics.press();
    if (skipAnim || words.length === 0) {
      clear();
      if (words.length > 0) {
        setShowUndo(true);
        if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
        undoTimerRef.current = setTimeout(() => setShowUndo(false), 3000);
      }
      return;
    }
    // Spring-based sweep with slight overshoot
    Animated.parallel([
      Animated.spring(sweepX, {
        toValue: -width * 1.15, // overshoot slightly past edge
        useNativeDriver: true,
        damping: 18,
        stiffness: 380,
      }),
      Animated.timing(sweepOp, {
        toValue: 0,
        duration: Duration.medium,
        useNativeDriver: true,
      }),
    ]).start(() => {
      clear();
      sweepX.setValue(0);
      sweepOp.setValue(1);
      // Spring-appear undo button
      setShowUndo(true);
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
      undoTimerRef.current = setTimeout(() => setShowUndo(false), 3000);
    });
  }, [haptics, skipAnim, words.length, clear, sweepX, sweepOp]);

  // #11 Load recent utterances for the Recent board tab
  const loadRecentUtterances = useCallback(async () => {
    if (!session?.user.id || !communicationLogging) return;
    setLoadingRecent(true);
    try {
      const since = new Date(
        Date.now() - 7 * 24 * 60 * 60 * 1000,
      ).toISOString();
      const { data } = await supabase
        .from("communication_logs")
        .select("utterance")
        .eq("user_id", session.user.id)
        .gte("timestamp", since)
        .order("timestamp", { ascending: false })
        .limit(300);
      if (data) {
        const freq: Record<string, number> = {};
        for (const { utterance } of data) {
          // Count each word individually so single-word tiles work
          for (const word of utterance.trim().split(/\s+/)) {
            if (word.length > 1) freq[word] = (freq[word] ?? 0) + 1;
          }
        }
        const top = Object.entries(freq)
          .sort((a, b) => b[1] - a[1])
          .slice(0, gridColumns * 4) // fill 4 rows for the chosen grid size
          .map(([word]) => word);
        setRecentUtterances(top);
      }
    } catch {
      /* non-fatal */
    }
    setLoadingRecent(false);
  }, [session?.user.id, communicationLogging, gridColumns]);

  useEffect(() => {
    if (activeCategory === "recent") loadRecentUtterances();
  }, [activeCategory, loadRecentUtterances]);

  // #8 Scanning mode — advance row/col on a timer, reset when mode turns off
  // Use refs to avoid stale closures for values that change frequently
  const displayedLengthRef = useRef(0);
  const displayedRef = useRef<Cell[]>([]);

  useEffect(() => {
    if (!scanModeEnabled || editMode) {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
      setScanPhase("row");
      setScanRowIndex(0);
      setScanColIndex(0);
      return;
    }
    const advance = () => {
      const numRows = Math.ceil(displayedLengthRef.current / NUM_COLS);
      if (scanPhase === "row") {
        setScanRowIndex((prev) => (prev + 1) % Math.max(1, numRows));
      } else {
        setScanColIndex((prev) => (prev + 1) % NUM_COLS);
      }
      scanTimerRef.current = setTimeout(advance, scanIntervalMs);
    };
    scanTimerRef.current = setTimeout(advance, scanIntervalMs);
    return () => {
      if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scanModeEnabled, scanPhase, scanIntervalMs, editMode, NUM_COLS]);

  /** Called when user taps the screen during scan mode. */
  const handleScanPress = useCallback(() => {
    if (!scanModeEnabled || editMode) return;
    if (scanTimerRef.current) clearTimeout(scanTimerRef.current);
    if (scanPhase === "row") {
      setScanPhase("col");
      setScanColIndex(0);
    } else {
      const cellIdx = scanRowIndex * NUM_COLS + scanColIndex;
      const cell = displayedRef.current[cellIdx];
      if (cell) handleCellPress(cell);
      setScanPhase("row");
      setScanRowIndex(0);
      setScanColIndex(0);
    }
  }, [
    scanModeEnabled,
    editMode,
    scanPhase,
    scanRowIndex,
    scanColIndex,
    NUM_COLS,
    handleCellPress,
  ]);

  // Build synthetic Cell objects for the Recent board
  const recentCells = useMemo(
    (): Cell[] =>
      recentUtterances.map((word, i) => ({
        id: `recent-${word}-${i}`,
        board_id: currentBoardId ?? "",
        user_id: session?.user.id ?? "",
        label: word,
        symbol_url: null,
        emoji: null,
        color: "#FF9F0A",
        category: "recent",
        position: i,
        is_hidden: false,
        sub_board_id: null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })),
    [recentUtterances, currentBoardId, session?.user.id],
  );

  // Apply folder-first sort to visible cells. In edit mode we use 'custom'
  // (position order) to avoid confusing manual drag-reorder semantics.
  const displayed =
    activeCategory === "recent"
      ? recentCells
      : sortCells(
          visibleCells(cells, activeCategory),
          editMode ? "custom" : cellSortMode,
        );

  // Keep refs in sync so scan timer and handleScanPress see current data
  displayedLengthRef.current = displayed.length;
  displayedRef.current = displayed as Cell[];

  // ── Render ────────────────────────────────────────────────
  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={[]}
    >
      <AppBackground />

      {/* ══════════════════════════════════════════════════
          SPEECH BAR
          ══════════════════════════════════════════════════ */}
      <View
        style={[
          styles.speechBar,
          !useBlur && { backgroundColor: colors.surface },
          { borderBottomColor: colors.separator },
          { paddingTop: insets.top + 14 },
        ]}
      >
        {useBlur && (
          <BlurView
            intensity={72}
            tint={
              scheme === "dark"
                ? "systemChromeMaterialDark"
                : "systemChromeMaterial"
            }
            style={StyleSheet.absoluteFill}
          />
        )}

        {/* ── Row A: sentence (placeholder OR word chips) + sentence actions ── */}
        <View style={styles.speechRow}>
          <View style={styles.chipArea}>
            {words.length === 0 ? (
              <View style={styles.placeholderWrap}>
                <Ionicons
                  name="chatbubble-outline"
                  size={16}
                  color={colors.textTertiary}
                  style={{ marginRight: 6 }}
                />
                <Text
                  style={[styles.placeholder, { color: colors.textMuted }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Tap a picture to start speaking
                </Text>
              </View>
            ) : (
              <Animated.View
                style={[
                  styles.chipAreaAnimated,
                  {
                    transform: [{ translateX: sweepX }],
                    opacity: sweepOp,
                  },
                ]}
              >
                <ScrollView
                  ref={chipScrollRef}
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.chipRow}
                >
                  {words.map((w, i) => (
                    <WordChip
                      key={`${i}-${w}`}
                      word={w}
                      color={ChipColors[i % ChipColors.length]}
                      onTap={() => {
                        haptics.press();
                        speak(w);
                      }}
                      onRemove={() => {
                        haptics.tap();
                        removeWordAt(i);
                      }}
                      skipAnim={skipAnim}
                      colors={colors}
                    />
                  ))}
                </ScrollView>
                {/* Word count badge for long sentences */}
                {words.length >= 4 && (
                  <View
                    style={[
                      styles.wordCountBadge,
                      { backgroundColor: colors.primary },
                    ]}
                    accessibilityLabel={`${words.length} words in sentence`}
                  >
                    <Text style={styles.wordCountText}>{words.length}</Text>
                  </View>
                )}
                {/* Letter-run preview — shows "Apple" when A·P·P·L·E is in bar */}
                {hasLetterRun(words) && (
                  <View
                    style={{
                      position: 'absolute',
                      bottom: -18,
                      left: 0,
                      right: 0,
                      alignItems: 'center',
                    }}
                    pointerEvents="none"
                  >
                    <View
                      style={{
                        backgroundColor: colors.primary + '22',
                        borderRadius: Radius.full,
                        paddingHorizontal: 10,
                        paddingVertical: 2,
                        borderWidth: 1,
                        borderColor: colors.primary + '44',
                      }}
                    >
                      <Text
                        style={{
                          fontSize: FontSize.caption1,
                          fontFamily: Fonts.semibold,
                          color: colors.primary,
                        }}
                        maxFontSizeMultiplier={1}
                      >
                        will say: {getSpokenPreview(words)}
                      </Text>
                    </View>
                  </View>
                )}
              </Animated.View>
            )}
          </View>

          {/* Sentence-level destructive actions live next to the words they act on. */}
          <View style={styles.sentenceActions}>
            <TouchableOpacity
              style={[
                styles.sentenceActionBtn,
                { backgroundColor: colors.searchBg },
              ]}
              onPress={() => {
                haptics.tap();
                removeLastWord();
              }}
              disabled={words.length === 0}
              accessibilityRole="button"
              accessibilityLabel="Delete last word"
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons
                name="backspace-outline"
                size={25}
                color={
                  words.length ? colors.textSecondary : colors.textTertiary
                }
              />
            </TouchableOpacity>

            <Animated.View style={{ transform: [{ scale: showUndo ? undoBtnScale : new Animated.Value(1) }] }}>
              <TouchableOpacity
                style={[
                  styles.sentenceActionBtn,
                  { backgroundColor: showUndo ? colors.warning : colors.searchBg },
                ]}
                onPress={() => {
                  haptics.tap();
                  if (showUndo && lastClearedWords.length > 0) {
                    undoClear();
                    setShowUndo(false);
                    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
                  } else {
                    handleClear();
                  }
                }}
                disabled={words.length === 0 && !showUndo}
                accessibilityRole="button"
                accessibilityLabel={showUndo ? "Undo clear, restores your last sentence" : "Clear sentence"}
                accessibilityHint={showUndo ? "Restores the sentence you just cleared" : "Removes all words from the sentence bar"}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                {showUndo ? (
                  <Ionicons name="arrow-undo" size={22} color={colors.white} />
                ) : (
                  <Ionicons
                    name="close-circle-outline"
                    size={25}
                    color={words.length ? colors.textSecondary : colors.textTertiary}
                  />
                )}
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>

        {/* Hairline divider between sentence row and controls row */}
        <View
          style={[styles.rowDivider, { backgroundColor: colors.separator }]}
        />

        {/* ── Row B: secondary controls (left) + Speak / Stop capsule (right) ── */}
        <View style={styles.controlsRow}>
          <View style={styles.controlsLeft}>
            <Animated.View style={{ transform: [{ scale: searchBtnScale }] }}>
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  styles.searchIconBtn,
                  {
                    backgroundColor: colors.searchBg,
                    borderColor: colors.searchBorder,
                  },
                ]}
                onPress={() => {
                  haptics.press();
                  // Spring feedback
                  Animated.sequence([
                    Animated.spring(searchBtnScale, {
                      toValue: 0.86,
                      useNativeDriver: true,
                      damping: 10,
                      stiffness: 400,
                    }),
                    Animated.spring(searchBtnScale, {
                      toValue: 1,
                      useNativeDriver: true,
                      damping: 12,
                      stiffness: 260,
                    }),
                  ]).start();
                  setSearchOpen(true);
                }}
                onPressIn={() => {
                  Animated.spring(searchBtnScale, {
                    toValue: 0.88,
                    useNativeDriver: true,
                    damping: 12,
                    stiffness: 400,
                  }).start();
                }}
                onPressOut={() => {
                  Animated.spring(searchBtnScale, {
                    toValue: 1,
                    useNativeDriver: true,
                    damping: 12,
                    stiffness: 280,
                  }).start();
                }}
                accessibilityRole="button"
                accessibilityLabel="Search symbols across boards"
                accessibilityHint="Search all your boards or get sentence suggestions"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="search" size={20} color={colors.primary} />
              </TouchableOpacity>
            </Animated.View>

            {/* Helper 4: Session sentence tray — shows last 5 spoken sentences */}
            {sessionSentences.length > 0 && (
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: sentenceTrayOpen ? colors.primaryLight : colors.searchBg,
                    borderWidth: 1.5,
                    borderColor: sentenceTrayOpen ? colors.primary : colors.searchBorder,
                  },
                ]}
                onPress={() => {
                  haptics.press();
                  setSentenceTrayOpen((v) => !v);
                }}
                accessibilityRole="button"
                accessibilityLabel="Recent sentences"
                accessibilityHint="Shows sentences you spoke in this session"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="time-outline"
                  size={20}
                  color={sentenceTrayOpen ? colors.primary : colors.primary}
                />
              </TouchableOpacity>
            )}

            {/* Speech rate — tap to cycle 1× / 1.5× / 0.5× */}
            <SpeechRateButton />

            {/* Sort By — disabled in edit mode to preserve drag-reorder semantics */}
            {!editMode && (
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor:
                      cellSortMode !== "custom"
                        ? colors.primaryLight
                        : colors.searchBg,
                  },
                ]}
                onPress={() => {
                  haptics.tap();
                  const MODES: CellSortMode[] = [
                    "custom",
                    "name",
                    "date_modified",
                    "date_created",
                    "type",
                  ];
                  const options = MODES.map((m) => CELL_SORT_MODE_LABELS[m]);
                  if (Platform.OS === "ios") {
                    ActionSheetIOS.showActionSheetWithOptions(
                      {
                        title: "Sort By",
                        options: ["Cancel", ...options],
                        cancelButtonIndex: 0,
                      },
                      (idx) => {
                        if (idx > 0) setCellSortMode(MODES[idx - 1]);
                      },
                    );
                  } else {
                    // Cycle through modes on Android
                    const current = MODES.indexOf(cellSortMode);
                    setCellSortMode(MODES[(current + 1) % MODES.length]);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel={`Sort symbols. Current: ${CELL_SORT_MODE_LABELS[cellSortMode]}`}
                accessibilityHint="Choose how board cells are ordered"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="swap-vertical"
                  size={20}
                  color={
                    cellSortMode !== "custom" ? colors.primary : colors.primary
                  }
                />
              </TouchableOpacity>
            )}

            {/* Done button — only shown when edit mode is active (FAB handles entry) */}
            {editMode && !caregiverLocked && (
              <TouchableOpacity
                style={[styles.iconBtn, { backgroundColor: colors.primary }]}
                onPress={() => {
                  haptics.press();
                  setEditMode(false);
                }}
                accessibilityRole="button"
                accessibilityLabel="Done editing board"
                accessibilityHint="Exit edit mode"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="checkmark" size={22} color={colors.white} />
              </TouchableOpacity>
            )}

            {/* #13 Partner Scan toggle */}
            {!editMode && (
              <TouchableOpacity
                style={[
                  styles.iconBtn,
                  {
                    backgroundColor: partnerScanActive
                      ? colors.primary
                      : colors.searchBg,
                    borderWidth: 1.5,
                    borderColor: partnerScanActive
                      ? colors.primary
                      : colors.searchBorder,
                  },
                ]}
                onPress={() => {
                  haptics.press();
                  setPartnerScanActive((v) => !v);
                  setPartnerScanIndex(0);
                }}
                accessibilityRole="button"
                accessibilityLabel={
                  partnerScanActive ? "Exit partner scan" : "Start partner scan"
                }
                accessibilityHint="Carer steps through symbols while client signals yes"
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons
                  name="people"
                  size={20}
                  color={partnerScanActive ? colors.white : colors.primary}
                />
              </TouchableOpacity>
            )}
          </View>

          {/* Speak / Stop capsule — right-aligned, sized to content like a "Send" button */}
          <View style={styles.speakRow}>
            {isSpeaking && (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.speakGlow,
                  {
                    backgroundColor: colors.danger,
                    opacity: speakGlowOpacity,
                    transform: [{ scale: speakGlowScale }],
                  },
                ]}
              />
            )}
            <Animated.View style={{ transform: [{ scale: speakScale }] }}>
              <TouchableOpacity
                ref={speakBtnRef as any}
                style={[
                  styles.speakBtn,
                  words.length === 0
                    ? styles.speakBtnReady
                    : styles.speakBtnActive,
                  {
                    backgroundColor: isSpeaking ? colors.danger : "#34C759",
                  },
                ]}
                onPress={handleSpeak}
                onLongPress={handleSpeakLongPress}
                delayLongPress={600}
                activeOpacity={0.88}
                accessibilityRole="button"
                accessibilityLabel={
                  isSpeaking ? "Stop speaking" : "Speak sentence"
                }
                accessibilityHint={
                  isSpeaking
                    ? "Stops current speech"
                    : words.length === 0
                      ? "Tap a picture first, each tap speaks that word"
                      : "Speaks the full sentence above. Long-press to repeat last sentence."
                }
                accessibilityState={{
                  busy: isSpeaking,
                  disabled: words.length === 0,
                }}
              >
                <Animated.View
                  style={
                    isSpeaking
                      ? { transform: [{ rotate: speakRotate }] }
                      : undefined
                  }
                >
                  <Ionicons
                    name={isSpeaking ? "stop-circle" : "volume-high"}
                    size={22}
                    color={colors.white}
                  />
                </Animated.View>
                <Text
                  style={[styles.speakBtnText, { color: colors.white }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {isSpeaking ? "Stop" : "Speak"}
                </Text>
              </TouchableOpacity>
            </Animated.View>
          </View>
        </View>
      </View>

      {/* ── Helper 4: Session sentence tray — slides in below speech bar ── */}
      {sentenceTrayOpen && sessionSentences.length > 0 && (
        <View
          style={{
            backgroundColor: colors.surface,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.separator,
            paddingHorizontal: Spacing.md,
            paddingVertical: Spacing.sm,
            ...Shadow.sm,
          }}
          accessible
          accessibilityLabel="Recent sentences from this session"
        >
          <Text
            style={{
              fontSize: 10,
              fontFamily: Fonts.semibold,
              color: colors.textMuted,
              letterSpacing: 0.5,
              marginBottom: 6,
            }}
            maxFontSizeMultiplier={1}
          >
            THIS SESSION
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {sessionSentences.map((sentence, i) => (
              <TouchableOpacity
                key={`${i}-${sentence}`}
                style={{
                  backgroundColor: colors.primaryLight,
                  borderRadius: Radius.lg,
                  paddingHorizontal: 12,
                  paddingVertical: 8,
                  borderWidth: 1,
                  borderColor: colors.primary + '40',
                  minHeight: 44,
                  justifyContent: 'center',
                  maxWidth: 240,
                }}
                onPress={() => {
                  haptics.success();
                  setSentenceTrayOpen(false);
                  handleSentencePrediction(sentence);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Repeat: ${sentence}`}
                accessibilityHint="Fills and speaks this sentence"
              >
                <Text
                  style={{
                    fontSize: FontSize.sm,
                    fontFamily: Fonts.medium,
                    color: colors.primaryDark,
                  }}
                  numberOfLines={2}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {sentence}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      )}

      {/* ── Prediction strip — appears after first symbol tap ── */}
      <SuggestionStrip
        predictions={predictions}
        visible={words.length > 0}
        onWordTap={handlePredictionWord}
        onSentenceTap={handlePredictionSentence}
      />

      {/* Offline banner — shown when last fetch failed */}
      {isOffline && (
        <View
          style={[
            styles.offlineBanner,
            { backgroundColor: colors.warning + "EE" },
          ]}
          accessible
          accessibilityRole="alert"
          accessibilityLiveRegion="polite"
          accessibilityLabel="Offline, showing saved symbols."
        >
          <Ionicons
            name="cloud-offline-outline"
            size={14}
            color={colors.white}
            accessible={false}
            importantForAccessibility="no-hide-descendants"
          />
          <Text
            style={[styles.offlineBannerText, { color: colors.white }]}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            Offline - showing saved symbols
          </Text>
        </View>
      )}
      <View style={[styles.catWrap, { backgroundColor: colors.background }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.catContent}
        >
          {inSubBoard && (
            <>
              <TouchableOpacity
                style={[
                  styles.catPill,
                  styles.folderBackPill,
                  {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                    paddingLeft: Spacing.xs,
                  },
                ]}
                onPress={handleBackToParentBoard}
                accessibilityRole="button"
                accessibilityLabel="Back to parent folder"
              >
                <Ionicons
                  name="chevron-back"
                  size={16}
                  color={colors.white}
                  style={{ marginRight: 2 }}
                />
                <Text
                  style={[styles.catPillText, { color: colors.white }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Back
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.catPill,
                  {
                    backgroundColor: colors.glass,
                    borderColor: colors.border,
                    paddingLeft: Spacing.xs,
                  },
                ]}
                onPress={() => {
                  haptics.tap();
                  const root = defaultBoardId ?? boardHistory[0];
                  if (root) {
                    useAppStore.setState({ boardHistory: [] });
                    setBreadcrumbPath([]);
                    setCurrentBoardId(root);
                  }
                }}
                accessibilityRole="button"
                accessibilityLabel="Go to home board"
              >
                <Ionicons
                  name="home-outline"
                  size={14}
                  color={colors.primary}
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[styles.catPillText, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Home
                </Text>
              </TouchableOpacity>

              {breadcrumbPath.map((segment, index) => (
                <TouchableOpacity
                  key={`${segment.boardId}-${index}`}
                  style={[
                    styles.catPill,
                    {
                      backgroundColor: colors.glass,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={() => {
                    haptics.tap();
                    const root = defaultBoardId ?? boardHistory[0];
                    const parentHistory = [
                      ...(root ? [root] : []),
                      ...breadcrumbPath
                        .slice(0, index)
                        .map((item) => item.boardId),
                    ];
                    useAppStore.setState({ boardHistory: parentHistory });
                    setBreadcrumbPath(breadcrumbPath.slice(0, index + 1));
                    setCurrentBoardId(segment.boardId);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Go to ${segment.label}`}
                >
                  <Ionicons
                    name="chevron-forward"
                    size={12}
                    color={colors.textTertiary}
                    style={{ marginRight: 2 }}
                  />
                  <Text
                    style={[styles.catPillText, { color: colors.primary }]}
                    maxFontSizeMultiplier={MaxFontScale.compact}
                  >
                    {segment.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </>
          )}

          {/* #11 Recent/Frequent board tab */}
          {communicationLogging && (
            <TouchableOpacity
              style={[
                styles.catPill,
                { backgroundColor: colors.glass, borderColor: colors.border },
                activeCategory === "recent" && {
                  backgroundColor: "#FF9F0A",
                  borderColor: "#FF9F0A",
                },
              ]}
              onPress={() => {
                haptics.tap();
                setActiveCategory("recent");
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: activeCategory === "recent" }}
              accessibilityLabel="Recent words"
              accessibilityHint="Your most used words from the last 7 days"
            >
              <Ionicons
                name="time"
                size={12}
                color={
                  activeCategory === "recent"
                    ? colors.white
                    : colors.textSecondary
                }
                style={{ marginRight: 3 }}
                accessible={false}
                importantForAccessibility="no-hide-descendants"
              />
              <Text
                style={[
                  styles.catPillText,
                  {
                    color:
                      activeCategory === "recent"
                        ? colors.white
                        : colors.textSecondary,
                  },
                ]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Recent
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            style={[
              styles.catPill,
              { backgroundColor: colors.glass, borderColor: colors.border },
              activeCategory === "all" && {
                backgroundColor: colors.primary,
                borderColor: colors.primary,
              },
            ]}
            onPress={() => {
              haptics.tap();
              setActiveCategory("all");
            }}
            accessibilityRole="tab"
            accessibilityState={{ selected: activeCategory === "all" }}
            accessibilityLabel="All categories"
          >
            <Text
              style={[
                styles.catPillText,
                {
                  color:
                    activeCategory === "all"
                      ? colors.white
                      : colors.textSecondary,
                },
              ]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              All
            </Text>
          </TouchableOpacity>

          {DEFAULT_CATEGORIES.map((cat) => {
            const active = activeCategory === cat.key;
            return (
              <TouchableOpacity
                key={cat.key}
                style={[
                  styles.catPill,
                  { backgroundColor: colors.glass, borderColor: colors.border },
                  active && {
                    backgroundColor: cat.color,
                    borderColor: cat.color,
                  },
                ]}
                onPress={() => {
                  haptics.tap();
                  setActiveCategory(cat.key);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={`${cat.label} category`}
              >
                <Ionicons
                  name={cat.icon}
                  size={12}
                  color={active ? colors.white : colors.textSecondary}
                  style={{ marginRight: 3 }}
                  accessible={false}
                  importantForAccessibility="no-hide-descendants"
                />
                <Text
                  style={[
                    styles.catPillText,
                    { color: active ? colors.white : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
      <QuickPhraseStickers />

      {/* ══════════════════════════════════════════════════
          SYMBOL GRID - fills remaining space
          ══════════════════════════════════════════════════ */}
      {loading ? (
        <View style={styles.skeletonWrap}>
          {Array.from({ length: 12 }).map((_, i) => (
            <TileSkeleton
              key={i}
              style={{
                width: TILE_SIZE,
                height: TILE_SIZE,
                borderRadius: Radius.tile,
                margin: GRID_GAP / 2,
              }}
            />
          ))}
        </View>
      ) : (
        <FlatList
          data={displayed as Cell[]}
          numColumns={NUM_COLS}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.gridContent}
          showsVerticalScrollIndicator={false}
          getItemLayout={(_data, index) => ({
            length: TILE_SIZE + GRID_GAP,
            offset: (TILE_SIZE + GRID_GAP) * Math.floor(index / NUM_COLS),
            index,
          })}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => {
                setRefreshing(true);
                loadCells();
              }}
              tintColor="transparent"
              colors={["transparent"]}
            />
          }
          ListHeaderComponent={
            refreshing ? (
              <View style={{ alignItems: "center", paddingVertical: 4 }}>
                <PullToRefreshIndicator refreshing={refreshing} />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !loading && displayed.length === 0 ? (
              <EmptyState
                inline
                icon={
                  cells.length > 0 ? "eye-off-outline" : "chatbubble-ellipses"
                }
                title={
                  cells.length > 0 ? "All symbols hidden" : "No symbols yet"
                }
                subtitle={
                  cells.length > 0
                    ? editMode
                      ? "Tap the eye button on a cell to restore it"
                      : "Switch to Edit mode to restore hidden symbols"
                    : editMode
                      ? "Tap + to add your first symbol"
                      : "Tap + in the top bar to add symbols"
                }
              />
            ) : null
          }
          renderItem={renderGridItem}
        />
      )}
      <TalkSearch
        visible={searchOpen}
        onClose={() => setSearchOpen(false)}
        onSelect={handleSearchSelect}
        onSpeakNow={handleSearchSpeakNow}
        onSentencePrediction={handleSentencePrediction}
        onSpeakPhrase={handleSpeakPhrase}
        onPhraseAdded={loadCells}
      />

      {/* Multi-select drag-edit overlay */}
      {editMode && (
        <DragEditOverlay
          cells={cells}
          tileSize={TILE_SIZE}
          numCols={NUM_COLS}
          onSelectionChange={setSelectedCells}
          onMoveToFolder={handleMoveToFolder}
          onDelete={handleDeleteSelected}
        />
      )}

      {/* Bulk-save overlay */}
      {bulkSaving && (
        <LoadingScreen overlay message="Adding symbols…" />
      )}

      {/* #8 Scanning Mode overlay — highlights current row/col, tap anywhere to step/select */}
      {scanModeEnabled && !editMode && (
        <TouchableOpacity
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: 400,
            backgroundColor: "transparent",
          }}
          activeOpacity={1}
          onPress={handleScanPress}
          accessibilityRole="button"
          accessibilityLabel={
            scanPhase === "row"
              ? `Scanning row ${scanRowIndex + 1}. Tap to zoom in to this row.`
              : `Scanning column ${scanColIndex + 1} in row ${scanRowIndex + 1}. Tap to select.`
          }
          accessibilityHint="Tap anywhere to advance the scan"
        >
          <View
            style={{
              position: "absolute",
              bottom: 120,
              alignSelf: "center",
              backgroundColor: "rgba(0,0,0,0.72)",
              borderRadius: 12,
              paddingHorizontal: 16,
              paddingVertical: 10,
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
            }}
          >
            <Ionicons name="scan" size={18} color="#FFFFFF" />
            <Text
              style={{
                color: "#FFFFFF",
                fontFamily: Fonts.bold,
                fontSize: FontSize.md,
              }}
            >
              {scanPhase === "row"
                ? `Row ${scanRowIndex + 1}, tap to enter row`
                : `Col ${scanColIndex + 1} of row ${scanRowIndex + 1}, tap to select`}
            </Text>
          </View>
        </TouchableOpacity>
      )}

      {/* ── Floating + FAB ── always visible, draggable, magnetises L/R ── */}
      {!caregiverLocked && (
        <FloatingAddButton
          onAddSymbol={handleAddPress}
          onAddFolder={handleAddFolderPress}
        />
      )}

      {/* #13 Partner-Assisted Scanning Panel */}
      {partnerScanActive &&
        !editMode &&
        (() => {
          // Build flat item list: categories + symbols for current category
          const catItems: { type: "cat"; label: string; key: string }[] = [
            { type: "cat", label: "All", key: "all" },
            ...DEFAULT_CATEGORIES.map((c) => ({
              type: "cat" as const,
              label: c.label,
              key: c.key,
            })),
          ];
          const symItems = displayed.map((cell, i) => ({
            type: "sym" as const,
            label: cell.label,
            key: cell.id,
            index: i,
          }));
          const allItems = [...catItems, ...symItems];
          const safeIdx = partnerScanIndex % Math.max(1, allItems.length);
          const current = allItems[safeIdx];
          return (
            <View
              style={{
                position: "absolute",
                bottom: 0,
                left: 0,
                right: 0,
                backgroundColor: colors.surface,
                borderTopWidth: 2,
                borderTopColor: colors.primary,
                padding: Spacing.md,
                paddingBottom: insets.bottom + Spacing.md,
                ...Shadow.md,
              }}
            >
              {/* Current item highlighted */}
              <View
                style={{
                  backgroundColor: colors.primaryLight,
                  borderRadius: Radius.lg,
                  padding: Spacing.md,
                  alignItems: "center",
                  marginBottom: Spacing.sm,
                  borderWidth: 2,
                  borderColor: colors.primary,
                }}
                accessible
                accessibilityLiveRegion="polite"
                accessibilityLabel={`Partner scan: ${current?.type === "cat" ? "Category" : "Symbol"}: ${current?.label}`}
              >
                <Text
                  style={{
                    color: colors.textMuted,
                    fontSize: 10,
                    fontFamily: Fonts.semibold,
                    letterSpacing: 0.5,
                    marginBottom: 2,
                  }}
                  maxFontSizeMultiplier={1}
                >
                  {current?.type === "cat" ? "CATEGORY" : "SYMBOL"}
                </Text>
                <Text
                  style={{
                    color: colors.primaryDark,
                    fontFamily: Fonts.heavy,
                    fontSize: FontSize.xl,
                    textAlign: "center",
                  }}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {current?.label ?? "..."}
                </Text>
                <Text
                  style={{
                    color: colors.textSecondary,
                    fontSize: FontSize.xs,
                    marginTop: 2,
                  }}
                  maxFontSizeMultiplier={1}
                >
                  {safeIdx + 1} of {allItems.length}
                </Text>
              </View>
              {/* Controls */}
              <View style={{ flexDirection: "row", gap: Spacing.sm }}>
                <TouchableOpacity
                  style={{
                    flex: 1,
                    height: 52,
                    backgroundColor: colors.searchBg,
                    borderRadius: Radius.lg,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                  onPress={() =>
                    setPartnerScanIndex(
                      (prev) => (prev - 1 + allItems.length) % allItems.length,
                    )
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Previous item"
                >
                  <Ionicons
                    name="chevron-back"
                    size={22}
                    color={colors.primary}
                  />
                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: 11,
                      fontFamily: Fonts.semibold,
                    }}
                    maxFontSizeMultiplier={1}
                  >
                    Prev
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 2,
                    height: 52,
                    backgroundColor: colors.primary,
                    borderRadius: Radius.lg,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                  onPress={() => {
                    if (!current) return;
                    haptics.success();
                    if (current.type === "cat") {
                      setActiveCategory(current.key);
                      setPartnerScanIndex(catItems.length); // jump to first symbol
                    } else {
                      const cell =
                        displayed[(current as { index: number }).index];
                      if (cell) handleCellPress(cell);
                    }
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={`Select: ${current?.label}`}
                >
                  <Ionicons
                    name="checkmark-circle"
                    size={24}
                    color={colors.white}
                  />
                  <Text
                    style={{
                      color: colors.white,
                      fontFamily: Fonts.bold,
                      fontSize: FontSize.md,
                    }}
                    maxFontSizeMultiplier={1}
                  >
                    YES, Select
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flex: 1,
                    height: 52,
                    backgroundColor: colors.searchBg,
                    borderRadius: Radius.lg,
                    alignItems: "center",
                    justifyContent: "center",
                    borderWidth: 1,
                    borderColor: colors.border,
                  }}
                  onPress={() =>
                    setPartnerScanIndex((prev) => (prev + 1) % allItems.length)
                  }
                  accessibilityRole="button"
                  accessibilityLabel="Next item"
                >
                  <Ionicons
                    name="chevron-forward"
                    size={22}
                    color={colors.primary}
                  />
                  <Text
                    style={{
                      color: colors.primary,
                      fontSize: 11,
                      fontFamily: Fonts.semibold,
                    }}
                    maxFontSizeMultiplier={1}
                  >
                    Next
                  </Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity
                style={{ marginTop: Spacing.sm, alignSelf: "center" }}
                onPress={() => {
                  setPartnerScanActive(false);
                  setPartnerScanIndex(0);
                }}
                accessibilityRole="button"
                accessibilityLabel="Exit partner scan mode"
              >
                <Text
                  style={{
                    color: colors.danger,
                    fontFamily: Fonts.semibold,
                    fontSize: FontSize.sm,
                  }}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Exit Partner Mode
                </Text>
              </TouchableOpacity>
            </View>
          );
        })()}

      {/* Celebration burst on 4+ word speaks */}
      {burst && (
        <CelebrationBurst
          x={burst.x}
          y={burst.y}
          onDone={() => setBurst(null)}
        />
      )}

      {/* Guided first run tour — only shows on the first launch after a brand
          new user finishes the auth/onboarding flow. Clears itself on dismiss. */}
      {pendingTour ? (
        <GuidedTour onClose={() => setPendingTour(false)} />
      ) : null}
    </SafeAreaView>
  );
}
// ─────────────────────────────────────────────────────────────────────────────

// ─────────────────────────────────────────────────────────────────────────────
// WordChip - sentence bar pill
// ─────────────────────────────────────────────────────────────────────────────
interface WordChipProps {
  word: string;
  color: string;
  /** Tap speaks just this word */
  onTap: () => void;
  /** Long-press removes from bar */
  onRemove: () => void;
  skipAnim: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
}

function WordChip({
  word,
  color,
  onTap,
  onRemove,
  skipAnim,
  colors,
}: WordChipProps) {
  const scale = useRef(new Animated.Value(skipAnim ? 1 : 0.6)).current;
  const opacity = useRef(new Animated.Value(skipAnim ? 1 : 0)).current;

  useEffect(() => {
    if (skipAnim) {
      scale.setValue(1);
      opacity.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(scale, {
        toValue: Scale.rest,
        useNativeDriver: true,
        ...Spring.bouncy,
      }),
      Animated.timing(opacity, {
        toValue: 1,
        duration: Duration.medium,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const onPressIn = () => {
    if (!skipAnim)
      Animated.spring(scale, {
        toValue: Scale.pressed,
        useNativeDriver: true,
        ...Spring.press,
      }).start();
  };
  const onPressOut = () => {
    if (!skipAnim)
      Animated.spring(scale, {
        toValue: Scale.rest,
        useNativeDriver: true,
        ...Spring.press,
      }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }], opacity }}>
      <TouchableOpacity
        style={[styles.wordChip, { backgroundColor: color }]}
        onPress={onTap}
        onLongPress={onRemove}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
        delayLongPress={400}
        activeOpacity={0.85}
        accessibilityRole="button"
        accessibilityLabel={word}
        accessibilityHint="Tap to hear this word. Long-press to remove."
      >
        <SymbolImage
          word={word}
          size={26}
          fallbackIcon="chatbubble-outline"
          fallbackColor={colors.white}
        />
        <Text
          style={styles.wordChipText}
          maxFontSizeMultiplier={MaxFontScale.body}
          numberOfLines={1}
        >
          {word}
        </Text>
        {/* Tiny speaker hint — tells users "tap me and I'll speak" */}
        <Ionicons
          name="volume-low"
          size={9}
          color="rgba(255,255,255,0.55)"
          style={{ marginTop: -1 }}
        />
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SymbolTile - iOS app-icon style AAC tile
// ─────────────────────────────────────────────────────────────────────────────
interface SymbolTileProps {
  cell: Cell;
  size: number;
  symbolSize: number;
  editMode: boolean;
  highlightColor: string | null;
  selected?: boolean;
  onPress: (cell: Cell) => void;
  onLongPress?: (cell: Cell) => void;
  onGlide?: (cell: Cell) => void;
  // #1 Select on Release
  selectOnRelease: boolean;
  // #5 Dwell time
  dwellEnabled: boolean;
  dwellMs: number;
  // #18 Bilingual label
  bilingualLang?: string;
}

function SymbolTileImpl({
  cell,
  size,
  symbolSize: TILE_SYMBOL_SIZE,
  editMode,
  highlightColor,
  selected = false,
  onPress,
  onLongPress,
  onGlide,
  selectOnRelease,
  dwellEnabled,
  dwellMs,
  bilingualLang,
}: SymbolTileProps) {
  const handlePress = useCallback(() => onPress(cell), [cell, onPress]);
  // #1 Select on Release — ref to track whether press started on THIS tile
  const pressStartedHere = useRef(false);
  const hideCell = useAppStore((s) => s.hideCell);
  const setEditMode = useAppStore((s) => s.setEditMode);
  const userReduceMotion = useAppStore((s) => s.reduceMotionEnabled);
  const reduceMotion = useReduceMotion();
  const skipAnim = reduceMotion || userReduceMotion;
  const { colors } = useTheme();
  const haptics = useAppHaptics();

  const scale = useRef(new Animated.Value(1)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const focus = useRef(new Animated.Value(0)).current;
  const searchPulse = useRef(new Animated.Value(0)).current;
  const wiggle = useRef(new Animated.Value(0)).current;
  const wiggleLoop = useRef<Animated.CompositeAnimation | null>(null);
  // Selection ring scale — springs in when selected becomes true
  const selectedRingScale = useRef(new Animated.Value(selected ? 1 : 0.85)).current;

  // Animate selection ring in/out
  useEffect(() => {
    if (skipAnim) {
      selectedRingScale.setValue(selected ? 1 : 0.85);
      return;
    }
    Animated.spring(selectedRingScale, {
      toValue: selected ? 1 : 0.85,
      useNativeDriver: true,
      damping: 14,
      stiffness: 320,
    }).start();
  }, [selected, skipAnim]);

  // #5 Dwell time — animated fill overlaid on the tile during countdown
  const dwellProgress = useRef(new Animated.Value(0)).current;
  const dwellAnim = useRef<Animated.CompositeAnimation | null>(null);
  const startDwell = useCallback(() => {
    dwellProgress.setValue(0);
    dwellAnim.current?.stop();
    dwellAnim.current = Animated.timing(dwellProgress, {
      toValue: 1,
      duration: dwellMs,
      useNativeDriver: false, // opacity on overlay — non-native OK
    });
    dwellAnim.current.start(({ finished }) => {
      if (finished) {
        dwellProgress.setValue(0);
        handlePress();
      }
    });
  }, [dwellMs, dwellProgress, handlePress]);
  const cancelDwell = useCallback(() => {
    dwellAnim.current?.stop();
    dwellProgress.setValue(0);
  }, [dwellProgress]);

  // #1 Select on Release — pressed spring (visual only, no action)
  const onPressIn = () => {
    if (skipAnim) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: Scale.pressedTight,
        useNativeDriver: true,
        ...Spring.press,
      }),
      Animated.spring(tilt, {
        toValue: 1,
        useNativeDriver: true,
        ...Spring.press,
      }),
    ]).start();
  };
  const onPressOut = () => {
    if (skipAnim) return;
    Animated.parallel([
      Animated.spring(scale, {
        toValue: Scale.rest,
        useNativeDriver: true,
        ...Spring.press,
      }),
      Animated.spring(tilt, {
        toValue: 0,
        useNativeDriver: true,
        ...Spring.press,
      }),
    ]).start();
  };

  // #1 + #5: Unified press handlers that compose animation + dwell + select-on-release
  // Defined here, AFTER onPressIn/onPressOut/startDwell/cancelDwell are all declared.
  const handlePressIn = () => {
    pressStartedHere.current = true;
    onPressIn();
    if (dwellEnabled && !editMode) startDwell();
  };
  const handlePressOut = () => {
    onPressOut();
    cancelDwell();
    if (selectOnRelease && pressStartedHere.current && !editMode) handlePress();
    pressStartedHere.current = false;
  };
  const handleTilePress = selectOnRelease ? undefined : handlePress;

  // Long-press: accent focus ring + enter edit mode + call onLongPress prop
  const handleLongPress = () => {
    haptics.press();
    if (!skipAnim) {
      Animated.sequence([
        Animated.timing(focus, {
          toValue: 1,
          duration: Duration.slow,
          useNativeDriver: true,
        }),
        Animated.timing(focus, {
          toValue: 0,
          duration: Duration.xslow,
          useNativeDriver: true,
        }),
      ]).start();
    }
    if (onLongPress) {
      onLongPress(cell);
    } else {
      setEditMode(true);
    }
  };

  // Glide: called from parent pan responder when finger slides over this tile
  const handleGlide = useCallback(() => {
    onGlide?.(cell);
  }, [cell, onGlide]);

  // iOS home-screen wiggle in edit mode
  useEffect(() => {
    if (skipAnim || !editMode) {
      wiggleLoop.current?.stop();
      wiggle.setValue(0);
      return;
    }
    const phase = (cell.id?.charCodeAt(0) ?? 0) % 2 === 0 ? 1 : -1;
    wiggle.setValue(phase * 0.5);
    wiggleLoop.current = Animated.loop(
      Animated.sequence([
        Animated.timing(wiggle, {
          toValue: 1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(wiggle, {
          toValue: -1,
          duration: 110,
          useNativeDriver: true,
        }),
        Animated.timing(wiggle, {
          toValue: 0,
          duration: 110,
          useNativeDriver: true,
        }),
      ]),
    );
    wiggleLoop.current.start();
    return () => {
      wiggleLoop.current?.stop();
      wiggle.setValue(0);
    };
  }, [editMode, skipAnim, cell.id]);

  const wiggleRotate = wiggle.interpolate({
    inputRange: [-1, 0, 1],
    outputRange: ["-2deg", "0deg", "2deg"],
  });
  const tiltRotate = tilt.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "-4deg"],
  });
  const focusOpacity = focus.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 0.85],
  });
  const focusScale = focus.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.06],
  });
  const searchPulseOpacity = searchPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.15, 0.9],
  });
  const searchPulseScale = searchPulse.interpolate({
    inputRange: [0, 1],
    outputRange: [0.95, 1.09],
  });

  const cat = resolveCategory(cell.category);
  const catColor = cell.color ?? cat.color ?? colors.primary;
  const catIcon = cat.icon as keyof typeof Ionicons.glyphMap;

  // 80%-solid category fill — tiles now read as their category colour at a
  // glance (was 18% before, looked washed out, especially in dark mode).
  // CC = 80% alpha, FF = 100%. Border kept slightly less opaque than fill so
  // it doesn't out-saturate the body.
  const pastelFill = catColor + "CC";
  const pastelBorder = catColor + "FF";

  useEffect(() => {
    if (!highlightColor || skipAnim) {
      searchPulse.setValue(highlightColor ? 1 : 0);
      return;
    }
    searchPulse.setValue(0);
    Animated.loop(
      Animated.sequence([
        Animated.timing(searchPulse, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
        Animated.timing(searchPulse, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }),
      ]),
      { iterations: 2 },
    ).start();
  }, [highlightColor, searchPulse, skipAnim]);

  return (
    <View style={{ position: "relative", margin: GRID_GAP / 2 }}>
      {highlightColor && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.searchHighlightRing,
            {
              width: size + 16,
              height: size + 16,
              top: -8,
              left: -8,
              borderColor: highlightColor,
              opacity: searchPulseOpacity,
              transform: [{ scale: searchPulseScale }],
            },
          ]}
        />
      )}
      {/* Accent focus ring - appears on long-press */}
      <Animated.View
        pointerEvents="none"
        style={[
          styles.focusRing,
          {
            width: size + 12,
            height: size + 12,
            top: -6,
            left: -6,
            borderColor: colors.accent,
            opacity: focusOpacity,
            transform: [{ scale: focusScale }],
          },
        ]}
      />

      {/* Selection ring — appears when selected=true in edit multi-select mode */}
      {selected && (
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: size + 8,
            height: size + 8,
            top: -4,
            left: -4,
            borderRadius: Radius.tile + 4,
            borderWidth: 2.5,
            borderColor: colors.primary,
            transform: [{ scale: selectedRingScale }],
            zIndex: 10,
          }}
        />
      )}
      {/* Selection checkmark badge */}
      {selected && (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: -6,
            right: -6,
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: colors.primary,
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 11,
          }}
        >
          <Ionicons name="checkmark" size={12} color="#FFFFFF" />
        </View>
      )}

      <Animated.View
        style={{
          transform: [
            { perspective: 800 },
            { scale },
            { rotateX: tiltRotate },
            { rotate: wiggleRotate },
          ],
        }}
      >
        <TouchableOpacity
          style={[
            styles.tile,
            {
              width: size,
              height: size,
              backgroundColor: pastelFill,
              borderColor: pastelBorder,
            },
            // Folder tiles: FolderTileShape provides the background/border/clip.
            // Override the square defaults so the SVG shape is the only outline.
            cell.sub_board_id && {
              backgroundColor: "transparent",
              borderColor: "transparent",
              borderWidth: 0,
              borderRadius: 0,
              overflow: "visible",
            },
          ]}
          onPress={handleTilePress}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onLongPress={handleLongPress}
          delayLongPress={420}
          activeOpacity={1}
          accessibilityRole="button"
          accessibilityLabel={cell.label}
          accessibilityHint={
            cell.sub_board_id
              ? "Opens folder. Long press to enter edit mode."
              : selectOnRelease
                ? "Hold then lift finger to speak. Long press to edit."
                : "Adds word to sentence. Long press to enter edit mode."
          }
        >
          {/* Folder background shape — real folder silhouette with a tab */}
          {cell.sub_board_id && (
            <FolderTileShape
              size={size}
              fillColor={pastelFill}
              borderColor={pastelBorder}
            />
          )}

          {/* Symbol image: custom URL > folder icon > Mulberry > Ionicon */}
          <View style={styles.tileSymbol}>
            {(() => {
              if (cell.sub_board_id) {
                return (
                  <SymbolImage
                    word={getFolderMulberryWord(cell)}
                    fallbackIcon={getFolderIconName(cell)}
                    fallbackColor="#FFFFFF"
                    size={TILE_SYMBOL_SIZE}
                  />
                );
              }

              const symbolUrl = cell.symbol_url?.trim() ?? null;
              if (symbolUrl?.startsWith("mulberry:")) {
                const symbolKey = symbolUrl.slice("mulberry:".length).trim();
                return (
                  <SymbolImage
                    word={symbolKey || cell.label}
                    fallbackIcon={catIcon}
                    fallbackColor={catColor}
                    size={TILE_SYMBOL_SIZE}
                  />
                );
              }

              const src = resolveSymbolSource(symbolUrl);
              if (src) {
                return (
                  <Image
                    source={src as any}
                    style={{
                      width: TILE_SYMBOL_SIZE,
                      height: TILE_SYMBOL_SIZE,
                      borderRadius: 10,
                    }}
                    resizeMode="contain"
                    accessibilityLabel={cell.label}
                  />
                );
              }
              return (
                <SymbolImage
                  word={cell.label}
                  fallbackIcon={catIcon}
                  fallbackColor="#FFFFFF"
                  size={TILE_SYMBOL_SIZE}
                />
              );
            })()}
          </View>

          {/* Label */}
          <View style={styles.tileLabelWrap}>
            <Text
              style={styles.tileLabel}
              numberOfLines={2}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {cell.label}
            </Text>
            {/* #18 Bilingual second label */}
            {(() => {
              const translation = getTranslation(
                cell.label,
                bilingualLang ?? "en",
              );
              return translation ? (
                <Text
                  style={[
                    styles.tileLabel,
                    { fontSize: 8, opacity: 0.85, marginTop: 1 },
                  ]}
                  numberOfLines={1}
                  maxFontSizeMultiplier={1}
                >
                  {translation}
                </Text>
              ) : null;
            })()}
          </View>

          {/* Folder badge */}
          {cell.sub_board_id && (
            <View style={[styles.folderBadge, { backgroundColor: "#FFFFFF" }]}>
              <Ionicons name="chevron-forward" size={10} color={catColor} />
            </View>
          )}

          {/* #5 Dwell overlay — white fill grows from 0→22% opacity over dwellMs */}
          {dwellEnabled && (
            <Animated.View
              pointerEvents="none"
              style={[
                StyleSheet.absoluteFill,
                {
                  backgroundColor: "#FFFFFF",
                  opacity: dwellProgress.interpolate({
                    inputRange: [0, 1],
                    outputRange: [0, 0.55],
                  }),
                  borderRadius: Radius.tile,
                  zIndex: 5,
                },
              ]}
            />
          )}
        </TouchableOpacity>
      </Animated.View>

      {/* Edit-mode hide button */}
      {editMode && (
        <TouchableOpacity
          style={[styles.hideBtn, { backgroundColor: colors.danger }]}
          onPress={async () => {
            haptics.press();
            const hidden = await hideCell(cell.id);
            if (hidden) {
              toast.success(`${cell.label} hidden`, {
                description: "Tap Undo to restore it.",
                action: {
                  label: "Undo",
                  onPress: () =>
                    supabase
                      .from("cells")
                      .update({ is_hidden: false })
                      .eq("id", cell.id)
                      .then(() =>
                        useAppStore.setState((s) => ({
                          cells: s.cells.map((c) =>
                            c.id === cell.id ? { ...c, is_hidden: false } : c,
                          ),
                        })),
                      ),
                },
              });
            } else {
              toast.error("Could not hide symbol", {
                description: "Please try again.",
              });
            }
          }}
          accessibilityRole="button"
          accessibilityLabel={`Hide ${cell.label}`}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={11} color={colors.white} />
        </TouchableOpacity>
      )}
    </View>
  );
}

// React.memo skips re-render when neither the cell ref nor visual flags
// change. Big win for grids of 30+ symbols where a single haptic, edit-mode
// toggle, or speech bar update would otherwise re-render every tile.
const SymbolTile = React.memo(
  SymbolTileImpl,
  (prev, next) =>
    prev.cell === next.cell &&
    prev.size === next.size &&
    prev.symbolSize === next.symbolSize &&
    prev.editMode === next.editMode &&
    prev.highlightColor === next.highlightColor &&
    prev.selected === next.selected &&
    prev.onPress === next.onPress &&
    prev.onLongPress === next.onLongPress &&
    prev.onGlide === next.onGlide &&
    prev.selectOnRelease === next.selectOnRelease &&
    prev.dwellEnabled === next.dwellEnabled &&
    prev.dwellMs === next.dwellMs &&
    prev.bilingualLang === next.bilingualLang,
);

// (AddTile removed — replaced by FloatingAddButton component)
