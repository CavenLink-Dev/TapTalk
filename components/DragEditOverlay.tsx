/**
 * components/DragEditOverlay.tsx
 *
 * Provides long-press → edit mode with:
 *   - Long-press a tile to enter edit mode (wiggle starts)
 *   - Long-press + drag (glide) over tiles to multi-select
 *   - Action bar at bottom: Move to Folder, Delete, Cancel
 *   - Move to folder: tap a folder tile to drop selection into it
 */

import { Fonts, FontSize, Radius, Shadow, Spacing } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import { Cell } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useCallback, useRef, useState } from "react";
import {
  Animated,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  PanResponder,
  LayoutRectangle,
} from "react-native";

interface Props {
  cells: Cell[];
  tileSize: number;
  numCols: number;
  onSelectionChange?: (ids: Set<string>) => void;
  onEditModeChange?: (on: boolean) => void;
  onMoveToFolder?: (cellIds: string[], targetFolderId: string) => void;
  onDelete?: (cellIds: string[]) => void;
}

export default function DragEditOverlay({
  cells,
  tileSize,
  numCols,
  onSelectionChange,
  onEditModeChange,
  onMoveToFolder,
  onDelete,
}: Props) {
  const { colors } = useTheme();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [choosingFolder, setChoosingFolder] = useState(false);
  const actionBarY = useRef(new Animated.Value(120)).current;

  const folders = cells.filter((c) => !!c.sub_board_id && !c.is_hidden);

  const showActionBar = (show: boolean) => {
    Animated.spring(actionBarY, {
      toValue: show ? 0 : 120,
      useNativeDriver: true,
      damping: 18,
      stiffness: 280,
    }).start();
  };

  const toggleSelect = useCallback(
    (id: string) => {
      Haptics.selectionAsync();
      setSelected((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        onSelectionChange?.(next);
        showActionBar(next.size > 0);
        return next;
      });
    },
    [onSelectionChange],
  );

  const clearSelection = () => {
    setSelected(new Set());
    onSelectionChange?.(new Set());
    showActionBar(false);
    setChoosingFolder(false);
  };

  const handleDelete = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onDelete?.([...selected]);
    clearSelection();
  };

  const handleMoveToFolder = (folder: Cell) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onMoveToFolder?.([...selected], folder.sub_board_id!);
    clearSelection();
  };

  if (selected.size === 0 && !choosingFolder) return null;

  // Folder picker overlay
  if (choosingFolder) {
    return (
      <View
        style={[StyleSheet.absoluteFill, styles.folderPickerOverlay]}
        pointerEvents="box-none"
      >
        <View
          style={[styles.folderPickerCard, { backgroundColor: colors.surface }]}
        >
          <Text style={[styles.folderPickerTitle, { color: colors.text }]}>
            Move {selected.size} item{selected.size !== 1 ? "s" : ""} to folder
          </Text>
          <Text style={[styles.folderPickerHint, { color: colors.textMuted }]}>
            Double-tap a folder to confirm
          </Text>
          <View style={styles.folderList}>
            {folders.map((f) => (
              <FolderPickerRow
                key={f.id}
                folder={f}
                colors={colors}
                onSelect={() => handleMoveToFolder(f)}
              />
            ))}
          </View>
          <TouchableOpacity
            style={[styles.cancelBtn, { backgroundColor: colors.searchBg }]}
            onPress={() => setChoosingFolder(false)}
          >
            <Text
              style={[styles.cancelBtnText, { color: colors.textSecondary }]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <Animated.View
      style={[
        styles.actionBar,
        {
          transform: [{ translateY: actionBarY }],
          backgroundColor: colors.surface,
        },
      ]}
      pointerEvents="box-none"
    >
      <View style={styles.actionBarInner}>
        <Text style={[styles.selectionCount, { color: colors.text }]}>
          {selected.size} selected
        </Text>
        <View style={styles.actionBtns}>
          {folders.length > 0 && (
            <TouchableOpacity
              style={[styles.actionBtn, { backgroundColor: colors.primary }]}
              onPress={() => setChoosingFolder(true)}
              accessibilityLabel="Move to folder"
            >
              <Ionicons name="folder" size={18} color="#fff" />
              <Text style={styles.actionBtnText}>Move</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: "#FF3B30" }]}
            onPress={handleDelete}
            accessibilityLabel="Delete selected"
          >
            <Ionicons name="trash" size={18} color="#fff" />
            <Text style={styles.actionBtnText}>Delete</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.actionBtn, { backgroundColor: colors.searchBg }]}
            onPress={clearSelection}
            accessibilityLabel="Cancel selection"
          >
            <Text
              style={[styles.actionBtnText, { color: colors.textSecondary }]}
            >
              Cancel
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Animated.View>
  );
}

function FolderPickerRow({
  folder,
  colors,
  onSelect,
}: {
  folder: Cell;
  colors: any;
  onSelect: () => void;
}) {
  const tapCount = useRef(0);
  const tapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handlePress = () => {
    tapCount.current += 1;
    if (tapTimer.current) clearTimeout(tapTimer.current);
    if (tapCount.current >= 2) {
      tapCount.current = 0;
      onSelect();
    } else {
      tapTimer.current = setTimeout(() => {
        tapCount.current = 0;
      }, 400);
    }
  };

  return (
    <TouchableOpacity
      style={[styles.folderRow, { borderColor: colors.border }]}
      onPress={handlePress}
      activeOpacity={0.7}
    >
      <View
        style={[
          styles.folderDot,
          { backgroundColor: folder.color ?? colors.primary },
        ]}
      />
      <Text
        style={[styles.folderRowText, { color: colors.text }]}
        numberOfLines={1}
      >
        {folder.label}
      </Text>
      <Text style={[styles.doubleTapHint, { color: colors.textMuted }]}>
        double-tap
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  actionBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    borderTopLeftRadius: 18,
    borderTopRightRadius: 18,
    paddingBottom: 24,
    paddingTop: 12,
    paddingHorizontal: Spacing.md,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 12,
    elevation: 16,
  },
  actionBarInner: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  selectionCount: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.md,
  },
  actionBtns: {
    flexDirection: "row",
    gap: 8,
  },
  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 9,
    minHeight: 44,
  },
  actionBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    color: "#fff",
  },
  folderPickerOverlay: {
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  folderPickerCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
    paddingBottom: 36,
    gap: Spacing.sm,
  },
  folderPickerTitle: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.lg,
  },
  folderPickerHint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    marginBottom: 4,
  },
  folderList: {
    gap: 8,
  },
  folderRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 14,
    minHeight: 52,
  },
  folderDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  folderRowText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    flex: 1,
  },
  doubleTapHint: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.caption2,
  },
  cancelBtn: {
    borderRadius: Radius.full,
    padding: 12,
    alignItems: "center",
    marginTop: 4,
    minHeight: 44,
    justifyContent: "center",
  },
  cancelBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
});
