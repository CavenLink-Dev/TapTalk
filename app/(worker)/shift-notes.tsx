/**
 * TapTalk — Worker Shift Notes
 * Final step after completing a shift.
 */
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/lib/theme';
import { supabase } from '@/lib/supabase';
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import type { Shift } from '@/types/database';

const QUICK_PROMPTS = [
  'Medication supported as planned.',
  'Participant engaged well during activities.',
  'No incidents observed this shift.',
  'Family/caregiver handover completed.',
];

export default function WorkerShiftNotes() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [shift, setShift] = useState<Shift | null>(null);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase
      .from('shifts')
      .select('*')
      .eq('id', id)
      .single()
      .then(({ data }) => {
        setShift((data as Shift | null) ?? null);
        setNotes(data?.shift_notes ?? '');
        setLoading(false);
      });
  }, [id]);

  async function saveAndFinish() {
    if (!id) return;
    setSaving(true);
    const payload = {
      shift_notes: notes.trim() || null,
      status: 'completed',
      clock_out_time: shift?.clock_out_time ?? new Date().toISOString(),
    };
    const { error } = await supabase.from('shifts').update(payload).eq('id', id);
    setSaving(false);
    if (error) {
      Alert.alert('Unable to save notes', error.message);
      return;
    }
    Alert.alert('Saved', 'Shift notes have been recorded.', [
      { text: 'OK', onPress: () => router.replace('/(worker)/shifts') },
    ]);
  }

  if (loading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background }}>
        <ActivityIndicator color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, paddingBottom: Spacing.sm }}>
        <TouchableOpacity onPress={() => router.back()} accessibilityLabel="Go back" style={{ padding: 8, marginLeft: -8 }}>
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text style={{ flex: 1, fontSize: FontSize.lg, fontFamily: Fonts.semibold, color: colors.text, marginLeft: 4 }}>
          Shift Notes
        </Text>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: Spacing.lg, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <View style={[{ backgroundColor: colors.surface, borderRadius: Radius.md, borderWidth: 1, borderColor: colors.border, padding: Spacing.md }, Shadow.sm]}>
          <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.semibold, color: colors.text }}>
            {shift?.participant_name ?? 'Participant'}
          </Text>
          <Text style={{ fontSize: FontSize.sm, fontFamily: Fonts.regular, color: colors.textSecondary, marginTop: 4 }}>
            Add a concise summary of supports delivered, observations, and handover notes.
          </Text>
        </View>

        <Text style={{ fontSize: 12, fontFamily: Fonts.semibold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: Spacing.lg, marginBottom: Spacing.xs }}>
          Shift Summary
        </Text>
        <TextInput
          multiline
          value={notes}
          onChangeText={setNotes}
          placeholder="What happened this shift?"
          placeholderTextColor={colors.textMuted}
          style={{
            minHeight: 180,
            borderWidth: 1,
            borderColor: colors.border,
            backgroundColor: colors.surface,
            color: colors.text,
            borderRadius: Radius.md,
            padding: Spacing.md,
            textAlignVertical: 'top',
            fontFamily: Fonts.regular,
            fontSize: FontSize.sm,
            lineHeight: 20,
          }}
        />

        <Text style={{ fontSize: 12, fontFamily: Fonts.semibold, color: colors.textSecondary, textTransform: 'uppercase', letterSpacing: 0.8, marginTop: Spacing.lg, marginBottom: Spacing.xs }}>
          Quick Insert
        </Text>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.xs }}>
          {QUICK_PROMPTS.map((prompt) => (
            <TouchableOpacity
              key={prompt}
              onPress={() => setNotes((prev) => (prev ? `${prev}\n• ${prompt}` : `• ${prompt}`))}
              style={{
                backgroundColor: colors.surface,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: 999,
                paddingHorizontal: 10,
                paddingVertical: 6,
              }}
            >
              <Text style={{ fontSize: 12, fontFamily: Fonts.medium, color: colors.textSecondary }}>{prompt}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity
          onPress={saveAndFinish}
          disabled={saving}
          style={[
            { marginTop: Spacing.xl, backgroundColor: colors.primary, borderRadius: Radius.lg, padding: Spacing.md, alignItems: 'center' },
            Shadow.md,
            saving ? { opacity: 0.7 } : null,
          ]}
          accessibilityLabel="Save shift notes"
        >
          <Text style={{ fontSize: FontSize.md, fontFamily: Fonts.bold, color: '#fff' }}>
            {saving ? 'Saving…' : 'Save Notes'}
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}
