/**
 * TapTalk — Practitioner AAP
 * Read-only participant AAC activity mirror for allied-health review.
 */
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Summary = {
  phrases: number;
  routines: number;
  goals: number;
  communications: number;
};

const EMPTY_SUMMARY: Summary = {
  phrases: 0,
  routines: 0,
  goals: 0,
  communications: 0,
};

const SECTIONS = [
  { key: 'phrases', title: 'Saved phrases', icon: 'mic-outline' as const, tint: '#0A84FF' },
  { key: 'routines', title: 'Routines', icon: 'list-outline' as const, tint: '#BF5AF2' },
  { key: 'goals', title: 'NDIS goals', icon: 'flag-outline' as const, tint: '#30D158' },
  { key: 'communications', title: 'Communication logs', icon: 'chatbubbles-outline' as const, tint: '#FF9F0A' },
];

export default function PractitionerAapScreen() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [summary, setSummary] = useState<Summary>(EMPTY_SUMMARY);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const profileRecord = profile as (Record<string, unknown> | null);

    async function loadSummary() {
      setLoading(true);
      try {
        const participantId = String(
          profileRecord?.linked_participant_id ?? profileRecord?.participant_id ?? profile?.id ?? '',
        );
        if (!participantId) {
          if (!cancelled) setSummary(EMPTY_SUMMARY);
          return;
        }

        const [phrases, routines, goals, communications] = await Promise.all([
          supabase.from('phrases').select('id', { count: 'exact', head: true }).eq('user_id', participantId),
          supabase.from('routines').select('id', { count: 'exact', head: true }).eq('user_id', participantId),
          supabase.from('goals').select('id', { count: 'exact', head: true }).eq('user_id', participantId),
          supabase.from('communication_logs').select('id', { count: 'exact', head: true }).eq('user_id', participantId),
        ]);

        if (!cancelled) {
          setSummary({
            phrases: phrases.count ?? 0,
            routines: routines.count ?? 0,
            goals: goals.count ?? 0,
            communications: communications.count ?? 0,
          });
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadSummary();
    return () => {
      cancelled = true;
    };
  }, [profile]);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.kicker, { color: colors.textMuted }]}>Read-only clinical mirror</Text>
          <Text style={[styles.title, { color: colors.text }]}>Participant AAC activity</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Review current communication activity without changing the participant's AAC board.
          </Text>
        </View>

        <View style={[styles.trustCard, { backgroundColor: '#30D15820', borderColor: '#30D15855' }]}>
          <Ionicons name="shield-checkmark-outline" size={20} color="#30D158" />
          <Text style={styles.trustText}>Private, NDIS-compliant, read-only access</Text>
        </View>

        {loading ? (
          <ActivityIndicator color={colors.primary} style={styles.loading} />
        ) : (
          <View style={styles.grid}>
            {SECTIONS.map((section) => (
              <View
                key={section.key}
                style={[styles.card, { backgroundColor: colors.surface, borderColor: colors.border }, Shadow.xs]}
              >
                <View style={[styles.cardIcon, { backgroundColor: section.tint + '20' }]}>
                  <Ionicons name={section.icon} size={22} color={section.tint} />
                </View>
                <Text style={[styles.count, { color: colors.text }]}>
                  {summary[section.key as keyof Summary]}
                </Text>
                <Text style={[styles.cardTitle, { color: colors.textSecondary }]}>{section.title}</Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.lg,
    paddingBottom: 48,
  },
  header: {
    marginBottom: Spacing.lg,
  },
  kicker: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginBottom: 6,
  },
  title: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.bold,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    lineHeight: 20,
    marginTop: 4,
  },
  trustCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  trustText: {
    color: '#30D158',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
  loading: {
    marginTop: Spacing.xl,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  card: {
    width: '48%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    minHeight: 134,
  },
  cardIcon: {
    width: 42,
    height: 42,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  count: {
    fontSize: 30,
    fontFamily: Fonts.bold,
    letterSpacing: -0.5,
  },
  cardTitle: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.medium,
    marginTop: 2,
  },
});
