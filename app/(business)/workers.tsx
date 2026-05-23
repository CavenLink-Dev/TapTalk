/**
 * TapTalk — Business Workers Screen (native)
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { Worker } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useEffect, useState } from "react";
import {
  RefreshControl,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const STATUS_COLOR: Record<string, string> = {
  active: "#12B886",
  on_leave: "#FF9F0A",
  terminated: "#8E8E93",
  invited: "#5AC8FA",
  pending_onboarding: "#FF9F0A",
};

export default function BusinessWorkers() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const businessId = (profile as any)?.business_id ?? "";

  async function load() {
    if (!businessId) {
      setLoading(false);
      return;
    }
    const { data } = await supabase
      .from("workers")
      .select("*")
      .eq("business_id", businessId)
      .order("full_name");
    setWorkers(data ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [businessId]);

  const filtered = workers.filter(
    (w) => !search || w.full_name.toLowerCase().includes(search.toLowerCase()),
  );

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
          Workers
        </Text>
        <View
          style={[
            {
              flexDirection: "row",
              alignItems: "center",
              backgroundColor: colors.surface,
              borderRadius: Radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              marginTop: Spacing.sm,
              paddingHorizontal: Spacing.sm,
            },
            Shadow.xs,
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search workers…"
            placeholderTextColor={colors.textMuted}
            style={{
              flex: 1,
              paddingVertical: 10,
              paddingLeft: 8,
              fontFamily: Fonts.regular,
              fontSize: FontSize.sm,
              color: colors.text,
            }}
          />
        </View>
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
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 64 }}>
            <Ionicons
              name="person-add-outline"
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
              No workers found
            </Text>
          </View>
        ) : (
          filtered.map((w) => {
            const initials = w.full_name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const statusColor = STATUS_COLOR[w.status] ?? "#8E8E93";
            return (
              <TouchableOpacity
                key={w.id}
                style={[
                  {
                    flexDirection: "row",
                    alignItems: "center",
                    backgroundColor: colors.surface,
                    borderRadius: Radius.md,
                    borderWidth: 1,
                    borderColor: colors.border,
                    padding: Spacing.sm,
                    marginBottom: Spacing.xs,
                  },
                  Shadow.xs,
                ]}
                onPress={() =>
                  router.push(`/(business)/worker-detail?id=${w.id}`)
                }
                activeOpacity={0.8}
              >
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 22,
                    backgroundColor: colors.primaryLight,
                    alignItems: "center",
                    justifyContent: "center",
                    marginRight: Spacing.sm,
                  }}
                >
                  <Text
                    style={{
                      fontSize: FontSize.md,
                      fontFamily: Fonts.bold,
                      color: colors.primary,
                    }}
                  >
                    {initials}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: FontSize.md,
                      fontFamily: Fonts.semibold,
                      color: colors.text,
                    }}
                  >
                    {w.full_name}
                  </Text>
                  <Text
                    style={{
                      fontSize: FontSize.sm,
                      fontFamily: Fonts.regular,
                      color: colors.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    {w.role_title ?? "Support Worker"}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: statusColor + "20",
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    borderRadius: Radius.sm,
                    marginRight: 6,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 11,
                      fontFamily: Fonts.semibold,
                      color: statusColor,
                      textTransform: "capitalize",
                    }}
                  >
                    {w.status?.replace("_", " ")}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={colors.textMuted}
                />
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
