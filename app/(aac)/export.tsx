import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  ActivityIndicator, Switch,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';
import { Spacing, FontSize, Radius, Fonts, MaxFontScale } from '@/constants/theme';
import { toast } from '@/lib/toast';
import { errorMessage } from '@/lib/errors';
import { useTheme } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import NavBar from '@/components/NavBar';
import { CardRowSkeleton, BubbleSkeleton } from '@/components/SkeletonLoader';
import ReAuthGate from '@/components/ReAuthGate';
import IOSSegmentedControl from '@/components/IOSSegmentedControl';

// ─── Types ────────────────────────────────────────────────────────────────────

interface ExportOption {
  id: string;
  label: string;
  description: string;
  enabled: boolean;
}

type DateRange = 'week' | 'month' | 'quarter' | 'all';
type ExportFormat = 'csv' | 'json';

const DATE_RANGE_LABELS: Record<DateRange, string> = {
  week: 'Last 7 days',
  month: 'Last 30 days',
  quarter: 'Last 3 months',
  all: 'All time',
};

// ─── Component ────────────────────────────────────────────────────────────────

export default function ExportScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const userId = useAppStore((s) => s.profile?.id);
  const themed = useMemo(() => StyleSheet.create({
    container: { backgroundColor: colors.background },
    heading: { color: colors.text },
    subheading: { color: colors.textSecondary },
    sectionHeader: { color: colors.textSecondary },
    card: { backgroundColor: colors.surface, borderColor: colors.border },
    optionLabel: { color: colors.text },
    optionDescription: { color: colors.textSecondary },
    divider: { backgroundColor: colors.border },
    privacyNote: { backgroundColor: colors.surface, borderColor: colors.border },
    privacyText: { color: colors.textSecondary },
    exportBtn: { backgroundColor: colors.primary },
    exportBtnText: { color: colors.white },
  }), [colors]);

  const [options, setOptions] = useState<ExportOption[]>([
    { id: 'phrases', label: 'Phrases Library', description: 'Text, category, usage count, last used', enabled: true },
    { id: 'emotions', label: 'Emotion Check-ins', description: 'Date, emotion, intensity, notes', enabled: true },
    { id: 'routines', label: 'Routine History', description: 'Routine name, date, steps completed', enabled: false },
    { id: 'medications', label: 'Medication Logs', description: 'Medication name, dose, times taken', enabled: false },
    { id: 'incidents', label: 'Incident Reports', description: 'Date, severity, description, status', enabled: false },
  ]);

  const [dateRange, setDateRange] = useState<DateRange>('month');
  const [format, setFormat] = useState<ExportFormat>('csv');
  const [loading, setLoading] = useState(false);
  const [showExportGate, setShowExportGate] = useState(false);

  function toggleOption(id: string) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setOptions((prev) =>
      prev.map((opt) => (opt.id === id ? { ...opt, enabled: !opt.enabled } : opt))
    );
  }

  function selectDateRange(range: DateRange) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setDateRange(range);
  }

  function selectFormat(f: ExportFormat) {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setFormat(f);
  }

  const anySelected = options.some((o) => o.enabled);

  function handleExport() {
    if (!userId) { toast.error('Not signed in', { description: 'Please sign in to export your data.' }); return; }
    if (!anySelected) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      toast.error('Nothing selected', { description: 'Please select at least one data type to export.' });
      return;
    }
    setShowExportGate(true);
  }

  async function runExport() {
    if (!userId) {
      toast.error('Not signed in', { description: 'Please sign in to export your data.' });
      return;
    }
    if (!anySelected) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      toast.error('Nothing selected', { description: 'Please select at least one data type to export.' });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);

    try {
      const cutoff = getCutoffDate(dateRange);
      const sections: string[] = [];

      for (const opt of options.filter((o) => o.enabled)) {
        const data = await fetchData(opt.id, userId, cutoff);
        if (data.length > 0) {
          if (format === 'csv') {
            sections.push(buildCsvSection(opt.label, data));
          } else {
            sections.push(`// ${opt.label}\n` + JSON.stringify(data, null, 2));
          }
        }
      }

      if (sections.length === 0) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
        toast.error('No data', { description: `No data found for the selected range (${DATE_RANGE_LABELS[dateRange]}).` });
        setLoading(false);
        return;
      }

      const now = new Date().toISOString().slice(0, 10);
      const header = format === 'csv'
        ? `# TapTalk Export - ${DATE_RANGE_LABELS[dateRange]} - ${now}\n# User ID: ${userId}\n\n`
        : `// TapTalk Export - ${DATE_RANGE_LABELS[dateRange]} - ${now}\n// User ID: ${userId}\n\n`;

      const content = header + sections.join('\n\n');
      const ext = format === 'csv' ? 'csv' : 'json';
      const filename = `TapTalk_Export_${now}.${ext}`;
      const file = new File(Paths.document, filename);
      file.create({ overwrite: true });
      file.write(content);

      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(file.uri, {
          mimeType: format === 'csv' ? 'text/csv' : 'application/json',
          dialogTitle: 'Share TapTalk Export',
          UTI: format === 'csv' ? 'public.comma-separated-values-text' : 'public.json',
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      } else {
        toast.success('Saved', { description: `Export saved to: ${filename}` });
      }
    } catch (err) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error('Export failed', { description: errorMessage(err, 'An unexpected error occurred.') });
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView style={[styles.container, themed.container]} edges={['bottom', 'left', 'right']}>
      <NavBar title="Export Reports" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
        <Text style={[styles.heading, themed.heading]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Data Export</Text>
        <Text style={[styles.subheading, themed.subheading]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
          Share your communication data with your speech pathologist, NDIS plan manager, or caregiver.
        </Text>

        {/* ── Data types ── */}
        <SectionHeader title="Data types" />
        <View style={[styles.card, themed.card]}>
          {options.map((opt, i) => (
            <View key={opt.id}>
              <View style={styles.optionRow}>
                <View style={styles.optionText}>
                  <Text style={[styles.optionLabel, themed.optionLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{opt.label}</Text>
                  <Text style={[styles.optionDescription, themed.optionDescription]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{opt.description}</Text>
                </View>
                <Switch
                  value={opt.enabled}
                  onValueChange={() => toggleOption(opt.id)}
                  trackColor={{ false: colors.border, true: colors.primary }}
                  ios_backgroundColor={colors.border}
                  accessibilityLabel={opt.label}
                />
              </View>
              {i < options.length - 1 && <View style={[styles.divider, themed.divider]} />}
            </View>
          ))}
        </View>

        {/* ── Date range ── */}
        <SectionHeader title="Date range" />
        <IOSSegmentedControl
          segments={(Object.keys(DATE_RANGE_LABELS) as DateRange[]).map((r) => DATE_RANGE_LABELS[r])}
          selectedIndex={(Object.keys(DATE_RANGE_LABELS) as DateRange[]).indexOf(dateRange)}
          onChange={(i) => selectDateRange((Object.keys(DATE_RANGE_LABELS) as DateRange[])[i])}
          accessibilityLabel="Date range"
        />

        {/* ── Format ── */}
        <SectionHeader title="Format" />
        <IOSSegmentedControl
          segments={['CSV', 'JSON']}
          selectedIndex={format === 'csv' ? 0 : 1}
          onChange={(i) => selectFormat(i === 0 ? 'csv' : 'json')}
          accessibilityLabel="Export format"
        />

        {/* ── Privacy note ── */}
        <View style={[styles.privacyNote, themed.privacyNote]}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
            <Ionicons name="lock-closed" size={16} color={colors.text} style={{ marginTop: 2 }} />
            <Text style={[styles.privacyText, themed.privacyText, { flex: 1 }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              This export contains personal information. Share only with authorised professionals such as your speech pathologist, support coordinator, or plan manager.
            </Text>
          </View>
        </View>

        {/* ── Export button ── */}
        <TouchableOpacity
          style={[styles.exportBtn, themed.exportBtn, (!anySelected || loading) && styles.exportBtnDisabled]}
          onPress={handleExport}
          disabled={!anySelected || loading}
          accessibilityRole="button"
          accessibilityLabel="Generate export"
        >
          {loading
            ? <ActivityIndicator color={colors.white} />
            : <Text style={[styles.exportBtnText, themed.exportBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Generate Export</Text>
          }
        </TouchableOpacity>
      </ScrollView>

      <ReAuthGate
        visible={showExportGate}
        title="Confirm Identity"
        description="Re-enter your password to export your NDIS communication data."
        onSuccess={() => { setShowExportGate(false); runExport(); }}
        onCancel={() => setShowExportGate(false)}
      />
    </SafeAreaView>
  );
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function SectionHeader({ title }: { title: string }) {
  const styles = useStyles();

  const { colors } = useTheme();
  return (
    <Text style={[styles.sectionHeader, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{title.toUpperCase()}</Text>
  );
}

function getCutoffDate(range: DateRange): string {
  const now = new Date();
  switch (range) {
    case 'week': now.setDate(now.getDate() - 7); break;
    case 'month': now.setDate(now.getDate() - 30); break;
    case 'quarter': now.setMonth(now.getMonth() - 3); break;
    case 'all': return '1970-01-01T00:00:00Z';
  }
  return now.toISOString();
}

async function fetchData(type: string, userId: string, cutoff: string): Promise<Record<string, unknown>[]> {
  let query: Record<string, unknown>[] | null = null;

  switch (type) {
    case 'phrases':
      ({ data: query } = await supabase
        .from('phrases')
        .select('text, category, use_count, is_favourite, created_at')
        .eq('user_id', userId)
        .gte('created_at', cutoff)
        .order('created_at', { ascending: false }));
      break;
    case 'emotions':
      ({ data: query } = await supabase
        .from('emotion_logs')
        .select('emotion, intensity, note, logged_at')
        .eq('user_id', userId)
        .gte('logged_at', cutoff)
        .order('logged_at', { ascending: false }));
      break;
    case 'medications':
      ({ data: query } = await supabase
        .from('medications')
        .select('name, dosage, frequency, time_of_day, notes, created_at')
        .eq('user_id', userId));
      break;
    case 'incidents':
      ({ data: query } = await supabase
        .from('incidents')
        .select('incident_type, severity, description, status, occurred_at')
        .eq('user_id', userId)
        .gte('occurred_at', cutoff)
        .order('occurred_at', { ascending: false }));
      break;
    case 'routines':
      ({ data: query } = await supabase
        .from('routines')
        .select('name, description, time_of_day, created_at')
        .eq('user_id', userId));
      break;
    default:
      query = [];
  }
  return (query ?? []) as Record<string, unknown>[];
}

function buildCsvSection(label: string, rows: Record<string, unknown>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const headerLine = headers.join(',');
  const dataLines = rows.map((row) =>
    headers.map((h) => {
      const val = row[h];
      const str = val === null || val === undefined ? '' : String(val);
      // Escape commas and quotes per CSV spec
      return str.includes(',') || str.includes('"') || str.includes('\n')
        ? `"${str.replace(/"/g, '""')}"`
        : str;
    }).join(',')
  );
  return `## ${label}\n${headerLine}\n${dataLines.join('\n')}`;
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: Spacing.md, paddingBottom: 140 },
  heading: {
    fontFamily: Fonts.bold,
    fontSize: 28,
    color: colors.text,
    marginBottom: Spacing.xs,
  },
  subheading: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    color: colors.textSecondary,
    lineHeight: 22,
    marginBottom: Spacing.md,
  },
  sectionHeader: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xs,
    color: colors.textSecondary,
    letterSpacing: 0.5,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: Radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: Spacing.md,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Spacing.sm,
    minHeight: 60,
  },
  optionText: { flex: 1, paddingRight: Spacing.md },
  optionLabel: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    color: colors.text,
  },
  optionDescription: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.xs,
    color: colors.textSecondary,
    marginTop: 2,
  },
  divider: { height: 1, backgroundColor: colors.border },
  privacyNote: {
    backgroundColor: colors.surface,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginTop: Spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  privacyText: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  exportBtn: {
    backgroundColor: colors.primary,
    borderRadius: Radius.md,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.lg,
  },
  exportBtnDisabled: {
    opacity: 0.5,
  },
  exportBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    color: '#fff',
  },
}), [colors]);
}
