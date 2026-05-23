/**
 * app/(aac)/plan-management.tsx
 * NDIS Plan Management - Section 1A.
 * View active plan, countdown to review, and budget breakdown by
 * Core / Capacity Building / Capital with spent-vs-allocated charts.
 */

import ErrorAnimation from "@/components/ErrorAnimation";
import NavBar from "@/components/NavBar";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import SuccessAnimation from "@/components/SuccessAnimation";
import {
  FontSize,
  Fonts,
  MIN_TOUCH_TARGET,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { showActionSheet } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { NDISBudget, NDISPlan } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Modal,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { PieChart } from "react-native-gifted-charts";
import { SafeAreaView } from "react-native-safe-area-context";

const BUDGET_CATEGORIES: {
  key: NDISBudget["category"];
  label: string;
  color: string;
}[] = [
  { key: "core", label: "Core Supports", color: "#007AFF" },
  { key: "capacity_building", label: "Capacity Building", color: "#AF52DE" },
  { key: "capital", label: "Capital Supports", color: "#34C759" },
];

function fmtAUD(n: number | null | undefined): string {
  if (n == null) return "-";
  return new Intl.NumberFormat("en-AU", {
    style: "currency",
    currency: "AUD",
    maximumFractionDigits: 0,
  }).format(n);
}

function daysBetween(a: Date, b: Date): number {
  const ms = b.getTime() - a.getTime();
  return Math.ceil(ms / 86400000);
}

export default function PlanManagementScreen() {
  const { colors } = useTheme();
  const session = useAppStore((s) => s.session);
  const haptics = useAppHaptics();

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);
  const [plan, setPlan] = useState<NDISPlan | null>(null);
  const [budgets, setBudgets] = useState<NDISBudget[]>([]);

  const load = useCallback(async () => {
    if (!session?.user.id) return;
    const { data: plans, error: planErr } = await supabase
      .from("ndis_plans")
      .select("*")
      .eq("user_id", session.user.id)
      .eq("status", "active")
      .order("end_date", { ascending: false })
      .limit(1);

    if (planErr) {
      console.warn("plan-management: load plan failed", planErr.message);
    }
    const active = (plans?.[0] as NDISPlan) ?? null;
    setPlan(active);

    if (active) {
      const { data: bud } = await supabase
        .from("ndis_budgets")
        .select("*")
        .eq("plan_id", active.id);
      setBudgets((bud as NDISBudget[]) ?? []);
    } else {
      setBudgets([]);
    }
    setLoading(false);
  }, [session?.user.id]);

  useEffect(() => {
    load();
  }, [load]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const totals = useMemo(() => {
    const t = { allocated: 0, spent: 0 };
    for (const b of budgets) {
      t.allocated += Number(b.allocated ?? 0);
      t.spent += Number(b.spent ?? 0);
    }
    return t;
  }, [budgets]);

  const pieData = useMemo(() => {
    return BUDGET_CATEGORIES.map((c) => {
      const sum = budgets
        .filter((b) => b.category === c.key)
        .reduce((acc, b) => acc + Number(b.allocated ?? 0), 0);
      return { value: sum, color: c.color, text: c.label };
    }).filter((d) => d.value > 0);
  }, [budgets]);

  const daysLeft = plan
    ? daysBetween(new Date(), new Date(plan.end_date))
    : null;
  const reviewSoon = daysLeft != null && daysLeft <= 60;

  const handleAddPlan = useCallback(() => {
    haptics.tap();
    showActionSheet({
      title: "Add NDIS Plan",
      message:
        "Plan creation form is coming next. For now you can seed a sample plan to preview this screen.",
      options: [
        {
          label: "Create sample plan",
          onPress: async () => {
            if (!session?.user.id) return;
            const now = new Date();
            const end = new Date(now);
            end.setFullYear(end.getFullYear() + 1);
            const { data: newPlan, error } = await supabase
              .from("ndis_plans")
              .insert({
                user_id: session.user.id,
                plan_number: "SAMPLE-" + now.getFullYear(),
                start_date: now.toISOString().slice(0, 10),
                end_date: end.toISOString().slice(0, 10),
                total_funding: 35000,
                management_type: "plan_managed",
                status: "active",
              })
              .select("*")
              .single();
            if (error || !newPlan) {
              setShowError(true);
              return;
            }
            await supabase.from("ndis_budgets").insert([
              {
                plan_id: newPlan.id,
                user_id: session.user.id,
                category: "core",
                allocated: 20000,
                spent: 4200,
              },
              {
                plan_id: newPlan.id,
                user_id: session.user.id,
                category: "capacity_building",
                allocated: 10000,
                spent: 1800,
              },
              {
                plan_id: newPlan.id,
                user_id: session.user.id,
                category: "capital",
                allocated: 5000,
                spent: 0,
              },
            ]);
            setShowSuccess(true);
          },
        },
        { label: "Cancel", style: "cancel" },
      ],
    });
  }, [haptics, session?.user.id, load]);

  const themed = useMemo(
    () =>
      StyleSheet.create({
        container: { backgroundColor: colors.background },
        card: { backgroundColor: colors.surface, borderColor: colors.border },
        title: { color: colors.text },
        muted: { color: colors.textMuted },
        label: { color: colors.textSecondary },
        value: { color: colors.text },
        primaryBtn: { backgroundColor: colors.primary },
        primaryText: { color: colors.white },
        warnCard: {
          backgroundColor: "rgba(255,159,10,0.12)",
          borderColor: "#FF9F0A",
        },
        warnText: { color: "#FF9F0A" },
        barTrack: { backgroundColor: colors.border },
      }),
    [colors],
  );

  if (loading) {
    return (
      <SafeAreaView
        style={[styles.center, themed.container]}
        edges={["bottom", "left", "right"]}
      >
        <NavBar title="Plan Management" />
        <View style={{ padding: 20, gap: 14, alignSelf: "stretch" }}>
          {[0, 1, 2].map((i) => (
            <CardRowSkeleton key={i} />
          ))}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView
      style={[styles.container, themed.container]}
      edges={["bottom", "left", "right"]}
    >
      <Modal visible={showSuccess} transparent animationType="fade">
        <View
          style={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
          }}
        >
          <SuccessAnimation
            onComplete={() => {
              setShowSuccess(false);
              load();
            }}
          />
        </View>
      </Modal>
      <Modal visible={showError} transparent animationType="none">
        <View
          style={{ flex: 1, alignItems: "center", justifyContent: "center" }}
        >
          <ErrorAnimation onComplete={() => setShowError(false)} />
        </View>
      </Modal>
      <NavBar title="Plan Management" />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {!plan ? (
          <View style={[styles.emptyCard, themed.card]}>
            <Ionicons
              name="document-text-outline"
              size={48}
              color={colors.textMuted}
            />
            <Text
              style={[styles.emptyTitle, themed.title]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              No active NDIS plan
            </Text>
            <Text
              style={[styles.emptyBody, themed.muted]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Add your current plan to track your budget across Core, Capacity
              Building, and Capital supports.
            </Text>
            <TouchableOpacity
              style={[styles.primaryBtn, themed.primaryBtn]}
              onPress={handleAddPlan}
              accessibilityRole="button"
              accessibilityLabel="Add NDIS plan"
              accessibilityHint="Opens the form to enter your plan details"
            >
              <Ionicons name="add-circle" size={20} color={colors.white} />
              <Text
                style={[styles.primaryText, themed.primaryText]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Add NDIS Plan
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Plan summary card */}
            <View style={[styles.card, themed.card]}>
              <View style={styles.row}>
                <Text
                  style={[styles.label, themed.label]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Plan number
                </Text>
                <Text
                  style={[styles.value, themed.value]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {plan.plan_number ?? "-"}
                </Text>
              </View>
              <View style={styles.row}>
                <Text
                  style={[styles.label, themed.label]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Period
                </Text>
                <Text
                  style={[styles.value, themed.value]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {plan.start_date} → {plan.end_date}
                </Text>
              </View>
              <View style={styles.row}>
                <Text
                  style={[styles.label, themed.label]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Management
                </Text>
                <Text
                  style={[styles.value, themed.value]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {plan.management_type?.replace("_", " ") ?? "-"}
                </Text>
              </View>
              <View style={styles.row}>
                <Text
                  style={[styles.label, themed.label]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Total funding
                </Text>
                <Text
                  style={[styles.value, themed.value]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {fmtAUD(plan.total_funding)}
                </Text>
              </View>
              {daysLeft != null && (
                <View style={styles.row}>
                  <Text
                    style={[styles.label, themed.label]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Days remaining
                  </Text>
                  <Text
                    style={[
                      styles.value,
                      themed.value,
                      reviewSoon && { color: "#FF9F0A" },
                    ]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {daysLeft} {daysLeft === 1 ? "day" : "days"}
                  </Text>
                </View>
              )}
            </View>

            {reviewSoon && (
              <View style={[styles.warnCard, themed.warnCard]}>
                <Ionicons name="alert-circle" size={22} color="#FF9F0A" />
                <Text
                  style={[styles.warnText, themed.warnText]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Plan review approaching. Start gathering progress evidence
                  now.
                </Text>
              </View>
            )}

            {/* Pie chart */}
            {pieData.length > 0 && (
              <View style={[styles.card, themed.card]}>
                <Text
                  style={[styles.sectionTitle, themed.title]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Budget allocation
                </Text>
                <View style={styles.pieWrap}>
                  <PieChart
                    data={pieData}
                    donut
                    radius={90}
                    innerRadius={56}
                    innerCircleColor={colors.surface}
                    centerLabelComponent={() => (
                      <View style={{ alignItems: "center" }}>
                        <Text
                          style={[styles.pieCenterLabel, themed.muted]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          Allocated
                        </Text>
                        <Text
                          style={[styles.pieCenterValue, themed.title]}
                          maxFontSizeMultiplier={MaxFontScale.body}
                        >
                          {fmtAUD(totals.allocated)}
                        </Text>
                      </View>
                    )}
                  />
                </View>
                <View style={styles.legend}>
                  {BUDGET_CATEGORIES.map((c) => (
                    <View key={c.key} style={styles.legendRow}>
                      <View
                        style={[styles.legendDot, { backgroundColor: c.color }]}
                      />
                      <Text
                        style={[styles.legendLabel, themed.value]}
                        maxFontSizeMultiplier={MaxFontScale.body}
                      >
                        {c.label}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Per-category bars */}
            {BUDGET_CATEGORIES.map((cat) => {
              const items = budgets.filter((b) => b.category === cat.key);
              const alloc = items.reduce(
                (a, b) => a + Number(b.allocated ?? 0),
                0,
              );
              const spent = items.reduce((a, b) => a + Number(b.spent ?? 0), 0);
              const pct = alloc > 0 ? Math.min(100, (spent / alloc) * 100) : 0;
              return (
                <View key={cat.key} style={[styles.card, themed.card]}>
                  <View style={styles.catHeader}>
                    <View
                      style={[styles.legendDot, { backgroundColor: cat.color }]}
                    />
                    <Text
                      style={[styles.catTitle, themed.title]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {cat.label}
                    </Text>
                  </View>
                  <View style={[styles.barTrack, themed.barTrack]}>
                    <View
                      style={[
                        styles.barFill,
                        { width: `${pct}%`, backgroundColor: cat.color },
                      ]}
                    />
                  </View>
                  <View style={styles.barMeta}>
                    <Text
                      style={[styles.barMetaText, themed.muted]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {fmtAUD(spent)} spent
                    </Text>
                    <Text
                      style={[styles.barMetaText, themed.muted]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      of {fmtAUD(alloc)}
                    </Text>
                  </View>
                </View>
              );
            })}

            {/* Quick links */}
            <View style={[styles.card, themed.card]}>
              <Text
                style={[styles.sectionTitle, themed.title]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Linked
              </Text>
              <TouchableOpacity
                style={styles.linkRow}
                onPress={() => router.push("/(aac)/ndis")}
                accessibilityRole="button"
                accessibilityLabel="Open NDIS goals"
              >
                <Ionicons
                  name="flag-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={[styles.linkLabel, themed.value]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Goals & evidence
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.linkRow}
                onPress={() => router.push("/(aac)/providers")}
                accessibilityRole="button"
                accessibilityLabel="Open providers"
              >
                <Ionicons
                  name="briefcase-outline"
                  size={20}
                  color={colors.primary}
                />
                <Text
                  style={[styles.linkLabel, themed.value]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  Providers
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            </View>
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  scrollContent: { padding: Spacing.md, paddingBottom: 140 },

  emptyCard: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.sm,
    ...Shadow.sm,
  },
  emptyTitle: { fontSize: FontSize.title3, fontFamily: Fonts.semibold },
  emptyBody: {
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    textAlign: "center",
    marginBottom: Spacing.md,
  },

  primaryBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: Spacing.md,
    paddingHorizontal: Spacing.lg,
    borderRadius: Radius.md,
    gap: Spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
  },
  primaryText: { fontSize: FontSize.body, fontFamily: Fonts.semibold },

  card: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.lg,
    marginBottom: Spacing.md,
    ...Shadow.sm,
  },
  sectionTitle: {
    fontSize: FontSize.headline,
    fontFamily: Fonts.semibold,
    marginBottom: Spacing.md,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: Spacing.sm,
  },
  label: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },
  value: { fontSize: FontSize.body, fontFamily: Fonts.semibold },

  warnCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: StyleSheet.hairlineWidth,
    padding: Spacing.md,
    marginBottom: Spacing.md,
  },
  warnText: {
    flex: 1,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
  },

  pieWrap: { alignItems: "center", marginVertical: Spacing.md },
  pieCenterLabel: { fontSize: FontSize.caption1, fontFamily: Fonts.regular },
  pieCenterValue: { fontSize: FontSize.title3, fontFamily: Fonts.semibold },

  legend: { marginTop: Spacing.sm, gap: Spacing.xs },
  legendRow: { flexDirection: "row", alignItems: "center", gap: Spacing.sm },
  legendDot: { width: 12, height: 12, borderRadius: 6 },
  legendLabel: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },

  catHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  catTitle: { fontSize: FontSize.headline, fontFamily: Fonts.semibold },
  barTrack: { height: 10, borderRadius: 6, overflow: "hidden" },
  barFill: { height: "100%", borderRadius: 6 },
  barMeta: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: Spacing.xs,
  },
  barMetaText: { fontSize: FontSize.footnote, fontFamily: Fonts.regular },

  linkRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    paddingVertical: Spacing.md,
    minHeight: MIN_TOUCH_TARGET,
  },
  linkLabel: { flex: 1, fontSize: FontSize.body, fontFamily: Fonts.regular },
});
