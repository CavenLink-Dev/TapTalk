// Budget Burn-rate card for the NDIS dashboard.
// Self-contained: loads/saves state via lib/ndisBudget, shows summary
// metrics, projected run-out date, and a quick-edit modal.

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Modal, TextInput, ScrollView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '@/lib/theme';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { useAppHaptics } from '@/hooks/useAppHaptics';
import SheetGrabber from '@/components/SheetGrabber';
import { confirmDestructive } from '@/lib/actionSheet';
import {
  loadNdisBudget, saveNdisBudget, clearNdisBudget,
  computeBurnRate, formatAud, type NdisBudgetState, type BurnRateSummary,
} from '@/lib/ndisBudget';

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;

function todayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function plusMonths(iso: string, months: number): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  d.setMonth(d.getMonth() + months);
  return d.toISOString().slice(0, 10);
}

function statusColor(status: BurnRateSummary['status']): string {
  switch (status) {
    case 'depleted': return '#FF3B30';
    case 'over': return '#FF9500';
    case 'under': return '#0A84FF';
    default: return '#30D158';
  }
}

function statusLabel(s: BurnRateSummary['status']): string {
  switch (s) {
    case 'depleted': return 'Plan depleted';
    case 'over': return 'Spending faster than expected';
    case 'under': return 'Underspending';
    default: return 'On track';
  }
}

export default function BudgetBurnRateCard() {
  const { colors } = useTheme();
  const h = useAppHaptics();
  const [state, setState] = useState<NdisBudgetState | null>(null);
  const [editing, setEditing] = useState(false);

  const refresh = useCallback(async () => {
    const s = await loadNdisBudget();
    setState(s);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const summary = useMemo(() => (state ? computeBurnRate(state) : null), [state]);

  const styles = useMemo(() => StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      marginHorizontal: Spacing.md,
      marginTop: Spacing.md,
      borderRadius: Radius.lg,
      padding: Spacing.lg,
      borderWidth: 1,
      borderColor: colors.border,
    },
    header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Spacing.sm },
    title: { fontSize: FontSize.lg, fontWeight: '800', color: colors.text },
    editBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingVertical: 4, paddingHorizontal: 8 },
    editBtnText: { color: colors.primary, fontWeight: '600', fontSize: FontSize.sm },
    emptyText: { color: colors.textMuted, fontSize: FontSize.md, lineHeight: 20, marginBottom: Spacing.md },
    addBtn: {
      backgroundColor: colors.primary,
      paddingVertical: Spacing.sm,
      paddingHorizontal: Spacing.md,
      borderRadius: Radius.md,
      alignSelf: 'flex-start',
      minHeight: MIN_TOUCH_TARGET,
      justifyContent: 'center',
    },
    addBtnText: { color: colors.white, fontWeight: '700' },
    progressBar: { height: 10, backgroundColor: colors.border, borderRadius: 5, overflow: 'hidden', marginTop: Spacing.sm },
    progressFill: { height: '100%', borderRadius: 5 },
    progressLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
    progressLabel: { fontSize: FontSize.xs, color: colors.textMuted },
    statusPill: {
      alignSelf: 'flex-start',
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: 999,
      marginTop: Spacing.sm,
    },
    statusPillText: { color: '#fff', fontWeight: '700', fontSize: FontSize.xs },
    grid: { flexDirection: 'row', flexWrap: 'wrap', marginTop: Spacing.md, marginHorizontal: -4 },
    cell: { width: '50%', paddingHorizontal: 4, paddingVertical: 4 },
    cellLabel: { fontSize: FontSize.xs, color: colors.textMuted },
    cellValue: { fontSize: FontSize.md, fontWeight: '700', color: colors.text, marginTop: 2 },
    runoutBox: {
      marginTop: Spacing.md,
      padding: Spacing.sm,
      borderRadius: Radius.md,
      backgroundColor: colors.primaryLight,
    },
    runoutLabel: { color: colors.primaryDark, fontWeight: '700', fontSize: FontSize.sm },
    runoutDate: { color: colors.primaryDark, fontSize: FontSize.lg, fontWeight: '800', marginTop: 2 },
    runoutHint: { color: colors.primaryDark, fontSize: FontSize.xs, marginTop: 2 },
    modal: { flex: 1, backgroundColor: colors.background },
    modalHeader: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
    },
    modalTitle: { fontSize: FontSize.lg, fontWeight: '800', color: colors.text },
    modalAction: { color: colors.primary, fontWeight: '700', fontSize: FontSize.md, paddingVertical: 6, paddingHorizontal: 4 },
    modalActionDisabled: { color: colors.textMuted },
    form: { padding: Spacing.md },
    label: { fontSize: FontSize.sm, fontWeight: '700', color: colors.textSecondary, marginBottom: 4, marginTop: Spacing.sm },
    input: {
      borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md,
      paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm,
      fontSize: FontSize.md, color: colors.text, backgroundColor: colors.surface,
    },
    hint: { fontSize: FontSize.xs, color: colors.textMuted, marginTop: 4 },
    clearBtn: {
      marginTop: Spacing.lg, padding: Spacing.sm, alignItems: 'center',
      borderRadius: Radius.md, borderWidth: 1, borderColor: colors.danger,
    },
    clearBtnText: { color: colors.danger, fontWeight: '700' },
  }), [colors]);

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Plan Budget Burn-rate</Text>
        {state && (
          <TouchableOpacity
            style={styles.editBtn}
            onPress={() => { h.tap(); setEditing(true); }}
            accessibilityRole="button"
            accessibilityLabel="Edit plan budget"
          >
            <Ionicons name="create-outline" size={16} color={colors.primary} />
            <Text style={styles.editBtnText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Edit</Text>
          </TouchableOpacity>
        )}
      </View>

      {!state || !summary ? (
        <>
          <Text style={styles.emptyText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Track how fast your NDIS plan funds are being spent. Enter your total plan
            value, plan dates, and how much you have spent so far - we'll show your
            daily burn rate and project when your funds may run out.
          </Text>
          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => { h.tap(); setEditing(true); }}
            accessibilityRole="button"
            accessibilityLabel="Add plan budget"
          >
            <Text style={styles.addBtnText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Add Plan Budget</Text>
          </TouchableOpacity>
        </>
      ) : (
        <>
          <View
            style={[styles.statusPill, { backgroundColor: statusColor(summary.status) }]}
            accessibilityLiveRegion="polite"
          >
            <Text style={styles.statusPillText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{statusLabel(summary.status)}</Text>
          </View>

          <View style={styles.progressBar}>
            <View
              style={[styles.progressFill, {
                width: `${Math.round(summary.percentSpent * 100)}%`,
                backgroundColor: statusColor(summary.status),
              }]}
            />
          </View>
          <View style={styles.progressLabels}>
            <Text style={styles.progressLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              {formatAud(summary.spentToDate)} spent ({Math.round(summary.percentSpent * 100)}%)
            </Text>
            <Text style={styles.progressLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              {Math.round(summary.percentElapsed * 100)}% of plan elapsed
            </Text>
          </View>

          <View style={styles.grid}>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Total budget</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{formatAud(summary.totalBudget)}</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Remaining</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{formatAud(summary.remaining)}</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Daily burn</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{formatAud(summary.dailyBurn)}/day</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Weekly burn</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{formatAud(summary.weeklyBurn)}/wk</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Days elapsed</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{summary.daysElapsed} / {summary.daysTotal}</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Days remaining</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{summary.daysRemaining}</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Expected spend</Text>
              <Text style={styles.cellValue}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{formatAud(summary.expectedSpend)}</Text>
            </View>
            <View style={styles.cell}>
              <Text style={styles.cellLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Variance</Text>
              <Text style={[styles.cellValue, {
                color: summary.variance > 0 ? '#FF3B30' : summary.variance < 0 ? '#0A84FF' : colors.text,
              }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                {summary.variance > 0 ? '+' : ''}{formatAud(summary.variance)}
              </Text>
            </View>
          </View>

          {summary.projectedRunoutDate && (
            <View style={styles.runoutBox}>
              <Text style={styles.runoutLabel}
            maxFontSizeMultiplier={MaxFontScale.body}
          >At current rate, funds run out</Text>
              <Text style={styles.runoutDate}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                {summary.projectedRunoutDate.toLocaleDateString('en-AU', {
                  day: 'numeric', month: 'long', year: 'numeric',
                })}
              </Text>
              <Text style={styles.runoutHint}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                {summary.projectedSurplus >= 0
                  ? `Projected to end with ${formatAud(summary.projectedSurplus)} unspent.`
                  : `Projected to be over by ${formatAud(-summary.projectedSurplus)} before plan end.`}
              </Text>
            </View>
          )}
        </>
      )}

      <EditBudgetModal
        visible={editing}
        initial={state}
        onClose={() => setEditing(false)}
        onSaved={async () => { await refresh(); h.success(); setEditing(false); }}
        onCleared={async () => { await refresh(); h.warn(); setEditing(false); }}
      />
    </View>
  );
}

function EditBudgetModal({
  visible, initial, onClose, onSaved, onCleared,
}: {
  visible: boolean;
  initial: NdisBudgetState | null;
  onClose: () => void;
  onSaved: () => void | Promise<void>;
  onCleared: () => void | Promise<void>;
}) {
  const { colors } = useTheme();
  const h = useAppHaptics();

  const [totalBudget, setTotalBudget] = useState('');
  const [spentToDate, setSpentToDate] = useState('');
  const [periodStart, setPeriodStart] = useState('');
  const [periodEnd, setPeriodEnd] = useState('');

  useEffect(() => {
    if (!visible) return;
    if (initial) {
      setTotalBudget(String(initial.totalBudget));
      setSpentToDate(String(initial.spentToDate));
      setPeriodStart(initial.periodStart);
      setPeriodEnd(initial.periodEnd);
    } else {
      const start = todayIso();
      setTotalBudget('');
      setSpentToDate('0');
      setPeriodStart(start);
      setPeriodEnd(plusMonths(start, 12));
    }
  }, [visible, initial]);

  const styles = useMemo(() => StyleSheet.create({
    modal: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
      paddingHorizontal: Spacing.md, paddingVertical: Spacing.sm,
      borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.border,
    },
    title: { fontSize: FontSize.lg, fontWeight: '800', color: colors.text },
    action: { color: colors.primary, fontWeight: '700', fontSize: FontSize.md, paddingVertical: 6, paddingHorizontal: 4 },
    actionDisabled: { color: colors.textMuted },
    form: { padding: Spacing.md },
    label: { fontSize: FontSize.sm, fontWeight: '700', color: colors.textSecondary, marginBottom: 4, marginTop: Spacing.sm },
    input: {
      borderWidth: 1, borderColor: colors.border, borderRadius: Radius.md,
      paddingHorizontal: Spacing.sm, paddingVertical: Spacing.sm,
      fontSize: FontSize.md, color: colors.text, backgroundColor: colors.surface,
    },
    hint: { fontSize: FontSize.xs, color: colors.textMuted, marginTop: 4 },
    clearBtn: {
      marginTop: Spacing.lg, padding: Spacing.sm, alignItems: 'center',
      borderRadius: Radius.md, borderWidth: 1, borderColor: colors.danger,
    },
    clearBtnText: { color: colors.danger, fontWeight: '700' },
  }), [colors]);

  const totalNum = Number(totalBudget);
  const spentNum = Number(spentToDate);
  const canSave =
    Number.isFinite(totalNum) && totalNum > 0 &&
    Number.isFinite(spentNum) && spentNum >= 0 &&
    ISO_RE.test(periodStart) && ISO_RE.test(periodEnd) &&
    new Date(periodEnd) > new Date(periodStart);

  const handleSave = useCallback(async () => {
    if (!canSave) return;
    const next: NdisBudgetState = {
      totalBudget: totalNum,
      spentToDate: spentNum,
      periodStart,
      periodEnd,
      updatedAt: new Date().toISOString(),
    };
    await saveNdisBudget(next);
    await onSaved();
  }, [canSave, totalNum, spentNum, periodStart, periodEnd, onSaved]);

  const handleClear = useCallback(() => {
    confirmDestructive({
      title: 'Clear budget data?',
      message: 'This removes your stored plan budget from this device. It will not affect your real NDIS plan.',
      destructiveLabel: 'Clear',
      onConfirm: async () => {
        await clearNdisBudget();
        await onCleared();
      },
    });
  }, [onCleared]);

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <SafeAreaView style={styles.modal} edges={['bottom']}>
        <SheetGrabber />
        <View style={styles.header}>
          <TouchableOpacity onPress={() => { h.tap(); onClose(); }} accessibilityRole="button" accessibilityLabel="Cancel">
            <Text style={styles.action}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
          </TouchableOpacity>
          <Text style={styles.title}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Plan Budget</Text>
          <TouchableOpacity
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            accessibilityLabel="Save plan budget"
          >
            <Text style={[styles.action, !canSave && styles.actionDisabled]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView contentContainerStyle={styles.form} keyboardShouldPersistTaps="handled">
          <Text style={styles.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Total plan budget (AUD)</Text>
          <TextInput
            style={styles.input}
            value={totalBudget}
            onChangeText={setTotalBudget}
            keyboardType="decimal-pad"
            placeholder="e.g. 45000"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Total plan budget in Australian dollars"
          />

          <Text style={styles.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Spent to date (AUD)</Text>
          <TextInput
            style={styles.input}
            value={spentToDate}
            onChangeText={setSpentToDate}
            keyboardType="decimal-pad"
            placeholder="0"
            placeholderTextColor={colors.textMuted}
            accessibilityLabel="Amount spent so far in Australian dollars"
          />

          <Text style={styles.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Plan start date</Text>
          <TextInput
            style={styles.input}
            value={periodStart}
            onChangeText={setPeriodStart}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Plan start date"
          />
          <Text style={styles.hint}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Format: YYYY-MM-DD (for example, 2025-01-15)</Text>

          <Text style={styles.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Plan end date</Text>
          <TextInput
            style={styles.input}
            value={periodEnd}
            onChangeText={setPeriodEnd}
            placeholder="YYYY-MM-DD"
            placeholderTextColor={colors.textMuted}
            autoCapitalize="none"
            autoCorrect={false}
            accessibilityLabel="Plan end date"
          />
          <Text style={styles.hint}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Format: YYYY-MM-DD</Text>

          {initial && (
            <TouchableOpacity
              style={styles.clearBtn}
              onPress={handleClear}
              accessibilityRole="button"
              accessibilityLabel="Clear plan budget"
            >
              <Text style={styles.clearBtnText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Clear plan budget</Text>
            </TouchableOpacity>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
}
