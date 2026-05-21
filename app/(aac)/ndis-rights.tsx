/**
 * app/(aac)/ndis-rights.tsx
 *
 * NDIS Participant Rights & Safeguards - South Australia.
 * Static, offline-first content. Plain language. Read aloud-friendly.
 *
 * Section 1B (NDIS Rights). Listed in plan-management.tsx neighbourhood -
 * registered in app/(aac)/_layout.tsx and surfaced from app/(aac)/more.tsx.
 */

import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import NavBar from "@/components/NavBar";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { toast } from "@/lib/toast";
import { useTheme } from "@/lib/theme";
import {
  Spacing,
  FontSize,
  Fonts,
  Radius,
  MIN_TOUCH_TARGET,
  Shadow,
  MaxFontScale,
} from "@/constants/theme";

// ─── Content (SA-specific) ────────────────────────────────────────────────

interface Right {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}

const RIGHTS: Right[] = [
  {
    icon: "happy",
    title: "You will be treated with respect",
    body: "Workers and providers must treat you with dignity, listen to you, and never speak about you as if you are not there.",
  },
  {
    icon: "people",
    title: "You choose who supports you",
    body: "You can pick your own providers and support workers. You can change them at any time without giving a reason.",
  },
  {
    icon: "chatbubbles",
    title: "You can communicate any way you like",
    body: "AAC, sign, pictures, speech, writing - every method is valid. Providers must work with how you communicate.",
  },
  {
    icon: "eye-off",
    title: "Your information is private",
    body: "Your plan, health details, and personal data must be kept confidential. You decide who can see them.",
  },
  {
    icon: "shield-checkmark",
    title: "You have the right to feel safe",
    body: "You must be free from abuse, neglect, violence, and exploitation. Speaking up will not affect your supports.",
  },
  {
    icon: "document-text",
    title: "You can ask questions and see your records",
    body: "You can ask for your plan, service agreements, progress notes, and reports - and get them in plain language.",
  },
];

interface ContactCard {
  icon: keyof typeof Ionicons.glyphMap;
  name: string;
  desc: string;
  phone?: string;
  url?: string;
  color: string;
}

const CONTACTS: ContactCard[] = [
  {
    icon: "call",
    name: "NDIS Quality & Safeguards Commission",
    desc: "Complaints about NDIS providers or workers. Free, confidential.",
    phone: "1800035544",
    url: "https://www.ndiscommission.gov.au",
    color: "#007AFF",
  },
  {
    icon: "business",
    name: "NDIA (National Disability Insurance Agency)",
    desc: "Questions about your plan, funding, or reviews.",
    phone: "1800800110",
    url: "https://www.ndis.gov.au",
    color: "#5E5CE6",
  },
  {
    icon: "scale",
    name: "SACAT - SA Civil & Administrative Tribunal",
    desc: "Independent reviews of guardianship, administration, and consent decisions in South Australia.",
    phone: "1800723767",
    url: "https://www.sacat.sa.gov.au",
    color: "#AF52DE",
  },
  {
    icon: "medkit",
    name: "Disability Advocacy SA",
    desc: "Free independent advocates who help you speak up about NDIS issues.",
    phone: "0884153100",
    url: "https://disabilityadvocacy.net.au",
    color: "#34C759",
  },
];

// ─── Component ────────────────────────────────────────────────────────────

export default function NDISRightsScreen() {
  const { colors } = useTheme();
  const haptics = useAppHaptics();
  const themed = useThemedStyles(colors);

  const handleEmergency = useCallback(() => {
    haptics.heavy();
    // Emergency is available from the More tab → Emergency section.
    router.push("/(aac)/more");
  }, [haptics]);

  const handleCall = useCallback(
    async (phone: string, name: string) => {
      haptics.tap();
      const url = `tel:${phone}`;
      const ok = await Linking.canOpenURL(url);
      if (!ok) {
        toast.error("Cannot place call", {
          description: `Your device cannot place phone calls. Number: ${phone}`,
        });
        return;
      }
      Linking.openURL(url).catch(() => {
        toast.error("Call failed", { description: `Could not call ${name}.` });
      });
    },
    [haptics],
  );

  const handleVisit = useCallback(
    async (url: string) => {
      haptics.tap();
      const ok = await Linking.canOpenURL(url);
      if (ok) Linking.openURL(url).catch(() => {});
    },
    [haptics],
  );

  return (
    <SafeAreaView
      style={[styles.flex, { backgroundColor: colors.background }]}
      edges={["bottom", "left", "right"]}
    >
      <NavBar title="My Rights" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Intro */}
        <View style={[styles.hero, themed.hero]}>
          <Ionicons name="shield-checkmark" size={32} color={colors.primary} />
          <Text
            style={[styles.heroTitle, themed.heroTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            You have rights.
          </Text>
          <Text
            style={[styles.heroBody, themed.heroBody]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            As an NDIS participant in South Australia, the law protects you.
            These are the things you can always expect.
          </Text>
        </View>

        {/* I don't feel safe */}
        <Pressable
          onPress={handleEmergency}
          accessibilityRole="button"
          accessibilityLabel="I don't feel safe. Go to More tab for Emergency."
          accessibilityHint="Opens the More tab where you can find the Emergency screen."
          style={({ pressed }) => [
            styles.safetyBtn,
            { backgroundColor: colors.emergency, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Ionicons name="alert-circle" size={24} color="#FFFFFF" />
          <View style={{ flex: 1 }}>
            <Text
              style={styles.safetyTitle}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              I don't feel safe
            </Text>
            <Text
              style={styles.safetyBody}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Open More → Emergency
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color="#FFFFFF" />
        </Pressable>

        {/* Rights list */}
        <Text
          style={[styles.section, themed.section]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Your rights
        </Text>
        {RIGHTS.map((r) => (
          <View key={r.title} style={[styles.card, themed.card]}>
            <View
              style={[
                styles.iconWrap,
                { backgroundColor: colors.primary + "1A" },
              ]}
            >
              <Ionicons name={r.icon} size={22} color={colors.primary} />
            </View>
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.cardTitle, themed.cardTitle]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {r.title}
              </Text>
              <Text
                style={[styles.cardBody, themed.cardBody]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {r.body}
              </Text>
            </View>
          </View>
        ))}

        {/* Contacts */}
        <Text
          style={[styles.section, themed.section]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Who to contact
        </Text>
        {CONTACTS.map((c) => (
          <View key={c.name} style={[styles.contactCard, themed.card]}>
            <View style={styles.contactHeader}>
              <View
                style={[styles.iconWrap, { backgroundColor: c.color + "1A" }]}
              >
                <Ionicons name={c.icon} size={22} color={c.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  style={[styles.cardTitle, themed.cardTitle]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {c.name}
                </Text>
                <Text
                  style={[styles.cardBody, themed.cardBody]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {c.desc}
                </Text>
              </View>
            </View>
            <View style={styles.contactActions}>
              {c.phone ? (
                <Pressable
                  onPress={() => handleCall(c.phone!, c.name)}
                  accessibilityRole="button"
                  accessibilityLabel={`Call ${c.name}`}
                  style={({ pressed }) => [
                    styles.actionBtn,
                    { backgroundColor: c.color, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Ionicons name="call" size={16} color="#FFFFFF" />
                  <Text
                    style={styles.actionLabel}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Call
                  </Text>
                </Pressable>
              ) : null}
              {c.url ? (
                <Pressable
                  onPress={() => handleVisit(c.url!)}
                  accessibilityRole="button"
                  accessibilityLabel={`Open website for ${c.name}`}
                  style={({ pressed }) => [
                    styles.actionBtnGhost,
                    { borderColor: c.color, opacity: pressed ? 0.85 : 1 },
                  ]}
                >
                  <Ionicons name="globe" size={16} color={c.color} />
                  <Text
                    style={[styles.actionLabelGhost, { color: c.color }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    Website
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        ))}

        <Text
          style={[styles.footer, themed.footer]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          This information is general guidance. For legal advice contact an
          advocate or solicitor. In an emergency, call 000.
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: { padding: Spacing.lg, paddingBottom: 140 },

  hero: {
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    marginBottom: Spacing.lg,
    alignItems: "flex-start",
    gap: Spacing.sm,
  },
  heroTitle: { fontSize: FontSize.title3, fontFamily: Fonts.bold },
  heroBody: {
    fontSize: FontSize.body,
    fontFamily: Fonts.regular,
    lineHeight: 22,
  },

  safetyBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.lg,
    marginBottom: Spacing.xl,
    minHeight: MIN_TOUCH_TARGET + 12,
    ...Shadow.md,
  },
  safetyTitle: {
    color: "#FFFFFF",
    fontSize: FontSize.headline,
    fontFamily: Fonts.bold,
  },
  safetyBody: {
    color: "#FFFFFF",
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    opacity: 0.9,
  },

  section: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.semibold,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: Spacing.lg,
    marginBottom: Spacing.sm,
    marginLeft: Spacing.xs,
  },

  card: {
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
  },
  contactCard: {
    padding: Spacing.md,
    borderRadius: Radius.lg,
    marginBottom: Spacing.sm,
    gap: Spacing.md,
  },
  contactHeader: { flexDirection: "row", gap: Spacing.md },
  contactActions: { flexDirection: "row", gap: Spacing.sm, flexWrap: "wrap" },

  iconWrap: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  cardTitle: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
    marginBottom: 2,
  },
  cardBody: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 20,
  },

  actionBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    minHeight: MIN_TOUCH_TARGET - 8,
  },
  actionBtnGhost: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderRadius: Radius.md,
    borderWidth: 1.5,
    minHeight: MIN_TOUCH_TARGET - 8,
  },
  actionLabel: {
    color: "#FFFFFF",
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
  },
  actionLabelGhost: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
  },

  footer: {
    fontSize: FontSize.footnote,
    fontFamily: Fonts.regular,
    textAlign: "center",
    marginTop: Spacing.xl,
    lineHeight: 18,
  },
});

function useThemedStyles(colors: ReturnType<typeof useTheme>["colors"]) {
  return StyleSheet.create({
    hero: { backgroundColor: colors.surface, ...Shadow.sm },
    heroTitle: { color: colors.text },
    heroBody: { color: colors.textSecondary },
    section: { color: colors.textMuted },
    card: { backgroundColor: colors.surface, ...Shadow.sm },
    cardTitle: { color: colors.text },
    cardBody: { color: colors.textSecondary },
    footer: { color: colors.textMuted },
  });
}
