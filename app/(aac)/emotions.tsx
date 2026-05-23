import React, { useEffect, useState, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  ActivityIndicator,
  FlatList,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import NavBar from "@/components/NavBar";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import {
  Spacing,
  FontSize,
  Radius,
  MIN_TOUCH_TARGET,
  Fonts,
  Shadow,
  MaxFontScale,
} from "@/constants/theme";
import { COPING_STRATEGIES, EMOTION_ICONS } from "@/constants/data";
import { EmotionLog } from "@/types/database";
import SymbolImage from "@/components/SymbolImage";
import SheetGrabber from "@/components/SheetGrabber";
import { useTheme } from "@/lib/theme";

const EMOTIONS = [
  {
    id: "happy",
    label: "Happy",
    color: "#30D158",
    bg: "rgba(48,209,88,0.15)",
    face: "happy-outline",
  },
  {
    id: "calm",
    label: "Calm",
    color: "#1B8EF8",
    bg: "rgba(27,142,248,0.15)",
    face: "sunny-outline",
  },
  {
    id: "sad",
    label: "Sad",
    color: "#5C7AFF",
    bg: "rgba(92,122,255,0.15)",
    face: "sad-outline",
  },
  {
    id: "anxious",
    label: "Worried",
    color: "#FF8C00",
    bg: "rgba(255,140,0,0.15)",
    face: "alert-circle-outline",
  },
  {
    id: "angry",
    label: "Angry",
    color: "#FF3B30",
    bg: "rgba(255,59,48,0.15)",
    face: "thunderstorm-outline",
  },
  {
    id: "tired",
    label: "Tired",
    color: "#C44AE8",
    bg: "rgba(196,74,232,0.15)",
    face: "moon-outline",
  },
];

const INTENSITY = ["", "A little", "Somewhat", "Very", "Extremely"];

export default function EmotionsScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        largeTitle: { color: colors.text },
        histBtn: { backgroundColor: colors.primaryLight },
        histBtnText: { color: colors.primary },
        detailCard: { backgroundColor: colors.surface },
        sectionLabel: { color: colors.text },
        intensityBtn: { borderColor: colors.border },
        intensityLabel: { color: colors.textSecondary },
        noteInput: { borderColor: colors.border, color: colors.text },
        saveBtnText: { color: colors.white },
        recentChip: { backgroundColor: colors.surface },
        recentTime: { color: colors.textMuted },
        modal: { backgroundColor: colors.background },
        modalTitle: { color: colors.text },
        modalDoneBtnText: { color: colors.primary },
        copingCard: { backgroundColor: colors.primaryLight },
        copingText: { color: colors.text },
        modalBtnText: { color: colors.white },
        modalCloseBtn: { borderColor: colors.border },
        modalCloseBtnText: { color: colors.textSecondary },
        historyCard: { backgroundColor: colors.surface },
        historyLabel: { color: colors.text },
        historyNote: { color: colors.textSecondary },
        historyTime: { color: colors.textMuted },
      }),
    [colors],
  );
  const session = useAppStore((s) => s.session);
  const speak = useAppStore((s) => s.speak);
  const setCurrentEmotion = useAppStore((s) => s.setCurrentEmotion);
  const [logs, setLogs] = useState<EmotionLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);
  const [intensity, setIntensity] = useState(2);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [showCoping, setShowCoping] = useState(false);

  const loadLogs = useCallback(async () => {
    if (!session?.user.id) return;
    const { data, error } = await supabase
      .from("emotion_logs")
      .select("*")
      .eq("user_id", session.user.id)
      .order("logged_at", { ascending: false })
      .limit(30);
    if (error) {
      if (__DEV__) console.warn("[emotions] load failed:", error.message);
    } else if (data) {
      setLogs(data as EmotionLog[]);
    }
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    loadLogs();
  }, [loadLogs]);

  const selectEmotion = (id: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setSelected(id);
    const e = EMOTIONS.find((em) => em.id === id);
    if (e) speak(`I feel ${e.label}`);
  };

  const saveLog = async () => {
    if (!selected || !session?.user.id) return;
    setSaving(true);
    const { error } = await supabase.from("emotion_logs").insert({
      user_id: session.user.id,
      emotion: selected,
      intensity,
      note: note.trim() || null,
    });
    setSaving(false);
    if (error) {
      if (__DEV__) console.warn("[emotions] save failed:", error.message);
      return;
    }
<<<<<<< HEAD
    // Helper 3: store active emotion so AAC board can boost relevant phrases
=======
    // Helper 3: store active emotion so AAC board boosts relevant phrases
>>>>>>> 1eea005d48477ff52a7da7cdb65f7c9b6843547d
    setCurrentEmotion(selected);
    setNote("");
    setShowCoping(true);
    await loadLogs();
  };

  const currentEmotion = EMOTIONS.find((e) => e.id === selected);

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom"]}
    >
      <NavBar title="How am I Feeling?" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scroll}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text
            style={[styles.largeTitle, themed.largeTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            How am I feeling?
          </Text>
          <TouchableOpacity
            style={[styles.histBtn, themed.histBtn]}
            onPress={() => setShowHistory(true)}
            accessibilityRole="button"
            accessibilityLabel="View history"
          >
            <Ionicons name="time-outline" size={18} color={colors.primary} />
            <Text
              style={[styles.histBtnText, themed.histBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              History
            </Text>
          </TouchableOpacity>
        </View>

        {/* Emotion Grid - large visual tiles for NDIS users */}
        <View style={styles.emotionGrid}>
          {EMOTIONS.map((e) => {
            const isSelected = selected === e.id;
            return (
              <TouchableOpacity
                key={e.id}
                style={[
                  styles.emotionTile,
                  { backgroundColor: isSelected ? e.color : e.bg },
                  isSelected && styles.emotionTileSelected,
                ]}
                onPress={() => selectEmotion(e.id)}
                accessibilityRole="radio"
                accessibilityLabel={e.label}
                accessibilityState={{ checked: isSelected }}
              >
                <Ionicons
                  name={e.face as keyof typeof Ionicons.glyphMap}
                  size={44}
                  color={isSelected ? colors.white : e.color}
                />
                <Text
                  style={[
                    styles.emotionLabel,
                    {
                      color: isSelected ? colors.white : e.color,
                      fontWeight: "800",
                    },
                  ]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {e.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Intensity + note + save */}
        {selected && currentEmotion && (
          <View style={[styles.detailCard, themed.detailCard]}>
            <Text
              style={[styles.sectionLabel, themed.sectionLabel]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              How {currentEmotion.label.toLowerCase()}?
            </Text>
            <View style={styles.intensityRow}>
              {[1, 2, 3, 4].map((val) => (
                <TouchableOpacity
                  key={val}
                  style={[
                    styles.intensityBtn,
                    themed.intensityBtn,
                    intensity === val && {
                      backgroundColor: currentEmotion.color,
                    },
                  ]}
                  onPress={() => {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                    setIntensity(val);
                  }}
                  accessibilityRole="radio"
                  accessibilityLabel={INTENSITY[val]}
                  accessibilityState={{ checked: intensity === val }}
                >
                  <Text
                    style={[
                      styles.intensityLabel,
                      themed.intensityLabel,
                      intensity === val && { color: colors.white },
                    ]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {INTENSITY[val]}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              style={[styles.noteInput, themed.noteInput]}
              value={note}
              onChangeText={setNote}
              placeholder="Add a note (optional)…"
              placeholderTextColor={colors.textMuted}
              multiline
              maxLength={280}
              accessibilityLabel="Optional note"
            />
            <TouchableOpacity
              style={[
                styles.saveBtn,
                { backgroundColor: currentEmotion.color },
                saving && { opacity: 0.6 },
              ]}
              onPress={saveLog}
              disabled={saving}
              accessibilityRole="button"
              accessibilityLabel="Save emotion"
            >
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <>
                  <Ionicons
                    name="checkmark-circle"
                    size={22}
                    color={colors.white}
                  />
                  <Text
                    style={[styles.saveBtnText, themed.saveBtnText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Save Emotion
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Recent emotions */}
        {logs.length > 0 && (
          <View style={styles.recentSection}>
            <Text
              style={[styles.sectionLabel, themed.sectionLabel]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Recent
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                gap: Spacing.sm,
                paddingHorizontal: Spacing.md,
              }}
            >
              {logs.slice(0, 5).map((log) => {
                const e = EMOTIONS.find((em) => em.id === log.emotion);
                return (
                  <View
                    key={log.id}
                    style={[
                      styles.recentChip,
                      themed.recentChip,
                      { borderColor: e?.color },
                    ]}
                  >
                    <SymbolImage
                      word={log.emotion}
                      fallbackIcon={EMOTION_ICONS[log.emotion]}
                      fallbackColor={e?.color}
                      size={28}
                    />
                    <Text
                      style={[styles.recentTime, themed.recentTime]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {new Date(log.logged_at).toLocaleTimeString("en-AU", {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </Text>
                  </View>
                );
              })}
            </ScrollView>
          </View>
        )}
      </ScrollView>

      {/* Coping Modal */}
      <Modal
        visible={showCoping}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modal, themed.modal]}>
          <SheetGrabber />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              paddingHorizontal: 24,
              marginBottom: 8,
            }}
          >
            <SymbolImage
              word={selected ?? "calm"}
              fallbackIcon={EMOTION_ICONS[selected ?? "calm"]}
              fallbackColor={currentEmotion?.color}
              size={36}
            />
            <Text
              style={[styles.modalTitle, themed.modalTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Coping Tip
            </Text>
          </View>
          <View
            style={[
              styles.copingCard,
              themed.copingCard,
              { borderLeftColor: currentEmotion?.color ?? colors.primary },
            ]}
          >
            <Text
              style={[styles.copingText, themed.copingText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {COPING_STRATEGIES[selected ?? "calm"]}
            </Text>
          </View>
          <TouchableOpacity
            style={[
              styles.modalSpeakBtn,
              { backgroundColor: currentEmotion?.color ?? colors.primary },
            ]}
            onPress={() => speak(COPING_STRATEGIES[selected ?? "calm"] ?? "")}
            accessibilityRole="button"
            accessibilityLabel="Read aloud"
          >
            <Ionicons name="volume-high" size={20} color={colors.white} />
            <Text
              style={[styles.modalBtnText, themed.modalBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Read Aloud
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalCloseBtn, themed.modalCloseBtn]}
            onPress={() => {
              setShowCoping(false);
              setSelected(null);
            }}
            accessibilityRole="button"
            accessibilityLabel="Close"
          >
            <Text
              style={[styles.modalCloseBtnText, themed.modalCloseBtnText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Done
            </Text>
          </TouchableOpacity>
        </SafeAreaView>
      </Modal>

      {/* History Modal */}
      <Modal
        visible={showHistory}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modal, themed.modal]}>
          <SheetGrabber />
          <View style={styles.modalTopRow}>
            <Text
              style={[styles.modalTitle, themed.modalTitle]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Emotion History
            </Text>
            <TouchableOpacity
              onPress={() => setShowHistory(false)}
              style={styles.modalDoneBtn}
              accessibilityRole="button"
              accessibilityLabel="Close"
            >
              <Text
                style={[styles.modalDoneBtnText, themed.modalDoneBtnText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Done
              </Text>
            </TouchableOpacity>
          </View>
          {loading ? (
            <View style={{ padding: 24, gap: 16 }}>
              {[0,1,2,3,4].map(i => <CardRowSkeleton key={i} style={{ marginBottom: 8 }} />)}
            </View>
          ) : (
            <FlatList
              data={logs}
              keyExtractor={(item) => item.id}
              contentContainerStyle={{ padding: Spacing.md, gap: Spacing.sm }}
              renderItem={({ item }) => {
                const e = EMOTIONS.find((em) => em.id === item.emotion);
                return (
                  <View
                    style={[
                      styles.historyCard,
                      themed.historyCard,
                      { borderLeftColor: e?.color ?? colors.border },
                    ]}
                  >
                    <SymbolImage
                      word={item.emotion}
                      fallbackIcon={EMOTION_ICONS[item.emotion]}
                      fallbackColor={e?.color}
                      size={40}
                    />
                    <View style={styles.historyContent}>
                      <Text
                        style={[styles.historyLabel, themed.historyLabel]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {item.emotion.charAt(0).toUpperCase() +
                          item.emotion.slice(1)}
                        {"  "}·{"  "}Intensity {item.intensity}/4
                      </Text>
                      {item.note && (
                        <Text
                          style={[styles.historyNote, themed.historyNote]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          {item.note}
                        </Text>
                      )}
                      <Text
                        style={[styles.historyTime, themed.historyTime]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {new Date(item.logged_at).toLocaleString("en-AU")}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />
          )}
        </SafeAreaView>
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
        scroll: { paddingBottom: 140 },
        header: {
          flexDirection: "row",
          alignItems: "flex-end",
          justifyContent: "space-between",
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.sm,
          paddingBottom: Spacing.sm,
        },
        largeTitle: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        histBtn: {
          flexDirection: "row",
          alignItems: "center",
          gap: 4,
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.full,
          paddingHorizontal: Spacing.md,
          height: 34,
        },
        histBtnText: {
          color: colors.primary,
          fontFamily: Fonts.semibold,
          fontSize: FontSize.sm,
        },

        // Emotion Grid - 2 cols, large for NDIS accessibility
        emotionGrid: {
          flexDirection: "row",
          flexWrap: "wrap",
          paddingHorizontal: Spacing.md,
          gap: Spacing.sm,
          marginBottom: Spacing.md,
        },
        emotionTile: {
          width: "30.5%",
          aspectRatio: 0.95,
          borderRadius: Radius.tile,
          justifyContent: "center",
          alignItems: "center",
          minHeight: MIN_TOUCH_TARGET + 32,
          ...Shadow.sm,
          gap: 4,
        },
        emotionTileSelected: { ...Shadow.md },
        emotionLabel: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.bold,
          textAlign: "center",
        },

        // Detail card
        detailCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.card,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.md,
          padding: Spacing.md,
          ...Shadow.sm,
        },
        sectionLabel: {
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
          color: colors.text,
          marginBottom: Spacing.sm,
        },
        intensityRow: {
          flexDirection: "row",
          gap: Spacing.sm,
          marginBottom: Spacing.md,
        },
        intensityBtn: {
          flex: 1,
          borderRadius: Radius.md,
          borderWidth: 1.5,
          borderColor: colors.border,
          minHeight: MIN_TOUCH_TARGET - 4,
          justifyContent: "center",
          alignItems: "center",
        },
        intensityLabel: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.semibold,
          color: colors.textSecondary,
          textAlign: "center",
        },
        noteInput: {
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          fontSize: FontSize.md,
          fontFamily: Fonts.regular,
          color: colors.text,
          minHeight: 80,
          textAlignVertical: "top",
          marginBottom: Spacing.md,
        },
        saveBtn: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: Spacing.sm,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          ...Shadow.md,
        },
        saveBtnText: {
          color: colors.white,
          fontFamily: Fonts.bold,
          fontSize: FontSize.lg,
        },

        // Recent
        recentSection: {
          paddingHorizontal: Spacing.md,
          marginBottom: Spacing.md,
        },
        recentChip: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          borderWidth: 2,
          padding: Spacing.sm,
          alignItems: "center",
          minWidth: 64,
        },
        recentEmoji: { fontSize: 26 },
        recentTime: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          color: colors.textMuted,
          marginTop: 2,
        },

        // Modal
        modal: {
          flex: 1,
          backgroundColor: colors.background,
          padding: Spacing.md,
        },
        modalTopRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: Spacing.md,
        },
        modalTitle: {
          fontSize: FontSize.xxl,
          fontFamily: Fonts.bold,
          color: colors.text,
        },
        modalDoneBtn: { minHeight: MIN_TOUCH_TARGET, justifyContent: "center" },
        modalDoneBtnText: {
          color: colors.primary,
          fontFamily: Fonts.semibold,
          fontSize: FontSize.md,
        },
        copingCard: {
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.card,
          padding: Spacing.lg,
          marginBottom: Spacing.lg,
          borderLeftWidth: 4,
        },
        copingText: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.regular,
          color: colors.text,
          lineHeight: 26,
        },
        modalSpeakBtn: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "center",
          gap: Spacing.sm,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET + 4,
          marginBottom: Spacing.md,
          ...Shadow.md,
        },
        modalBtnText: {
          color: colors.white,
          fontFamily: Fonts.bold,
          fontSize: FontSize.lg,
        },
        modalCloseBtn: {
          borderWidth: 1.5,
          borderColor: colors.border,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        modalCloseBtnText: {
          color: colors.textSecondary,
          fontFamily: Fonts.semibold,
          fontSize: FontSize.lg,
        },

        // History
        historyCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.md,
          borderLeftWidth: 4,
          padding: Spacing.md,
          flexDirection: "row",
          alignItems: "flex-start",
          gap: Spacing.md,
          ...Shadow.sm,
        },
        historyEmoji: { fontSize: 28 },
        historyContent: { flex: 1 },
        historyLabel: {
          fontSize: FontSize.md,
          fontFamily: Fonts.semibold,
          color: colors.text,
        },
        historyNote: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          marginTop: 2,
        },
        historyTime: {
          fontSize: FontSize.xs,
          fontFamily: Fonts.regular,
          color: colors.textMuted,
          marginTop: 4,
        },
      }),
    [colors],
  );
}
