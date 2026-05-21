/**
 * app/(aac)/symbol-picker.tsx
 *
 * Full Mulberry symbol browser — 2,949 symbols, 4,109 aliases, 15 super-categories.
 *
 * Features:
 *   ✦ Search bar (alias-expanded, instant)
 *   ✦ Multi-select mode with batch confirm
 *   ✦ Favourites tab (heart long-press on any tile)
 *   ✦ Recents row (last 20 used)
 *   ✦ Folder → subcategory section-list drill-down
 *   ✦ All symbols flat grid
 *   ✦ Shortcut tags (quick-access chips at top of search)
 *   ✦ Download indicator per tile (cached = filled icon)
 *   ✦ Haptics on every interaction
 *   ✦ Swipe-to-favourite gesture on tiles
 *   ✦ Share sheet for any symbol image
 *   ✦ Zoom-preview on long-press
 */

import SymbolImage from "@/components/SymbolImage";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { MulberrySymbol, getAllSymbols, getSymbolUrl, searchSymbols } from "@/lib/mulberry";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import { Image as ExpoImage } from "expo-image";
import * as Sharing from "expo-sharing";
import { router, useLocalSearchParams } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  FlatList,
  Modal,
  Pressable,
  SectionList,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  ScrollView,
  Platform,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Constants ────────────────────────────────────────────────────────────────

const TILE = 82;
const COLS = 4;
const RECENT_KEY = "vocalink.recent.symbols.v2";
const RECENT_LIMIT = 20;
const FAV_KEY = "vocalink.fav.symbols";

// ─── Super-category definitions ───────────────────────────────────────────────

interface SuperCategory {
  key: string;
  label: string;
  icon: string;
  color: string;
  patterns: string[];
}

const SUPER_CATEGORIES: SuperCategory[] = [
  { key: "food",          label: "Food & Drink",      icon: "restaurant-outline",   color: "#FF9F0A", patterns: ["Food", "Drink"] },
  { key: "people",        label: "People",             icon: "people-outline",       color: "#5E5CE6", patterns: ["People"] },
  { key: "body",          label: "Body & Health",      icon: "body-outline",         color: "#FF6B35", patterns: ["Healthcare"] },
  { key: "actions",       label: "Actions",            icon: "flash-outline",        color: "#FF375F", patterns: ["Verb", "General"] },
  { key: "places",        label: "Places",             icon: "location-outline",     color: "#30D158", patterns: ["Building", "Holiday and travel", "Transport"] },
  { key: "animals",       label: "Animals",            icon: "paw-outline",          color: "#34C759", patterns: ["Animal"] },
  { key: "describe",      label: "Describe",           icon: "color-palette-outline",color: "#AF52DE", patterns: ["Descriptive", "Art Colour"] },
  { key: "objects",       label: "Objects",            icon: "cube-outline",         color: "#5AC8FA", patterns: ["Electrical", "Computer", "Tools", "Money", "Music"] },
  { key: "feelings",      label: "Feelings",           icon: "heart-outline",        color: "#BF5AF2", patterns: ["Feelings"] },
  { key: "school",        label: "School & Work",      icon: "school-outline",       color: "#007AFF", patterns: ["Work and School"] },
  { key: "clothes",       label: "Clothes",            icon: "shirt-outline",        color: "#FF6B35", patterns: ["Clothes"] },
  { key: "leisure",       label: "Leisure & Sport",    icon: "football-outline",     color: "#32D74B", patterns: ["Leisure", "Sport", "Celebration"] },
  { key: "nature",        label: "Nature",             icon: "leaf-outline",         color: "#30D158", patterns: ["Plants", "Environment", "Science"] },
  { key: "numbers",       label: "Numbers & ABC",      icon: "calculator-outline",   color: "#64D2FF", patterns: ["Number", "Alphabet", "Question"] },
  { key: "communication", label: "Communication",      icon: "chatbubbles-outline",  color: "#007AFF", patterns: ["Communication"] },
  { key: "religion",      label: "Religion",           icon: "flower-outline",       color: "#C69030", patterns: ["Religion"] },
  { key: "military",      label: "Military",           icon: "shield-outline",       color: "#6E7E8B", patterns: ["Military"] },
];

// ─── Quick-access shortcut chips ─────────────────────────────────────────────

const SHORTCUTS = [
  { label: "Yes / No",    query: "yes" },
  { label: "Feelings",    query: "happy" },
  { label: "Eat",         query: "eat" },
  { label: "Drink",       query: "drink" },
  { label: "Toilet",      query: "toilet" },
  { label: "Help",        query: "help" },
  { label: "Pain",        query: "hurt" },
  { label: "Sleep",       query: "sleep" },
  { label: "Go",          query: "go" },
  { label: "More",        query: "more" },
  { label: "Stop",        query: "stop" },
  { label: "Play",        query: "play" },
];

// ─── Symbol Packs (curated bulk-add collections) ─────────────────────────────

interface SymbolPack {
  key: string;
  label: string;
  icon: string;
  color: string;
  /** Mulberry symbol IDs included in this pack */
  ids: string[];
}

const SYMBOL_PACKS: SymbolPack[] = [
  {
    key: "core",
    label: "Core AAC",
    icon: "chatbubbles-outline",
    color: "#007AFF",
    ids: [
      "good", "mistake_no_wrong", "want_,_to", "help_,_to", "more",
      "finish", "go_,_to", "no_class", "wait_,_to", "ask_,_to",
      "eat_,_to", "drink", "toilet", "sleep_female_,_to",
      "point_,_to", "look_,_to", "come_,_to",
    ],
  },
  {
    key: "emotions",
    label: "Emotions",
    icon: "heart-outline",
    color: "#FF375F",
    ids: [
      "happy_lady", "sad_lady", "angry_lady", "afraid_lady", "worried_lady",
      "confused_lady", "excited_lady", "laughing_lady", "serene_lady",
      "sleep_female_,_to", "surprised_lady", "jealous_lady", "disgusted_lady",
      "face_neutral_3", "good", "bad",
    ],
  },
  {
    key: "food_drink",
    label: "Food & Drink",
    icon: "restaurant-outline",
    color: "#FF9F0A",
    ids: [
      "eat_,_to", "drink", "hungry", "thirsty",
      "apple", "banana", "bread_roll", "biscuit_chocolate_chip",
      "milk", "orange_juice", "water",
      "sandwich", "pizza", "pasta", "rice", "soup",
      "cake", "ice_cream", "chocolate", "coffee", "tea",
      "cereal", "toast", "egg", "cheese",
    ],
  },
  {
    key: "daily_routine",
    label: "Daily Routine",
    icon: "calendar-outline",
    color: "#34C759",
    ids: [
      "morning", "afternoon", "night", "today", "tomorrow",
      "eat_,_to", "wash_hands_,_to", "brush_teeth_,_to",
      "shower", "bathe_,_to", "dress", "school_1",
      "work_,_to", "play_,_to", "rest_,_to", "bed_time",
      "begin_start", "finish", "now", "wait_,_to",
    ],
  },
  {
    key: "social",
    label: "Social Skills",
    icon: "people-outline",
    color: "#5E5CE6",
    ids: [
      "hello", "good", "ask_,_to",
      "share_,_to", "wait_,_to",
      "hug_,_to", "smile_,_to", "look_,_to",
      "communication_aid_listen_to_me",
      "point_,_to", "help_,_to", "celebrate_1_,_to",
      "family", "group_work",
    ],
  },
  {
    key: "body_health",
    label: "Body & Health",
    icon: "body-outline",
    color: "#FF6B35",
    ids: [
      "headache", "stomach_ache", "back_ache", "toothache",
      "sneeze_cold", "rash", "itch", "cut", "burn",
      "thermometer", "medicine", "tablets", "inhaler",
      "doctor_1a", "nurse_1a", "ambulance",
      "head", "stomach", "arm", "leg", "foot", "eye", "ear", "mouth",
    ],
  },
  {
    key: "places",
    label: "Places",
    icon: "location-outline",
    color: "#30D158",
    ids: [
      "house", "school_1", "shop", "park_,_to",
      "car", "bus", "train", "aeroplane",
      "out", "in", "near", "away",
      "toilet", "cooker", "bed_time",
    ],
  },
  {
    key: "ndis",
    label: "NDIS Support",
    icon: "shield-checkmark-outline",
    color: "#0A84FF",
    ids: [
      "calendar", "group_work",
      "medicine", "tablets", "inhaler",
      "wheelchair", "walking_frame", "hearing_aid_1",
      "money", "help_,_to", "ask_,_to",
      "rest_,_to", "work_,_to",
    ],
  },
  {
    key: "school",
    label: "School",
    icon: "school-outline",
    color: "#64D2FF",
    ids: [
      "school_1", "teacher_1a", "book_shelf", "read_,_to",
      "write_,_to", "draw_,_to", "colour",
      "paint_,_to", "count_,_to", "computer_1",
      "pencil", "pen", "scissors", "glue_stick",
      "good", "mistake_no_wrong", "ask_,_to",
    ],
  },
  {
    key: "time",
    label: "Time & Days",
    icon: "today-outline",
    color: "#BF5AF2",
    ids: [
      "today", "tomorrow", "yesterday",
      "morning", "afternoon", "night",
      "now", "wait_,_to", "begin_start", "finish",
      "calendar", "calendar_month", "clock", "timer_2",
    ],
  },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

function matchesSuperCat(cat: string, sc: SuperCategory): boolean {
  return sc.patterns.some((p) => cat.startsWith(p));
}

function groupBySubcat(
  symbols: MulberrySymbol[],
): { title: string; data: MulberrySymbol[] }[] {
  const map = new Map<string, MulberrySymbol[]>();
  for (const sym of symbols) {
    const arr = map.get(sym.category) ?? [];
    arr.push(sym);
    map.set(sym.category, arr);
  }
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([title, data]) => ({ title, data }));
}

// ─── Component ────────────────────────────────────────────────────────────────

type TabKey = "folders" | "all" | "favourites";

export default function SymbolPickerScreen() {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ multi?: string }>();
  const isMultiMode = params.multi === "1";

  const setSymbolPickerResult = useAppStore((s) => s.setSymbolPickerResult);
  const setSymbolPickerMultiResult = useAppStore((s) => s.setSymbolPickerMultiResult);
  const storeFavIds = useAppStore((s) => s.favouriteSymbolIds);
  const setStoreFavIds = useAppStore((s) => s.setFavouriteSymbolIds);

  const [searchQ, setSearchQ] = useState("");
  const [activeSuperCat, setActiveSuperCat] = useState<SuperCategory | null>(null);
  const [tab, setTab] = useState<TabKey>("folders");
  const [recentIds, setRecentIds] = useState<string[]>([]);
  const [favIds, setFavIds] = useState<string[]>(storeFavIds ?? []);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [previewSym, setPreviewSym] = useState<MulberrySymbol | null>(null);
  const [multiMode, setMultiMode] = useState(isMultiMode);
  const [packPreview, setPackPreview] = useState<SymbolPack | null>(null);

  const searchRef = useRef<TextInput>(null);
  const previewAnim = useRef(new Animated.Value(0)).current;

  // ── Load persisted data ───────────────────────────────────────────────────
  useEffect(() => {
    let mounted = true;
    Promise.all([
      AsyncStorage.getItem(RECENT_KEY),
      AsyncStorage.getItem(FAV_KEY),
    ]).then(([rawRecent, rawFav]) => {
      if (!mounted) return;
      if (rawRecent) {
        try {
          const p = JSON.parse(rawRecent);
          if (Array.isArray(p)) setRecentIds(p.filter((x): x is string => typeof x === "string"));
        } catch {}
      }
      if (rawFav) {
        try {
          const p = JSON.parse(rawFav);
          if (Array.isArray(p)) setFavIds(p.filter((x): x is string => typeof x === "string"));
        } catch {}
      }
    });
    return () => { mounted = false; };
  }, []);

  const allSymbols = useMemo(() => getAllSymbols(), []);
  const byId = useMemo(() => new Map(allSymbols.map((s) => [s.id, s])), [allSymbols]);

  const searchResults = useMemo(() => {
    if (!searchQ.trim()) return [];
    return searchSymbols(searchQ, 200);
  }, [searchQ]);

  const superCatSymbols = useMemo(() => {
    if (!activeSuperCat) return [];
    return allSymbols.filter((s) => matchesSuperCat(s.category, activeSuperCat));
  }, [activeSuperCat, allSymbols]);

  const superCatSections = useMemo(() => groupBySubcat(superCatSymbols), [superCatSymbols]);

  const recentSymbols = useMemo(
    () => recentIds.map((id) => byId.get(id)).filter((s): s is MulberrySymbol => Boolean(s)),
    [byId, recentIds],
  );

  const favSymbols = useMemo(
    () => favIds.map((id) => byId.get(id)).filter((s): s is MulberrySymbol => Boolean(s)),
    [byId, favIds],
  );

  // ── Persist helpers ───────────────────────────────────────────────────────
  const saveRecent = useCallback((ids: string[]) => {
    setRecentIds(ids);
    AsyncStorage.setItem(RECENT_KEY, JSON.stringify(ids)).catch(() => undefined);
  }, []);

  const saveFavs = useCallback((ids: string[]) => {
    setFavIds(ids);
    setStoreFavIds(ids);
    AsyncStorage.setItem(FAV_KEY, JSON.stringify(ids)).catch(() => undefined);
  }, [setStoreFavIds]);

  const toggleFav = useCallback((id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    saveFavs(
      favIds.includes(id) ? favIds.filter((x) => x !== id) : [id, ...favIds],
    );
  }, [favIds, saveFavs]);

  // ── Selection ─────────────────────────────────────────────────────────────
  const toggleSelect = useCallback((id: string) => {
    Haptics.selectionAsync();
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }, []);

  // ── Select single symbol ──────────────────────────────────────────────────
  const handleSelect = useCallback(
    (sym: MulberrySymbol) => {
      if (multiMode) {
        toggleSelect(sym.id);
        return;
      }
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      const updatedRecents = [sym.id, ...recentIds.filter((id) => id !== sym.id)].slice(0, RECENT_LIMIT);
      saveRecent(updatedRecents);
      setSymbolPickerResult(sym.id);
      router.back();
    },
    [multiMode, recentIds, saveRecent, setSymbolPickerResult, toggleSelect],
  );

  // ── Confirm multi-select ──────────────────────────────────────────────────
  const handleConfirmMulti = useCallback(() => {
    if (selected.size === 0) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const ids = Array.from(selected);
    ids.forEach((id) => {
      const updatedRecents = [id, ...recentIds.filter((r) => r !== id)].slice(0, RECENT_LIMIT);
      saveRecent(updatedRecents);
    });
    setSymbolPickerMultiResult(ids);
    router.back();
  }, [selected, recentIds, saveRecent, setSymbolPickerMultiResult]);

  // ── Preview modal ─────────────────────────────────────────────────────────
  const openPreview = useCallback((sym: MulberrySymbol) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setPreviewSym(sym);
    Animated.spring(previewAnim, { toValue: 1, useNativeDriver: true }).start();
  }, [previewAnim]);

  const closePreview = useCallback(() => {
    Animated.timing(previewAnim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() =>
      setPreviewSym(null),
    );
  }, [previewAnim]);

  // ── Share symbol ──────────────────────────────────────────────────────────
  const handleShare = useCallback(async (sym: MulberrySymbol) => {
    try {
      const url = getSymbolUrl(sym);
      const isAvailable = await Sharing.isAvailableAsync();
      if (isAvailable) {
        await Sharing.shareAsync(url, { mimeType: "image/webp", dialogTitle: sym.label });
      }
    } catch {
      // non-fatal
    }
  }, []);

  // ── Shortcut chip tap ─────────────────────────────────────────────────────
  const handleShortcut = useCallback((query: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setSearchQ(query);
    setActiveSuperCat(null);
    searchRef.current?.focus();
  }, []);

  // ── Pack selection ─────────────────────────────────────────────────────────
  const handleSelectPack = useCallback(
    (pack: SymbolPack) => {
      if (multiMode) {
        // In multi-select mode: add all pack IDs to selected set immediately
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setSelected((prev) => {
          const next = new Set(prev);
          // Only add IDs that exist in the catalogue
          pack.ids.forEach((id) => {
            if (byId.has(id)) next.add(id);
          });
          return next;
        });
      } else {
        // In browse mode: show pack preview sheet
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
        setPackPreview(pack);
      }
    },
    [multiMode, byId],
  );

  // ── Back ──────────────────────────────────────────────────────────────────
  const handleBack = () => {
    if (activeSuperCat) { setActiveSuperCat(null); return; }
    router.back();
  };

  const isSearching = !!searchQ.trim();
  const navTitle = activeSuperCat
    ? activeSuperCat.label
    : isSearching
      ? `"${searchQ}"`
      : "Choose a Symbol";

  // ── Tile ──────────────────────────────────────────────────────────────────
  const SymbolTile = useCallback(
    ({
      sym,
      showPathHint = false,
    }: {
      sym: MulberrySymbol;
      showPathHint?: boolean;
    }) => {
      const isFav = favIds.includes(sym.id);
      const isChecked = multiMode && selected.has(sym.id);

      return (
        <Pressable
          style={[
            s.tile,
            {
              backgroundColor: isChecked
                ? colors.primary + "22"
                : colors.surface,
              borderWidth: isChecked ? 2 : 0,
              borderColor: isChecked ? colors.primary : "transparent",
            },
          ]}
          onPress={() => handleSelect(sym)}
          onLongPress={() => openPreview(sym)}
          delayLongPress={380}
          accessibilityRole="button"
          accessibilityLabel={sym.label}
          accessibilityState={{ selected: isChecked }}
        >
          {isChecked && (
            <View style={s.checkBadge}>
              <Ionicons name="checkmark-circle" size={18} color={colors.primary} />
            </View>
          )}
          <SymbolImage word={sym.label} size={50} />
          <Text
            style={[s.tileLabel, { color: colors.textSecondary }]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            {sym.label}
          </Text>
          {showPathHint && (
            <Text
              style={[s.tilePath, { color: colors.textMuted }]}
              numberOfLines={1}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {sym.category}
            </Text>
          )}
          {/* Fav indicator dot */}
          {isFav && (
            <View style={[s.favDot, { backgroundColor: "#FF375F" }]} />
          )}
        </Pressable>
      );
    },
    [colors, favIds, selected, multiMode, handleSelect, openPreview],
  );

  // ── Folder grid ───────────────────────────────────────────────────────────
  const renderFolders = () => (
    <FlatList
      key="symbol-picker-folders-2"
      data={SUPER_CATEGORIES}
      keyExtractor={(item) => item.key}
      numColumns={2}
      contentContainerStyle={s.folderGrid}
      columnWrapperStyle={s.twoCol}
      renderItem={({ item: sc }) => {
        const count = allSymbols.filter((sym) => matchesSuperCat(sym.category, sc)).length;
        return (
          <TouchableOpacity
            style={[
              s.folderCard,
              { backgroundColor: sc.color + "18", borderColor: sc.color + "40" },
            ]}
            onPress={() => {
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setActiveSuperCat(sc);
            }}
            accessibilityRole="button"
            accessibilityLabel={`${sc.label}, ${count} symbols`}
            activeOpacity={0.8}
          >
            <View style={[s.folderIcon, { backgroundColor: sc.color + "28" }]}>
              <Ionicons name={sc.icon as "star"} size={28} color={sc.color} />
            </View>
            <Text
              style={[s.folderLabel, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {sc.label}
            </Text>
            <Text style={[s.folderCount, { color: colors.textMuted }]}>
              {count}
            </Text>
          </TouchableOpacity>
        );
      }}
    />
  );

  // ── Browse inside a folder ────────────────────────────────────────────────
  const renderBrowse = () => {
    if (!activeSuperCat) return null;
    return (
      <SectionList
        sections={superCatSections}
        keyExtractor={(item) => item.id}
        stickySectionHeadersEnabled
        contentContainerStyle={{ paddingBottom: 120 }}
        renderSectionHeader={({ section }) => (
          <View style={[s.sectionHeaderRow, { backgroundColor: colors.background }]}>
            <Text style={[s.sectionHeader, { color: colors.textSecondary }]}>
              {section.title}
            </Text>
            <Text style={[s.sectionCount, { color: colors.textMuted }]}>
              {section.data.length}
            </Text>
          </View>
        )}
        renderItem={({ item, section }) => {
          if (section.data[0].id !== item.id) return null;
          return (
            <FlatList
              data={section.data}
              horizontal
              showsHorizontalScrollIndicator={false}
              keyExtractor={(sym) => sym.id}
              contentContainerStyle={s.hRow}
              renderItem={({ item: sym }) => <SymbolTile sym={sym} />}
            />
          );
        }}
      />
    );
  };

  // ── Flat grid (search / all / favourites) ─────────────────────────────────
  const flatData = isSearching
    ? searchResults
    : tab === "all"
      ? allSymbols
      : tab === "favourites"
        ? favSymbols
        : [];

  const renderFlat = () => (
    <FlatList
      key={`symbol-picker-${isSearching ? "search" : tab}-${COLS}`}
      data={flatData}
      keyExtractor={(item) => item.id}
      numColumns={COLS}
      contentContainerStyle={s.flatGrid}
      columnWrapperStyle={s.twoCol}
      initialNumToRender={40}
      maxToRenderPerBatch={40}
      windowSize={5}
      renderItem={({ item }) => (
        <SymbolTile sym={item} showPathHint={isSearching} />
      )}
      ListEmptyComponent={
        <View style={s.empty}>
          <Ionicons
            name={tab === "favourites" ? "heart-outline" : "search-outline"}
            size={52}
            color={colors.textMuted}
          />
          <Text style={[s.emptyTitle, { color: colors.text }]}>
            {tab === "favourites" ? "No favourites yet" : "No symbols found"}
          </Text>
          <Text style={[s.emptyText, { color: colors.textMuted }]}>
            {tab === "favourites"
              ? "Long-press any symbol to preview, then tap ♥ to save"
              : `Try a different search term`}
          </Text>
        </View>
      }
    />
  );

  // ── Recents row ───────────────────────────────────────────────────────────
  const renderRecents = () => {
    if (recentSymbols.length === 0 || isSearching || activeSuperCat) return null;
    return (
      <View style={s.recentWrap}>
        <Text style={[s.recentTitle, { color: colors.textSecondary }]}>Recent</Text>
        <FlatList
          data={recentSymbols}
          horizontal
          keyExtractor={(item) => item.id}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.recentRow}
          renderItem={({ item }) => <SymbolTile sym={item} />}
        />
      </View>
    );
  };

  // ── Shortcut chips ────────────────────────────────────────────────────────
  const renderShortcuts = () => {
    if (isSearching || activeSuperCat || tab !== "folders") return null;
    return (
      <View style={[s.shortcutWrap, { borderBottomColor: colors.separator }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.shortcutRow}
        >
          {SHORTCUTS.map((sc) => (
            <TouchableOpacity
              key={sc.label}
              style={[s.chip, { backgroundColor: colors.surface, borderColor: colors.separator }]}
              onPress={() => handleShortcut(sc.query)}
              activeOpacity={0.7}
            >
              <Text style={[s.chipLabel, { color: colors.text }]}>{sc.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>
    );
  };

  // ── Symbol Packs row ──────────────────────────────────────────────────────
  const renderPacks = () => {
    if (isSearching || activeSuperCat) return null;
    return (
      <View style={[s.packsWrap, { borderBottomColor: colors.separator }]}>
        <Text style={[s.packsTitle, { color: colors.textSecondary }]}>
          {multiMode ? "Quick Add Packs, tap to add all" : "Symbol Packs"}
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={s.packsRow}
        >
          {SYMBOL_PACKS.map((pack) => {
            const validCount = pack.ids.filter((id) => byId.has(id)).length;
            const addedCount = multiMode
              ? pack.ids.filter((id) => selected.has(id)).length
              : 0;
            const allAdded = multiMode && addedCount === validCount;
            return (
              <TouchableOpacity
                key={pack.key}
                style={[
                  s.packChip,
                  {
                    backgroundColor: allAdded
                      ? pack.color + "30"
                      : pack.color + "15",
                    borderColor: allAdded ? pack.color : pack.color + "50",
                    borderWidth: allAdded ? 2 : 1,
                  },
                ]}
                onPress={() => handleSelectPack(pack)}
                activeOpacity={0.75}
              >
                <Ionicons
                  name={pack.icon as "star"}
                  size={14}
                  color={pack.color}
                />
                <Text style={[s.packChipLabel, { color: pack.color }]}>
                  {pack.label}
                </Text>
                <View
                  style={[s.packCount, { backgroundColor: pack.color + "25" }]}
                >
                  <Text style={[s.packCountText, { color: pack.color }]}>
                    {allAdded ? "✓" : validCount}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>
    );
  };

  // ── Pack preview modal (browse mode) ──────────────────────────────────────
  const renderPackPreview = () => {
    if (!packPreview) return null;
    const symbols = packPreview.ids
      .map((id) => byId.get(id))
      .filter((s): s is MulberrySymbol => Boolean(s));

    return (
      <Modal
        transparent
        animationType="slide"
        onRequestClose={() => setPackPreview(null)}
      >
        <View style={[s.packModalOverlay, { backgroundColor: "rgba(0,0,0,0.5)" }]}>
          <View style={[s.packModal, { backgroundColor: colors.surface }]}>
            {/* Header */}
            <View style={s.packModalHeader}>
              <View style={[s.packModalIcon, { backgroundColor: packPreview.color + "20" }]}>
                <Ionicons name={packPreview.icon as "star"} size={20} color={packPreview.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={[s.packModalTitle, { color: colors.text }]}>
                  {packPreview.label}
                </Text>
                <Text style={[s.packModalSub, { color: colors.textMuted }]}>
                  {symbols.length} symbols
                </Text>
              </View>
              <TouchableOpacity onPress={() => setPackPreview(null)}>
                <Ionicons name="close-circle" size={26} color={colors.textMuted} />
              </TouchableOpacity>
            </View>
            {/* Symbol grid preview */}
            <FlatList
              key={`symbol-picker-pack-preview-${packPreview.key}-5`}
              data={symbols}
              numColumns={5}
              keyExtractor={(item) => item.id}
              contentContainerStyle={s.packModalGrid}
              columnWrapperStyle={{ gap: 6 }}
              renderItem={({ item: sym }) => (
                <TouchableOpacity
                  style={[s.packModalTile, { backgroundColor: colors.background }]}
                  onPress={() => {
                    setPackPreview(null);
                    handleSelect(sym);
                  }}
                >
                  <SymbolImage word={sym.label} size={42} />
                  <Text style={[s.packModalTileLabel, { color: colors.textSecondary }]} numberOfLines={1}>
                    {sym.label}
                  </Text>
                </TouchableOpacity>
              )}
            />
            {/* Select all button */}
            <TouchableOpacity
              style={[s.packModalSelectAll, { backgroundColor: packPreview.color }]}
              onPress={() => {
                setPackPreview(null);
                setMultiMode(true);
                setSelected(new Set(symbols.map((s) => s.id)));
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
              }}
            >
              <Ionicons name="checkmark-done" size={18} color="#fff" />
              <Text style={s.packModalSelectAllLabel}>
                Select all {symbols.length}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    );
  };

  // ── Multi-select toolbar ──────────────────────────────────────────────────
  const renderMultiToolbar = () => {
    if (!multiMode) return null;
    return (
      <View style={[s.multiToolbar, { backgroundColor: colors.primary }]}>
        <TouchableOpacity
          style={s.multiBtn}
          onPress={() => { setMultiMode(false); setSelected(new Set()); }}
        >
          <Ionicons name="close" size={20} color="#fff" />
          <Text style={s.multiBtnLabel}>Cancel</Text>
        </TouchableOpacity>
        <Text style={s.multiCount}>
          {selected.size} selected
        </Text>
        <TouchableOpacity
          style={[s.multiBtn, s.multiConfirm, { opacity: selected.size === 0 ? 0.4 : 1 }]}
          onPress={handleConfirmMulti}
          disabled={selected.size === 0}
        >
          <Ionicons name="checkmark" size={20} color="#fff" />
          <Text style={s.multiBtnLabel}>Add {selected.size > 0 ? `(${selected.size})` : ""}</Text>
        </TouchableOpacity>
      </View>
    );
  };

  // ── Preview modal ─────────────────────────────────────────────────────────
  const renderPreview = () => {
    if (!previewSym) return null;
    const isFav = favIds.includes(previewSym.id);
    const isChecked = selected.has(previewSym.id);

    return (
      <Modal transparent animationType="none" onRequestClose={closePreview}>
        <Pressable style={s.modalOverlay} onPress={closePreview}>
          <Animated.View
            style={[
              s.previewCard,
              {
                backgroundColor: colors.surface,
                transform: [
                  { scale: previewAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) },
                ],
                opacity: previewAnim,
              },
            ]}
          >
            <View style={s.previewImageWrap}>
              <ExpoImage
                source={{ uri: getSymbolUrl(previewSym) }}
                style={s.previewImage}
                contentFit="contain"
                cachePolicy="disk"
              />
            </View>
            <Text style={[s.previewLabel, { color: colors.text }]}>
              {previewSym.label}
            </Text>
            <Text style={[s.previewCat, { color: colors.textMuted }]}>
              {previewSym.category}
            </Text>
            <Text style={[s.previewId, { color: colors.textMuted }]}>
              ID: {previewSym.id}
            </Text>

            {/* Action row */}
            <View style={s.previewActions}>
              {/* Favourite */}
              <TouchableOpacity
                style={[s.previewAction, { backgroundColor: isFav ? "#FF375F22" : colors.background }]}
                onPress={() => { toggleFav(previewSym.id); closePreview(); }}
              >
                <Ionicons name={isFav ? "heart" : "heart-outline"} size={22} color="#FF375F" />
                <Text style={[s.previewActionLabel, { color: colors.textSecondary }]}>
                  {isFav ? "Unfave" : "Favourite"}
                </Text>
              </TouchableOpacity>

              {/* Select / use */}
              <TouchableOpacity
                style={[s.previewAction, { backgroundColor: colors.primary + "18" }]}
                onPress={() => {
                  closePreview();
                  if (multiMode) {
                    toggleSelect(previewSym.id);
                  } else {
                    handleSelect(previewSym);
                  }
                }}
              >
                <Ionicons
                  name={isChecked ? "checkmark-circle" : "add-circle-outline"}
                  size={22}
                  color={colors.primary}
                />
                <Text style={[s.previewActionLabel, { color: colors.textSecondary }]}>
                  {isChecked ? "Deselect" : "Use"}
                </Text>
              </TouchableOpacity>

              {/* Share */}
              <TouchableOpacity
                style={[s.previewAction, { backgroundColor: colors.background }]}
                onPress={() => { closePreview(); handleShare(previewSym); }}
              >
                <Ionicons name="share-outline" size={22} color={colors.textSecondary} />
                <Text style={[s.previewActionLabel, { color: colors.textSecondary }]}>Share</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </Pressable>
      </Modal>
    );
  };

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={[s.root, { backgroundColor: colors.background }]} edges={["top", "bottom"]}>

      {/* ── Nav bar ──────────────────────────────────────────────────────── */}
      <View style={[s.nav, { borderBottomColor: colors.separator, backgroundColor: colors.surface }]}>
        <TouchableOpacity
          onPress={handleBack}
          style={s.navBtn}
          accessibilityRole="button"
          accessibilityLabel={activeSuperCat ? "Back to folders" : "Cancel"}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={26} color={colors.primary} />
        </TouchableOpacity>
        <Text
          style={[s.navTitle, { color: colors.text }]}
          numberOfLines={1}
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          {navTitle}
        </Text>
        {/* Multi-select toggle */}
        <TouchableOpacity
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            setMultiMode((m) => !m);
            if (multiMode) setSelected(new Set());
          }}
          style={s.navBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel={multiMode ? "Exit multi-select" : "Multi-select mode"}
        >
          <Ionicons
            name={multiMode ? "checkmark-done-circle" : "checkmark-done-circle-outline"}
            size={24}
            color={multiMode ? colors.primary : colors.textSecondary}
          />
        </TouchableOpacity>
      </View>

      {/* ── Multi-select toolbar ─────────────────────────────────────────── */}
      {renderMultiToolbar()}

      {/* ── Search bar ───────────────────────────────────────────────────── */}
      <View
        style={[s.searchWrap, { backgroundColor: colors.surface, borderBottomColor: colors.separator }]}
      >
        <View style={[s.searchInner, { backgroundColor: colors.searchBg, borderColor: colors.searchBorder }]}>
          <Ionicons name="search" size={16} color={colors.textSecondary} />
          <TextInput
            ref={searchRef}
            style={[s.searchInput, { color: colors.text }]}
            placeholder={`Search ${allSymbols.length.toLocaleString()} symbols…`}
            placeholderTextColor={colors.textMuted}
            value={searchQ}
            onChangeText={(q) => { setSearchQ(q); if (q) setActiveSuperCat(null); }}
            returnKeyType="search"
            clearButtonMode="while-editing"
            autoCorrect={false}
          />
          {searchQ.length > 0 && Platform.OS === "android" && (
            <TouchableOpacity onPress={() => setSearchQ("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close-circle" size={16} color={colors.textMuted} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* ── Shortcut chips ───────────────────────────────────────────────── */}
      {renderShortcuts()}

      {/* ── Symbol Packs ─────────────────────────────────────────────────── */}
      {renderPacks()}

      {/* ── Tabs (hidden when inside a folder or searching) ──────────────── */}
      {!activeSuperCat && !isSearching && (
        <View style={[s.tabRow, { borderBottomColor: colors.separator }]}>
          {(["folders", "all", "favourites"] as TabKey[]).map((t) => (
            <TouchableOpacity
              key={t}
              style={[
                s.tabBtn,
                tab === t && { borderBottomColor: colors.primary, borderBottomWidth: 2 },
              ]}
              onPress={() => setTab(t)}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === t }}
            >
              {t === "favourites" ? (
                <Ionicons
                  name={tab === t ? "heart" : "heart-outline"}
                  size={16}
                  color={tab === t ? "#FF375F" : colors.textSecondary}
                />
              ) : (
                <Text
                  style={[s.tabLabel, { color: tab === t ? colors.primary : colors.textSecondary }]}
                >
                  {t === "folders" ? "Folders" : "All"}
                </Text>
              )}
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* ── Recents row ──────────────────────────────────────────────────── */}
      {renderRecents()}

      {/* ── Main content ─────────────────────────────────────────────────── */}
      {isSearching
        ? renderFlat()
        : activeSuperCat
          ? renderBrowse()
          : tab === "folders"
            ? renderFolders()
            : renderFlat()}

      {/* ── Preview modal ────────────────────────────────────────────────── */}
      {renderPreview()}

      {/* ── Pack preview modal ───────────────────────────────────────────── */}
      {renderPackPreview()}
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const s = StyleSheet.create({
  root: { flex: 1 },

  nav: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.sm,
    height: 50,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  navBtn: { width: 44, height: 44, justifyContent: "center", alignItems: "center" },
  navTitle: {
    flex: 1,
    textAlign: "center",
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },

  searchWrap: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  searchInner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    padding: 0,
  },

  shortcutWrap: { paddingVertical: 8, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "rgba(0,0,0,0.08)" },
  shortcutRow: { paddingHorizontal: Spacing.md, gap: 8 },
  chip: {
    borderRadius: 16,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  chipLabel: { fontSize: FontSize.footnote, fontFamily: Fonts.medium },

  tabRow: { flexDirection: "row", borderBottomWidth: StyleSheet.hairlineWidth },
  tabBtn: { flex: 1, alignItems: "center", justifyContent: "center", paddingVertical: 10 },
  tabLabel: { fontSize: FontSize.callout, fontFamily: Fonts.medium },

  folderGrid: { padding: Spacing.md, gap: Spacing.sm },
  twoCol: { gap: Spacing.sm, flex: 1 },
  folderCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: "center",
    gap: 4,
    minHeight: 110,
    justifyContent: "center",
  },
  folderIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  folderLabel: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.semibold,
    textAlign: "center",
  },
  folderCount: { fontSize: FontSize.caption2, fontFamily: Fonts.regular },

  sectionHeaderRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: 6,
  },
  sectionHeader: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    flex: 1,
  },
  sectionCount: { fontSize: FontSize.caption2, fontFamily: Fonts.regular },
  hRow: { paddingHorizontal: Spacing.sm, paddingBottom: Spacing.sm },

  tile: {
    width: TILE,
    borderRadius: Radius.md,
    alignItems: "center",
    padding: 6,
    gap: 4,
    margin: 3,
    position: "relative",
  },
  tileLabel: {
    fontSize: 10,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: 13,
  },
  tilePath: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.regular,
    textAlign: "center",
  },
  checkBadge: {
    position: "absolute",
    top: 4,
    right: 4,
    zIndex: 10,
  },
  favDot: {
    position: "absolute",
    top: 4,
    left: 4,
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },

  flatGrid: { padding: Spacing.sm },

  recentWrap: { paddingTop: Spacing.sm },
  recentTitle: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  recentRow: { paddingHorizontal: Spacing.sm },

  empty: { alignItems: "center", paddingTop: 72, gap: 12, paddingHorizontal: 32 },
  emptyTitle: { fontSize: FontSize.callout, fontFamily: Fonts.semibold, textAlign: "center" },
  emptyText: { fontSize: FontSize.footnote, fontFamily: Fonts.regular, textAlign: "center", lineHeight: 20 },

  multiToolbar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
  },
  multiBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingVertical: 4,
    paddingHorizontal: 10,
    borderRadius: Radius.sm,
  },
  multiConfirm: {
    backgroundColor: "rgba(255,255,255,0.2)",
  },
  multiBtnLabel: { color: "#fff", fontSize: FontSize.footnote, fontFamily: Fonts.semibold },
  multiCount: { color: "#fff", fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.55)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  previewCard: {
    width: "100%",
    maxWidth: 340,
    borderRadius: Radius.xl,
    padding: Spacing.lg,
    alignItems: "center",
    gap: 8,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 20,
  },
  previewImageWrap: {
    width: 160,
    height: 160,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 4,
  },
  previewImage: { width: 160, height: 160 },
  previewLabel: {
    fontSize: FontSize.title3,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  previewCat: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    textAlign: "center",
  },
  previewId: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.regular,
    opacity: 0.6,
  },
  previewActions: {
    flexDirection: "row",
    gap: 10,
    marginTop: 12,
    width: "100%",
  },
  previewAction: {
    flex: 1,
    alignItems: "center",
    gap: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  previewActionLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.medium,
  },

  // Packs
  packsWrap: {
    paddingTop: 10,
    paddingBottom: 6,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  packsTitle: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    paddingHorizontal: Spacing.md,
    marginBottom: 6,
  },
  packsRow: { paddingHorizontal: Spacing.md, gap: 8 },
  packChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 6,
  },
  packChipLabel: { fontSize: FontSize.caption1, fontFamily: Fonts.semibold },
  packCount: {
    borderRadius: 8,
    paddingHorizontal: 5,
    paddingVertical: 1,
    minWidth: 20,
    alignItems: "center",
  },
  packCountText: { fontSize: 10, fontFamily: Fonts.bold },

  // Pack preview modal
  packModalOverlay: {
    flex: 1,
    justifyContent: "flex-end",
  },
  packModal: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "80%",
    paddingBottom: 24,
  },
  packModalHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: Spacing.md,
    paddingTop: 20,
  },
  packModalIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  packModalTitle: { fontSize: FontSize.callout, fontFamily: Fonts.bold },
  packModalSub: { fontSize: FontSize.caption1, fontFamily: Fonts.regular },
  packModalGrid: { paddingHorizontal: Spacing.md, paddingBottom: 16, gap: 8 },
  packModalTile: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: Radius.md,
    alignItems: "center",
    justifyContent: "center",
    padding: 4,
    gap: 3,
    maxWidth: 70,
  },
  packModalTileLabel: {
    fontSize: 9,
    fontFamily: Fonts.regular,
    textAlign: "center",
  },
  packModalSelectAll: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginHorizontal: Spacing.md,
    paddingVertical: 14,
    borderRadius: Radius.lg,
  },
  packModalSelectAllLabel: {
    color: "#fff",
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },
});
