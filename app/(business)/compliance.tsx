/**
 * TapTalk — Business Compliance Screen (native)
 * Shows worker certifications with expiry warnings.
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { Worker } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import { RefreshControl, ScrollView, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function daysUntil(iso: string | null): number | null {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

function ExpiryBadge({ days }: { days: number | null }) {
  if (days === null) return null;
  const color =
    days < 0
      ? "#FF3B30"
      : days <= 14
        ? "#FF3B30"
        : days <= 60
          ? "#FF9F0A"
          : "#12B886";
  const label =
    days < 0
      ? `Expired ${Math.abs(days)}d ago`
      : days === 0
        ? "Expires today"
        : `${days}d`;
  return (
    <View
      style={{
        backgroundColor: color + "20",
        paddingHorizontal: 8,
        paddingVertical: 3,
        borderRadius: 6,
      }}
    >
      <Text style={{ fontSize: 11, fontFamily: Fonts.semibold, color }}>
        {label}
      </Text>
    </View>
  );
}

const CERT_FIELDS: Array<{ key: keyof Worker; label: string }> = [
  { key: "ndis_worker_screening_expiry", label: "NDIS Worker Screening" },
  { key: "first_aid_expiry", label: "First Aid" },
  { key: "cpr_expiry", label: "CPR" },
  { key: "police_check_expiry", label: "Police Check" },
  { key: "wwcc_expiry", label: "Working With Children" },
];

export default function BusinessCompliance() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [workers, setWorkers] = useState<Worker[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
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
      .in("status", ["active", "on_leave"]);
    setWorkers(data ?? []);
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
          Compliance
        </Text>
        <Text
          style={{
            fontSize: FontSize.sm,
            color: colors.textSecondary,
            fontFamily: Fonts.regular,
            marginTop: 2,
          }}
        >
          Worker certifications and expiry tracking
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
        {loading
          ? [0, 1, 2, 3, 4].map((i) => <CardRowSkeleton key={i} />)
          : workers.map((w) => (
              <View
                key={w.id}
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
                <Text
                  style={{
                    fontSize: FontSize.md,
                    fontFamily: Fonts.semibold,
                    color: colors.text,
                    marginBottom: Spacing.sm,
                  }}
                >
                  {w.full_name}
                </Text>
                {CERT_FIELDS.map(({ key, label }) => {
                  const val = w[key] as string | null;
                  const days = daysUntil(val);
                  return (
                    <View
                      key={key}
                      style={{
                        flexDirection: "row",
                        alignItems: "center",
                        justifyContent: "space-between",
                        paddingVertical: 6,
                        borderTopWidth: 1,
                        borderTopColor: colors.border,
                      }}
                    >
                      <Text
                        style={{
                          fontSize: FontSize.sm,
                          fontFamily: Fonts.regular,
                          color: colors.textSecondary,
                          flex: 1,
                        }}
                      >
                        {label}
                      </Text>
                      {val ? (
                        <ExpiryBadge days={days} />
                      ) : (
                        <Text
                          style={{
                            fontSize: 11,
                            fontFamily: Fonts.regular,
                            color: colors.textMuted,
                          }}
                        >
                          Not set
                        </Text>
                      )}
                    </View>
                  );
                })}
              </View>
            ))}
        {!loading && workers.length === 0 && (
          <View style={{ alignItems: "center", paddingTop: 64 }}>
            <Ionicons
              name="shield-checkmark-outline"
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
              No active workers
            </Text>
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
