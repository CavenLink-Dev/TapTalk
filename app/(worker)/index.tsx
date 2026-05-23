/**
 * TapTalk — Worker Home Screen
 * Shows: greeting, next shift hero, today's timeline
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { Shift } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useMemo, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function getGreeting() {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return "Good morning";
  if (h >= 12 && h < 17) return "Good afternoon";
  if (h >= 17 && h < 21) return "Good evening";
  return "Welcome back";
}

function fmtTime(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-AU", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

function fmtDuration(start: string, end: string) {
  const m = Math.round(
    (new Date(end).getTime() - new Date(start).getTime()) / 60000,
  );
  return m >= 60
    ? `${Math.floor(m / 60)}h${m % 60 > 0 ? ` ${m % 60}m` : ""}`
    : `${m}m`;
}

const SERVICE_LABELS: Record<string, string> = {
  personal_care: "Personal Care",
  community_access: "Community Access",
  domestic: "Domestic Assistance",
  transport: "Transport",
  respite: "Respite",
  therapy: "Therapy",
  other: "Support",
};

const STATUS_COLORS: Record<string, string> = {
  scheduled: "#2541E6",
  in_progress: "#12B886",
  completed: "#8E8E93",
  cancelled: "#FF3B30",
};

export default function WorkerHome() {
  const { colors, scheme } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const firstName = profile?.full_name?.split(" ")[0] ?? "there";

  async function load() {
    const userId = profile?.id;
    if (!userId) {
      setLoading(false);
      return;
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 7);

    const { data } = await supabase
      .from("shifts")
      .select("*")
      .eq("carer_id", userId)
      .gte("start_time", today.toISOString())
      .lte("start_time", tomorrow.toISOString())
      .order("start_time", { ascending: true })
      .limit(20);

    setShifts(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [profile?.id]);

  const todayShifts = useMemo(() => {
    const now = new Date();
    return shifts.filter((s) => {
      const d = new Date(s.start_time);
      return d.getDate() === now.getDate() && d.getMonth() === now.getMonth();
    });
  }, [shifts]);

  const nextShift = shifts.find(
    (s) => s.status === "scheduled" || s.status === "in_progress",
  );

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingBottom: 32 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => {
              setRefreshing(true);
              load();
            }}
            tintColor="transparent"
          />
        }
        showsVerticalScrollIndicator={false}
      >
        {refreshing && <PullToRefreshIndicator refreshing={refreshing} />}
        {/* Header */}
        <View style={[styles.header, { paddingHorizontal: Spacing.lg }]}>
          <View>
            <Text style={[styles.greeting, { color: colors.textSecondary }]}>
              {getGreeting()}
            </Text>
            <Text style={[styles.name, { color: colors.text }]}>
              {firstName}
            </Text>
          </View>
          <TouchableOpacity
            onPress={() => router.push("/(worker)/more")}
            style={[styles.avatarBtn, { backgroundColor: colors.primaryLight }]}
            accessibilityLabel="Profile and settings"
          >
            <Text style={[styles.avatarText, { color: colors.primary }]}>
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Next shift hero */}
        {loading ? (
          <View
            style={[
              styles.heroSkeleton,
              { backgroundColor: colors.surface, marginHorizontal: Spacing.lg },
            ]}
          />
        ) : nextShift ? (
          <TouchableOpacity
            style={[
              styles.hero,
              { backgroundColor: colors.primary, marginHorizontal: Spacing.lg },
              Shadow.lg,
            ]}
            onPress={() =>
              router.push(`/(worker)/shift-detail?id=${nextShift.id}`)
            }
            activeOpacity={0.88}
            accessibilityLabel={`Next shift: ${nextShift.participant_name}`}
          >
            <View style={styles.heroStatusRow}>
              <View
                style={[
                  styles.statusDot,
                  {
                    backgroundColor:
                      nextShift.status === "in_progress"
                        ? "#fff"
                        : "rgba(255,255,255,0.4)",
                  },
                ]}
              />
              <Text style={styles.heroStatusLabel}>
                {nextShift.status === "in_progress" ? "In progress" : "Up next"}
              </Text>
            </View>
            <Text style={styles.heroName}>{nextShift.participant_name}</Text>
            <Text style={styles.heroService}>
              {SERVICE_LABELS[nextShift.service_type ?? ""] ?? "Support"}
            </Text>
            <View style={styles.heroMeta}>
              <Ionicons
                name="time-outline"
                size={14}
                color="rgba(255,255,255,0.7)"
              />
              <Text style={styles.heroMetaText}>
                {fmtTime(nextShift.start_time)} – {fmtTime(nextShift.end_time)}
                {"  ·  "}
                {fmtDuration(nextShift.start_time, nextShift.end_time)}
              </Text>
            </View>
            {nextShift.location ? (
              <View style={[styles.heroMeta, { marginTop: 4 }]}>
                <Ionicons
                  name="location-outline"
                  size={14}
                  color="rgba(255,255,255,0.7)"
                />
                <Text style={styles.heroMetaText} numberOfLines={1}>
                  {nextShift.location}
                </Text>
              </View>
            ) : null}
          </TouchableOpacity>
        ) : (
          <View
            style={[
              styles.heroEmpty,
              {
                backgroundColor: colors.surface,
                marginHorizontal: Spacing.lg,
                borderColor: colors.border,
              },
              Shadow.sm,
            ]}
          >
            <Ionicons
              name="calendar-outline"
              size={32}
              color={colors.textMuted}
            />
            <Text style={[styles.heroEmptyTitle, { color: colors.text }]}>
              No shifts this week
            </Text>
            <Text
              style={[
                styles.heroEmptySubtitle,
                { color: colors.textSecondary },
              ]}
            >
              Enjoy your time off.
            </Text>
          </View>
        )}

        {/* Today's timeline */}
        {todayShifts.length > 0 && (
          <View
            style={{ marginTop: Spacing.xl, paddingHorizontal: Spacing.lg }}
          >
            <Text
              style={[styles.sectionTitle, { color: colors.textSecondary }]}
            >
              Today
            </Text>
            {todayShifts.map((shift) => (
              <TouchableOpacity
                key={shift.id}
                style={[
                  styles.shiftRow,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  Shadow.xs,
                ]}
                onPress={() =>
                  router.push(`/(worker)/shift-detail?id=${shift.id}`)
                }
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.shiftAccent,
                    {
                      backgroundColor:
                        STATUS_COLORS[shift.status] ?? colors.primary,
                    },
                  ]}
                />
                <View style={{ flex: 1 }}>
                  <Text style={[styles.shiftName, { color: colors.text }]}>
                    {shift.participant_name}
                  </Text>
                  <Text
                    style={[styles.shiftMeta, { color: colors.textSecondary }]}
                  >
                    {fmtTime(shift.start_time)} – {fmtTime(shift.end_time)}
                    {"  ·  "}
                    {SERVICE_LABELS[shift.service_type ?? ""] ?? "Support"}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Quick actions */}
        <View style={{ marginTop: Spacing.xl, paddingHorizontal: Spacing.lg }}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>
            Quick Actions
          </Text>
          <View style={styles.quickGrid}>
            {[
              {
                label: "Log Incident",
                icon: "warning-outline",
                route: "/(worker)/incidents",
                color: "#FF3B30",
              },
              {
                label: "View Clients",
                icon: "people-outline",
                route: "/(worker)/participants",
                color: colors.primary,
              },
              {
                label: "Goals",
                icon: "target-outline",
                route: "/(worker)/goals",
                color: "#12B886",
              },
              {
                label: "Comms Log",
                icon: "chatbubbles-outline",
                route: "/(worker)/communications",
                color: "#5AC8FA",
              },
            ].map((item) => (
              <TouchableOpacity
                key={item.label}
                style={[
                  styles.quickCard,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                  },
                  Shadow.xs,
                ]}
                onPress={() => router.push(item.route as any)}
                activeOpacity={0.8}
                accessibilityLabel={item.label}
              >
                <Ionicons
                  name={item.icon as any}
                  size={24}
                  color={item.color}
                />
                <Text style={[styles.quickLabel, { color: colors.text }]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  greeting: { fontSize: FontSize.sm, fontFamily: Fonts.medium },
  name: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.bold,
    marginTop: 2,
    letterSpacing: -0.5,
  },
  avatarBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontSize: FontSize.lg, fontFamily: Fonts.bold },
  heroSkeleton: { height: 160, borderRadius: Radius.xl, marginTop: Spacing.sm },
  hero: { borderRadius: Radius.xl, padding: Spacing.lg, marginTop: Spacing.sm },
  heroStatusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: Spacing.sm,
  },
  statusDot: { width: 7, height: 7, borderRadius: 4 },
  heroStatusLabel: {
    fontSize: 12,
    fontFamily: Fonts.semibold,
    color: "rgba(255,255,255,0.75)",
    letterSpacing: 0.5,
    textTransform: "uppercase",
  },
  heroName: {
    fontSize: 24,
    fontFamily: Fonts.bold,
    color: "#fff",
    letterSpacing: -0.5,
  },
  heroService: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.medium,
    color: "rgba(255,255,255,0.75)",
    marginTop: 2,
  },
  heroMeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    marginTop: 10,
  },
  heroMetaText: {
    fontSize: 13,
    fontFamily: Fonts.regular,
    color: "rgba(255,255,255,0.7)",
  },
  heroEmpty: {
    borderRadius: Radius.xl,
    padding: Spacing.xl,
    alignItems: "center",
    borderWidth: 1,
    marginTop: Spacing.sm,
  },
  heroEmptyTitle: {
    fontSize: FontSize.lg,
    fontFamily: Fonts.semibold,
    marginTop: Spacing.sm,
  },
  heroEmptySubtitle: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    marginTop: 4,
  },
  sectionTitle: {
    fontSize: 12,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: Spacing.sm,
  },
  shiftRow: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.md,
    borderWidth: 1,
    marginBottom: Spacing.sm,
    overflow: "hidden",
  },
  shiftAccent: { width: 4, alignSelf: "stretch" },
  shiftName: {
    fontSize: FontSize.md,
    fontFamily: Fonts.semibold,
    paddingTop: Spacing.sm,
    paddingLeft: Spacing.sm,
  },
  shiftMeta: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    paddingBottom: Spacing.sm,
    paddingLeft: Spacing.sm,
    paddingTop: 2,
  },
  quickGrid: { flexDirection: "row", flexWrap: "wrap", gap: Spacing.sm },
  quickCard: {
    width: "47%",
    borderRadius: Radius.md,
    borderWidth: 1,
    padding: Spacing.md,
    alignItems: "center",
    gap: Spacing.xs,
  },
  quickLabel: { fontSize: 13, fontFamily: Fonts.medium, textAlign: "center" },
});
