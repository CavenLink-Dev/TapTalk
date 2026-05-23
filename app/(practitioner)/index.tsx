/**
 * TapTalk — Practitioner Dashboard (native)
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { PractitionerSubmission } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

export default function PractitionerDashboard() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [submissions, setSubmissions] = useState<PractitionerSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const firstName = profile?.full_name?.split(" ")[0] ?? "Practitioner";

  async function load() {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("practitioner_submissions")
      .select("*")
      .eq("practitioner_id", profile.id)
      .order("created_at", { ascending: false })
      .limit(50);
    setSubmissions(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [profile?.id]);

  const pending = submissions.filter(
    (s) => s.status === "new" || s.status === "in_progress",
  ).length;
  const complete = submissions.filter((s) => s.status === "complete").length;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingBottom: 48,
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
        <View style={{ paddingTop: Spacing.lg, paddingBottom: Spacing.sm }}>
          <Text
            style={{
              fontSize: FontSize.xxl,
              fontFamily: Fonts.bold,
              color: colors.text,
              letterSpacing: -0.5,
            }}
          >
            Hello, {firstName}
          </Text>
          <Text
            style={{
              fontSize: FontSize.sm,
              color: colors.textSecondary,
              fontFamily: Fonts.regular,
              marginTop: 2,
            }}
          >
            {profile?.practitioner_type?.replace(/_/g, " ") ?? "Practitioner"}
          </Text>
        </View>
        {/* Stats */}
        <View
          style={{
            flexDirection: "row",
            gap: Spacing.sm,
            marginBottom: Spacing.lg,
          }}
        >
          {[
            { label: "Pending", value: pending, color: "#FF9F0A" },
            { label: "Complete", value: complete, color: "#12B886" },
            {
              label: "Total",
              value: submissions.length,
              color: colors.primary,
            },
          ].map((s) => (
            <View
              key={s.label}
              style={[
                {
                  flex: 1,
                  backgroundColor: colors.surface,
                  borderRadius: Radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: Spacing.md,
                  alignItems: "center",
                },
                Shadow.xs,
              ]}
            >
              <Text
                style={{ fontSize: 26, fontFamily: Fonts.bold, color: s.color }}
              >
                {s.value}
              </Text>
              <Text
                style={{
                  fontSize: 11,
                  fontFamily: Fonts.medium,
                  color: colors.textSecondary,
                  marginTop: 2,
                }}
              >
                {s.label}
              </Text>
            </View>
          ))}
        </View>
        {/* Quick actions */}
        <TouchableOpacity
          style={[
            {
              backgroundColor: colors.primary,
              borderRadius: Radius.md,
              padding: Spacing.md,
              flexDirection: "row",
              alignItems: "center",
              marginBottom: Spacing.lg,
            },
            Shadow.md,
          ]}
          onPress={() => router.push("/(practitioner)/submissions")}
          activeOpacity={0.88}
        >
          <Ionicons
            name="document-text-outline"
            size={22}
            color="#fff"
            style={{ marginRight: Spacing.sm }}
          />
          <Text
            style={{
              flex: 1,
              fontSize: FontSize.md,
              fontFamily: Fonts.semibold,
              color: "#fff",
            }}
          >
            View All Submissions
          </Text>
          <Ionicons
            name="chevron-forward"
            size={18}
            color="rgba(255,255,255,0.7)"
          />
        </TouchableOpacity>
        {/* Recent */}
        {loading
          ? [0, 1, 2, 3, 4].map((i) => <CardRowSkeleton key={i} />)
          : submissions.slice(0, 5).map((sub) => (
              <View
                key={sub.id}
                style={[
                  {
                    backgroundColor: colors.surface,
                    borderRadius: Radius.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: Spacing.md,
                    marginBottom: Spacing.xs,
                  },
                  Shadow.xs,
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <Text
                    style={{
                      fontSize: FontSize.md,
                      fontFamily: Fonts.semibold,
                      color: colors.text,
                      flex: 1,
                    }}
                  >
                    {sub.title ?? sub.submission_type}
                  </Text>
                  <View
                    style={{
                      backgroundColor:
                        sub.status === "new" ? "#FF9F0A20" : "#12B88620",
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      borderRadius: 6,
                    }}
                  >
                    <Text
                      style={{
                        fontSize: 10,
                        fontFamily: Fonts.semibold,
                        color: sub.status === "new" ? "#FF9F0A" : "#12B886",
                        textTransform: "capitalize",
                      }}
                    >
                      {sub.status}
                    </Text>
                  </View>
                </View>
                <Text
                  style={{
                    fontSize: FontSize.sm,
                    fontFamily: Fonts.regular,
                    color: colors.textSecondary,
                    marginTop: 4,
                  }}
                >
                  {sub.participant_name ?? "Unknown participant"}
                </Text>
              </View>
            ))}
      </ScrollView>
    </SafeAreaView>
  );
}
