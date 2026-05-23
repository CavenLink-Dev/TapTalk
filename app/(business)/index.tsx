/**
 * TapTalk — Business Dashboard (native)
 * Shows business KPIs: active clients, workers, expiring compliance, next shifts.
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { BusinessClient, Worker } from "@/types/database";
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

function daysUntil(iso: string | null) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export default function BusinessDashboard() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [clients, setClients] = useState<BusinessClient[]>([]);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [copied, setCopied] = useState(false);

  const businessId = (profile as any)?.business_id ?? "";

  async function load() {
    if (!businessId) {
      setLoading(false);
      return;
    }
    const [{ data: c }, { data: w }] = await Promise.all([
      supabase
        .from("business_clients")
        .select("*")
        .eq("business_id", businessId)
        .limit(500),
      supabase
        .from("workers")
        .select("*")
        .eq("business_id", businessId)
        .limit(500),
    ]);
    setClients(c ?? []);
    setWorkers(w ?? []);
    setLoading(false);
    setRefreshing(false);
  }

  useEffect(() => {
    load();
  }, [businessId]);

  const activeClients = clients.filter((c) => c.status !== "discharged").length;
  const activeWorkers = workers.filter((w) => w.status === "active").length;
  const pendingWorkers = workers.filter(
    (w) => w.status === "pending_onboarding",
  ).length;

  const expiring = useMemo(() => {
    const now = Date.now();
    const in60 = now + 60 * 86400000;
    return workers.filter((w) => {
      const dates = [
        w.ndis_worker_screening_expiry,
        w.first_aid_expiry,
        w.police_check_expiry,
        w.wwcc_expiry,
      ];
      return dates.some(
        (d) =>
          d && new Date(d).getTime() <= in60 && new Date(d).getTime() >= now,
      );
    });
  }, [workers]);

  const kpis = [
    {
      label: "Active Clients",
      value: activeClients,
      icon: "people",
      color: colors.primary,
    },
    {
      label: "Active Workers",
      value: activeWorkers,
      icon: "person",
      color: "#12B886",
    },
    {
      label: "Onboarding",
      value: pendingWorkers,
      icon: "person-add",
      color: "#FF9F0A",
    },
    {
      label: "Expiring Certs",
      value: expiring.length,
      icon: "warning",
      color: expiring.length > 0 ? "#FF3B30" : "#8E8E93",
    },
  ];

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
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
        {/* Header */}
        <View style={{ paddingTop: Spacing.lg, paddingBottom: Spacing.sm }}>
          <Text
            style={{
              fontSize: FontSize.xxl,
              fontFamily: Fonts.bold,
              color: colors.text,
              letterSpacing: -0.5,
            }}
          >
            Business Overview
          </Text>
          {businessId ? (
            <TouchableOpacity
              onPress={() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 6,
                marginTop: 6,
              }}
              accessibilityLabel="Copy business ID"
            >
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: Fonts.mono ?? Fonts.regular,
                  color: colors.textSecondary,
                }}
              >
                ID: {businessId}
              </Text>
              <Ionicons
                name={copied ? "checkmark" : "copy-outline"}
                size={14}
                color={colors.textMuted}
              />
            </TouchableOpacity>
          ) : null}
        </View>

        {/* KPI grid */}
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            gap: Spacing.sm,
            marginBottom: Spacing.lg,
          }}
        >
          {kpis.map((k) => (
            <View
              key={k.label}
              style={[
                {
                  width: "47%",
                  backgroundColor: colors.surface,
                  borderRadius: Radius.md,
                  borderWidth: 1,
                  borderColor: colors.border,
                  padding: Spacing.md,
                },
                Shadow.xs,
              ]}
            >
              <Ionicons name={k.icon as any} size={22} color={k.color} />
              <Text
                style={{
                  fontSize: 28,
                  fontFamily: Fonts.bold,
                  color: colors.text,
                  marginTop: Spacing.xs,
                }}
              >
                {k.value}
              </Text>
              <Text
                style={{
                  fontSize: 12,
                  fontFamily: Fonts.medium,
                  color: colors.textSecondary,
                  marginTop: 2,
                }}
              >
                {k.label}
              </Text>
            </View>
          ))}
        </View>

        {/* Quick nav */}
        <Text
          style={{
            fontSize: 12,
            fontFamily: Fonts.semibold,
            color: colors.textSecondary,
            textTransform: "uppercase",
            letterSpacing: 0.8,
            marginBottom: Spacing.sm,
          }}
        >
          Manage
        </Text>
        {[
          {
            label: "Roster & Shifts",
            icon: "calendar-outline",
            route: "/(business)/roster",
          },
          {
            label: "Clients",
            icon: "people-outline",
            route: "/(business)/clients",
          },
          {
            label: "Workers",
            icon: "person-add-outline",
            route: "/(business)/workers",
          },
          {
            label: "Compliance",
            icon: "shield-checkmark-outline",
            route: "/(business)/compliance",
          },
          {
            label: "Documentations",
            icon: "document-text-outline",
            route: "/(business)/documentations",
          },
          {
            label: "Practitioner Subs",
            icon: "medkit-outline",
            route: "/(business)/therapist-submissions",
          },
          {
            label: "Settings",
            icon: "settings-outline",
            route: "/(business)/settings",
          },
        ].map((item) => (
          <TouchableOpacity
            key={item.label}
            style={[
              {
                flexDirection: "row",
                alignItems: "center",
                backgroundColor: colors.surface,
                borderRadius: Radius.md,
                borderWidth: 1,
                borderColor: colors.border,
                padding: Spacing.md,
                marginBottom: Spacing.xs,
              },
              Shadow.xs,
            ]}
            onPress={() => router.push(item.route as any)}
            activeOpacity={0.8}
            accessibilityLabel={item.label}
          >
            <Ionicons
              name={item.icon as any}
              size={20}
              color={colors.primary}
              style={{ marginRight: Spacing.md }}
            />
            <Text
              style={{
                flex: 1,
                fontSize: FontSize.md,
                fontFamily: Fonts.medium,
                color: colors.text,
              }}
            >
              {item.label}
            </Text>
            <Ionicons
              name="chevron-forward"
              size={18}
              color={colors.textMuted}
            />
          </TouchableOpacity>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}
