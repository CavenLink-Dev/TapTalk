import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Image,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker";
import NavBar from "@/components/NavBar";
import SheetGrabber from "@/components/SheetGrabber";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import { confirmDestructive } from "@/lib/actionSheet";
import { errorMessage } from "@/lib/errors";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import {
  Spacing,
  FontSize,
  Radius,
  MIN_TOUCH_TARGET,
  Fonts,
  MaxFontScale,
} from "@/constants/theme";
import {
  EvidenceItem,
  EvidenceKind,
  listEvidence,
  saveEvidence,
  deleteEvidence,
  makeEvidenceId,
  persistPhotoAsset,
} from "@/lib/evidence";

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString(undefined, {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function kindLabel(k: EvidenceKind): string {
  if (k === "photo") return "Photo";
  if (k === "story") return "My NDIS Story";
  return "Note";
}

function kindIcon(k: EvidenceKind): keyof typeof Ionicons.glyphMap {
  if (k === "photo") return "image";
  if (k === "story") return "book";
  return "document-text";
}

export default function EvidenceScreen() {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const [items, setItems] = useState<EvidenceItem[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [editing, setEditing] = useState<EvidenceItem | null>(null);
  const [showForm, setShowForm] = useState(false);

  const refresh = useCallback(async () => {
    const list = await listEvidence();
    setItems(list);
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const onDelete = (item: EvidenceItem) => {
    confirmDestructive({
      title: "Delete evidence",
      message: `${item.title} will be removed.`,
      destructiveLabel: "Delete",
      onConfirm: async () => {
        await deleteEvidence(item.id);
        await h.warn();
        refresh();
      },
    });
  };

  const startNew = (kind: EvidenceKind) => {
    h.tap();
    setEditing({
      id: makeEvidenceId(),
      kind,
      title: "",
      description: "",
      goalTag: "",
      createdAt: new Date().toISOString(),
    });
    setShowForm(true);
  };

  const startEdit = (item: EvidenceItem) => {
    h.tap();
    setEditing(item);
    setShowForm(true);
  };

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        scroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: 140 },
        intro: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          lineHeight: 20,
        },
        sectionLabel: {
          color: colors.textMuted,
          fontSize: FontSize.xs,
          fontFamily: Fonts.semibold,
          letterSpacing: 0.5,
          marginBottom: Spacing.sm,
        },
        actionsRow: { flexDirection: "row", gap: Spacing.sm },
        actionBtn: {
          flex: 1,
          alignItems: "center",
          gap: Spacing.xs,
          padding: Spacing.lg,
          borderRadius: Radius.lg,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          minHeight: MIN_TOUCH_TARGET,
        },
        actionLabel: {
          color: colors.text,
          fontSize: FontSize.sm,
          fontFamily: Fonts.semibold,
          textAlign: "center",
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: "hidden",
        },
        item: {
          flexDirection: "row",
          alignItems: "center",
          gap: Spacing.md,
          padding: Spacing.lg,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
          minHeight: MIN_TOUCH_TARGET,
        },
        itemLast: { borderBottomWidth: 0 },
        thumb: {
          width: 44,
          height: 44,
          borderRadius: 8,
          backgroundColor: colors.primaryLight,
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
        },
        thumbImg: { width: 44, height: 44 },
        itemMain: { flex: 1 },
        itemTitle: {
          color: colors.text,
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
        },
        itemMeta: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          marginTop: 2,
        },
        itemSub: {
          color: colors.textMuted,
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          marginTop: 2,
        },
        deleteBtn: { padding: Spacing.sm },
        empty: {
          color: colors.textSecondary,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          padding: Spacing.lg,
          textAlign: "center",
        },
      }),
    [colors],
  );

  return (
    <SafeAreaView style={styles.safe} edges={["bottom"]}>
      <NavBar title="Evidence" />
      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.intro} maxFontSizeMultiplier={1.4}>
          Capture photos, notes and your NDIS story to bring to plan reviews.
          Everything stays on this device.
        </Text>

        <View>
          <Text
            style={styles.sectionLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            ADD EVIDENCE
          </Text>
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => startNew("photo")}
              accessibilityRole="button"
              accessibilityLabel="Add photo evidence"
            >
              <Ionicons name="image" size={28} color={colors.primary} />
              <Text
                style={styles.actionLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Photo
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => startNew("note")}
              accessibilityRole="button"
              accessibilityLabel="Add note evidence"
            >
              <Ionicons name="document-text" size={28} color={colors.primary} />
              <Text
                style={styles.actionLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Note
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.actionBtn}
              onPress={() => startNew("story")}
              accessibilityRole="button"
              accessibilityLabel="Add my NDIS story"
            >
              <Ionicons name="book" size={28} color={colors.primary} />
              <Text
                style={styles.actionLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                My Story
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View>
          <Text
            style={styles.sectionLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            COLLECTED EVIDENCE
          </Text>
          <View style={styles.card}>
            {items.length === 0 ? (
              <Text
                style={styles.empty}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {loaded
                  ? "No evidence yet. Tap an option above to begin."
                  : "Loading…"}
              </Text>
            ) : (
              items.map((item, i) => (
                <TouchableOpacity
                  key={item.id}
                  style={[
                    styles.item,
                    i === items.length - 1 && styles.itemLast,
                  ]}
                  onPress={() => startEdit(item)}
                  accessibilityRole="button"
                  accessibilityLabel={"Edit " + item.title}
                >
                  <View style={styles.thumb}>
                    {item.kind === "photo" && item.fileUri ? (
                      <Image
                        source={{ uri: item.fileUri }}
                        style={styles.thumbImg}
                      />
                    ) : (
                      <Ionicons
                        name={kindIcon(item.kind)}
                        size={22}
                        color={colors.primary}
                      />
                    )}
                  </View>
                  <View style={styles.itemMain}>
                    <Text
                      style={styles.itemTitle}
                      numberOfLines={1}
                      maxFontSizeMultiplier={1.4}
                    >
                      {item.title || "(untitled)"}
                    </Text>
                    <Text style={styles.itemMeta} maxFontSizeMultiplier={1.4}>
                      {kindLabel(item.kind)} · {formatDate(item.createdAt)}
                    </Text>
                    {item.goalTag ? (
                      <Text style={styles.itemSub} maxFontSizeMultiplier={1.4}>
                        Goal: {item.goalTag}
                      </Text>
                    ) : null}
                  </View>
                  <TouchableOpacity
                    onPress={() => onDelete(item)}
                    style={styles.deleteBtn}
                    accessibilityRole="button"
                    accessibilityLabel={"Delete " + item.title}
                  >
                    <Ionicons
                      name="trash-outline"
                      size={20}
                      color={colors.danger}
                    />
                  </TouchableOpacity>
                </TouchableOpacity>
              ))
            )}
          </View>
        </View>
      </ScrollView>

      <EvidenceFormModal
        visible={showForm}
        item={editing}
        onClose={() => {
          setShowForm(false);
          setEditing(null);
        }}
        onSaved={() => {
          setShowForm(false);
          setEditing(null);
          refresh();
        }}
      />
    </SafeAreaView>
  );
}

function EvidenceFormModal({
  visible,
  item,
  onClose,
  onSaved,
}: {
  visible: boolean;
  item: EvidenceItem | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [goalTag, setGoalTag] = useState("");
  const [fileUri, setFileUri] = useState<string | undefined>(undefined);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (visible && item) {
      setTitle(item.title);
      setDescription(item.description ?? "");
      setGoalTag(item.goalTag ?? "");
      setFileUri(item.fileUri);
      setBusy(false);
    }
  }, [visible, item]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safe: { flex: 1, backgroundColor: colors.background },
        header: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        headerTitle: {
          color: colors.text,
          fontSize: FontSize.lg,
          fontFamily: Fonts.semibold,
        },
        headerBtn: {
          color: colors.primary,
          fontSize: FontSize.md,
          fontFamily: Fonts.medium,
        },
        headerBtnDisabled: { color: colors.textMuted },
        scroll: { padding: Spacing.lg, gap: Spacing.lg, paddingBottom: 140 },
        sectionLabel: {
          color: colors.textMuted,
          fontSize: FontSize.xs,
          fontFamily: Fonts.semibold,
          letterSpacing: 0.5,
          marginBottom: Spacing.sm,
        },
        card: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          overflow: "hidden",
        },
        field: {
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.md,
          borderBottomWidth: StyleSheet.hairlineWidth,
          borderBottomColor: colors.border,
        },
        fieldLast: { borderBottomWidth: 0 },
        label: {
          color: colors.textSecondary,
          fontSize: FontSize.xs,
          fontFamily: Fonts.medium,
          marginBottom: Spacing.xs,
        },
        input: {
          color: colors.text,
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          minHeight: 24,
          padding: 0,
        },
        inputMulti: { minHeight: 120, textAlignVertical: "top" as const },
        photoBox: {
          aspectRatio: 1,
          backgroundColor: colors.primaryLight,
          alignItems: "center",
          justifyContent: "center",
          borderRadius: Radius.lg,
          overflow: "hidden",
        },
        photoImg: { width: "100%", height: "100%" },
        photoActions: {
          flexDirection: "row",
          gap: Spacing.sm,
          marginTop: Spacing.md,
        },
        photoBtn: {
          flex: 1,
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: Spacing.sm,
          paddingVertical: Spacing.md,
          borderRadius: Radius.md,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          minHeight: MIN_TOUCH_TARGET,
        },
        photoBtnText: {
          color: colors.text,
          fontSize: FontSize.sm,
          fontFamily: Fonts.medium,
        },
        hint: {
          color: colors.textMuted,
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.sm,
        },
      }),
    [colors],
  );

  const isPhoto = item?.kind === "photo";
  const isStory = item?.kind === "story";
  const canSave = title.trim().length > 0 && !busy && (!isPhoto || !!fileUri);

  const onPick = async (camera: boolean) => {
    if (!item) return;
    const perm = camera
      ? await ImagePicker.requestCameraPermissionsAsync()
      : await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      toast.error("Permission needed", {
        description: camera
          ? "Allow camera access to take a photo."
          : "Allow photo access to choose an image.",
      });
      return;
    }
    const res = camera
      ? await ImagePicker.launchCameraAsync({
          mediaTypes: ["images"],
          quality: 0.85,
        })
      : await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 0.85,
        });
    if (!res.canceled && res.assets[0]) {
      try {
        const persisted = await persistPhotoAsset(res.assets[0].uri, item.id);
        setFileUri(persisted);
        await h.success();
      } catch (e) {
        await h.error();
        toast.error("Could not save photo", { description: errorMessage(e) });
      }
    }
  };

  const onSave = async () => {
    if (!item || !canSave) return;
    setBusy(true);
    const next: EvidenceItem = {
      ...item,
      title: title.trim(),
      description: description.trim() || undefined,
      goalTag: goalTag.trim() || undefined,
      fileUri,
    };
    try {
      await saveEvidence(next);
      await h.success();
      onSaved();
    } catch (e) {
      await h.error();
      toast.error("Could not save", { description: errorMessage(e) });
      setBusy(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.safe} edges={["bottom"]}>
        <SheetGrabber />
        <View style={styles.header}>
          <TouchableOpacity
            onPress={onClose}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
          >
            <Text
              style={styles.headerBtn}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Cancel
            </Text>
          </TouchableOpacity>
          <Text
            style={styles.headerTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {item ? kindLabel(item.kind) : ""}
          </Text>
          <TouchableOpacity
            onPress={onSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel="Save"
          >
            <Text
              style={[styles.headerBtn, !canSave && styles.headerBtnDisabled]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Save
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
        >
          {isPhoto && (
            <View>
              <Text
                style={styles.sectionLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                PHOTO
              </Text>
              <View style={styles.photoBox}>
                {fileUri ? (
                  <Image
                    source={{ uri: fileUri }}
                    style={styles.photoImg}
                    resizeMode="cover"
                  />
                ) : (
                  <Ionicons
                    name="image-outline"
                    size={48}
                    color={colors.primary}
                  />
                )}
              </View>
              <View style={styles.photoActions}>
                <TouchableOpacity
                  style={styles.photoBtn}
                  onPress={() => onPick(true)}
                  accessibilityRole="button"
                  accessibilityLabel="Take photo"
                >
                  <Ionicons name="camera" size={18} color={colors.text} />
                  <Text
                    style={styles.photoBtnText}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Camera
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.photoBtn}
                  onPress={() => onPick(false)}
                  accessibilityRole="button"
                  accessibilityLabel="Choose from library"
                >
                  <Ionicons name="images" size={18} color={colors.text} />
                  <Text
                    style={styles.photoBtnText}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Library
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View>
            <Text
              style={styles.sectionLabel}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              DETAILS
            </Text>
            <View style={styles.card}>
              <View style={styles.field}>
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Title
                </Text>
                <TextInput
                  value={title}
                  onChangeText={setTitle}
                  placeholder={isStory ? "My NDIS story" : "Short label"}
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  accessibilityLabel="Title"
                />
              </View>
              <View style={styles.field}>
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  NDIS goal (optional)
                </Text>
                <TextInput
                  value={goalTag}
                  onChangeText={setGoalTag}
                  placeholder="e.g. Build communication skills"
                  placeholderTextColor={colors.textMuted}
                  style={styles.input}
                  accessibilityLabel="NDIS goal"
                />
              </View>
              <View style={[styles.field, styles.fieldLast]}>
                <Text
                  style={styles.label}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {isStory ? "What is working / not working" : "Description"}
                </Text>
                <TextInput
                  value={description}
                  onChangeText={setDescription}
                  placeholder={
                    isStory
                      ? "Share what supports are helping, what is not working, and what you would like to change."
                      : "Add context for plan-review meetings."
                  }
                  placeholderTextColor={colors.textMuted}
                  style={[styles.input, styles.inputMulti]}
                  multiline
                  accessibilityLabel="Description"
                />
              </View>
            </View>
            <Text style={styles.hint} maxFontSizeMultiplier={MaxFontScale.body}>
              Stored on this device only. You control what gets shared.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}

import SuccessAnimation from '@/components/SuccessAnimation';
import ErrorAnimation from '@/components/ErrorAnimation';