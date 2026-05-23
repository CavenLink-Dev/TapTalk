// Budget Burn-rate calculator for NDIS plans.
// Local-only persistence in AsyncStorage (no schema dependency).
//
// Helps participants understand whether their plan spend is on track,
// projects when funds will run out at current rate, and surfaces the
// daily / weekly burn rate for plan-review discussions.

import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'ndisBudget.v1';

export interface NdisBudgetState {
  totalBudget: number;           // dollars
  spentToDate: number;           // dollars
  periodStart: string;           // ISO date (plan start)
  periodEnd: string;             // ISO date (plan end)
  updatedAt: string;             // ISO timestamp
}

export interface BurnRateSummary {
  totalBudget: number;
  spentToDate: number;
  remaining: number;
  periodStart: Date;
  periodEnd: Date;
  daysElapsed: number;
  daysTotal: number;
  daysRemaining: number;
  percentSpent: number;          // 0..1
  percentElapsed: number;        // 0..1
  dailyBurn: number;             // $/day actual
  weeklyBurn: number;            // $/week actual
  expectedSpend: number;         // $ that *should* have been spent by now if even
  variance: number;              // spentToDate - expectedSpend (positive = overspending)
  status: 'on-track' | 'under' | 'over' | 'depleted';
  projectedRunoutDate: Date | null; // null if no spend or never depletes within plan
  projectedSurplus: number;      // $ left at plan end if rate continues (can be negative)
}

export async function loadNdisBudget(): Promise<NdisBudgetState | null> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as NdisBudgetState;
    if (typeof parsed?.totalBudget !== 'number') return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function saveNdisBudget(state: NdisBudgetState): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(state));
}

export async function clearNdisBudget(): Promise<void> {
  await AsyncStorage.removeItem(KEY);
}

function diffDays(later: Date, earlier: Date): number {
  return Math.max(0, Math.round((later.getTime() - earlier.getTime()) / 86_400_000));
}

export function computeBurnRate(state: NdisBudgetState, now: Date = new Date()): BurnRateSummary {
  const periodStart = new Date(state.periodStart);
  const periodEnd = new Date(state.periodEnd);
  const totalBudget = Math.max(0, state.totalBudget);
  const spentToDate = Math.max(0, state.spentToDate);
  const remaining = Math.max(0, totalBudget - spentToDate);

  const daysTotal = Math.max(1, diffDays(periodEnd, periodStart));
  const daysElapsed = Math.min(daysTotal, diffDays(now, periodStart));
  const daysRemaining = Math.max(0, daysTotal - daysElapsed);

  const percentSpent = totalBudget > 0 ? Math.min(1, spentToDate / totalBudget) : 0;
  const percentElapsed = daysElapsed / daysTotal;

  const dailyBurn = daysElapsed > 0 ? spentToDate / daysElapsed : 0;
  const weeklyBurn = dailyBurn * 7;
  const expectedSpend = totalBudget * percentElapsed;
  const variance = spentToDate - expectedSpend;

  let status: BurnRateSummary['status'] = 'on-track';
  if (remaining <= 0) status = 'depleted';
  else if (variance > totalBudget * 0.05) status = 'over';
  else if (variance < -totalBudget * 0.05) status = 'under';

  // Project run-out at current daily burn
  let projectedRunoutDate: Date | null = null;
  if (dailyBurn > 0 && remaining > 0) {
    const daysToRunout = remaining / dailyBurn;
    const runout = new Date(now.getTime() + daysToRunout * 86_400_000);
    projectedRunoutDate = runout;
  }

  const projectedTotalSpend = dailyBurn * daysTotal;
  const projectedSurplus = totalBudget - projectedTotalSpend;

  return {
    totalBudget,
    spentToDate,
    remaining,
    periodStart,
    periodEnd,
    daysElapsed,
    daysTotal,
    daysRemaining,
    percentSpent,
    percentElapsed,
    dailyBurn,
    weeklyBurn,
    expectedSpend,
    variance,
    status,
    projectedRunoutDate,
    projectedSurplus,
  };
}

export function formatAud(n: number): string {
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  return sign + '
 + abs.toLocaleString('en-AU', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
}

// ── Helper 8: Budget warning alerts ───────────────────────────────────────────
/**
 * Returns an array of plain-English warning strings based on the current
 * burn rate summary. Empty array = no warnings (all clear).
 *
 * Surface these as banner alerts on the plan management screen.
 */
export function checkBudgetAlerts(summary: BurnRateSummary): string[] {
  const alerts: string[] = [];

  if (summary.status === 'depleted') {
    alerts.push('Your NDIS budget is fully used. Contact your plan manager.');
    return alerts;
  }

  // Spending faster than planned (>15% over expected)
  if (summary.percentSpent > summary.percentElapsed + 0.15 && summary.daysRemaining > 0) {
    const weeksEarly = Math.round(
      (summary.remaining / Math.max(1, summary.dailyBurn)) / 7,
    );
    alerts.push(
      `You are spending faster than planned. At this rate, funds may run out ${weeksEarly} week${weeksEarly !== 1 ? 's' : ''} early.`,
    );
  }

  // Large remaining budget with little time left (under-spending)
  if (
    summary.daysRemaining < 30 &&
    summary.remaining > summary.totalBudget * 0.3
  ) {
    alerts.push(
      `You have ${summary.daysRemaining} days left but ${Math.round(summary.remaining / summary.totalBudget * 100)}% of your budget unspent. Consider booking additional supports.`,
    );
  }

  // Mild overspend warning (10-15% over, not yet in depleted territory)
  if (
    summary.status === 'over' &&
    summary.percentSpent <= summary.percentElapsed + 0.15
  ) {
    alerts.push('Your spending is slightly above plan. Keep an eye on upcoming bookings.');
  }

  return alerts;
}

// ── Helper 8: Budget warning alerts ──────────────────────────────────────────
/**
 * Returns plain-English warning strings based on current burn rate.
 * Empty array = no warnings. Surface as banner alerts on plan management screen.
 */
export function checkBudgetAlerts(summary: BurnRateSummary): string[] {
  const alerts: string[] = [];

  if (summary.status === 'depleted') {
    alerts.push('Your NDIS budget is fully used. Contact your plan manager.');
    return alerts;
  }

  if (summary.percentSpent > summary.percentElapsed + 0.15 && summary.daysRemaining > 0) {
    const weeksEarly = Math.round((summary.remaining / Math.max(1, summary.dailyBurn)) / 7);
    alerts.push(`You are spending faster than planned. At this rate, funds may run out ${weeksEarly} week${weeksEarly !== 1 ? 's' : ''} early.`);
  }

  if (summary.daysRemaining < 30 && summary.remaining > summary.totalBudget * 0.3) {
    alerts.push(`You have ${summary.daysRemaining} days left but ${Math.round(summary.remaining / summary.totalBudget * 100)}% of your budget unspent. Consider booking additional supports.`);
  }

  if (summary.status === 'over' && summary.percentSpent <= summary.percentElapsed + 0.15) {
    alerts.push('Your spending is slightly above plan. Keep an eye on upcoming bookings.');
  }

  return alerts;
}
