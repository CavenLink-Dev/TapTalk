/**
 * TapTalk — Business Worker Detail Screen
 */
import OrbitalLoader from "@/components/OrbitalLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import type { Worker } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function daysUntil(iso: string | null) {
  if (!iso) return null;
  return Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000);
}

export default function WorkerDetail() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [worker, setWorker] = useState<Worker | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("workers")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        setWorker(data);
        setLoading(false);
      });
  }, [id]);

  if (loading)
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <OrbitalLoader />
      </View>
    );
  if (!worker)
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <Text style={{ color: colors.text }}>Worker not found.</Text>
      </View>
    );

  const initials = worker.full_name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const certs = [
    {
      label: "NDIS Worker Screening",
      date: worker.ndis_worker_screening_expiry,
    },
    { label: "First Aid", date: worker.first_aid_expiry },
    { label: "CPR", date: worker.cpr_expiry },
    { label: "Police Check", date: worker.police_check_expiry },
    { label: "WWCC", date: worker.wwcc_expiry },
  ];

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
          {worker.full_name}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingBottom: 48,
        }}
      >
        <View
          style={[
            {
              backgroundColor: colors.primary,
              borderRadius: Radius.xl,
              padding: Spacing.lg,
              alignItems: "center",
              marginBottom: Spacing.lg,
              marginTop: Spacing.sm,
            },
            Shadow.md,
          ]}
        >
          <View
            style={{
              width: 64,
              height: 64,
              borderRadius: 32,
              backgroundColor: "rgba(255,255,255,0.2)",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: Spacing.sm,
            }}
          >
            <Text
              style={{ fontSize: 24, fontFamily: Fonts.bold, color: "#fff" }}
            >
              {initials}
            </Text>
          </View>
          <Text style={{ fontSize: 20, fontFamily: Fonts.bold, color: "#fff" }}>
            {worker.full_name}
          </Text>
          <Text
            style={{
              fontSize: FontSize.sm,
              color: "rgba(255,255,255,0.8)",
              marginTop: 2,
            }}
          >
            {worker.role_title ?? "Support Worker"} ·{" "}
            {worker.employment_type?.replace("_", " ")}
          </Text>
        </View>
        {/* Details */}
        {[
          { label: "Email", value: worker.email },
          { label: "Phone", value: worker.phone },
          {
            label: "Start Date",
            value: worker.start_date
              ? new Date(worker.start_date).toLocaleDateString("en-AU")
              : null,
          },
          { label: "Status", value: worker.status?.replace(/_/g, " ") },
        ]
          .filter((r) => r.value)
          .map((r) => (
            <View
              key={r.label}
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
              <Text
                style={{
                  fontSize: 11,
                  fontFamily: Fonts.semibold,
                  color: colors.textSecondary,
                  textTransform: "uppercase",
                  letterSpacing: 0.7,
                  marginBottom: 4,
                }}
              >
                {r.label}
              </Text>
              <Text
                style={{
                  fontSize: FontSize.md,
                  fontFamily: Fonts.regular,
                  color: colors.text,
                }}
              >
                {r.value}
              </Text>
            </View>
          ))}
        {/* Certifications */}
        <View
          style={[
            {
              backgroundColor: colors.surface,
              borderRadius: Radius.md,
              borderWidth: 1,
              borderColor: colors.border,
              padding: Spacing.md,
              marginTop: Spacing.sm,
            },
            Shadow.xs,
          ]}
        >
          <Text
            style={{
              fontSize: 11,
              fontFamily: Fonts.bold,
              color: colors.textSecondary,
              textTransform: "uppercase",
              letterSpacing: 0.8,
              marginBottom: Spacing.sm,
            }}
          >
            Certifications
          </Text>
          {certs.map(({ label, date }) => {
            const days = daysUntil(date);
            const color =
              days === null
                ? colors.textMuted
                : days < 0
                  ? "#FF3B30"
                  : days <= 60
                    ? "#FF9F0A"
                    : "#12B886";
            return (
              <View
                key={label}
                style={{
                  flexDirection: "row",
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
                  }}
                >
                  {label}
                </Text>
                <Text
                  style={{
                    fontSize: FontSize.sm,
                    fontFamily: Fonts.semibold,
                    color,
                  }}
                >
                  {date
                    ? new Date(date).toLocaleDateString("en-AU")
                    : "Not set"}
                </Text>
              </View>
            );
          })}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
