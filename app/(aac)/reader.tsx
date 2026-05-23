import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAppStore } from '@/store/appStore';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { toast } from '@/lib/toast';
import { useTheme } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';

const LEVELS = [
  { id: 'grade3', label: 'Easy\n(Grade 3)', desc: 'Very simple words' },
  { id: 'grade5', label: 'Standard\n(Grade 5)', desc: 'Simple English' },
  { id: 'plain', label: 'Plain\nLanguage', desc: 'Plain English' },
];

type ThemeColors = ReturnType<typeof useTheme>['colors'];

function createThemed(colors: ThemeColors) {
  return StyleSheet.create({
    container: { backgroundColor: colors.background },
    header: { borderBottomColor: colors.border, backgroundColor: colors.surface },
    title: { color: colors.text },
    subtitle: { color: colors.textMuted },
    label: { color: colors.textSecondary },
    levelCard: { borderColor: colors.border, backgroundColor: colors.surface },
    levelCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
    levelLabel: { color: colors.textSecondary },
    levelLabelActive: { color: colors.primaryDark },
    levelDesc: { color: colors.textMuted },
    levelDescActive: { color: colors.primary },
    textInput: { borderColor: colors.border, color: colors.text },
    simplifyBtn: { backgroundColor: colors.primary },
    simplifyBtnText: { color: colors.white },
    clearBtn: { borderColor: colors.border },
    clearBtnText: { color: colors.textSecondary },
    outputTitle: { color: colors.text },
    speakBtn: { backgroundColor: colors.primary },
    speakBtnText: { color: colors.white },
    outputBox: { backgroundColor: colors.surface, borderColor: colors.border, borderLeftColor: colors.primary },
    outputText: { color: colors.text },
    outputNote: { color: colors.textMuted },
  });
}

export default function ReaderScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  const speak = useAppStore((s) => s.speak);
  const [inputText, setInputText] = useState('');
  const [simplified, setSimplified] = useState('');
  const [level, setLevel] = useState('grade5');
  const [loading, setLoading] = useState(false);

  const simplify = async () => {
    if (!inputText.trim()) return;
    const apiKey = process.env.EXPO_PUBLIC_OPENAI_API_KEY;
    if (!apiKey) {
      toast.error('OpenAI not configured', { description: 'Add EXPO_PUBLIC_OPENAI_API_KEY to your .env file.' });
      return;
    }

    setLoading(true);
    setSimplified('');

    const levelPrompts: Record<string, string> = {
      grade3: 'Rewrite this in very simple English for a Grade 3 reader. Use short sentences. Use simple, common words. Avoid all technical language.',
      grade5: 'Rewrite this in plain English for a Grade 5 reader. Use clear, simple sentences. Explain any hard words.',
      plain: 'Rewrite this in plain English following the Australian Plain Language guidelines. Use active voice, short sentences, and everyday words.',
    };

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: levelPrompts[level] },
            { role: 'user', content: inputText.trim() },
          ],
          max_tokens: 1000,
          temperature: 0.3,
        }),
      });
      const json = await response.json();
      if (json.error) throw new Error(json.error.message);
      const result = json.choices?.[0]?.message?.content ?? '';
      setSimplified(result);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Unknown error';
      toast.error('Error', { description: msg });
    } finally {
      setLoading(false);
    }
  };

  const clear = () => {
    setInputText('');
    setSimplified('');
  };

  return (
    <SafeAreaView style={[styles.container, themed.container]} edges={['bottom', 'left', 'right']}>
      <NavBar title="Document Reader" />
      <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 140 }}>
        {/* Header */}
        <View style={[styles.header, themed.header]}>
          <Text style={[styles.title, themed.title]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >Plain Language Reader</Text>
          <Text style={[styles.subtitle, themed.subtitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Paste complex text and get a simpler version</Text>
        </View>

        {/* Reading level selector */}
        <View style={styles.levelSection}>
          <Text style={[styles.label, themed.label]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Reading Level</Text>
          <View style={styles.levelRow}>
            {LEVELS.map((l) => (
              <TouchableOpacity
                key={l.id}
                style={[styles.levelCard, themed.levelCard, level === l.id && styles.levelCardActive, level === l.id && themed.levelCardActive]}
                onPress={() => setLevel(l.id)}
                accessibilityRole="radio"
                accessibilityLabel={l.label.replace('\n', ' ')}
                accessibilityHint={l.desc}
                accessibilityState={{ checked: level === l.id }}
              >
                <Text style={[styles.levelLabel, themed.levelLabel, level === l.id && styles.levelLabelActive, level === l.id && themed.levelLabelActive]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{l.label}</Text>
                <Text style={[styles.levelDesc, themed.levelDesc, level === l.id && styles.levelDescActive, level === l.id && themed.levelDescActive]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{l.desc}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Input */}
        <View style={styles.section}>
          <Text style={[styles.label, themed.label]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Paste text here</Text>
          <TextInput
            style={[styles.textInput, themed.textInput]}
            value={inputText}
            onChangeText={setInputText}
            placeholder="Paste or type complex text (e.g. from a letter, document, or website)…"
            placeholderTextColor={colors.textMuted}
            multiline
            textAlignVertical="top"
            accessibilityLabel="Text to simplify"
          />
        </View>

        {/* Action buttons */}
        <View style={styles.actions}>
          <TouchableOpacity
            style={[styles.simplifyBtn, themed.simplifyBtn, (!inputText.trim() || loading) && styles.simplifyBtnDisabled]}
            onPress={simplify}
            disabled={!inputText.trim() || loading}
            accessibilityRole="button"
            accessibilityLabel="Simplify text"
          >
            {loading ? (
        <View style={{ padding: 24, gap: 12 }}>
          {[0,1,2,3,4].map(i => <CardRowSkeleton key={i} />)}
        </View>
      ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="sparkles" size={18} color={colors.white} />
                <Text style={[styles.simplifyBtnText, themed.simplifyBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Simplify Text</Text>
              </View>
            )}
          </TouchableOpacity>
          {(inputText || simplified) && (
            <TouchableOpacity
              style={[styles.clearBtn, themed.clearBtn]}
              onPress={clear}
              accessibilityRole="button"
              accessibilityLabel="Clear all text"
            >
              <Text style={[styles.clearBtnText, themed.clearBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Clear</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Output */}
        {simplified ? (
          <View style={styles.outputSection}>
            <View style={styles.outputHeader}>
              <Text style={[styles.outputTitle, themed.outputTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Simple Version</Text>
              <TouchableOpacity
                style={[styles.speakBtn, themed.speakBtn]}
                onPress={() => speak(simplified)}
                accessibilityRole="button"
                accessibilityLabel="Read simplified text aloud"
              >
                <Ionicons name="volume-high" size={16} color={colors.white} />
                <Text style={[styles.speakBtnText, themed.speakBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Read Aloud</Text>
              </TouchableOpacity>
            </View>
            <View style={[styles.outputBox, themed.outputBox]}>
              <Text style={[styles.outputText, themed.outputText]} selectable
            maxFontSizeMultiplier={MaxFontScale.body}
          >{simplified}</Text>
            </View>
            <View style={styles.outputNoteRow}>
              <Ionicons name="information-circle" size={16} color={colors.textMuted} style={{ marginTop: 1 }} />
              <Text style={[styles.outputNote, themed.outputNote]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                This simplification was generated by AI. Always check important documents with a support person.
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: { padding: Spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border, backgroundColor: colors.surface },
  title: { fontSize: FontSize.xxl, fontWeight: '800', color: colors.text },
  subtitle: { fontSize: FontSize.sm, color: colors.textMuted, marginTop: 2 },
  levelSection: { padding: Spacing.md, paddingBottom: 0 },
  label: { fontSize: FontSize.sm, fontWeight: '700', color: colors.textSecondary, marginBottom: 8 },
  levelRow: { flexDirection: 'row', gap: Spacing.sm },
  levelCard: {
    flex: 1,
    borderRadius: Radius.lg,
    borderWidth: 2,
    borderColor: colors.border,
    padding: Spacing.sm,
    alignItems: 'center',
    backgroundColor: colors.surface,
    minHeight: 80,
    justifyContent: 'center',
  },
  levelCardActive: { borderColor: colors.primary, backgroundColor: colors.primaryLight },
  levelLabel: { fontSize: FontSize.sm, fontWeight: '700', color: colors.textSecondary, textAlign: 'center' },
  levelLabelActive: { color: colors.primaryDark },
  levelDesc: { fontSize: FontSize.xs, color: colors.textMuted, textAlign: 'center', marginTop: 2 },
  levelDescActive: { color: colors.primary },
  section: { padding: Spacing.md },
  textInput: {
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: Radius.md,
    padding: Spacing.md,
    fontSize: FontSize.md,
    color: colors.text,
    minHeight: 160,
    textAlignVertical: 'top',
    lineHeight: 22,
  },
  actions: { flexDirection: 'row', gap: Spacing.sm, paddingHorizontal: Spacing.md, marginBottom: Spacing.md },
  simplifyBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    borderRadius: Radius.lg,
    minHeight: MIN_TOUCH_TARGET + 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  simplifyBtnDisabled: { opacity: 0.5 },
  simplifyBtnText: { color: colors.white, fontWeight: '700', fontSize: FontSize.lg },
  clearBtn: {
    borderWidth: 2,
    borderColor: colors.border,
    borderRadius: Radius.lg,
    paddingHorizontal: Spacing.lg,
    minHeight: MIN_TOUCH_TARGET + 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  clearBtnText: { fontWeight: '700', color: colors.textSecondary },
  outputSection: { padding: Spacing.md },
  outputHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: Spacing.sm },
  outputTitle: { fontSize: FontSize.lg, fontWeight: '800', color: colors.text },
  speakBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.primary, borderRadius: Radius.md, paddingHorizontal: Spacing.md, minHeight: MIN_TOUCH_TARGET, justifyContent: 'center' },
  speakBtnText: { color: colors.white, fontWeight: '700' },
  outputBox: {
    backgroundColor: colors.surface,
    borderRadius: Radius.lg,
    padding: Spacing.lg,
    borderWidth: 1,
    borderColor: colors.border,
    borderLeftWidth: 4,
    borderLeftColor: colors.primary,
  },
  outputText: { fontSize: FontSize.lg, color: colors.text, lineHeight: 28 },
  outputNoteRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: Spacing.sm },
  outputNote: { flex: 1, fontSize: FontSize.xs, color: colors.textMuted, lineHeight: 16 },
}), [colors]);
}
