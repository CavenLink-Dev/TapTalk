import BudgetBurnRateCard from "@/components/BudgetBurnRateCard";
import NavBar from "@/components/NavBar";
import OrbitalLoader from "@/components/OrbitalLoader";
import SheetGrabber from "@/components/SheetGrabber";
import { NDIS_SUPPORT_CATEGORIES } from "@/constants/data";
import {
  FontSize,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { useAppStore } from "@/store/appStore";
import { NDISGoal, ProgressNote } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Print from "expo-print";
import * as Sharing from "expo-sharing";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Modal,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function NDISScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const [goals, setGoals] = useState<NDISGoal[]>([]);
  const [notes, setNotes] = useState<ProgressNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedGoal, setSelectedGoal] = useState<NDISGoal | null>(null);
  const [showAddNote, setShowAddNote] = useState(false);
  const [noteText, setNoteText] = useState("");
  const [savingNote, setSavingNote] = useState(false);
  const [generatingLetter, setGeneratingLetter] = useState(false);
  const [letterText, setLetterText] = useState("");
  const [showLetterModal, setShowLetterModal] = useState(false);
  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        header: {
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        title: { color: colors.text },
        ndisNumber: { color: colors.textMuted },
        planCard: { backgroundColor: colors.primary },
        planCardTitle: { color: colors.white },
        statValue: { color: colors.white },
        sectionTitle: { color: colors.text },
        emptyText: { color: colors.textMuted },
        goalCard: {
          backgroundColor: colors.surface,
          borderColor: colors.border,
        },
        goalTitle: { color: colors.text },
        goalCategory: { color: colors.primary },
        goalDescription: { color: colors.textMuted },
        progressBar: { backgroundColor: colors.border },
        progressFill: { backgroundColor: colors.primary },
        progressText: { color: colors.textMuted },
        targetDate: { color: colors.textMuted },
        progressBtn: { borderColor: colors.border },
        progressBtnActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        progressBtnText: { color: colors.textMuted },
        progressBtnTextActive: { color: colors.white },
        noteCard: {
          backgroundColor: colors.surface,
          borderLeftColor: colors.primary,
        },
        noteText: { color: colors.text },
        noteAuthor: { color: colors.textMuted },
        modal: { backgroundColor: colors.background },
        modalTitle: { color: colors.text },
        selectedGoalBadge: { backgroundColor: colors.primaryLight },
        selectedGoalText: { color: colors.primaryDark },
        modalInput: { borderColor: colors.border, color: colors.text },
        cancelBtn: { borderColor: colors.border },
        cancelBtnText: { color: colors.textSecondary },
        saveBtn: { backgroundColor: colors.primary },
        saveBtnText: { color: colors.white },
        letterBtn: { backgroundColor: colors.primary },
        letterBtnText: { color: colors.white },
        letterBtnHint: { color: colors.textMuted },
        letterBodyText: { color: colors.text },
      }),
    [colors],
  );

  const loadData = useCallback(async () => {
    if (!session?.user.id) return;
    const [goalsRes, notesRes] = await Promise.all([
      supabase
        .from("ndis_goals")
        .select("*")
        .eq("user_id", session.user.id)
        .order("target_date", { ascending: true }),
      supabase
        .from("progress_notes")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);
    if (goalsRes.data) setGoals(goalsRes.data as NDISGoal[]);
    if (notesRes.data) setNotes(notesRes.data as ProgressNote[]);
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const saveNote = async () => {
    if (!noteText.trim() || !session?.user.id || !selectedGoal) return;
    setSavingNote(true);
    await supabase.from("progress_notes").insert({
      user_id: session.user.id,
      goal_id: selectedGoal.id,
      note: noteText.trim(),
    });
    setSavingNote(false);
    setNoteText("");
    setShowAddNote(false);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    loadData();
  };

  const generateLetter = async () => {
    if (!profile) return;
    setGeneratingLetter(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const { data, error } = await supabase.functions.invoke(
        "generate-ndis-letter",
        {
          body: {
            participantName: profile.full_name ?? "Participant",
            ndisNumber: profile.ndis_number ?? undefined,
            dateOfBirth: profile.date_of_birth ?? undefined,
            goals: goals.map((g) => ({
              title: g.title,
              category: g.category ?? "",
              description: g.description ?? undefined,
              progress: g.progress,
            })),
            recentNotes: notes
              .slice(0, 5)
              .map((n) => ({ note: n.note, created_at: n.created_at })),
          },
        },
      );
      if (error) throw error;
      setLetterText(data.letter ?? "");
      setShowLetterModal(true);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error("Error", {
        description: "Could not generate letter. Please try again.",
      });
    } finally {
      setGeneratingLetter(false);
    }
  };

  const sharePdf = async () => {
    if (!letterText) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      const html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8"/>
          <style>
            body { font-family: Arial, sans-serif; font-size: 14px; line-height: 1.7;
                   max-width: 700px; margin: 40px auto; color: #1A1A2E; padding: 0 20px; }
            h1 { font-size: 20px; color: #007AFF; border-bottom: 2px solid #007AFF; padding-bottom: 8px; }
            p { margin: 0 0 12px; white-space: pre-line; }
          </style>
        </head>
        <body>
          <h1>NDIS AT Provider Letter</h1>
          <p>${letterText.replace(/\n/g, "<br/>")}</p>
        </body>
        </html>
      `;
      const { uri } = await Print.printToFileAsync({ html, base64: false });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: "application/pdf",
          UTI: "com.adobe.pdf",
        });
      } else {
        // Fallback: share as plain text
        await Share.share({ message: letterText });
      }
    } catch {
      toast.error("Error", {
        description: "Could not create PDF. Sharing as plain text.",
      });
      await Share.share({ message: letterText });
    }
  };

  const updateGoalProgress = async (goal: NDISGoal, progress: number) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    await supabase.from("ndis_goals").update({ progress }).eq("id", goal.id);
    setGoals((gs) =>
      gs.map((g) => (g.id === goal.id ? { ...g, progress } : g)),
    );
    if (progress >= 100)
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  };

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.container, themed.container]}
        edges={["bottom", "left", "right"]}
      >
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <OrbitalLoader />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="NDIS Dashboard" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 140 }}
      >
        <View style={[styles.header, themed.header]}>
          <Text
            style={[styles.title, themed.title]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            NDIS Dashboard
          </Text>
          {profile?.ndis_number && (
            <Text
              style={[styles.ndisNumber, themed.ndisNumber]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              NDIS: {profile.ndis_number}
            </Text>
          )}
        </View>

        {/* NDIS Plan summary card */}
        <View style={[styles.planCard, themed.planCard]}>
          <Text
            style={[styles.planCardTitle, themed.planCardTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            My NDIS Plan
          </Text>
          <Text
            style={styles.planCardSubtitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Adelaide SA · NDIS Quality & Safeguards Commission
          </Text>
          <View style={styles.planCardStats}>
            <View style={styles.stat}>
              <Text
                style={[styles.statValue, themed.statValue]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {goals.length}
              </Text>
              <Text
                style={styles.statLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Goals
              </Text>
            </View>
            <View style={styles.stat}>
              <Text
                style={[styles.statValue, themed.statValue]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {goals.filter((g) => (g.progress ?? 0) >= 100).length}
              </Text>
              <Text
                style={styles.statLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Achieved
              </Text>
            </View>
            <View style={styles.stat}>
              <Text
                style={[styles.statValue, themed.statValue]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {notes.length}
              </Text>
              <Text
                style={styles.statLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Notes
              </Text>
            </View>
          </View>
        </View>

        <BudgetBurnRateCard />

        {/* Generate AT Letter */}
        <View style={styles.section}>
          <TouchableOpacity
            style={[
              styles.letterBtn,
              generatingLetter && styles.letterBtnDisabled,
            ]}
            onPress={generateLetter}
            disabled={generatingLetter}
            accessibilityRole="button"
            accessibilityLabel="Generate NDIS AT provider letter"
          >
            {generatingLetter ? (
              <ActivityIndicator color={colors.white} size="small" />
            ) : (
              <Text
                style={[styles.letterBtnText, themed.letterBtnText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Generate AT Provider Letter
              </Text>
            )}
          </TouchableOpacity>
          <Text
            style={[styles.letterBtnHint, themed.letterBtnHint]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Creates a formal NDIS AT Code 05 letter for your plan manager
          </Text>
        </View>

        {/* Goals */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Text
              style={styles.sectionTitle}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              My Goals
            </Text>
          </View>
          {goals.length === 0 ? (
            <Text
              style={[styles.emptyText, themed.emptyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              No goals added yet. Ask your plan manager to add your NDIS goals.
            </Text>
          ) : (
            goals.map((goal) => (
              <TouchableOpacity
                key={goal.id}
                style={[styles.goalCard, themed.goalCard]}
                onPress={() => {
                  setSelectedGoal(goal);
                  setShowAddNote(true);
                }}
                accessibilityRole="button"
                accessibilityLabel={`Goal: ${goal.title}, ${goal.progress ?? 0}% complete`}
              >
                <View style={styles.goalCardHeader}>
                  <Text
                    style={[styles.goalTitle, themed.goalTitle]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {goal.title}
                  </Text>
                  <Text
                    style={[styles.goalCategory, themed.goalCategory]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {goal.category}
                  </Text>
                </View>
                {goal.description && (
                  <Text
                    style={[styles.goalDescription, themed.goalDescription]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {goal.description}
                  </Text>
                )}
                {/* Progress */}
                <View style={[styles.progressBar, themed.progressBar]}>
                  <View
                    style={[
                      styles.progressFill,
                      themed.progressFill,
                      { width: `${goal.progress ?? 0}%` },
                    ]}
                  />
                </View>
                <View style={styles.progressRow}>
                  <Text
                    style={[styles.progressText, themed.progressText]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {goal.progress ?? 0}% complete
                  </Text>
                  {goal.target_date && (
                    <Text
                      style={[styles.targetDate, themed.targetDate]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      Target:{" "}
                      {new Date(goal.target_date).toLocaleDateString("en-AU")}
                    </Text>
                  )}
                </View>
                {/* Quick progress update */}
                <View style={styles.progressButtons}>
                  {[25, 50, 75, 100].map((pct) => (
                    <TouchableOpacity
                      key={pct}
                      style={[
                        styles.progressBtn,
                        themed.progressBtn,
                        (goal.progress ?? 0) >= pct && styles.progressBtnActive,
                        (goal.progress ?? 0) >= pct && themed.progressBtnActive,
                      ]}
                      onPress={() => updateGoalProgress(goal, pct)}
                      accessibilityRole="button"
                      accessibilityLabel={`Set progress to ${pct} percent`}
                    >
                      <Text
                        style={[
                          styles.progressBtnText,
                          themed.progressBtnText,
                          (goal.progress ?? 0) >= pct &&
                            styles.progressBtnTextActive,
                          (goal.progress ?? 0) >= pct &&
                            themed.progressBtnTextActive,
                        ]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {pct}%
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </TouchableOpacity>
            ))
          )}
        </View>

        {/* Recent progress notes */}
        <View style={styles.section}>
          <Text
            style={styles.sectionTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Progress Notes
          </Text>
          {notes.length === 0 ? (
            <Text
              style={[styles.emptyText, themed.emptyText]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              No progress notes yet. Tap a goal to add a note.
            </Text>
          ) : (
            notes.slice(0, 5).map((note) => (
              <View key={note.id} style={[styles.noteCard, themed.noteCard]}>
                <Text
                  style={[styles.noteText, themed.noteText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {note.note}
                </Text>
                <Text
                  style={[styles.noteAuthor, themed.noteAuthor]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Participant ·{" "}
                  {new Date(note.created_at).toLocaleDateString("en-AU")}
                </Text>
              </View>
            ))
          )}
        </View>

        {/* NDIS Support Categories info */}
        <View style={styles.section}>
          <Text
            style={styles.sectionTitle}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Support Budget Categories
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={styles.categoryRow}>
              {NDIS_SUPPORT_CATEGORIES.map((cat) => (
                <View
                  key={cat.key}
                  style={[
                    styles.categoryChip,
                    {
                      backgroundColor: cat.color + "18",
                      borderColor: cat.color,
                    },
                  ]}
                >
                  <Text
                    style={[styles.categoryChipText, { color: cat.color }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {cat.label}
                  </Text>
                </View>
              ))}
            </View>
          </ScrollView>
        </View>
      </ScrollView>

      {/* AT Letter modal */}
      <Modal
        visible={showLetterModal}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modal, themed.modal]}>
          <SheetGrabber />
          <Text
            style={[styles.modalTitle, themed.modalTitle]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            AT Provider Letter
          </Text>
          <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
            <Text
              style={[styles.letterBodyText, themed.letterBodyText]}
              selectable
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {letterText}
            </Text>
          </ScrollView>
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={styles.cancelBtn}
              onPress={() => setShowLetterModal(false)}
              accessibilityRole="button"
              accessibilityLabel="Close letter"
            >
              <Text
                style={[styles.cancelBtnText, themed.cancelBtnText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Close
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.saveBtn}
              onPress={sharePdf}
              accessibilityRole="button"
              accessibilityLabel="Share letter as PDF"
            >
              <Ionicons
                name="document"
                size={16}
                color={colors.white}
                style={{ marginRight: 4 }}
              />
              <Text
                style={[styles.saveBtnText, themed.saveBtnText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Share PDF
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </Modal>

      {/* Add note modal */}
      <Modal
        visible={showAddNote}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <SafeAreaView style={[styles.modal, themed.modal]}>
          <SheetGrabber />
          <Text
            style={[styles.modalTitle, themed.modalTitle]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Add Progress Note
          </Text>
          {selectedGoal && (
            <View style={[styles.selectedGoalBadge, themed.selectedGoalBadge]}>
              <Text
                style={[styles.selectedGoalText, themed.selectedGoalText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {selectedGoal.title}
              </Text>
            </View>
          )}
          <TextInput
            style={[styles.modalInput, themed.modalInput]}
            value={noteText}
            onChangeText={setNoteText}
            placeholder="Write a progress note…"
            placeholderTextColor={colors.textMuted}
            multiline
            autoFocus
            accessibilityLabel="Progress note text"
          />
          <View style={styles.modalActions}>
            <TouchableOpacity
              style={[styles.cancelBtn, themed.cancelBtn]}
              onPress={() => {
                setShowAddNote(false);
                setNoteText("");
              }}
              accessibilityRole="button"
              accessibilityLabel="Cancel"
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
                savingNote && styles.saveBtnDisabled,
              ]}
              onPress={saveNote}
              disabled={savingNote}
              accessibilityRole="button"
              accessibilityLabel="Save note"
            >
              {savingNote ? (
                <ActivityIndicator color={colors.white} size="small" />
              ) : (
                <Text
                  style={[styles.saveBtnText, themed.saveBtnText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Save Note
                </Text>
              )}
            </TouchableOpacity>
          </View>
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
        header: {
          padding: Spacing.md,
          borderBottomWidth: 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.surface,
        },
        title: {
          fontSize: FontSize.xxl,
          fontWeight: "800",
          color: colors.text,
        },
        ndisNumber: {
          fontSize: FontSize.sm,
          color: colors.textMuted,
          marginTop: 2,
        },
        planCard: {
          backgroundColor: colors.primary,
          margin: Spacing.md,
          borderRadius: Radius.lg,
          padding: Spacing.lg,
        },
        planCardTitle: {
          fontSize: FontSize.xl,
          fontWeight: "800",
          color: colors.white,
        },
        planCardSubtitle: {
          fontSize: FontSize.sm,
          color: "rgba(255,255,255,0.8)",
          marginTop: 2,
          marginBottom: Spacing.md,
        },
        planCardStats: { flexDirection: "row", gap: Spacing.xl },
        stat: { alignItems: "center" },
        statValue: {
          fontSize: FontSize.xxl,
          fontWeight: "800",
          color: colors.white,
        },
        statLabel: { fontSize: FontSize.xs, color: "rgba(255,255,255,0.8)" },
        section: { padding: Spacing.md },
        sectionHeader: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: Spacing.sm,
        },
        sectionTitle: {
          fontSize: FontSize.lg,
          fontWeight: "800",
          color: colors.text,
          marginBottom: Spacing.sm,
        },
        emptyText: {
          fontSize: FontSize.md,
          color: colors.textMuted,
          lineHeight: 22,
        },
        goalCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.lg,
          padding: Spacing.md,
          marginBottom: Spacing.sm,
          borderWidth: 1,
          borderColor: colors.border,
        },
        goalCardHeader: {
          flexDirection: "row",
          justifyContent: "space-between",
          alignItems: "flex-start",
          marginBottom: Spacing.xs,
        },
        goalTitle: {
          flex: 1,
          fontSize: FontSize.md,
          fontWeight: "700",
          color: colors.text,
        },
        goalCategory: {
          fontSize: FontSize.xs,
          color: colors.primary,
          fontWeight: "700",
          marginLeft: Spacing.sm,
        },
        goalDescription: {
          fontSize: FontSize.sm,
          color: colors.textMuted,
          marginBottom: Spacing.sm,
          lineHeight: 18,
        },
        progressBar: {
          height: 8,
          backgroundColor: colors.border,
          borderRadius: 4,
          overflow: "hidden",
          marginBottom: 4,
        },
        progressFill: {
          height: 8,
          backgroundColor: colors.primary,
          borderRadius: 4,
        },
        progressRow: {
          flexDirection: "row",
          justifyContent: "space-between",
          marginBottom: Spacing.sm,
        },
        progressText: { fontSize: FontSize.xs, color: colors.textMuted },
        targetDate: { fontSize: FontSize.xs, color: colors.textMuted },
        progressButtons: { flexDirection: "row", gap: Spacing.sm },
        progressBtn: {
          flex: 1,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: Radius.sm,
          minHeight: 32,
          justifyContent: "center",
          alignItems: "center",
        },
        progressBtnActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        progressBtnText: {
          fontSize: FontSize.xs,
          color: colors.textMuted,
          fontWeight: "600",
        },
        progressBtnTextActive: { color: colors.white },
        noteCard: {
          backgroundColor: colors.surface,
          borderRadius: Radius.md,
          padding: Spacing.md,
          marginBottom: Spacing.sm,
          borderLeftWidth: 3,
          borderLeftColor: colors.primary,
        },
        noteText: { fontSize: FontSize.md, color: colors.text, lineHeight: 22 },
        noteAuthor: {
          fontSize: FontSize.xs,
          color: colors.textMuted,
          marginTop: 4,
        },
        categoryRow: {
          flexDirection: "row",
          gap: Spacing.sm,
          paddingBottom: Spacing.sm,
        },
        categoryChip: {
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.full,
          paddingHorizontal: Spacing.md,
          paddingVertical: 6,
          minHeight: 32,
          justifyContent: "center",
        },
        categoryChipText: {
          fontSize: FontSize.xs,
          color: colors.primaryDark,
          fontWeight: "600",
        },
        modal: {
          flex: 1,
          backgroundColor: colors.background,
          padding: Spacing.xl,
        },
        modalTitle: {
          fontSize: FontSize.xxl,
          fontWeight: "800",
          color: colors.text,
          marginBottom: Spacing.md,
        },
        selectedGoalBadge: {
          backgroundColor: colors.primaryLight,
          borderRadius: Radius.md,
          padding: Spacing.sm,
          marginBottom: Spacing.md,
        },
        selectedGoalText: {
          fontSize: FontSize.sm,
          color: colors.primaryDark,
          fontWeight: "700",
        },
        modalInput: {
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: Radius.md,
          padding: Spacing.md,
          fontSize: FontSize.md,
          color: colors.text,
          minHeight: 140,
          textAlignVertical: "top",
          flex: 1,
        },
        modalActions: {
          flexDirection: "row",
          gap: Spacing.md,
          marginTop: Spacing.md,
        },
        cancelBtn: {
          flex: 1,
          borderWidth: 2,
          borderColor: colors.border,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        cancelBtnText: { fontWeight: "700", color: colors.textSecondary },
        saveBtn: {
          flex: 1,
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
        },
        saveBtnDisabled: { opacity: 0.6 },
        saveBtnText: { color: colors.white, fontWeight: "700" },
        letterBtn: {
          backgroundColor: colors.primary,
          borderRadius: Radius.lg,
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
          alignItems: "center",
          paddingHorizontal: Spacing.lg,
        },
        letterBtnDisabled: { opacity: 0.6 },
        letterBtnText: {
          color: colors.white,
          fontWeight: "700",
          fontSize: FontSize.md,
        },
        letterBtnHint: {
          fontSize: FontSize.xs,
          color: colors.textMuted,
          textAlign: "center",
          marginTop: Spacing.xs,
        },
        letterBodyText: {
          fontSize: FontSize.md,
          color: colors.text,
          lineHeight: 24,
        },
      }),
    [colors],
  );
}
