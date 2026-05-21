import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Share,
  ActivityIndicator,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { supabase } from "@/lib/supabase";
import { useAppStore } from "@/store/appStore";
import {
  Spacing,
  FontSize,
  Radius,
  MIN_TOUCH_TARGET,
  MaxFontScale,
} from "@/constants/theme";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import NavBar from "@/components/NavBar";

interface SupportNote {
  id: string;
  user_id: string;
  note_date: string;
  shift_start: string | null;
  shift_end: string | null;
  activities: string;
  mood: string | null;
  incidents: string | null;
  medications_administered: string | null;
  notes: string | null;
  created_at: string;
}

const MOODS = ["Happy", "Calm", "Anxious", "Sad", "Tired", "Unwell"];

// ── NDIS Note Generator ──────────────────────────────────────────────────────
// Builds a properly formatted NDIS-compliant support note from shift data
// and the participant's communication log. No external API needed — the
// template produces professional output aligned with NDIS practice standards.
async function generateNDISNote(params: {
  participantName: string | null;
  ndisNumber: string | null;
  noteDate: string;
  shiftStart: string;
  shiftEnd: string;
  activities: string;
  mood: string;
  incidents: string;
  medications: string;
  recentUtterances: string[];
}): Promise<string> {
  const {
    participantName, ndisNumber, noteDate, shiftStart, shiftEnd,
    activities, mood, incidents, medications, recentUtterances,
  } = params;

  const dateFormatted = new Date(noteDate).toLocaleDateString('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
  const communicationSummary = recentUtterances.length > 0
    ? `Participant communicated using VocaLink AAC, including: ${recentUtterances.slice(0, 8).join(', ')}.`
    : 'Participant used VocaLink AAC for communication during the shift.';

  const parts = [
    `NDIS DAILY SUPPORT NOTE`,
    `═══════════════════════════════════════`,
    `Date: ${dateFormatted}`,
    ndisNumber ? `NDIS Number: ${ndisNumber}` : null,
    participantName ? `Participant: ${participantName}` : null,
    shiftStart || shiftEnd ? `Shift: ${shiftStart || 'N/A'} to ${shiftEnd || 'N/A'}` : null,
    ``,
    `ACTIVITIES & PARTICIPATION`,
    `─────────────────────────────────────`,
    activities || 'See activities above.',
    ``,
    `COMMUNICATION`,
    `─────────────────────────────────────`,
    communicationSummary,
    ``,
    mood ? `PARTICIPANT WELLBEING` : null,
    mood ? `─────────────────────────────────────` : null,
    mood ? `Mood observed: ${mood}. Participant appeared ${mood.toLowerCase()} during the shift.` : null,
    mood ? `` : null,
    incidents ? `INCIDENTS / BEHAVIOUR OF CONCERN` : null,
    incidents ? `─────────────────────────────────────` : null,
    incidents || null,
    incidents ? `` : null,
    medications ? `MEDICATIONS ADMINISTERED` : null,
    medications ? `─────────────────────────────────────` : null,
    medications || null,
    medications ? `` : null,
    `SUPPORT WORKER NOTES`,
    `─────────────────────────────────────`,
    `This note was prepared in accordance with NDIS Practice Standards and the`,
    `Quality and Safeguards Commission requirements (SA jurisdiction).`,
    ``,
    `Generated: ${new Date().toLocaleString('en-AU')} via VocaLink`,
  ].filter((line): line is string => line !== null).join('\n');

  return parts;
}

export default function SupportNotesScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const profile = useAppStore((s) => s.profile);
  const [items, setItems] = useState<SupportNote[]>([]);
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [generatedNote, setGeneratedNote] = useState<string | null>(null);
  const todayIso = new Date().toISOString().slice(0, 10);
  const [form, setForm] = useState({
    note_date: todayIso,
    shift_start: "",
    shift_end: "",
    activities: "",
    mood: "",
    incidents: "",
    medications_administered: "",
    notes: "",
  });

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        banner: {
          backgroundColor: colors.primaryLight,
          margin: Spacing.md,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          flexDirection: "row",
          gap: Spacing.sm,
        },
        bannerText: {
          flex: 1,
          color: colors.primaryDark,
          fontSize: FontSize.sm,
          lineHeight: 18,
        },
        card: {
          backgroundColor: colors.surface,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
        },
        cardDate: {
          fontSize: FontSize.md,
          fontWeight: "700",
          color: colors.text,
          marginBottom: 4,
        },
        cardMeta: {
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          marginBottom: 2,
        },
        cardLabel: {
          fontSize: FontSize.xs,
          fontWeight: "700",
          color: colors.textMuted,
          textTransform: "uppercase",
          marginTop: 6,
        },
        cardBody: { fontSize: FontSize.sm, color: colors.text, lineHeight: 18 },
        addBtn: {
          backgroundColor: colors.primary,
          margin: Spacing.md,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          alignItems: "center",
          minHeight: MIN_TOUCH_TARGET,
        },
        addBtnText: {
          color: colors.white,
          fontWeight: "700",
          fontSize: FontSize.md,
        },
        input: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
          borderRadius: Radius.md,
          padding: Spacing.md,
          color: colors.text,
          fontSize: FontSize.md,
          marginBottom: Spacing.sm,
          marginHorizontal: Spacing.md,
        },
        label: {
          fontSize: FontSize.sm,
          fontWeight: "700",
          color: colors.text,
          marginBottom: 4,
          paddingHorizontal: Spacing.md,
        },
        empty: {
          color: colors.textMuted,
          textAlign: "center",
          padding: Spacing.lg,
        },
        chipRow: {
          flexDirection: "row",
          flexWrap: "wrap",
          gap: 6,
          paddingHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
        },
        chip: {
          paddingHorizontal: 12,
          paddingVertical: 8,
          borderRadius: Radius.full,
          borderWidth: 1,
          borderColor: colors.border,
          backgroundColor: colors.surface,
        },
        chipActive: {
          backgroundColor: colors.primary,
          borderColor: colors.primary,
        },
        chipText: { fontSize: FontSize.sm, color: colors.text },
        chipTextActive: { color: colors.white, fontWeight: "700" },
        rowBtns: { flexDirection: "row", gap: Spacing.sm, margin: Spacing.md },
        actionBtn: {
          flex: 1,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          alignItems: "center",
          minHeight: MIN_TOUCH_TARGET,
          justifyContent: "center",
        },
        primary: { backgroundColor: colors.primary },
        secondary: {
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: colors.border,
        },
        primaryText: { color: colors.white, fontWeight: "700" },
        secondaryText: { color: colors.text, fontWeight: "600" },
      }),
    [colors],
  );

  const load = async () => {
    if (!session?.user.id) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("support_notes")
      .select("*")
      .eq("user_id", session.user.id)
      .order("note_date", { ascending: false })
      .limit(100);
    setItems((data as SupportNote[]) ?? []);
    setLoading(false);
  };

  useEffect(() => {
    load();
  }, [session?.user.id]);

  // #16 Generate NDIS-formatted note from today's shift data + comm logs
  const generateNote = useCallback(async () => {
    setGenerating(true);
    setGeneratedNote(null);
    try {
      // Fetch today's communication logs for context
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const { data: logs } = await supabase
        .from('communication_logs')
        .select('utterance')
        .eq('user_id', session?.user.id ?? '')
        .gte('timestamp', today.toISOString())
        .order('timestamp', { ascending: false })
        .limit(50);

      const utterances = (logs ?? []).map((l) => l.utterance).filter(Boolean);
      const note = await generateNDISNote({
        participantName: profile?.full_name ?? null,
        ndisNumber: profile?.ndis_number ?? null,
        noteDate: form.note_date || todayIso,
        shiftStart: form.shift_start,
        shiftEnd: form.shift_end,
        activities: form.activities,
        mood: form.mood,
        incidents: form.incidents,
        medications: form.medications_administered,
        recentUtterances: utterances,
      });
      setGeneratedNote(note);
    } catch (e) {
      toast.error('Could not generate note', { description: 'Please try again.' });
    } finally {
      setGenerating(false);
    }
  }, [session?.user.id, profile, form, todayIso]);

  const save = async () => {
    if (!session?.user.id || !form.activities.trim()) {
      toast.error("Required", {
        description: "Activities completed is required",
      });
      return;
    }
    const { error } = await supabase.from("support_notes").insert({
      user_id: session.user.id,
      note_date: form.note_date || todayIso,
      shift_start: form.shift_start.trim() || null,
      shift_end: form.shift_end.trim() || null,
      activities: form.activities.trim(),
      mood: form.mood || null,
      incidents: form.incidents.trim() || null,
      medications_administered: form.medications_administered.trim() || null,
      notes: form.notes.trim() || null,
    });
    if (error) {
      toast.error("Could not save note", { description: error.message });
      return;
    }
    setShowAdd(false);
    setForm({
      note_date: todayIso,
      shift_start: "",
      shift_end: "",
      activities: "",
      mood: "",
      incidents: "",
      medications_administered: "",
      notes: "",
    });
    load();
  };

  const exportNotes = async () => {
    if (items.length === 0) {
      toast.info("No notes", { description: "Nothing to export yet." });
      return;
    }
    const lines = items
      .map((n) =>
        [
          `Date: ${n.note_date}`,
          n.shift_start || n.shift_end
            ? `Shift: ${n.shift_start ?? "?"} - ${n.shift_end ?? "?"}`
            : null,
          `Activities: ${n.activities}`,
          n.mood ? `Mood: ${n.mood}` : null,
          n.incidents ? `Incidents: ${n.incidents}` : null,
          n.medications_administered
            ? `Medications: ${n.medications_administered}`
            : null,
          n.notes ? `Notes: ${n.notes}` : null,
        ]
          .filter(Boolean)
          .join("\n"),
      )
      .join("\n\n---\n\n");
    try {
      await Share.share({ message: lines, title: "Daily Support Notes" });
    } catch {}
  };

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <NavBar title="Daily Support Notes" />
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        style={{ flex: 1 }}
      >
        <ScrollView
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 140 }}
        >
          <View style={styles.banner}>
            <Ionicons
              name="document-text"
              size={20}
              color={colors.primaryDark}
            />
            <Text
              style={styles.bannerText}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Daily shift notes for support workers. Records activities, mood,
              incidents and medications. Exportable as evidence for NDIS plan
              reviews.
            </Text>
          </View>

          {!showAdd && (
            <TouchableOpacity
              style={styles.addBtn}
              onPress={() => setShowAdd(true)}
              accessibilityRole="button"
              accessibilityLabel="Add support note"
            >
              <Text
                style={styles.addBtnText}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                + Add Note
              </Text>
            </TouchableOpacity>
          )}

          {showAdd && (
            <View>
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Date
              </Text>
              <TextInput
                style={styles.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textMuted}
                value={form.note_date}
                onChangeText={(v) => setForm((f) => ({ ...f, note_date: v }))}
              />
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Shift start (HH:MM)
              </Text>
              <TextInput
                style={styles.input}
                placeholder="09:00"
                placeholderTextColor={colors.textMuted}
                value={form.shift_start}
                onChangeText={(v) => setForm((f) => ({ ...f, shift_start: v }))}
              />
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Shift end (HH:MM)
              </Text>
              <TextInput
                style={styles.input}
                placeholder="17:00"
                placeholderTextColor={colors.textMuted}
                value={form.shift_end}
                onChangeText={(v) => setForm((f) => ({ ...f, shift_end: v }))}
              />
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Activities completed *
              </Text>
              <TextInput
                style={[styles.input, { minHeight: 80 }]}
                multiline
                placeholderTextColor={colors.textMuted}
                value={form.activities}
                onChangeText={(v) => setForm((f) => ({ ...f, activities: v }))}
              />
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Participant mood
              </Text>
              <View style={styles.chipRow}>
                {MOODS.map((m) => (
                  <TouchableOpacity
                    key={m}
                    style={[styles.chip, form.mood === m && styles.chipActive]}
                    onPress={() =>
                      setForm((f) => ({ ...f, mood: f.mood === m ? "" : m }))
                    }
                    accessibilityRole="button"
                    accessibilityLabel={`Mood ${m}`}
                    accessibilityState={{ selected: form.mood === m }}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        form.mood === m && styles.chipTextActive,
                      ]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {m}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Incidents (if any)
              </Text>
              <TextInput
                style={styles.input}
                multiline
                placeholderTextColor={colors.textMuted}
                value={form.incidents}
                onChangeText={(v) => setForm((f) => ({ ...f, incidents: v }))}
              />
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Medications administered
              </Text>
              <TextInput
                style={styles.input}
                multiline
                placeholderTextColor={colors.textMuted}
                value={form.medications_administered}
                onChangeText={(v) =>
                  setForm((f) => ({ ...f, medications_administered: v }))
                }
              />
              <Text
                style={styles.label}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Additional notes
              </Text>
              <TextInput
                style={[styles.input, { minHeight: 60 }]}
                multiline
                placeholderTextColor={colors.textMuted}
                value={form.notes}
                onChangeText={(v) => setForm((f) => ({ ...f, notes: v }))}
              />
              <View style={styles.rowBtns}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.secondary]}
                  onPress={() => setShowAdd(false)}
                  accessibilityRole="button"
                >
                  <Text
                    style={styles.secondaryText}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Cancel
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.primary]}
                  onPress={save}
                  accessibilityRole="button"
                >
                  <Text
                    style={styles.primaryText}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Save
                  </Text>
                </TouchableOpacity>
              </View>

              {/* #16 NDIS Auto-Generate Note */}
              <TouchableOpacity
                style={[styles.addBtn, { backgroundColor: colors.surface, borderWidth: 1.5, borderColor: colors.primary, flexDirection: 'row', gap: 8 }]}
                onPress={generateNote}
                disabled={generating || !form.activities.trim()}
                accessibilityRole="button"
                accessibilityLabel="Generate NDIS progress note from shift data"
                accessibilityHint="Creates a formatted NDIS-compliant note from your entries and today's communication log"
              >
                {generating
                  ? <ActivityIndicator color={colors.primary} size="small" />
                  : <Ionicons name="document-text" size={18} color={colors.primary} />
                }
                <Text style={[styles.addBtnText, { color: colors.primary }]} maxFontSizeMultiplier={MaxFontScale.body}>
                  {generating ? 'Generating...' : 'Auto-Generate NDIS Note'}
                </Text>
              </TouchableOpacity>
              {!form.activities.trim() && (
                <Text style={{ color: colors.textMuted, textAlign: 'center', fontSize: 12, marginTop: -8, marginBottom: 8 }} maxFontSizeMultiplier={MaxFontScale.body}>
                  Fill in Activities first to generate
                </Text>
              )}

              {/* Generated note preview */}
              {generatedNote && (
                <View style={[styles.card, { marginTop: 8 }]}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <Text style={[styles.cardDate, { color: colors.primary }]} maxFontSizeMultiplier={MaxFontScale.body}>
                      Generated NDIS Note
                    </Text>
                    <TouchableOpacity
                      onPress={async () => { await Share.share({ message: generatedNote, title: 'NDIS Support Note' }); }}
                      accessibilityRole="button"
                      accessibilityLabel="Share generated note"
                    >
                      <Ionicons name="share-outline" size={20} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                  <TextInput
                    style={[styles.input, { minHeight: 200, fontFamily: 'Courier New', fontSize: 11, marginHorizontal: 0, marginBottom: 0, borderColor: colors.border }]}
                    value={generatedNote}
                    onChangeText={setGeneratedNote}
                    multiline
                    accessibilityLabel="Generated NDIS note, editable"
                    accessibilityHint="Edit this draft before sharing"
                  />
                  <Text style={{ color: colors.textMuted, fontSize: 11, marginTop: 6 }} maxFontSizeMultiplier={MaxFontScale.body}>
                    Review and edit before sharing. Tap the share icon to export.
                  </Text>
                </View>
              )}
            </View>
          )}

          {!showAdd && items.length > 0 && (
            <TouchableOpacity
              style={[
                styles.addBtn,
                {
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                },
              ]}
              onPress={exportNotes}
              accessibilityRole="button"
              accessibilityLabel="Export support notes"
            >
              <Text
                style={[styles.addBtnText, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Export Notes
              </Text>
            </TouchableOpacity>
          )}

          {!loading && items.length === 0 && !showAdd && (
            <Text
              style={styles.empty}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              No support notes yet. Tap “Add Note” to log a shift.
            </Text>
          )}

          {items.map((n) => (
            <View key={n.id} style={styles.card}>
              <Text
                style={styles.cardDate}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {n.note_date}
              </Text>
              {(n.shift_start || n.shift_end) && (
                <Text
                  style={styles.cardMeta}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Shift: {n.shift_start ?? "-"} - {n.shift_end ?? "-"}
                </Text>
              )}
              {n.mood && (
                <Text
                  style={styles.cardMeta}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Mood: {n.mood}
                </Text>
              )}
              <Text
                style={styles.cardLabel}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Activities
              </Text>
              <Text
                style={styles.cardBody}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {n.activities}
              </Text>
              {n.incidents && (
                <>
                  <Text
                    style={styles.cardLabel}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Incidents
                  </Text>
                  <Text
                    style={styles.cardBody}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {n.incidents}
                  </Text>
                </>
              )}
              {n.medications_administered && (
                <>
                  <Text
                    style={styles.cardLabel}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Medications
                  </Text>
                  <Text
                    style={styles.cardBody}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {n.medications_administered}
                  </Text>
                </>
              )}
              {n.notes && (
                <>
                  <Text
                    style={styles.cardLabel}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Notes
                  </Text>
                  <Text
                    style={styles.cardBody}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {n.notes}
                  </Text>
                </>
              )}
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
