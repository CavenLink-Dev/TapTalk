import NavBar from "@/components/NavBar";
import OrbitalLoader from "@/components/OrbitalLoader";
import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { confirmDestructive } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { Board } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function BoardsSettingsScreen() {
  const styles = useStyles();

  const session = useAppStore((s) => s.session);
  const { colors } = useTheme();
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        header: {
          backgroundColor: colors.surface,
          borderBottomColor: colors.border,
        },
        title: { color: colors.text },
        addBtn: { backgroundColor: colors.primary },
        addBtnText: { color: colors.white },
        emptyText: { color: colors.textMuted },
        boardItem: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        boardIcon: { backgroundColor: colors.primaryLight },
        boardName: { color: colors.text },
        boardDesc: { color: colors.textMuted },
        modalContent: { backgroundColor: colors.surface },
        modalTitle: { color: colors.text },
        modalInput: { borderColor: colors.border, color: colors.text },
        cancelBtn: { borderColor: colors.border },
        cancelBtnText: { color: colors.textSecondary },
        saveBtn: { backgroundColor: colors.primary },
        saveBtnText: { color: colors.white },
      }),
    [colors],
  );
  const [boards, setBoards] = useState<Board[]>([]);
  const [loading, setLoading] = useState(true);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [newBoardName, setNewBoardName] = useState("");
  const [saving, setSaving] = useState(false);

  const loadBoards = async () => {
    if (!session?.user.id) return;
    setLoading(true);
    const { data } = await supabase
      .from("boards")
      .select("*")
      .eq("user_id", session.user.id)
      .order("created_at", { ascending: true });
    setBoards((data as Board[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    loadBoards();
  }, [session?.user.id]);

  const addBoard = async () => {
    if (!session?.user.id || !newBoardName.trim()) return;
    setSaving(true);
    const { error } = await supabase
      .from("boards")
      .insert({ user_id: session.user.id, name: newBoardName.trim() });
    setNewBoardName("");
    setAddModalVisible(false);
    setSaving(false);
    if (error) {
      toast.error("Could not create board", { description: error.message });
    } else {
      toast.success("Board created", {
        description: `"${newBoardName.trim()}" is ready to use.`,
      });
      await loadBoards();
    }
  };

  const deleteBoard = (board: Board) => {
    confirmDestructive({
      title: "Delete Board",
      message: `Delete "${board.name}"? This will also delete all symbols on this board. This cannot be undone.`,
      destructiveLabel: "Delete",
      onConfirm: async () => {
        const { error } = await supabase
          .from("boards")
          .delete()
          .eq("id", board.id);
        if (error) {
          toast.error("Could not delete board", { description: error.message });
        } else {
          toast.success("Board deleted");
          await loadBoards();
        }
      },
    });
  };

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="Boards" />
      <View style={[styles.header, themed.header]}>
        <Text
          style={[styles.title, themed.title]}
          accessibilityRole="header"
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Symbol Boards
        </Text>
        <TouchableOpacity
          style={[styles.addBtn, themed.addBtn]}
          onPress={() => setAddModalVisible(true)}
          accessibilityRole="button"
          accessibilityLabel="Add new board"
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: Spacing.xs,
            }}
          >
            <Ionicons name="add" size={18} color={colors.white} />
            <Text
              style={[styles.addBtnText, themed.addBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Add Board
            </Text>
          </View>
        </TouchableOpacity>
      </View>

      {loading ? (
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <OrbitalLoader />
        </View>
      ) : (
        <FlatList
          data={boards}
          keyExtractor={(b) => b.id}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="albums" size={48} color={colors.textTertiary} />
              <Text
                style={[styles.emptyText, themed.emptyText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                No boards yet. Add one to get started.
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={[styles.boardItem, themed.boardItem]}>
              <View style={[styles.boardIcon, themed.boardIcon]}>
                <Ionicons name="albums" size={24} color={colors.primary} />
              </View>
              <View style={styles.boardInfo}>
                <Text
                  style={[styles.boardName, themed.boardName]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {item.name}
                </Text>
                {item.description ? (
                  <Text
                    style={[styles.boardDesc, themed.boardDesc]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {item.description}
                  </Text>
                ) : null}
              </View>
              <TouchableOpacity
                style={styles.deleteBtn}
                onPress={() => deleteBoard(item)}
                accessibilityRole="button"
                accessibilityLabel={`Delete ${item.name} board`}
              >
                <Ionicons name="trash" size={18} color={colors.danger} />
              </TouchableOpacity>
            </View>
          )}
        />
      )}

      {/* Add board modal */}
      <Modal
        visible={addModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => {
          setAddModalVisible(false);
          setNewBoardName("");
        }}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, themed.modalContent]}>
            <Text
              style={[styles.modalTitle, themed.modalTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              New Board
            </Text>
            <TextInput
              style={[styles.modalInput, themed.modalInput]}
              value={newBoardName}
              onChangeText={setNewBoardName}
              placeholder="Board name (e.g. At School)"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Board name"
            />
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.cancelBtn, themed.cancelBtn]}
                onPress={() => {
                  setAddModalVisible(false);
                  setNewBoardName("");
                }}
              >
                <Text
                  style={[styles.cancelBtnText, themed.cancelBtnText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Cancel
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.saveBtn,
                  themed.saveBtn,
                  (!newBoardName.trim() || saving) && styles.saveBtnDisabled,
                ]}
                onPress={addBoard}
                disabled={!newBoardName.trim() || saving}
              >
                {saving ? (
                  <ActivityIndicator color={colors.white} size="small" />
                ) : (
                  <Text
                    style={[styles.saveBtnText, themed.saveBtnText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Create
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        header: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          padding: Spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        title: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.heavy,
          color: colors.text,
        },
        addBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.md,
          paddingHorizontal: Spacing.md,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        addBtnText: { color: colors.white, fontFamily: Fonts.bold },
        listContent: { padding: Spacing.md, gap: Spacing.sm },
        empty: { alignItems: "center", paddingVertical: Spacing.xl },
        emptyIcon: { fontSize: 48, marginBottom: Spacing.md },
        emptyText: {
          fontSize: FontSize.md,
          color: colors.textMuted,
          textAlign: "center",
        },
        boardItem: {
          flexDirection: "row",
          alignItems: "center",
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          borderWidth: 1,
          borderColor: colors.border,
          gap: Spacing.md,
        },
        boardIcon: {
          width: 44,
          height: 44,
          borderRadius: 22,
          backgroundColor: colors.primaryLight,
          justifyContent: "center",
          alignItems: "center",
        },
        boardIconText: { fontSize: 22 },
        boardInfo: { flex: 1 },
        boardName: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        boardDesc: { fontSize: FontSize.xs, color: colors.textMuted },
        deleteBtn: {
          width: MIN_TOUCH_TARGET,
          height: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        deleteBtnText: { fontSize: 22 },
        modalOverlay: {
          flex: 1,
          backgroundColor: "rgba(0,0,0,0.4)",
          justifyContent: "flex-end",
        },
        modalContent: {
          backgroundColor: colors.surface,
          borderTopLeftRadius: Radius.xl,
          borderTopRightRadius: Radius.xl,
          padding: Spacing.lg,
          gap: Spacing.md,
        },
        modalTitle: {
          fontSize: FontSize.xl,
          fontFamily: Fonts.heavy,
          color: colors.text,
        },
        modalInput: {
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.md,
          padding: Spacing.md,
          fontSize: FontSize.md,
          color: colors.text,
          minHeight: MIN_TOUCH_TARGET,
        },
        modalActions: { flexDirection: "row", gap: Spacing.sm },
        cancelBtn: {
          flex: 1,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          justifyContent: "center",
          alignItems: "center",
        },
        cancelBtnText: { fontFamily: Fonts.bold, color: colors.textSecondary },
        saveBtn: {
          flex: 1,
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          justifyContent: "center",
          alignItems: "center",
        },
        saveBtnDisabled: { opacity: 0.5 },
        saveBtnText: { color: colors.white, fontFamily: Fonts.bold },
      }),
    [colors],
  );
}
