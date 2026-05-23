/**
 * app/(worker)/participants.tsx
 * Port of VocaParticipants.jsx — faithful visual + logic match
 *
 * Features:
 *  • Confidentiality gate modal (Privacy Act acknowledgement + checkbox)
 *  • Search by name / NDIS number / disability type
 *  • Participant cards: avatar initials, name, disability type, NDIS number
 *  • Pull-to-refresh
 *  • Realtime Supabase subscription
 *  • Navigate to participant-detail on tap
 */
import PullToRefreshIndicator from "@/components/PullToRefreshIndicator";
import { Fonts } from "@/constants/theme";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Modal,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// ─── Palette ──────────────────────────────────────────────────────────────
const C = {
  bg: "#0A0A0F",
  surface: "rgba(28,28,35,0.95)",
  card: "rgba(38,38,48,0.90)",
  border: "rgba(255,255,255,0.09)",
  text: "#FFFFFF",
  sub: "rgba(235,235,245,0.60)",
  muted: "rgba(235,235,245,0.30)",
  primary: "#0A84FF",
  green: "#30D158",
  red: "#FF453A",
};

type Participant = {
  id: string;
  full_name: string | null;
  display_name: string | null;
  ndis_number: string | null;
  disability_type: string | null;
  communication_level: string | null;
};

// ─── Confidentiality gate ─────────────────────────────────────────────────
function ConfidentialityGate({ onAccept }: { onAccept: () => void }) {
  const [checked, setChecked] = useState(false);
  return (
    <Modal transparent animationType="fade">
      <View style={cg.overlay}>
        <View style={cg.card}>
          <View style={cg.iconWrap}>
            <Ionicons name="lock-closed" size={28} color={C.primary} />
          </View>
          <Text style={cg.title}>Confidentiality Notice</Text>
          <Text style={cg.subtitle}>NDIS Privacy &amp; Confidentiality</Text>

          <View style={cg.infoBox}>
            <Text style={cg.infoText}>
              The participant information you are about to access is{" "}
              <Text style={{ color: C.text, fontFamily: Fonts.semibold }}>
                sensitive personal data
              </Text>{" "}
              protected under the:
            </Text>
            {[
              "Australian Privacy Act 1988 (Cth)",
              "NDIS Act 2013 — Section 73N (privacy obligations)",
              "NDIS Code of Conduct",
            ].map((l) => (
              <Text key={l} style={cg.bullet}>
                {"  •  "}
                {l}
              </Text>
            ))}
            <Text style={cg.infoSmall}>
              You must only access participant records for legitimate care
              purposes. Unauthorised disclosure may result in disciplinary or
              legal action.
            </Text>
          </View>

          <TouchableOpacity
            onPress={() => setChecked((v) => !v)}
            activeOpacity={0.85}
            style={cg.checkRow}
          >
            <View style={[cg.checkbox, checked && cg.checkboxOn]}>
              {checked && (
                <Ionicons name="checkmark" size={14} color="#FFFFFF" />
              )}
            </View>
            <Text style={cg.checkLabel}>
              I acknowledge my confidentiality obligations and confirm I am
              accessing this information for a legitimate care purpose.
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={() => checked && onAccept()}
            activeOpacity={checked ? 0.85 : 1}
            style={[cg.btn, !checked && cg.btnDisabled]}
            accessibilityRole="button"
          >
            <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
            <Text style={cg.btnLabel}>Continue to Participants</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const cg = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.65)",
    alignItems: "center",
    justifyContent: "center",
    padding: 20,
  },
  card: {
    backgroundColor: C.surface,
    borderRadius: 20,
    padding: 24,
    width: "100%",
    maxWidth: 420,
    borderWidth: 0.5,
    borderColor: C.border,
    gap: 12,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: `${C.primary}22`,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 4,
  },
  title: {
    color: C.text,
    fontFamily: Fonts.bold,
    fontSize: 20,
    textAlign: "center",
    letterSpacing: -0.4,
  },
  subtitle: {
    color: C.sub,
    fontFamily: Fonts.regular,
    fontSize: 13,
    textAlign: "center",
    marginTop: -4,
  },
  infoBox: {
    backgroundColor: "rgba(255,255,255,0.05)",
    borderRadius: 14,
    padding: 14,
    gap: 6,
  },
  infoText: {
    color: "rgba(235,235,245,0.80)",
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  bullet: {
    color: C.sub,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 18,
  },
  infoSmall: {
    color: C.muted,
    fontFamily: Fonts.regular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 4,
  },
  checkRow: { flexDirection: "row", alignItems: "flex-start", gap: 12 },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    borderColor: C.border,
    backgroundColor: C.card,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
    marginTop: 1,
  },
  checkboxOn: { backgroundColor: C.primary, borderColor: C.primary },
  checkLabel: {
    flex: 1,
    color: C.sub,
    fontFamily: Fonts.regular,
    fontSize: 13,
    lineHeight: 19,
  },
  btn: {
    height: 48,
    borderRadius: 14,
    backgroundColor: C.primary,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 4,
  },
  btnDisabled: { backgroundColor: "rgba(255,255,255,0.10)" },
  btnLabel: { color: "#FFFFFF", fontFamily: Fonts.semibold, fontSize: 15 },
});

// ─── Participant card ──────────────────────────────────────────────────────
function ParticipantCard({
  p,
  onPress,
}: {
  p: Participant;
  onPress: () => void;
}) {
  const name = p.full_name || p.display_name || "Participant";
  const initials = name
    .split(" ")
    .map((n: string) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const desc = p.disability_type || "NDIS Participant";
  const sub = [
    p.communication_level,
    p.ndis_number ? `NDIS ${p.ndis_number}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={pc.card}>
      <View style={pc.row}>
        <View style={pc.avatar}>
          <Text style={pc.avatarText}>{initials}</Text>
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text style={pc.name}>{name}</Text>
          <Text style={pc.desc}>{desc}</Text>
        </View>
        <Ionicons
          name="chevron-forward"
          size={16}
          color="rgba(255,255,255,0.20)"
        />
      </View>
      <View style={pc.divider}>
        <Text style={pc.sub} numberOfLines={1}>
          {sub || "Tap to view profile"}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const pc = StyleSheet.create({
  card: {
    backgroundColor: C.card,
    borderRadius: 16,
    padding: 16,
    borderWidth: 0.5,
    borderColor: C.border,
    gap: 10,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.10)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  avatarText: { color: C.text, fontFamily: Fonts.bold, fontSize: 20 },
  name: {
    color: C.text,
    fontFamily: Fonts.semibold,
    fontSize: 16,
    letterSpacing: -0.3,
  },
  desc: { color: C.sub, fontFamily: Fonts.regular, fontSize: 13 },
  divider: { borderTopWidth: 0.5, borderTopColor: C.border, paddingTop: 10 },
  sub: { color: C.muted, fontFamily: Fonts.regular, fontSize: 11 },
});

// ─── Main screen ──────────────────────────────────────────────────────────
export default function WorkerParticipants() {
  const { colors } = useTheme();
  const profile = useAppStore((s) => s.profile);
  const [participants, setParticipants] = useState<Participant[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [search, setSearch] = useState("");
  const [gateAccepted, setGateAccepted] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("profiles")
      .select(
        "id, full_name, display_name, ndis_number, disability_type, communication_level",
      )
      .eq("user_type", "participant")
      .order("full_name", { ascending: true });
    setParticipants((data as Participant[]) || []);
  }, []);

  useEffect(() => {
    load().finally(() => setLoading(false));
    const channel = supabase
      .channel("worker-participants")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "profiles" },
        () => load(),
      )
      .subscribe();
    return () => {
      supabase.removeChannel(channel);
    };
  }, [load]);

  const onRefresh = async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  };

  const filtered = participants.filter((p) => {
    const q = search.toLowerCase();
    return (
      !q ||
      (p.full_name || "").toLowerCase().includes(q) ||
      (p.ndis_number || "").includes(q) ||
      (p.disability_type || "").toLowerCase().includes(q)
    );
  });

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: C.bg }}>
      {!gateAccepted && (
        <ConfidentialityGate onAccept={() => setGateAccepted(true)} />
      )}

      {/* Header */}
      <View style={sc.header}>
        <View>
          <Text style={sc.title}>Participants</Text>
          <Text style={sc.subtitle}>
            {participants.length} participant
            {participants.length !== 1 ? "s" : ""}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => router.back()}
          style={sc.backBtn}
          accessibilityRole="button"
          accessibilityLabel="Back"
        >
          <Ionicons name="chevron-back" size={22} color={C.primary} />
        </TouchableOpacity>
      </View>

      {/* Search */}
      <View style={sc.searchWrap}>
        <Ionicons
          name="search"
          size={16}
          color={C.sub}
          style={{ position: "absolute", left: 12, zIndex: 1 }}
        />
        <TextInput
          value={search}
          onChangeText={setSearch}
          placeholder="Search by name, NDIS number, or disability"
          placeholderTextColor={C.muted}
          style={sc.search}
        />
      </View>

      {loading ? (
        <ActivityIndicator color={C.primary} style={{ marginTop: 60 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={(p) => p.id}
          contentContainerStyle={{ padding: 16, gap: 12, paddingBottom: 40 }}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor="transparent"
            />
          }
          ListHeaderComponent={
            refreshing ? (
              <PullToRefreshIndicator refreshing={refreshing} />
            ) : undefined
          }
          renderItem={({ item }) => (
            <ParticipantCard
              p={item}
              onPress={() =>
                router.push({
                  pathname: "/(worker)/participant-detail",
                  params: { id: item.id },
                })
              }
            />
          )}
          ListEmptyComponent={
            <View
              style={{ alignItems: "center", paddingVertical: 60, gap: 10 }}
            >
              <View
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: `${C.primary}22`,
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Ionicons name="heart-outline" size={22} color={C.primary} />
              </View>
              <Text
                style={{
                  color: C.text,
                  fontFamily: Fonts.semibold,
                  fontSize: 15,
                }}
              >
                No participants found
              </Text>
              <Text
                style={{
                  color: C.sub,
                  fontFamily: Fonts.regular,
                  fontSize: 13,
                }}
              >
                {search
                  ? "Try a different search term."
                  : "No participants assigned yet."}
              </Text>
            </View>
          }
        />
      )}
    </SafeAreaView>
  );
}

const sc = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  title: {
    color: C.text,
    fontFamily: Fonts.bold,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  subtitle: {
    color: C.sub,
    fontFamily: Fonts.regular,
    fontSize: 13,
    marginTop: 2,
  },
  backBtn: {
    width: 44,
    height: 44,
    alignItems: "center",
    justifyContent: "center",
  },
  searchWrap: { marginHorizontal: 16, marginBottom: 8, position: "relative" },
  search: {
    height: 40,
    borderRadius: 10,
    backgroundColor: C.card,
    borderWidth: 0.5,
    borderColor: C.border,
    color: C.text,
    fontFamily: Fonts.regular,
    fontSize: 14,
    paddingHorizontal: 36,
  },
});
