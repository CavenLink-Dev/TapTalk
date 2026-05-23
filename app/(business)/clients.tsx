/**
 * TapTalk — Business Clients
 * Native owner-facing participant registry.
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { BusinessClient } from "@/types/database";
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

export default function BusinessClients() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const businessId = (profile as any)?.business_id ?? "";
  const [clients, setClients] = useState<BusinessClient[]>([]);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  async function load() {
    if (!businessId) {
      setLoading(false);
      setRefreshing(false);
      return;
    }
    const { data } = await supabase
      .from("business_clients")
      .select("*")
      .eq("business_id", businessId)
      .order("full_name", { ascending: true });
    setClients((data as BusinessClient[]) ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [businessId]);

  const filtered = clients.filter((client) => {
    const q = search.toLowerCase().trim();
    if (!q) return true;
    return (
      client.full_name.toLowerCase().includes(q) ||
      (client.ndis_number ?? "").toLowerCase().includes(q)
    );
  });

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
          Clients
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
            Shadow.sm,
          ]}
        >
          <Ionicons name="search-outline" size={16} color={colors.textMuted} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search clients"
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
          [0, 1, 2, 3, 4, 5].map((i) => <CardRowSkeleton key={i} />)
        ) : filtered.length === 0 ? (
          <View style={{ alignItems: "center", paddingTop: 64 }}>
            <Ionicons
              name="people-outline"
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
              No clients found
            </Text>
          </View>
        ) : (
          filtered.map((client) => {
            const initials = client.full_name
              .split(" ")
              .map((n) => n[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            const status = (client.status ?? "active").replace(/_/g, " ");
            return (
              <TouchableOpacity
                key={client.id}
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
                  Shadow.sm,
                ]}
                onPress={() =>
                  router.push(`/(business)/client-detail?id=${client.id}`)
                }
                activeOpacity={0.85}
              >
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: 21,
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
                    {client.full_name}
                  </Text>
                  <Text
                    style={{
                      fontSize: FontSize.sm,
                      fontFamily: Fonts.regular,
                      color: colors.textSecondary,
                      marginTop: 2,
                    }}
                  >
                    {client.ndis_number ? `${client.ndis_number} - ` : ""}
                    {client.primary_disability ?? "NDIS participant"}
                  </Text>
                </View>
                <View
                  style={{
                    backgroundColor: colors.primaryLight,
                    borderRadius: 6,
                    paddingHorizontal: 8,
                    paddingVertical: 3,
                    marginRight: 6,
                  }}
                >
                  <Text
                    style={{
                      fontSize: 10,
                      fontFamily: Fonts.semibold,
                      color: colors.primary,
                      textTransform: "capitalize",
                    }}
                  >
                    {status}
                  </Text>
                </View>
                <Ionicons
                  name="chevron-forward"
                  size={17}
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
