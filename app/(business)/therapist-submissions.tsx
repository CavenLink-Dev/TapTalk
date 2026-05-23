/**
 * TapTalk — Business Therapist Submissions
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { PractitionerSubmission } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const STATUS_COLORS: Record<string, string> = {
  new: "#FF9F0A",
  acknowledged: "#5AC8FA",
  in_progress: "#2541E6",
  complete: "#12B886",
  archived: "#8E8E93",
};

export default function BusinessTherapistSubmissions() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const businessId = (profile as any)?.business_id ?? "";
  const [submissions, setSubmissions] = useState<PractitionerSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    if (!businessId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const { data } = await supabase
      .from("practitioner_submissions")
      .select("*")
      .eq("business_id", businessId)
      .order("created_at", { ascending: false })
      .limit(100);
    setSubmissions((data as PractitionerSubmission[]) ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [businessId]);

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
          Therapist Submissions
        </Text>
        <Text
          style={{
            fontSize: FontSize.sm,
            fontFamily: Fonts.regular,
            color: colors.textSecondary,
            marginTop: 2,
          }}
        >
          Practitioner updates shared with the business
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
        ) : submissions.length === 0 ? (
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
              No submissions yet
            </Text>
          </View>
        ) : (
          submissions.map((submission) => {
            const statusColor = STATUS_COLORS[submission.status] ?? "#8E8E93";
            return (
              <TouchableOpacity
                key={submission.id}
                activeOpacity={0.9}
                style={[
                  {
                    backgroundColor: colors.surface,
                    borderRadius: Radius.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: Spacing.md,
                    marginBottom: Spacing.xs,
                  },
                  Shadow.sm,
                ]}
              >
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "flex-start",
                    justifyContent: "space-between",
                  }}
                >
                  <Text
                    style={{
                      flex: 1,
                      fontSize: FontSize.md,
                      fontFamily: Fonts.semibold,
                      color: colors.text,
                    }}
                  >
                    {submission.title ??
                      submission.submission_type.replace(/_/g, " ")}
                  </Text>
                  <View
                    style={{
                      backgroundColor: statusColor + "20",
                      borderRadius: 6,
                      paddingHorizontal: 8,
                      paddingVertical: 3,
                      marginLeft: 8,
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
                      {submission.status.replace(/_/g, " ")}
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
                  {submission.participant_name ?? "Unknown participant"} -{" "}
                  {submission.practitioner_name ?? "Practitioner"}
                </Text>
                {!!submission.content && (
                  <Text
                    numberOfLines={2}
                    style={{
                      fontSize: FontSize.sm,
                      fontFamily: Fonts.regular,
                      color: colors.textMuted,
                      marginTop: 6,
                    }}
                  >
                    {submission.content}
                  </Text>
                )}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
