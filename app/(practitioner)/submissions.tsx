/**
 * TapTalk — Practitioner Submissions Screen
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

const STATUS_COLOR: Record<string, string> = {
  new: "#FF9F0A",
  acknowledged: "#5AC8FA",
  in_progress: "#2541E6",
  complete: "#12B886",
  archived: "#8E8E93",
};
const TYPE_ICON: Record<string, string> = {
  progress_note: "document-text",
  goal: "target",
  plan: "list",
  task: "checkbox",
  document: "attach",
  incident: "warning",
};

export default function PractitionerSubmissions() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [submissions, setSubmissions] = useState<PractitionerSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<string>("all");

  async function load() {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("practitioner_submissions")
      .select("*")
      .eq("practitioner_id", profile.id)
      .order("created_at", { ascending: false });
    setSubmissions(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [profile?.id]);

  const filtered =
    filter === "all"
      ? submissions
      : submissions.filter((s) => s.status === filter);

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.sm,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={{ padding: 8, marginLeft: -8 }}
        >
          <Ionicons name="chevron-back" size={24} color={colors.primary} />
        </TouchableOpacity>
        <Text
          style={{
            flex: 1,
            fontSize: FontSize.lg,
            fontFamily: Fonts.semibold,
            color: colors.text,
            marginLeft: 4,
          }}
        >
          All Submissions
        </Text>
      </View>
      {/* Filter pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingVertical: Spacing.sm,
          gap: Spacing.xs,
        }}
      >
        {["all", "new", "in_progress", "complete", "archived"].map((f) => (
          <TouchableOpacity
            key={f}
            onPress={() => setFilter(f)}
            style={{
              paddingHorizontal: 14,
              paddingVertical: 6,
              borderRadius: 99,
              borderWidth: 1,
              borderColor: filter === f ? colors.primary : colors.border,
              backgroundColor:
                filter === f ? colors.primaryLight : colors.surface,
            }}
          >
            <Text
              style={{
                fontSize: 13,
                fontFamily: Fonts.semibold,
                color: filter === f ? colors.primary : colors.textSecondary,
                textTransform: "capitalize",
              }}
            >
              {f.replace("_", " ")}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>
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
        {loading ? (
          [0, 1, 2, 3, 4].map((i) => <CardRowSkeleton key={i} />)
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 64 }}>
            <Ionicons
              name="document-text-outline"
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
              No submissions
            </Text>
          </View>
        ) : (
          filtered.map((sub) => {
            const statusColor = STATUS_COLOR[sub.status] ?? "#8E8E93";
            const typeIcon =
              (TYPE_ICON[sub.submission_type] ?? "document") + "-outline";
            return (
              <View
                key={sub.id}
                style={[
                  {
                    backgroundColor: colors.surface,
                    borderRadius: Radius.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: Spacing.md,
                    marginBottom: Spacing.sm,
                  },
                  Shadow.xs,
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    gap: Spacing.sm,
                  }}
                >
                  <Ionicons
                    name={typeIcon as any}
                    size={20}
                    color={colors.primary}
                    style={{ marginTop: 2 }}
                  />
                  <View style={{ flex: 1 }}>
                    <View
                      style={{
                        flexDirection: "row",
                        justifyContent: "space-between",
                        alignItems: "center",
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
                        {sub.title ?? sub.submission_type.replace("_", " ")}
                      </Text>
                      <View
                        style={{
                          backgroundColor: statusColor + "20",
                          paddingHorizontal: 8,
                          paddingVertical: 3,
                          borderRadius: 6,
                        }}
                      >
                        <Text
                          style={{
                            fontSize: 10,
                            fontFamily: Fonts.semibold,
                            color: statusColor,
                            textTransform: "capitalize",
                          }}
                        >
                          {sub.status?.replace("_", " ")}
                        </Text>
                      </View>
                    </View>
                    <Text
                      style={{
                        fontSize: FontSize.sm,
                        fontFamily: Fonts.regular,
                        color: colors.textSecondary,
                        marginTop: 2,
                      }}
                    >
                      {sub.participant_name ?? "Unknown"}
                    </Text>
                    {sub.content ? (
                      <Text
                        style={{
                          fontSize: FontSize.sm,
                          fontFamily: Fonts.regular,
                          color: colors.textMuted,
                          marginTop: 4,
                        }}
                        numberOfLines={2}
                      >
                        {sub.content}
                      </Text>
                    ) : null}
                  </View>
                </View>
              </View>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
