/**
 * components/DragEditOverlay.tsx
 *
 * Compact iOS-style edit toolbar shown above the tab bar while editing
 * the Talk board. Single horizontal row that scrolls if needed, so the
 * grid below stays visible and tappable.
 *
 * Actions (scrollable, never wraps):
 *   [ N selected ]  ✓ All  Rename  Move  New folder  Delete  …  Done
 *
 * Import / Export live in the overflow menu so the bar stays light.
 */

import { Fonts, FontSize, Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { showActionSheet } from "@/lib/actionSheet";
import { Cell } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface Props {
  readonly cells: Cell[];
  readonly selectedIds: Set<string>;
  readonly onSelectionChange?: (ids: Set<string>) => void;
  readonly onMoveToFolder?: (cellIds: string[], targetFolderId: string) => void;
  readonly onMoveOutOfFolder?: (cellIds: string[]) => void;
  readonly onCreateFolderFromSelection?: (cellIds: string[]) => void;
  readonly onDelete?: (cellIds: string[]) => void;
  readonly onRename?: (cellId: string) => void;
  readonly onDone?: () => void;
  readonly onImport?: () => void;
  readonly onExport?: (cellIds: string[]) => void;
}

export default function DragEditOverlay({
  cells,
  selectedIds,
  onSelectionChange,
  onMoveToFolder,
  onMoveOutOfFolder,
  onCreateFolderFromSelection,
  onDelete,
  onRename,
  onDone,
  onImport,
  onExport,
}: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const [choosingFolder, setChoosingFolder] = useState(false);
  const slideY = useRef(new Animated.Value(80)).current;

  const folders = useMemo(
    () => cells.filter((c) => !!c.sub_board_id && !c.is_hidden),
    [cells],
  );
  const selectableIds = useMemo(
    () => cells.filter((c) => !c.is_hidden).map((c) => c.id),
    [cells],
  );

  const selected = selectedIds;
  const hasSelection = selected.size > 0;
  const singleSelected = selected.size === 1;

  // Slide bar in on mount.
  useEffect(() => {
    Animated.spring(slideY, {
      toValue: 0,
      useNativeDriver: true,
      damping: 18,
      stiffness: 240,
    }).start();
  }, [slideY]);

  const clearSelection = () => {
    onSelectionChange?.(new Set());
  };

  const handleSelectAll = () => {
    Haptics.selectionAsync();
    const next = new Set(selectableIds);
    onSelectionChange?.(next);
  };

  const handleDelete = () => {
    if (!hasSelection) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
    onDelete?.([...selected]);
  };

  const handleMoveOut = () => {
    if (!hasSelection) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onMoveOutOfFolder?.([...selected]);
  };

  const handleCreateFolder = () => {
    if (!hasSelection) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onCreateFolderFromSelection?.([...selected]);
  };

  const handleRename = () => {
    if (!singleSelected) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const id = [...selected][0];
    onRename?.(id);
  };

  const handleMoveToFolder = (folder: Cell) => {
    if (!hasSelection) return;
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onMoveToFolder?.([...selected], folder.sub_board_id!);
    setChoosingFolder(false);
  };

  const handleMore = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    showActionSheet({
      title: "More actions",
      options: [
        {
          label: "Import symbols",
          onPress: () => onImport?.(),
        },
        {
          label: hasSelection
            ? `Export selected (${selected.size})`
            : "Export board",
          onPress: () => onExport?.(hasSelection ? [...selected] : selectableIds),
        },
        { label: "Cancel", style: "cancel" },
      ],
    });
  };

  // Folder picker overlay
  if (choosingFolder) {
    return (
      <View
        style={[StyleSheet.absoluteFill, styles.folderPickerOverlay]}
        pointerEvents="box-none"
      >
        <View
          style={[
            styles.folderPickerCard,
            { backgroundColor: colors.surface, paddingBottom: 24 + insets.bottom },
          ]}
        >
          <Text style={[styles.folderPickerTitle, { color: colors.text }]}>
            Move {selected.size} item{selected.size !== 1 ? "s" : ""}
          </Text>
          <Text style={[styles.folderPickerHint, { color: colors.textMuted }]}>
            Tap a folder to place the selected items inside.
          </Text>
          <ScrollView
            style={{ maxHeight: 280 }}
            contentContainerStyle={styles.folderList}
          >
            {folders.map((f) => (
              <TouchableOpacity
                key={f.id}
                style={[styles.folderRow, { borderColor: colors.border }]}
                onPress={() => handleMoveToFolder(f)}
                activeOpacity={0.7}
              >
                <View
                  style={[
                    styles.folderDot,
                    { backgroundColor: f.color ?? colors.primary },
                  ]}
                />
                <Text
                  style={[styles.folderRowText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {f.label}
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </ScrollView>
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
      pointerEvents="box-none"
      style={[
        styles.barWrap,
        {
          bottom: 80 + insets.bottom,
          transform: [{ translateY: slideY }],
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: colors.surface,
            borderColor: colors.border,
          },
        ]}
      >
        <View style={styles.countWrap}>
          <Text
            style={[
              styles.count,
              { color: hasSelection ? colors.primary : colors.textSecondary },
            ]}
            numberOfLines={1}
          >
            {hasSelection ? `${selected.size}` : "Edit"}
          </Text>
        </View>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.actionsScroll}
        >
          <ToolButton
            icon="checkmark-done"
            label="All"
            onPress={handleSelectAll}
          />
          <ToolButton
            icon="create-outline"
            label="Rename"
            onPress={handleRename}
            disabled={!singleSelected}
          />
          <ToolButton
            icon="folder-outline"
            label="Move"
            onPress={() => {
              if (!hasSelection || folders.length === 0) return;
              Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
              setChoosingFolder(true);
            }}
            disabled={!hasSelection || folders.length === 0}
          />
          <ToolButton
            icon="arrow-up-circle-outline"
            label="Out"
            onPress={handleMoveOut}
            disabled={!hasSelection}
          />
          <ToolButton
            icon="folder-open-outline"
            label="Group"
            onPress={handleCreateFolder}
            disabled={!hasSelection}
          />
          <ToolButton
            icon="trash-outline"
            label="Delete"
            tone="danger"
            onPress={handleDelete}
            disabled={!hasSelection}
          />
          <ToolButton
            icon="ellipsis-horizontal"
            label="More"
            onPress={handleMore}
          />
        </ScrollView>

        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync();
            clearSelection();
            onDone?.();
          }}
          style={[styles.doneBtn, { backgroundColor: colors.primary }]}
          accessibilityRole="button"
          accessibilityLabel="Done editing"
        >
          <Text style={styles.doneText}>Done</Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

function ToolButton({
  icon,
  label,
  onPress,
  disabled,
  tone = "default",
}: {
  readonly icon: keyof typeof Ionicons.glyphMap;
  readonly label: string;
  readonly onPress: () => void;
  readonly disabled?: boolean;
  readonly tone?: "default" | "danger";
}) {
  const { colors } = useTheme();
  const color = tone === "danger" ? colors.danger : colors.text;
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[styles.toolBtn, { opacity: disabled ? 0.35 : 1 }]}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: !!disabled }}
    >
      <Ionicons name={icon} size={20} color={color} />
      <Text style={[styles.toolLabel, { color }]} numberOfLines={1}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  barWrap: {
    position: "absolute",
    left: 12,
    right: 12,
  },
  bar: {
    minHeight: 56,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 6,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 14,
    elevation: 12,
  },
  countWrap: {
    minWidth: 28,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 4,
  },
  count: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.md,
  },
  actionsScroll: {
    alignItems: "center",
    gap: 2,
    paddingHorizontal: 4,
  },
  toolBtn: {
    minWidth: 56,
    minHeight: 44,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 8,
    paddingVertical: 4,
    gap: 2,
  },
  toolLabel: {
    fontFamily: Fonts.semibold,
    fontSize: 11,
  },
  doneBtn: {
    minHeight: 36,
    paddingHorizontal: 14,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
  },
  doneText: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.sm,
    color: "#fff",
  },

  // Folder picker
  folderPickerOverlay: {
    justifyContent: "flex-end",
    backgroundColor: "rgba(0,0,0,0.4)",
  },
  folderPickerCard: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: Spacing.lg,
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
    paddingVertical: 4,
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
