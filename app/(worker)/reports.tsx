/**
 * TapTalk — Worker Reports
 * Native role screen based on the exported worker reports reference.
 */
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const REPORT_TYPES = [
  {
    icon: 'bar-chart-outline' as const,
    title: 'Progress report',
    body: 'Summarise communication, routines, and care notes for plan reviews.',
    tint: '#0A84FF',
  },
  {
    icon: 'document-text-outline' as const,
    title: 'Shift summary',
    body: 'Prepare a clean handover from shift notes and documentation.',
    tint: '#BF5AF2',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    title: 'Compliance pack',
    body: 'Collect consent, incident, and evidence items for audit readiness.',
    tint: '#30D158',
  },
];

export default function WorkerReportsScreen() {
  const { colors } = useTheme();

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Text style={[styles.title, { color: colors.text }]}>Reports</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Generate NDIS-ready summaries from participant activity and worker notes.
          </Text>
        </View>

        <View style={[styles.builderCard, { backgroundColor: colors.surface, borderColor: colors.border }, Shadow.xs]}>
          <View style={[styles.builderIcon, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="file-tray-full-outline" size={24} color={colors.primary} />
          </View>
          <View style={styles.builderText}>
            <Text style={[styles.builderTitle, { color: colors.text }]}>Report builder</Text>
            <Text style={[styles.builderBody, { color: colors.textSecondary }]}>
              Pick a participant, choose a date range, then export a professional report.
            </Text>
          </View>
        </View>

        {REPORT_TYPES.map((item) => (
          <TouchableOpacity
            key={item.title}
            activeOpacity={0.84}
            style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }, Shadow.xs]}
            accessibilityRole="button"
            accessibilityLabel={item.title}
          >
            <View style={[styles.rowIcon, { backgroundColor: item.tint + '20' }]}>
              <Ionicons name={item.icon} size={22} color={item.tint} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowTitle, { color: colors.text }]}>{item.title}</Text>
              <Text style={[styles.rowBody, { color: colors.textSecondary }]}>{item.body}</Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
          </TouchableOpacity>
        ))}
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
  builderCard: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.md,
  },
  builderIcon: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  builderText: {
    flex: 1,
  },
  builderTitle: {
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
  },
  builderBody: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    lineHeight: 19,
    marginTop: 3,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    gap: Spacing.md,
    marginBottom: Spacing.sm,
  },
  rowIcon: {
    width: 44,
    height: 44,
    borderRadius: Radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
  },
  rowTitle: {
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
  },
  rowBody: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    lineHeight: 18,
    marginTop: 2,
  },
});
