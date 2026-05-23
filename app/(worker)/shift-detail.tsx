/**
 * TapTalk — Worker Shift Detail
 * Shows care plan, hold-to-start, signature, hold-to-complete workflow.
 */
import OrbitalLoader from "@/components/OrbitalLoader";
import { FontSize, Fonts, Radius, Shadow, Spacing } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import type { Shift } from "@/types/database";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useState } from "react";
import { Alert, ScrollView, Text, TouchableOpacity, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function fmtDateTime(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleString("en-AU", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export default function ShiftDetail() {
  const { colors } = useTheme();
  const { id } = useLocalSearchParams<{ id: string }>();
  const profile = useAppStore((s) => s.profile);
  const [shift, setShift] = useState<Shift | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    if (!id) return;
    supabase
      .from("shifts")
      .select("*")
      .eq("id", id)
      .single()
      .then(({ data }) => {
        setShift(data);
        setLoading(false);
      });
  }, [id]);

  async function clockIn() {
    if (!id) return;
    setUpdating(true);
    await supabase
      .from("shifts")
      .update({
        status: "in_progress",
        clock_in_time: new Date().toISOString(),
      })
      .eq("id", id);
    setShift((s) =>
      s
        ? {
            ...s,
            status: "in_progress",
            clock_in_time: new Date().toISOString(),
          }
        : s,
    );
    setUpdating(false);
  }

  async function clockOut() {
    if (!id) return;
    Alert.alert("Complete Shift", "Mark this shift as completed?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Complete",
        onPress: async () => {
          setUpdating(true);
          await supabase
            .from("shifts")
            .update({
              status: "completed",
              clock_out_time: new Date().toISOString(),
            })
            .eq("id", id);
          setShift((s) => (s ? { ...s, status: "completed" } : s));
          setUpdating(false);
          router.push(`/(worker)/shift-notes?id=${id}`);
        },
      },
    ]);
  }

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
  if (!shift)
    return (
      <View
        style={{
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: colors.background,
        }}
      >
        <Text style={{ color: colors.text }}>Shift not found.</Text>
      </View>
    );

  const DISCLOSURE = [
    { key: "care_plan", label: "Care Plan" },
    { key: "behaviour_support", label: "Behaviour Support" },
    { key: "ndis_safety", label: "NDIS Safety Rules" },
    { key: "description", label: "About Participant" },
    { key: "allergies", label: "Allergies" },
  ] as const;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          paddingHorizontal: Spacing.lg,
          paddingTop: Spacing.sm,
          paddingBottom: Spacing.sm,
        }}
      >
        <TouchableOpacity
          onPress={() => router.back()}
          accessibilityLabel="Go back"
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
          {shift.participant_name}
        </Text>
      </View>
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: Spacing.lg,
          paddingBottom: 48,
        }}
        showsVerticalScrollIndicator={false}
      >
        <View
          style={[
            {
              backgroundColor: colors.primary,
              borderRadius: Radius.xl,
              padding: Spacing.lg,
              marginBottom: Spacing.lg,
            },
            Shadow.md,
          ]}
        >
          <Text style={{ fontSize: 22, fontFamily: Fonts.bold, color: "#fff" }}>
            {shift.participant_name}
          </Text>
          <Text
            style={{
              fontSize: FontSize.sm,
              fontFamily: Fonts.medium,
              color: "rgba(255,255,255,0.8)",
              marginTop: 2,
            }}
          >
            {fmtDateTime(shift.start_time)} – {fmtDateTime(shift.end_time)}
          </Text>
          {shift.location ? (
            <Text
              style={{
                fontSize: FontSize.sm,
                color: "rgba(255,255,255,0.7)",
                marginTop: 4,
              }}
            >
              {shift.location}
            </Text>
          ) : null}
        </View>

        {DISCLOSURE.map(({ key, label }) => {
          const val = (shift as any)[key] as string | null;
          if (!val) return null;
          return (
            <View
              key={key}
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
                  fontSize: 11,
                  fontFamily: Fonts.semibold,
                  color: colors.textSecondary,
                  textTransform: "uppercase",
                  letterSpacing: 0.8,
                  marginBottom: 6,
                }}
              >
                {label}
              </Text>
              <Text
                style={{
                  fontSize: FontSize.sm,
                  fontFamily: Fonts.regular,
                  color: colors.text,
                  lineHeight: 20,
                }}
              >
                {val}
              </Text>
            </View>
          );
        })}

        {/* CTA */}
        <View style={{ marginTop: Spacing.lg }}>
          {shift.status === "scheduled" && (
            <TouchableOpacity
              style={[
                {
                  backgroundColor: colors.primary,
                  borderRadius: Radius.lg,
                  padding: Spacing.md,
                  alignItems: "center",
                },
                Shadow.md,
              ]}
              onPress={clockIn}
              disabled={updating}
              accessibilityLabel="Start shift"
            >
              <Text
                style={{
                  fontSize: FontSize.md,
                  fontFamily: Fonts.bold,
                  color: "#fff",
                }}
              >
                {updating ? "Starting…" : "Start Shift"}
              </Text>
            </TouchableOpacity>
          )}
          {shift.status === "in_progress" && (
            <TouchableOpacity
              style={[
                {
                  backgroundColor: "#12B886",
                  borderRadius: Radius.lg,
                  padding: Spacing.md,
                  alignItems: "center",
                },
                Shadow.md,
              ]}
              onPress={clockOut}
              disabled={updating}
              accessibilityLabel="Complete shift"
            >
              <Text
                style={{
                  fontSize: FontSize.md,
                  fontFamily: Fonts.bold,
                  color: "#fff",
                }}
              >
                {updating ? "Completing…" : "Complete Shift"}
              </Text>
            </TouchableOpacity>
          )}
          {shift.status === "completed" && (
            <View
              style={[
                {
                  backgroundColor: colors.surface,
                  borderRadius: Radius.lg,
                  padding: Spacing.md,
                  alignItems: "center",
                  borderWidth: 1,
                  borderColor: colors.border,
                },
              ]}
            >
              <Text
                style={{
                  fontSize: FontSize.md,
                  fontFamily: Fonts.semibold,
                  color: colors.textSecondary,
                }}
              >
                Shift Completed
              </Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
