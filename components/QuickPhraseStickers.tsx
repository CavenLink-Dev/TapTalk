/**
 * QuickPhraseStickers - pastel "sticker" row above the symbol grid.
 *
 * Quick phrase stickers for common AAC utterances.
 *   AAC kids and stressed care-givers need a one-tap escape hatch for the
 *   handful of phrases that account for most utterances:
 *   Yes / No / I want / More / Stop / Help / Toilet / Hurts.
 *   The frequency follows a Zipf-style power law in core-vocabulary
 *   research (Banajee et al. 2003; Yorkston et al. 1988): the top 8
 *   words cover ≈45 % of communicative attempts. Surfacing them as
 *   chunky stickers above the grid removes the cognitive cost of
 *   navigating folders for the things kids need RIGHT NOW.
 *
 * Behaviour:
 *   • Horizontal scroll row, scroll snaps to sticker width.
 *   • Each sticker = Mulberry symbol (top) + bold word (bottom),
 *     pastel-tinted rounded card. Tap once = haptic + speak + append.
 *   • Long-press = haptic-warning + speak ONLY (no append) - useful
 *     when the kid wants to make an exclamation without polluting the
 *     sentence bar.
 *   • Hidden in editMode so the row doesn't compete with grid editing.
 *   • Respects Reduce Motion (no scale spring if user opts out).
 *
 * Future hooks (intentionally left for later):
 *   • Per-user customisation of which 8 stickers show (Settings ->
 *     Quick Phrases). For now the constant list ships defaults that
 *     map to symbols already in the Mulberry pack.
 *   • Telemetry to surface most-tapped phrases at the top.
 */

import SymbolImage from "@/components/SymbolImage";
import { FontSize, Fonts, Radius, Spacing } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useAppStore } from "@/store/appStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Haptics from "expo-haptics";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Modal,
  Pressable,
  ScrollView,
  StyleProp,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from "react-native";

interface Sticker {
  word: string; // exact word spoken + appended
  label: string; // shown on the card; usually same as word
  tint: string; // pastel background (kid-friendly)
}

// Eight defaults chosen from AAC core-vocabulary research.
// Tints come from a calming pastel palette - high contrast vs white
// text but not over-saturated.
const DEFAULT_STICKERS: Sticker[] = [
  { word: "yes", label: "Yes", tint: "#A8E6CF" }, // mint
  { word: "no", label: "No", tint: "#FFAAA5" }, // coral
  { word: "I want", label: "I want", tint: "#FFD3B6" }, // peach
  { word: "more", label: "More", tint: "#FFE5A0" }, // butter
  { word: "stop", label: "Stop", tint: "#FF8B94" }, // watermelon
  { word: "help", label: "Help", tint: "#B5EAEA" }, // sky
  { word: "toilet", label: "Toilet", tint: "#CDB4DB" }, // lavender
  { word: "hurts", label: "Hurts", tint: "#FFC8DD" }, // blush
];

const QUICK_ANSWERS_KEY = "vocalink.quick-answers.v1";

const QUICK_ANSWER_PRESETS: Sticker[] = [
  ...DEFAULT_STICKERS,
  { word: "okay", label: "Okay", tint: "#D8F3DC" },
  { word: "maybe", label: "Maybe", tint: "#FDE2E4" },
  { word: "not now", label: "Not now", tint: "#E2ECE9" },
  { word: "later", label: "Later", tint: "#FFF1C1" },
  { word: "thank you", label: "Thank you", tint: "#CDE7F0" },
  { word: "please", label: "Please", tint: "#FAD2E1" },
  { word: "I am excited", label: "Excited", tint: "#FFD6A5" },
  { word: "I am sad", label: "Sad", tint: "#BDE0FE" },
  { word: "I am angry", label: "Angry", tint: "#FFADAD" },
  { word: "I am tired", label: "Tired", tint: "#CDB4DB" },
  { word: "I am hungry", label: "Hungry", tint: "#FDFFB6" },
  { word: "I am thirsty", label: "Thirsty", tint: "#A0C4FF" },
  { word: "I need a break", label: "Break", tint: "#CAFFBF" },
  { word: "I need quiet", label: "Quiet", tint: "#E9EDC9" },
];

interface Props {
  stickers?: Sticker[];
  style?: StyleProp<ViewStyle>;
}

export default function QuickPhraseStickers({
  stickers = DEFAULT_STICKERS,
  style,
}: Props) {
  const editMode = useAppStore((s) => s.editMode);
  const append = useAppStore((s) => s.append);
  const speak = useAppStore((s) => s.speak);
  const [quickAnswers, setQuickAnswers] = useState<Sticker[]>(stickers);
  const [editing, setEditing] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);

  useEffect(() => {
    let mounted = true;
    AsyncStorage.getItem(QUICK_ANSWERS_KEY)
      .then((raw) => {
        if (!mounted || !raw) return;
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          const valid = parsed.filter(
            (item): item is Sticker =>
              item &&
              typeof item.word === "string" &&
              typeof item.label === "string" &&
              typeof item.tint === "string",
          );
          if (valid.length > 0) setQuickAnswers(valid);
        }
      })
      .catch(() => undefined);
    return () => {
      mounted = false;
    };
  }, []);

  const saveQuickAnswers = (next: Sticker[]) => {
    setQuickAnswers(next);
    AsyncStorage.setItem(QUICK_ANSWERS_KEY, JSON.stringify(next)).catch(
      () => undefined,
    );
  };

  const availablePresets = useMemo(
    () =>
      QUICK_ANSWER_PRESETS.filter(
        (preset) =>
          !quickAnswers.some((current) => current.word === preset.word),
      ),
    [quickAnswers],
  );

  const removeQuickAnswer = (word: string) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    const next = quickAnswers.filter((item) => item.word !== word);
    saveQuickAnswers(next.length > 0 ? next : DEFAULT_STICKERS);
  };

  const addQuickAnswer = (preset: Sticker) => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => {},
    );
    saveQuickAnswers([...quickAnswers, preset]);
    setPickerOpen(false);
  };

  const resetQuickAnswers = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(
      () => {},
    );
    saveQuickAnswers(DEFAULT_STICKERS);
    setPickerOpen(false);
  };

  // Hide entirely in editMode - keeps the grid edit UX uncluttered.
  if (editMode) return null;

  return (
    <View style={[{ paddingVertical: Spacing.sm }, style]}>
      <View style={styles.header}>
        <Text style={styles.title}>Quick Answers</Text>
        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync().catch(() => {});
            setEditing((value) => !value);
          }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel={
            editing ? "Done editing quick answers" : "Edit quick answers"
          }
        >
          <Text style={styles.editText}>{editing ? "Done" : "Edit"}</Text>
        </TouchableOpacity>
      </View>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.row, editing && styles.rowEditing]}
        accessibilityLabel="Quick phrases. Tap to speak."
      >
        {quickAnswers.map((s) => (
          <StickerCard
            key={s.word}
            sticker={s}
            editing={editing}
            onRemove={() => removeQuickAnswer(s.word)}
            onTap={(speakOnly) => {
              if (editing) return;
              speak(s.word);
              if (!speakOnly) append(s.word);
            }}
          />
        ))}
        {editing && (
          <TouchableOpacity
            style={[styles.card, editing && styles.cardEditing, styles.addCard]}
            onPress={() => setPickerOpen(true)}
            accessibilityRole="button"
            accessibilityLabel="Add quick answer"
          >
            <Text style={styles.addPlus}>+</Text>
            <Text style={styles.addLabel}>Add</Text>
          </TouchableOpacity>
        )}
      </ScrollView>

      <Modal
        transparent
        visible={pickerOpen}
        animationType="fade"
        onRequestClose={() => setPickerOpen(false)}
      >
        <TouchableOpacity
          activeOpacity={1}
          style={styles.modalOverlay}
          onPress={() => setPickerOpen(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Add Quick Answer</Text>
            <ScrollView contentContainerStyle={styles.presetGrid}>
              {availablePresets.map((preset) => (
                <TouchableOpacity
                  key={preset.word}
                  style={[styles.presetChip, { backgroundColor: preset.tint }]}
                  onPress={() => addQuickAnswer(preset)}
                >
                  <Text style={styles.presetText}>{preset.label}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                style={styles.resetBtn}
                onPress={resetQuickAnswers}
              >
                <Text style={styles.resetText}>Reset defaults</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────

function StickerCard({
  sticker,
  editing,
  onRemove,
  onTap,
}: {
  sticker: Sticker;
  editing: boolean;
  onRemove: () => void;
  onTap: (speakOnly: boolean) => void;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const reduceMotion = useReduceMotion();

  const springIn = () => {
    if (reduceMotion) {
      scale.setValue(0.94);
      return;
    }
    Animated.spring(scale, {
      toValue: 0.94,
      useNativeDriver: true,
      damping: 12,
      stiffness: 280,
    }).start();
  };
  const springOut = () => {
    if (reduceMotion) {
      scale.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 12,
      stiffness: 280,
    }).start();
  };

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Pressable
        onPressIn={springIn}
        onPressOut={springOut}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
          onTap(false);
        }}
        onLongPress={() => {
          if (editing) return;
          // Speak-only (don't append) - useful for emotional outbursts.
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          onTap(true);
        }}
        delayLongPress={350}
        style={[
          styles.card,
          editing && styles.cardEditing,
          { backgroundColor: sticker.tint },
        ]}
        accessibilityRole="button"
        accessibilityLabel={`Say ${sticker.label}`}
        accessibilityHint="Double-tap to speak and add to sentence. Long-press to speak only."
      >
        {editing && (
          <TouchableOpacity
            style={styles.removeBadge}
            onPress={onRemove}
            accessibilityRole="button"
            accessibilityLabel={`Remove ${sticker.label} from quick answers`}
          >
            <Text style={styles.removeBadgeText}>×</Text>
          </TouchableOpacity>
        )}
        <SymbolImage
          word={sticker.word}
          size={34}
          fallbackIcon="chatbubble-outline"
          fallbackColor="#3D3D3D"
        />
        <Text
          style={[styles.label, { color: "#1F2937" }]}
          numberOfLines={1}
          maxFontSizeMultiplier={1.4}
        >
          {sticker.label}
        </Text>
      </Pressable>
    </Animated.View>
  );
}

const STICKER_W = 76;
const STICKER_H = 76;
const STICKER_EDIT_W = 70;
const STICKER_EDIT_H = 70;

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.xs,
  },
  title: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.bold,
    color: "#6B7280",
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  editText: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.bold,
    color: "#007AFF",
  },
  row: {
    paddingHorizontal: Spacing.md,
    paddingTop: 2,
    gap: Spacing.sm,
  },
  rowEditing: {
    paddingTop: 6,
    paddingBottom: 2,
  },
  card: {
    width: STICKER_W,
    height: STICKER_H,
    borderRadius: Radius.lg,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: 2,
    // Subtle drop shadow so the stickers feel like physical cards.
    shadowColor: "#000",
    shadowOpacity: 0.1,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  cardEditing: {
    width: STICKER_EDIT_W,
    height: STICKER_EDIT_H,
  },
  addCard: {
    borderWidth: 1.5,
    borderStyle: "dashed",
    borderColor: "#007AFF",
    backgroundColor: "rgba(0,122,255,0.10)",
  },
  addPlus: {
    fontSize: 24,
    lineHeight: 26,
    fontFamily: Fonts.bold,
    color: "#007AFF",
  },
  addLabel: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.bold,
    color: "#007AFF",
  },
  removeBadge: {
    position: "absolute",
    top: 3,
    right: 3,
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#FF3B30",
    alignItems: "center",
    justifyContent: "center",
    zIndex: 5,
  },
  removeBadgeText: {
    color: "#fff",
    fontSize: 14,
    lineHeight: 16,
    fontFamily: Fonts.bold,
  },
  label: {
    marginTop: 2,
    fontSize: FontSize.xs,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.45)",
    justifyContent: "flex-end",
    padding: Spacing.md,
  },
  modalCard: {
    maxHeight: "70%",
    borderRadius: Radius.xl,
    backgroundColor: "#fff",
    padding: Spacing.md,
  },
  modalTitle: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.bold,
    color: "#1F2937",
    marginBottom: Spacing.sm,
  },
  presetGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: Spacing.sm,
  },
  presetChip: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  presetText: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.bold,
    color: "#1F2937",
  },
  resetBtn: {
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: "#F3F4F6",
  },
  resetText: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.bold,
    color: "#6B7280",
  },
});
