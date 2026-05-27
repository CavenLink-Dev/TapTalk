import SuccessAnimation from "@/components/SuccessAnimation";
import ErrorAnimation from "@/components/ErrorAnimation";
import SymbolImage from "@/components/SymbolImage";
import { STARTER_AAC_WORDS, StarterWord } from "@/constants/data";
import { DEFAULT_CATEGORIES } from "@/constants/categories";
import { folderMulberryUrl, resolveCategory } from "@/lib/categories";
import {
  Fonts,
  FontSize,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import { ensureDefaultBoard, isValidUUID } from "@/lib/boards";
import { invalidateOfflineSync } from "@/lib/offlineSyncDiff";
import { fuzzyMatchSymbolLabel } from "@/lib/symbolAliases";
import { errorCode, errorMessage } from "@/lib/errors";
import { MulberrySymbol, getSymbolById, searchSymbols } from "@/lib/mulberry";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useState, useCallback } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

type Source = "suggested" | "search" | "icon" | "photo";
type CellType = "symbol" | "folder";
type FolderOption = {
  id: string;
  label: string;
  color: string | null;
  sub_board_id: string;
  path: string;
};

export default function CellEditScreen() {
  const styles = useStyles();
  const params = useLocalSearchParams<{ type?: string; label?: string }>();

  const session = useAppStore((s) => s.session);
  const cells = useAppStore((s) => s.cells);
  const currentBoard = useAppStore((s) => s.currentBoardId);
  const symbolPickerResult = useAppStore((s) => s.symbolPickerResult);
  const setSymbolPickerResult = useAppStore((s) => s.setSymbolPickerResult);

  // When symbol-picker returns a selection, auto-wire it in
  useEffect(() => {
    if (!symbolPickerResult) return;
    const sym = getSymbolById(symbolPickerResult);
    if (sym) {
      setMulberryId(sym.id);
      setSource("search");
      if (!label) setLabel(sym.label);
    }
    setSymbolPickerResult(null);
  }, [symbolPickerResult]);

  const [type, setType] = useState<CellType>("symbol");
  const [label, setLabel] = useState("");
  const [category, setCategory] = useState<StarterWord["category"]>("core");
  const [source, setSource] = useState<Source>("suggested");
  const [mulberryId, setMulberryId] = useState<string | null>(null);
  const [iconName, setIconName] = useState<
    keyof typeof Ionicons.glyphMap | null
  >(null);
  const [customUri, setCustomUri] = useState<string | null>(null);
  const [parentFolderId, setParentFolderId] = useState<string | null>(null);
  const [searchQ, setSearchQ] = useState("");
  const [saving, setSaving] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [typoSuggestion, setTypoSuggestion] = useState<string | null>(null);

  useEffect(() => {
    if (params.type === "folder") {
      setType("folder");
    }
  }, [params.type]);

  useEffect(() => {
    const raw = typeof params.label === "string" ? params.label.trim() : "";
    if (raw) {
      setLabel(raw);
      setType("symbol");
    }
  }, [params.label]);

  // Placement picker — shown after symbol is built, before it's committed to DB
  const [showPlacementPicker, setShowPlacementPicker] = useState(false);
  const [folderOptions, setFolderOptions] = useState<FolderOption[]>([]);
  const [pendingCellData, setPendingCellData] = useState<null | {
    label: string;
    symbol_url: string | null;
    emoji: string | null;
    color: string;
    category: string;
    sub_board_id: string | null;
  }>(null);

  // Legacy keys (e.g. 'clothing' on an old cell) resolve to their new
  // merged folder so the picker doesn't crash on missing colour/icon.
  const cat = resolveCategory(category);
  const catColor = cat.color;
  const { colors } = useTheme();

  // Folder cells already on the current board (for "place inside folder")
  const existingFolders = useMemo(
    () => cells.filter((c) => !!c.sub_board_id && !c.is_hidden),
    [cells],
  );

  useEffect(() => {
    const userId = session?.user.id;
    if (!userId) return;
    let cancelled = false;
    const loadFolderOptions = async () => {
      const { data } = await supabase
        .from("cells")
        .select("id, label, color, board_id, sub_board_id, is_hidden")
        .eq("user_id", userId)
        .not("sub_board_id", "is", null);
      if (!data || cancelled) return;
      const visibleFolders = (data as any[]).filter(
        (row) => !row.is_hidden && !!row.sub_board_id,
      );
      const parentByBoard = new Map<string, any>();
      visibleFolders.forEach((row) => {
        parentByBoard.set(row.sub_board_id, row);
      });
      const mapped: FolderOption[] = visibleFolders.map((row) => {
        const pathSegments = [row.label as string];
        const seen = new Set<string>();
        let cursor: string | null = row.board_id;
        while (cursor && !seen.has(cursor)) {
          seen.add(cursor);
          const parent = parentByBoard.get(cursor);
          if (!parent) break;
          pathSegments.unshift(parent.label);
          cursor = parent.board_id;
        }
        return {
          id: row.id,
          label: row.label,
          color: row.color ?? null,
          sub_board_id: row.sub_board_id,
          path: pathSegments.join(" > "),
        };
      });
      setFolderOptions(mapped.sort((a, b) => a.path.localeCompare(b.path)));
    };
    loadFolderOptions().catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [session?.user.id, cells]);

  // ── Symbol-source pickers ──────────────────────────────────────────────
  const pickFromStarters = (w: StarterWord) => {
    Haptics.selectionAsync();
    setLabel(w.label);
    setCategory(w.category);
    setIconName(w.icon);
    setMulberryId(null);
    setCustomUri(null);
  };
  const pickFromSearch = (w: MulberrySymbol) => {
    Haptics.selectionAsync();
    setLabel(w.label);
    setMulberryId(w.id);
    setIconName(null);
    setCustomUri(null);
  };
  const pickIcon = (name: keyof typeof Ionicons.glyphMap) => {
    Haptics.selectionAsync();
    setIconName(name);
    setMulberryId(null);
    setCustomUri(null);
  };
  const pickPhoto = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.error("Permission needed", {
        description: "Allow photo access to use a custom picture.",
      });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]) {
      setCustomUri(res.assets[0].uri);
      setMulberryId(null);
      setIconName(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };
  const takePhoto = async () => {
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      toast.error("Permission needed", {
        description: "Allow camera access to take a photo.",
      });
      return;
    }
    const res = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });
    if (!res.canceled && res.assets[0]) {
      setCustomUri(res.assets[0].uri);
      setMulberryId(null);
      setIconName(null);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  // ── Save ────────────────────────────────────────────────────────────────
  const onSave = async () => {
    const userId = session?.user.id;
    if (!userId) {
      toast.error("Not signed in", {
        description: "Please sign in to save symbols.",
      });
      return;
    }
    const trimmed = label.trim();
    if (!trimmed) {
      toast.error("Title required", {
        description: "Give this cell a short label that the app can speak.",
      });
      return;
    }
    // Helper 9: Typo fixer — surface suggestion if label looks misspelled
    if (type === "symbol" && !mulberryId && !customUri && !iconName) {
      const suggestion = fuzzyMatchSymbolLabel(trimmed);
      if (suggestion && suggestion.toLowerCase() !== trimmed.toLowerCase()) {
        setTypoSuggestion(suggestion);
      }
    }
    setSaving(true);
    try {
      // Try to resolve the board; if it fails, clear the cache and retry once.
      let defaultBoardId = await ensureDefaultBoard(userId);
      if (!defaultBoardId) {
        // Clear cached board and retry - handles stale state after re-login.
        useAppStore.getState().setDefaultBoardId(null as any);
        defaultBoardId = await ensureDefaultBoard(userId);
      }
      if (!defaultBoardId) {
        throw new Error(
          "Could not create your symbol board. Please check your internet connection and try again.",
        );
      }

      // Place this cell either on the current board, on the default, or
      // inside an existing folder (which means the folder's sub_board_id).
      // Guard: discard any stale fake board IDs (e.g. '__local_default__').
      let targetBoardId =
        (isValidUUID(currentBoard) ? currentBoard : null) ?? defaultBoardId;
      if (parentFolderId) {
        const selectedFolder =
          folderOptions.find((folder) => folder.id === parentFolderId) ??
          existingFolders.find((folder) => folder.id === parentFolderId);
        if (selectedFolder?.sub_board_id)
          targetBoardId = selectedFolder.sub_board_id;
      }

      // For a folder cell, create a child board first.
      let subBoardId: string | null = null;
      if (type === "folder") {
        const { data: created, error } = await supabase
          .from("boards")
          .insert({ user_id: userId, name: trimmed, is_default: false })
          .select("id")
          .single();
        if (error || !created)
          throw error ?? new Error("Could not create folder.");
        subBoardId = created.id;
      }

      // Determine the cell's symbol_url:
      //   • photo  → local URI (works on this device; cloud sync deferred)
      //   • search → `mulberry:<id>` (resolved by resolveSymbolSource at render time)
      //   • else (suggested / icon / no source) → null; tile resolves
      //     pictogram from `label` or falls back to `emoji` (icon glyph name)
      const symbol_url =
        customUri ??
        (mulberryId
          ? `mulberry:${mulberryId}`
          : type === "folder"
            ? folderMulberryUrl(cat.key)
            : null);

      // We re-purpose the `cells.emoji` DB column to carry Ionicon glyph names.
      // Folder icons use an `icon:` prefix so existing literal emoji values still
      // render as emoji elsewhere without a database migration.
      const iconGlyph =
        type === "folder" ? `icon:${iconName ?? "folder"}` : (iconName ?? null);

      // Show placement picker — user chooses where to put the cell
      setPendingCellData({
        label: trimmed,
        symbol_url,
        emoji: iconGlyph,
        color: catColor,
        category: cat.key,
        sub_board_id: subBoardId ?? null,
      });
      setSaving(false);
      setShowPlacementPicker(true);
      return;
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      setShowError(true);
      const code = errorCode(err);
      const msg = errorMessage(err);
      if (code === "42P01" || msg.includes("relation")) {
        toast.error("Database not set up", {
          description:
            "Run supabase/schema.sql in your Supabase SQL Editor, then reload the schema cache.",
        });
      } else {
        toast.error("Could not save", { description: msg });
      }
    } finally {
      setSaving(false);
    }
  };

  // ── Placement picker handlers ──────────────────────────────────────────

  /** Add directly to the current board root */
  const commitToBoard = useCallback(
    async (boardId: string) => {
      const userId = session?.user.id;
      if (!userId || !pendingCellData) return;
      setSaving(true);
      const { error } = await supabase.from("cells").insert({
        board_id: boardId,
        user_id: userId,
        ...pendingCellData,
        position:
          cells.length > 0 ? Math.max(...cells.map((c) => c.position)) + 1 : 0,
        is_hidden: false,
      });
      setSaving(false);
      if (error) {
        toast.error("Could not save", { description: error.message });
      } else {
        invalidateOfflineSync().catch(() => undefined);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowSuccess(true);
        setShowPlacementPicker(false);
        setPendingCellData(null);
      }
    },
    [session?.user.id, pendingCellData, cells],
  );

  /** Add into a specific existing folder's sub-board */
  const commitToFolder = useCallback(
    async (folder: FolderOption) => {
      const userId = session?.user.id;
      if (!userId || !pendingCellData) return;
      setSaving(true);
      // Get current cell count in the sub-board for position
      const { count } = await supabase
        .from("cells")
        .select("id", { count: "exact", head: true })
        .eq("board_id", folder.sub_board_id);
      const { error } = await supabase.from("cells").insert({
        board_id: folder.sub_board_id,
        user_id: userId,
        ...pendingCellData,
        position: count ?? 0,
        is_hidden: false,
      });
      setSaving(false);
      if (error) {
        toast.error("Could not save", { description: error.message });
      } else {
        invalidateOfflineSync().catch(() => undefined);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        setShowSuccess(true);
        setShowPlacementPicker(false);
        setPendingCellData(null);
      }
    },
    [session?.user.id, pendingCellData],
  );

  /**
   * Auto Create Path — finds or creates the folder chain matching the cell's
   * category, then places the symbol at the deepest level.
   * e.g. Food → Lunch → [symbol here]
   */
  const commitAutoPath = useCallback(
    async (defaultBoardId: string) => {
      const userId = session?.user.id;
      if (!userId || !pendingCellData) return;
      setSaving(true);
      try {
        // Find existing category folder on root board
        const catKey = pendingCellData.category;
        const catFolder = cells.find(
          (c) => c.category === catKey && !!c.sub_board_id,
        );
        let targetBoardId = catFolder?.sub_board_id ?? defaultBoardId;

        if (!catFolder) {
          // Create the category folder if it doesn't exist
          const { data: newSub } = await supabase
            .from("boards")
            .insert({
              user_id: userId,
              name: pendingCellData.category,
              is_default: false,
            })
            .select("id")
            .single();
          if (newSub?.id) {
            await supabase.from("cells").insert({
              board_id: defaultBoardId,
              user_id: userId,
              label: pendingCellData.category,
              symbol_url: null,
              color: pendingCellData.color,
              category: catKey,
              position: cells.length,
              is_hidden: false,
              sub_board_id: newSub.id,
              emoji: `icon:folder`,
            });
            targetBoardId = newSub.id;
          }
        }

        // Place symbol in the target board
        const { count } = await supabase
          .from("cells")
          .select("id", { count: "exact", head: true })
          .eq("board_id", targetBoardId);
        const { error } = await supabase.from("cells").insert({
          board_id: targetBoardId,
          user_id: userId,
          ...pendingCellData,
          position: count ?? 0,
          is_hidden: false,
        });
        if (error) throw error;
        invalidateOfflineSync().catch(() => undefined);
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        toast.success("Added to path", {
          description: `Placed in ${pendingCellData.category}`,
        });
        setShowSuccess(true);
        setShowPlacementPicker(false);
        setPendingCellData(null);
      } catch (err: any) {
        toast.error("Could not auto-place", { description: err?.message });
      } finally {
        setSaving(false);
      }
    },
    [session?.user.id, pendingCellData, cells],
  );

  // ── Type-ahead search results ──────────────────────────────────────────
  const searchHits = useMemo(
    () => (source === "search" ? searchSymbols(searchQ, 60) : []),
    [searchQ, source],
  );

  return (
    <SafeAreaView
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      {/* ── Placement Picker Modal ─────────────────────────────────────────── */}
      <Modal
        visible={showPlacementPicker}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowPlacementPicker(false)}
      >
        <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
          <View style={{ padding: Spacing.lg, gap: Spacing.md }}>
            <Text
              style={{
                fontFamily: Fonts.black,
                fontSize: FontSize.xxl,
                color: colors.text,
              }}
            >
              Where to add?
            </Text>
            <Text
              style={{
                fontFamily: Fonts.regular,
                fontSize: FontSize.callout,
                color: colors.textSecondary,
              }}
            >
              Choose where "{pendingCellData?.label}" will appear.
            </Text>

            {/* Option 1: Add to Board (root) */}
            <TouchableOpacity
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: Spacing.md,
                backgroundColor: colors.surface,
                borderRadius: Radius.lg,
                padding: Spacing.md,
                borderWidth: 1,
                borderColor: colors.border,
                minHeight: 72,
              }}
              onPress={async () => {
                const boardId = await ensureDefaultBoard(
                  session?.user.id ?? "",
                );
                if (boardId) commitToBoard(boardId);
              }}
              accessibilityRole="button"
              accessibilityLabel="Add to main board"
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: colors.primary + "20",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="grid" size={24} color={colors.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: Fonts.bold,
                    fontSize: FontSize.md,
                    color: colors.text,
                  }}
                >
                  Add to Board
                </Text>
                <Text
                  style={{
                    fontFamily: Fonts.regular,
                    fontSize: FontSize.sm,
                    color: colors.textSecondary,
                  }}
                >
                  Places the symbol on your main Talk board
                </Text>
              </View>
              <Ionicons
                name="chevron-forward"
                size={20}
                color={colors.textMuted}
              />
            </TouchableOpacity>

            {/* Option 2: Add to Existing Folder */}
            {folderOptions.length > 0 && (
              <View style={{ gap: 8 }}>
                <Text
                  style={{
                    fontFamily: Fonts.semibold,
                    fontSize: FontSize.xs,
                    color: colors.textMuted,
                    textTransform: "uppercase",
                    letterSpacing: 0.5,
                    paddingHorizontal: 4,
                  }}
                >
                  Add to Folder
                </Text>
                {folderOptions.slice(0, 8).map((folder) => (
                  <TouchableOpacity
                    key={folder.id}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: Spacing.md,
                      backgroundColor: colors.surface,
                      borderRadius: Radius.lg,
                      padding: Spacing.md,
                      borderWidth: 1,
                      borderColor: colors.border,
                      minHeight: 56,
                    }}
                    onPress={() => commitToFolder(folder)}
                    accessibilityRole="button"
                    accessibilityLabel={`Add to ${folder.path} folder`}
                  >
                    <View
                      style={{
                        width: 36,
                        height: 36,
                        borderRadius: 8,
                        backgroundColor:
                          (folder.color ?? colors.primary) + "25",
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <Ionicons
                        name="folder"
                        size={20}
                        color={folder.color ?? colors.primary}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontFamily: Fonts.semibold,
                          fontSize: FontSize.md,
                          color: colors.text,
                        }}
                        numberOfLines={1}
                      >
                        {folder.label}
                      </Text>
                      <Text
                        style={{
                          fontFamily: Fonts.regular,
                          fontSize: FontSize.xs,
                          color: colors.textSecondary,
                          marginTop: 1,
                        }}
                        numberOfLines={1}
                      >
                        {folder.path}
                      </Text>
                    </View>
                    <Ionicons
                      name="chevron-forward"
                      size={18}
                      color={colors.textMuted}
                    />
                  </TouchableOpacity>
                ))}
              </View>
            )}

            {/* Option 3: Auto Create Path */}
            <TouchableOpacity
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: Spacing.md,
                backgroundColor: "#30D15815",
                borderRadius: Radius.lg,
                padding: Spacing.md,
                borderWidth: 1.5,
                borderColor: "#30D158",
                minHeight: 72,
              }}
              onPress={async () => {
                const boardId = await ensureDefaultBoard(
                  session?.user.id ?? "",
                );
                if (boardId) commitAutoPath(boardId);
              }}
              accessibilityRole="button"
              accessibilityLabel="Auto create path"
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: "#30D15825",
                  justifyContent: "center",
                  alignItems: "center",
                }}
              >
                <Ionicons name="git-branch" size={24} color="#30D158" />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontFamily: Fonts.bold,
                    fontSize: FontSize.md,
                    color: "#30D158",
                  }}
                >
                  Auto Create Path
                </Text>
                <Text
                  style={{
                    fontFamily: Fonts.regular,
                    fontSize: FontSize.sm,
                    color: colors.textSecondary,
                  }}
                >
                  Automatically places it in the right folder based on category
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color="#30D158" />
            </TouchableOpacity>

            {/* Cancel */}
            <TouchableOpacity
              style={{
                alignItems: "center",
                padding: Spacing.md,
                minHeight: 44,
                justifyContent: "center",
              }}
              onPress={() => {
                setShowPlacementPicker(false);
                setPendingCellData(null);
              }}
            >
              <Text
                style={{
                  fontFamily: Fonts.semibold,
                  fontSize: FontSize.md,
                  color: colors.textSecondary,
                }}
              >
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* ── Top nav bar ── */}
      <View
        style={[
          styles.navBar,
          {
            backgroundColor: colors.surface,
            borderBottomColor: colors.separator,
          },
        ]}
      >
        <TouchableOpacity
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/(aac)")
          }
          style={styles.navBtn}
          accessibilityRole="button"
          accessibilityLabel="Cancel"
        >
          <Text
            style={[styles.navCancel, { color: colors.primary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Cancel
          </Text>
        </TouchableOpacity>
        <Text
          style={[styles.navTitle, { color: colors.text }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          New {type === "folder" ? "Folder" : "Symbol"}
        </Text>
        <TouchableOpacity
          onPress={onSave}
          style={styles.navBtn}
          disabled={saving}
          accessibilityRole="button"
          accessibilityLabel="Save"
        >
          {saving ? (
            <ActivityIndicator color={colors.primary} />
          ) : (
            <Text
              style={[
                styles.navSave,
                !label.trim() && { opacity: 0.4 },
                { color: colors.primary },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Save
            </Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Helper 9: Typo suggestion banner */}
      {typoSuggestion && (
        <View
          style={{
            margin: 16,
            padding: 12,
            borderRadius: 12,
            backgroundColor: "rgba(255,159,10,0.14)",
            borderWidth: 0.5,
            borderColor: "rgba(255,159,10,0.45)",
            flexDirection: "row",
            alignItems: "center",
            gap: 10,
          }}
        >
          <View style={{ flex: 1 }}>
            <Text
              style={{
                color: colors.text,
                fontFamily: Fonts.semibold,
                fontSize: 14,
              }}
            >
              Did you mean "{typoSuggestion}"?
            </Text>
            <Text
              style={{
                color: colors.textSecondary,
                fontFamily: Fonts.regular,
                fontSize: 12,
                marginTop: 2,
              }}
            >
              Tap to use that symbol instead
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => {
              setLabel(typoSuggestion);
              setTypoSuggestion(null);
            }}
            style={{
              backgroundColor: "rgba(255,159,10,0.22)",
              borderRadius: 8,
              paddingHorizontal: 12,
              paddingVertical: 6,
            }}
            accessibilityRole="button"
            accessibilityLabel={`Use ${typoSuggestion}`}
          >
            <Text
              style={{
                color: "#FF9F0A",
                fontFamily: Fonts.semibold,
                fontSize: 13,
              }}
            >
              Use it
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setTypoSuggestion(null)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            accessibilityRole="button"
            accessibilityLabel="Dismiss suggestion"
          >
            <Ionicons name="close" size={16} color={colors.textSecondary} />
          </TouchableOpacity>
        </View>
      )}

      {showSuccess && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
            zIndex: 999,
          }}
        >
          <SuccessAnimation
            onComplete={() =>
              router.canGoBack() ? router.back() : router.replace("/(aac)")
            }
          />
        </View>
      )}
      {showError && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: "center",
            justifyContent: "center",
            zIndex: 998,
            pointerEvents: "none",
          }}
        >
          <ErrorAnimation onComplete={() => setShowError(false)} />
        </View>
      )}
      <ScrollView
        contentContainerStyle={styles.scroll}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Live preview tile ── */}
        <View style={styles.previewWrap}>
          <View
            style={[styles.previewTile, { backgroundColor: catColor + "18" }]}
          >
            <View style={[styles.previewBar, { backgroundColor: catColor }]} />
            {customUri ? (
              <Image
                source={{ uri: customUri }}
                style={styles.previewImg}
                resizeMode="cover"
              />
            ) : type === "folder" ? (
              <Ionicons
                name={iconName ?? "folder"}
                size={64}
                color={catColor}
                style={{ marginTop: 14 }}
              />
            ) : iconName && !label ? (
              <Ionicons
                name={iconName}
                size={64}
                color={catColor}
                style={{ marginTop: 14 }}
              />
            ) : (
              <SymbolImage
                word={label || "help"}
                fallbackIcon={iconName ?? cat.icon}
                fallbackColor={catColor}
                size={72}
                style={{ marginTop: 8 }}
              />
            )}
            <View
              style={[styles.previewLabelWrap, { backgroundColor: catColor }]}
            >
              <Text
                style={styles.previewLabel}
                numberOfLines={2}
                adjustsFontSizeToFit
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {label.trim() || "Title"}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Type toggle ── */}
        <Text
          style={[styles.sectionLabel, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Type
        </Text>
        <View
          style={[styles.segCtl, { backgroundColor: colors.searchBg }]}
          accessibilityRole="tablist"
        >
          {(["symbol", "folder"] as const).map((t) => {
            const active = type === t;
            return (
              <TouchableOpacity
                key={t}
                style={[
                  styles.segItem,
                  active && styles.segItemActive,
                  active && { backgroundColor: colors.surface },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setType(t);
                }}
                accessibilityRole="tab"
                accessibilityState={{ selected: active }}
                accessibilityLabel={
                  t === "folder" ? "Folder cell" : "Symbol cell"
                }
              >
                <Ionicons
                  name={t === "folder" ? "folder-open" : "apps"}
                  size={16}
                  color={active ? colors.text : colors.textSecondary}
                />
                <Text
                  style={[
                    styles.segText,
                    active && styles.segTextActive,
                    { color: active ? colors.text : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {t === "folder" ? "Folder" : "Symbol"}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── Title input ── */}
        <Text
          style={[styles.sectionLabel, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Title
        </Text>
        <TextInput
          style={[
            styles.input,
            {
              backgroundColor: colors.surface,
              color: colors.text,
              borderColor: colors.border,
            },
          ]}
          value={label}
          onChangeText={(text) => {
            setLabel(text);
            // Helper 9: live typo check — only when no symbol selected yet
            if (
              !mulberryId &&
              !customUri &&
              !iconName &&
              text.trim().length > 3
            ) {
              const suggestion = fuzzyMatchSymbolLabel(text.trim());
              if (
                suggestion &&
                suggestion.toLowerCase() !== text.trim().toLowerCase()
              ) {
                setTypoSuggestion(suggestion);
              } else {
                setTypoSuggestion(null);
              }
            } else {
              setTypoSuggestion(null);
            }
          }}
          placeholder={type === "folder" ? "e.g. Mealtime" : "e.g. water"}
          placeholderTextColor={colors.textMuted}
          accessibilityLabel="Cell title"
          maxLength={32}
          returnKeyType="done"
        />

        {/* Helper 9: Typo suggestion — only shown for symbol cells with no image chosen yet */}
        {typoSuggestion && type === "symbol" && !mulberryId && !customUri && (
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.primaryLight,
              borderRadius: Radius.md,
              paddingHorizontal: Spacing.sm,
              paddingVertical: 8,
              marginTop: 4,
              gap: 8,
              minHeight: MIN_TOUCH_TARGET,
            }}
            onPress={() => {
              Haptics.selectionAsync();
              setLabel(typoSuggestion);
              setTypoSuggestion(null);
              // Auto-search mulberry for the corrected label
              const results = searchSymbols(typoSuggestion, 1);
              if (results[0]) {
                setMulberryId(results[0].id);
                setSource("search");
              }
            }}
            accessibilityRole="button"
            accessibilityLabel={`Did you mean ${typoSuggestion}? Tap to use that symbol.`}
          >
            <Ionicons name="bulb-outline" size={16} color={colors.primary} />
            <Text
              style={{
                fontSize: FontSize.sm,
                fontFamily: Fonts.medium,
                color: colors.primaryDark,
                flex: 1,
              }}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Did you mean{" "}
              <Text style={{ fontFamily: Fonts.bold }}>{typoSuggestion}</Text>?
              Tap to use that symbol.
            </Text>
          </TouchableOpacity>
        )}

        {/* ── Category picker ── */}
        <Text
          style={[styles.sectionLabel, { color: colors.textSecondary }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Category
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            gap: Spacing.sm,
            paddingHorizontal: Spacing.md,
          }}
        >
          {DEFAULT_CATEGORIES.map((c) => {
            const active = c.key === category;
            return (
              <TouchableOpacity
                key={c.key}
                style={[
                  styles.catChip,
                  {
                    borderColor: active ? c.color : colors.border,
                    backgroundColor: active ? c.color : colors.glass,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setCategory(c.key as any);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: active }}
                accessibilityLabel={c.label}
              >
                <Ionicons
                  name={c.icon}
                  size={14}
                  color={active ? colors.white : c.color}
                />
                <Text
                  style={[
                    styles.catChipText,
                    { color: active ? colors.white : colors.textSecondary },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {c.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {type === "folder" && (
          <>
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Folder Icon
            </Text>
            <View
              style={[
                styles.folderIconPreview,
                {
                  backgroundColor: catColor + "18",
                  borderColor: catColor + "55",
                },
              ]}
            >
              <Ionicons
                name={iconName ?? "folder"}
                size={34}
                color={catColor}
              />
              <Text
                style={[styles.folderIconPreviewText, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {iconName ?? "folder"}
              </Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.folderIconGroups}
            >
              {FOLDER_ICON_GROUPS.map((group) => (
                <View key={group.label} style={styles.folderIconGroup}>
                  <Text
                    style={[
                      styles.folderIconGroupTitle,
                      { color: colors.textMuted },
                    ]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {group.label}
                  </Text>
                  <View style={styles.folderIconGrid}>
                    {group.icons.map((name) => {
                      const selected = (iconName ?? "folder") === name;
                      return (
                        <TouchableOpacity
                          key={name}
                          style={[
                            styles.folderIconCell,
                            {
                              backgroundColor: selected
                                ? catColor + "26"
                                : colors.glass,
                              borderColor: selected ? catColor : colors.border,
                            },
                          ]}
                          onPress={() => pickIcon(name)}
                          accessibilityRole="radio"
                          accessibilityLabel={`${name} folder icon`}
                          accessibilityState={{ checked: selected }}
                        >
                          <Ionicons
                            name={name}
                            size={24}
                            color={selected ? catColor : colors.textSecondary}
                          />
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* ── Symbol-source switcher (only for Symbol cells) ── */}
        {type === "symbol" && (
          <>
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Picture
            </Text>
            <View style={styles.sourceTabs}>
              {(["suggested", "search", "icon", "photo"] as const).map((s) => {
                const active = source === s;
                const ic = (
                  {
                    suggested: "star-outline",
                    search: "search",
                    icon: "shapes",
                    photo: "image",
                  } as const
                )[s];
                const lbl = (
                  {
                    suggested: "Suggested",
                    search: "Search",
                    icon: "Icons",
                    photo: "Photo",
                  } as const
                )[s];
                return (
                  <TouchableOpacity
                    key={s}
                    style={[
                      styles.sourceTab,
                      active && styles.sourceTabActive,
                      active && { backgroundColor: colors.surface },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setSource(s);
                    }}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={lbl}
                  >
                    <Ionicons
                      name={ic}
                      size={16}
                      color={active ? colors.primary : colors.textSecondary}
                    />
                    <Text
                      style={[
                        styles.sourceTabText,
                        active && styles.sourceTabTextActive,
                        {
                          color: active ? colors.primary : colors.textSecondary,
                        },
                      ]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {lbl}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Suggested - curated AAC starter words from Mulberry */}
            {source === "suggested" && (
              <>
                <TouchableOpacity
                  style={[
                    styles.browseBtn,
                    {
                      backgroundColor: colors.primaryLight,
                      borderColor: colors.primary + "40",
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    router.push("/(aac)/symbol-picker");
                  }}
                  accessibilityRole="button"
                  accessibilityLabel="Browse all Mulberry symbols"
                >
                  <Ionicons
                    name="grid-outline"
                    size={18}
                    color={colors.primary}
                  />
                  <Text
                    style={[styles.browseBtnText, { color: colors.primary }]}
                  >
                    Browse All Symbols
                  </Text>
                  <Ionicons
                    name="chevron-forward"
                    size={16}
                    color={colors.primary}
                  />
                </TouchableOpacity>
                <FlatList
                  key="cell-edit-starter-4"
                  horizontal={false}
                  data={STARTER_AAC_WORDS}
                  keyExtractor={(w, i) => `${w.label}-${i}`}
                  numColumns={4}
                  scrollEnabled={false}
                  contentContainerStyle={styles.suggestedGrid}
                  columnWrapperStyle={{ gap: Spacing.sm }}
                  renderItem={({ item }) => {
                    const c = resolveCategory(item.category);
                    const selected = label === item.label;
                    return (
                      <TouchableOpacity
                        style={[
                          styles.starterTile,
                          {
                            backgroundColor: c.color + "14",
                            borderColor: selected ? c.color : "transparent",
                            borderWidth: selected ? 2 : 0,
                          },
                        ]}
                        onPress={() => pickFromStarters(item)}
                        accessibilityRole="button"
                        accessibilityLabel={item.label}
                        accessibilityState={{ selected }}
                      >
                        <SymbolImage
                          word={item.label}
                          fallbackIcon={item.icon}
                          fallbackColor={c.color}
                          size={44}
                        />
                        <Text
                          style={[styles.starterLabel, { color: colors.text }]}
                          numberOfLines={1}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          {item.label}
                        </Text>
                      </TouchableOpacity>
                    );
                  }}
                />
              </>
            )}

            {/* Search - live filter against bundled Mulberry catalogue */}
            {source === "search" && (
              <View>
                <View
                  style={[
                    styles.searchBar,
                    {
                      backgroundColor: colors.searchBg,
                      borderColor: colors.searchBorder,
                    },
                  ]}
                >
                  <Ionicons
                    name="search"
                    size={16}
                    color={colors.textSecondary}
                  />
                  <TextInput
                    style={[styles.searchInput, { color: colors.text }]}
                    value={searchQ}
                    onChangeText={setSearchQ}
                    placeholder="Search 3,000+ Mulberry symbols…"
                    placeholderTextColor={colors.textMuted}
                    autoCorrect={false}
                    autoCapitalize="none"
                    accessibilityLabel="Search pictograms"
                  />
                  {!!searchQ && (
                    <TouchableOpacity
                      onPress={() => setSearchQ("")}
                      accessibilityLabel="Clear search"
                    >
                      <Ionicons
                        name="close-circle"
                        size={18}
                        color={colors.textTertiary}
                      />
                    </TouchableOpacity>
                  )}
                </View>
                {searchQ.trim() === "" ? (
                  <Text
                    style={[styles.helper, { color: colors.textSecondary }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Type to search the Mulberry symbol library.
                  </Text>
                ) : searchHits.length === 0 ? (
                  <Text
                    style={[styles.helper, { color: colors.textSecondary }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    No matches. Try a shorter word.
                  </Text>
                ) : (
                  <FlatList
                    key="cell-edit-search-4"
                    horizontal={false}
                    scrollEnabled={false}
                    data={searchHits}
                    keyExtractor={(h) => h.id}
                    numColumns={4}
                    contentContainerStyle={styles.suggestedGrid}
                    columnWrapperStyle={{ gap: Spacing.sm }}
                    renderItem={({ item }) => {
                      const selected = mulberryId === item.id;
                      return (
                        <TouchableOpacity
                          style={[
                            styles.starterTile,
                            {
                              backgroundColor: catColor + "10",
                              borderColor: selected ? catColor : "transparent",
                              borderWidth: selected ? 2 : 0,
                            },
                          ]}
                          onPress={() => pickFromSearch(item)}
                          accessibilityRole="button"
                          accessibilityLabel={item.label}
                          accessibilityState={{ selected }}
                        >
                          <SymbolImage
                            word={item.label}
                            fallbackIcon="square-outline"
                            fallbackColor={colors.textTertiary}
                            size={44}
                          />
                          <Text
                            style={[
                              styles.starterLabel,
                              { color: colors.text },
                            ]}
                            numberOfLines={1}
                            maxFontSizeMultiplier={MaxFontScale.body}
                          >
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    }}
                  />
                )}
              </View>
            )}

            {/* Icons - generic SF-style Ionicons */}
            {source === "icon" && (
              <View style={styles.iconGrid}>
                {ICON_PALETTE.map((name) => {
                  const selected = iconName === name;
                  return (
                    <TouchableOpacity
                      key={name}
                      style={[
                        styles.iconCell,
                        {
                          backgroundColor: catColor + (selected ? "30" : "12"),
                          borderColor: selected ? catColor : "transparent",
                          borderWidth: selected ? 2 : 0,
                        },
                      ]}
                      onPress={() => pickIcon(name)}
                      accessibilityRole="button"
                      accessibilityLabel={name}
                      accessibilityState={{ selected }}
                    >
                      <Ionicons name={name} size={26} color={catColor} />
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* Photo - pick from library or take a new one */}
            {source === "photo" && (
              <View style={{ paddingHorizontal: Spacing.md, gap: Spacing.sm }}>
                <TouchableOpacity
                  style={[
                    styles.photoBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={pickPhoto}
                  accessibilityRole="button"
                  accessibilityLabel="Choose from library"
                >
                  <Ionicons name="image" size={20} color={colors.primary} />
                  <Text
                    style={[styles.photoBtnText, { color: colors.primary }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Choose from Library
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.photoBtn,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                    },
                  ]}
                  onPress={takePhoto}
                  accessibilityRole="button"
                  accessibilityLabel="Take a photo"
                >
                  <Ionicons name="camera" size={20} color={colors.primary} />
                  <Text
                    style={[styles.photoBtnText, { color: colors.primary }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Take a Photo
                  </Text>
                </TouchableOpacity>
                {customUri && (
                  <TouchableOpacity
                    style={[
                      styles.photoBtn,
                      { backgroundColor: colors.errorLight },
                    ]}
                    onPress={() => setCustomUri(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Remove photo"
                  >
                    <Ionicons name="trash" size={18} color={colors.danger} />
                    <Text
                      style={[styles.photoBtnText, { color: colors.danger }]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      Remove Photo
                    </Text>
                  </TouchableOpacity>
                )}
                <Text
                  style={styles.helper}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Custom photos are stored on this device. Cloud sync of photos
                  is coming.
                </Text>
              </View>
            )}
          </>
        )}

        {/* ── Place inside folder (only for Symbol cells, only if folders exist) ── */}
        {type === "symbol" && folderOptions.length > 0 && (
          <>
            <Text
              style={[styles.sectionLabel, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Place inside folder (optional)
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                gap: Spacing.sm,
                paddingHorizontal: Spacing.md,
              }}
            >
              <TouchableOpacity
                style={[
                  styles.folderChip,
                  {
                    borderColor:
                      parentFolderId === null ? colors.primary : colors.border,
                    backgroundColor:
                      parentFolderId === null
                        ? colors.primaryLight
                        : colors.glass,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setParentFolderId(null);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: parentFolderId === null }}
                accessibilityLabel="Top level"
              >
                <Ionicons name="home" size={14} color={colors.primary} />
                <Text
                  style={[styles.folderChipText, { color: colors.text }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Top level
                </Text>
              </TouchableOpacity>
              {folderOptions.map((f) => {
                const active = parentFolderId === f.id;
                return (
                  <TouchableOpacity
                    key={f.id}
                    style={[
                      styles.folderChip,
                      {
                        borderColor: active
                          ? (f.color ?? colors.primary)
                          : colors.border,
                        backgroundColor: active
                          ? (f.color ?? colors.primary) + "20"
                          : colors.glass,
                      },
                    ]}
                    onPress={() => {
                      Haptics.selectionAsync();
                      setParentFolderId(f.id);
                    }}
                    accessibilityRole="radio"
                    accessibilityState={{ checked: active }}
                    accessibilityLabel={f.path}
                  >
                    <Ionicons
                      name="folder"
                      size={14}
                      color={f.color ?? colors.primary}
                    />
                    <Text
                      style={[styles.folderChipText, { color: colors.text }]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                      numberOfLines={1}
                    >
                      {f.path}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </>
        )}

        <View style={{ height: Spacing.xxl }} />
      </ScrollView>
    </SafeAreaView>
  );
}

// 28 generic Ionicons covering most universal AAC concepts.
const ICON_PALETTE: (keyof typeof import("@expo/vector-icons").Ionicons.glyphMap)[] =
  [
    "happy",
    "sad",
    "heart",
    "star",
    "home",
    "school",
    "restaurant",
    "cafe",
    "water",
    "bed",
    "walk",
    "medkit",
    "people",
    "person",
    "man",
    "woman",
    "paw",
    "leaf",
    "sunny",
    "moon",
    "rainy",
    "car",
    "bus",
    "airplane",
    "book",
    "musical-notes",
    "game-controller",
    "gift",
  ];

const FOLDER_ICON_GROUPS: Array<{
  label: string;
  icons: (keyof typeof import("@expo/vector-icons").Ionicons.glyphMap)[];
}> = [
  { label: "General", icons: ["folder", "archive", "bookmark"] },
  { label: "Food & Drink", icons: ["restaurant", "fast-food", "cafe"] },
  { label: "People", icons: ["people", "person", "man", "woman", "body"] },
  { label: "Health", icons: ["medical", "pulse", "heart"] },
  {
    label: "Activities",
    icons: ["football", "musical-notes", "color-palette"],
  },
  {
    label: "NDIS",
    icons: ["home", "business", "car", "school", "accessibility"],
  },
];

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },

        // ── Nav bar ──
        navBar: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.md,
          height: 44,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.separator,
          backgroundColor: colors.surface,
        },
        navBtn: {
          minWidth: 64,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        navCancel: {
          color: colors.primary,
          fontSize: FontSize.lg,
          fontFamily: Fonts.regular,
        },
        navSave: {
          color: colors.primary,
          fontSize: FontSize.lg,
          fontFamily: Fonts.semibold,
          textAlign: "right",
        },
        navTitle: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.semibold,
          color: colors.text,
          textAlign: "center",
        },

        scroll: { paddingBottom: Spacing.xxl },

        // ── Live preview ──
        previewWrap: { alignItems: "center", paddingVertical: Spacing.lg },
        previewTile: {
          width: 132,
          height: 132,
          borderRadius: Radius.tile,
          overflow: "hidden",
          alignItems: "center",
          ...Shadow.tile,
        },
        previewBar: { height: 5, width: "100%" },
        previewImg: { width: 76, height: 76, marginTop: 12, borderRadius: 8 },
        previewLabelWrap: {
          marginTop: "auto",
          width: "100%",
          paddingVertical: 5,
          paddingHorizontal: 4,
          alignItems: "center",
          minHeight: 34,
        },
        previewLabel: {
          color: colors.white,
          fontFamily: Fonts.bold,
          fontSize: 14,
          lineHeight: 16,
          textAlign: "center",
        },

        // ── Section label ──
        sectionLabel: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          color: colors.textSecondary,
          textTransform: "uppercase",
          letterSpacing: 0.4,
          marginTop: Spacing.lg,
          marginBottom: Spacing.xs,
          paddingHorizontal: Spacing.md,
        },

        // ── Type toggle (segmented control) ──
        segCtl: {
          flexDirection: "row",
          backgroundColor: colors.searchBg,
          borderRadius: Radius.md,
          padding: 2,
          marginHorizontal: Spacing.md,
        },
        segItem: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 6,
          paddingVertical: 8,
          borderRadius: Radius.sm,
          minHeight: 36,
        },
        segItemActive: { backgroundColor: colors.surface, ...Shadow.sm },
        segText: {
          fontSize: FontSize.md,
          fontFamily: Fonts.medium,
          color: colors.textSecondary,
        },
        segTextActive: { color: colors.text, fontFamily: Fonts.semibold },

        // ── Title input ──
        input: {
          marginHorizontal: Spacing.md,
          paddingHorizontal: Spacing.md,
          height: MIN_TOUCH_TARGET,
          borderRadius: Radius.md,
          backgroundColor: colors.surface,
          fontSize: FontSize.lg,
          fontFamily: Fonts.regular,
          color: colors.text,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
        },

        // ── Category chips ──
        catChip: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          height: 34,
          paddingHorizontal: Spacing.md,
          borderRadius: Radius.full,
          borderWidth: 1.5,
        },
        catChipText: { fontSize: FontSize.sm, fontFamily: Fonts.semibold },

        // ── Folder icon picker ──
        folderIconPreview: {
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          borderRadius: Radius.lg,
          borderWidth: 1,
          padding: Spacing.md,
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
        },
        folderIconPreviewText: {
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
        },
        folderIconGroups: {
          gap: Spacing.md,
          paddingHorizontal: Spacing.md,
        },
        folderIconGroup: {
          width: 190,
          gap: Spacing.xs,
        },
        folderIconGroupTitle: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.heavy,
          textTransform: "uppercase",
          letterSpacing: 0.4,
        },
        folderIconGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: Spacing.sm,
        },
        folderIconCell: {
          width: 52,
          height: 52,
          borderRadius: Radius.md,
          borderWidth: 1.5,
          alignItems: "center",
          justifyContent: "center",
        },

        // ── Source tabs ──
        sourceTabs: {
          flexDirection: "row",
          backgroundColor: "rgba(120,120,128,0.10)",
          borderRadius: Radius.md,
          padding: 2,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
        },
        sourceTab: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: 4,
          paddingVertical: 8,
          borderRadius: Radius.sm,
        },
        sourceTabActive: { backgroundColor: colors.surface, ...Shadow.sm },
        sourceTabText: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.medium,
          color: colors.textSecondary,
        },
        sourceTabTextActive: {
          color: colors.primary,
          fontFamily: Fonts.semibold,
        },

        // ── Suggested / search grids ──
        suggestedGrid: { gap: Spacing.sm, paddingHorizontal: Spacing.md },
        browseBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          paddingVertical: 12,
          paddingHorizontal: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
        },
        browseBtnText: {
          flex: 1,
          fontSize: FontSize.callout,
          fontFamily: Fonts.medium,
        },
        starterTile: {
          flex: 1,
          aspectRatio: 1,
          borderRadius: Radius.md,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: Spacing.xs,
        },
        starterLabel: {
          marginTop: 4,
          fontSize: 11,
          fontFamily: Fonts.medium,
          color: colors.text,
          maxWidth: "100%",
        },

        // ── Search bar ──
        searchBar: {
          flexDirection: "row",
          alignItems: "center",
          gap: 8,
          backgroundColor: colors.searchBg,
          borderRadius: Radius.full,
          height: 40,
          paddingHorizontal: Spacing.md,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          borderWidth: 1,
          borderColor: colors.searchBorder,
        },
        searchInput: {
          flex: 1,
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          color: colors.text,
        },

        // ── Icon palette ──
        iconGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: Spacing.sm,
          paddingHorizontal: Spacing.md,
        },
        iconCell: {
          width: 56,
          height: 56,
          borderRadius: Radius.md,
          justifyContent: "center",
          alignItems: "center",
        },

        // ── Photo buttons ──
        photoBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.sm,
          height: MIN_TOUCH_TARGET,
          paddingHorizontal: Spacing.md,
          backgroundColor: colors.surface,
          borderRadius: Radius.md,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
        },
        photoBtnText: {
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
          color: colors.primary,
        },

        // ── Folder chip ──
        folderChip: {
          flexDirection: "row",
          alignItems: "center",
          gap: 6,
          height: 34,
          paddingHorizontal: Spacing.md,
          borderRadius: Radius.full,
          borderWidth: 1.5,
        },
        folderChipText: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          color: colors.text,
        },

        helper: {
          paddingHorizontal: Spacing.md,
          marginTop: Spacing.xs,
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
        },
      }),
    [colors],
  );
}
