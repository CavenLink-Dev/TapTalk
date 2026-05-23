/**
 * TapTalk — Worker Shifts Screen
 * Calendar view of assigned shifts with clock-in/out workflow.
 * Full implementation: see VocaShifts in ndis_app_link for reference.
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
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
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function fmtDay(iso: string) {
  return new Date(iso).toLocaleDateString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });
}
function fmtTime(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-AU", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

const STATUS_COLOR: Record<string, string> = {
  scheduled: "#2541E6",
  in_progress: "#12B886",
  completed: "#8E8E93",
  cancelled: "#FF3B30",
};

export default function WorkerShifts() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    const from = new Date();
    from.setDate(from.getDate() - 7);
    const to = new Date();
    to.setDate(to.getDate() + 30);
    const { data } = await supabase
      .from("shifts")
      .select("*")
      .eq("carer_id", profile.id)
      .gte("start_time", from.toISOString())
      .lte("start_time", to.toISOString())
      .order("start_time", { ascending: true })
      .limit(100);
    setShifts(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [profile?.id]);

  const grouped = useMemo(() => {
    const map: Record<string, Shift[]> = {};
    shifts.forEach((s) => {
      const key = fmtDay(s.start_time);
      if (!map[key]) map[key] = [];
      map[key].push(s);
    });
    return map;
  }, [shifts]);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.lg,
          paddingBottom: Spacing.sm,
        }}
      >
        <Text
          style={{
            fontSize: FontSize.xxl,
            fontFamily: Fonts.bold,
            color: colors.text,
            letterSpacing: -0.5,
          }}
        >
          My Shifts
        </Text>
        <Text
          style={{
            fontSize: FontSize.sm,
            fontFamily: Fonts.regular,
            color: colors.textSecondary,
            marginTop: 2,
          }}
        >
          7 days past · 30 days ahead
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingBottom: 32,
        }}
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
        {loading ? (
          [0, 1, 2, 3, 4].map((i) => <CardRowSkeleton key={i} />)
        ) : Object.keys(grouped).length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 64 }}>
            <Ionicons
              name="calendar-outline"
              size={40}
              color={colors.textMuted}
            />
            <Text
              style={{
                fontSize: FontSize.lg,
                fontFamily: Fonts.semibold,
                color: colors.text,
                marginTop: Spacing.sm,
              }}
            >
              No shifts scheduled
            </Text>
          </View>
        ) : (
          Object.entries(grouped).map(([day, dayShifts]) => (
            <View key={day} style={{ marginBottom: Spacing.lg }}>
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: Fonts.semibold,
                  color: colors.textSecondary,
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                  marginBottom: Spacing.xs,
                }}
              >
                {day}
              </Text>
              {dayShifts.map((shift) => (
                <TouchableOpacity
                  key={shift.id}
                  style={[
                    {
                      flexDirection: "row",
                      alignItems: "center",
                      backgroundColor: colors.surface,
                      borderRadius: Radius.md,
                      borderWidth: 1,
                      borderColor: colors.border,
                      marginBottom: Spacing.xs,
                      overflow: "hidden",
                    },
                    Shadow.xs,
                  ]}
                  onPress={() =>
                    router.push(`/(worker)/shift-detail?id=${shift.id}`)
                  }
                  activeOpacity={0.8}
                >
                  <View
                    style={{
                      width: 4,
                      alignSelf: "stretch",
                      backgroundColor:
                        STATUS_COLOR[shift.status] ?? colors.primary,
                    }}
                  />
                  <View style={{ flex: 1, padding: Spacing.sm }}>
                    <Text
                      style={{
                        fontSize: FontSize.md,
                        fontFamily: Fonts.semibold,
                        color: colors.text,
                      }}
                    >
                      {shift.participant_name}
                    </Text>
                    <Text
                      style={{
                        fontSize: FontSize.sm,
                        fontFamily: Fonts.regular,
                        color: colors.textSecondary,
                        marginTop: 2,
                      }}
                    >
                      {fmtTime(shift.start_time)} – {fmtTime(shift.end_time)}
                    </Text>
                  </View>
                  <View
                    style={{
                      paddingRight: Spacing.sm,
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 11,
                        fontFamily: Fonts.semibold,
                        color: STATUS_COLOR[shift.status] ?? colors.primary,
                        textTransform: "capitalize",
                      }}
                    >
                      {shift.status?.replace("_", " ")}
                    </Text>
                    <Ionicons
                      name="chevron-forward"
                      size={16}
                      color={colors.textMuted}
                    />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          ))
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
