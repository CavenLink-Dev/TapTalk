import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import {
  Spacing,
  FontSize,
  Radius,
  MIN_TOUCH_TARGET,
  Fonts,
  Shadow,
  MaxFontScale,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import NavBar from "@/components/NavBar";

type IconName = keyof typeof Ionicons.glyphMap;

interface Resource {
  icon: IconName;
  title: string;
  desc: string;
  action: () => void;
  cta: string;
  color: string;
  badge?: string;
}

const RESOURCES: Resource[] = [
  {
    icon: "bus",
    title: "Adelaide Metro Accessibility",
    desc: "Accessible buses, trains, trams and stop information across SA. Real-time arrivals and journey planner.",
    action: () =>
      Linking.openURL("https://www.adelaidemetro.com.au/Accessibility").catch(
        () => {},
      ),
    cta: "Open Adelaide Metro",
    color: "#007AFF",
  },
  {
    icon: "card",
    title: "SA Companion Card",
    desc: "Free travel for a companion supporting an SA Companion Card holder on public transport and at participating venues across Australia.",
    action: () =>
      Linking.openURL(
        "https://www.sa.gov.au/topics/seniors-and-carers/companion-card",
      ).catch(() => {}),
    cta: "Companion Card info",
    color: "#5E5CE6",
  },
  {
    icon: "car",
    title: "SA Taxi Subsidy Scheme (TSS)",
    desc: "Subsidised taxi travel for people with severe and permanent disabilities. Up to $1,320/year in subsidies.",
    action: () =>
      Linking.openURL(
        "https://www.sa.gov.au/topics/driving-and-transport/concessions-and-subsidies/transport-subsidy-scheme",
      ).catch(() => {}),
    cta: "Apply / manage TSS",
    color: "#34C759",
  },
  {
    icon: "call",
    title: "Access Cabs SA",
    desc: "Wheelchair accessible taxi service in Adelaide. Book in advance for medical appointments and regular trips.",
    action: () => Linking.openURL("tel:132227").catch(() => {}),
    cta: "Call 13 22 27",
    color: "#FF9F0A",
  },
  {
    icon: "cash",
    title: "NDIS Transport Funding",
    desc: "NDIS may fund transport in Core Supports if your disability prevents you using public transport independently. Ask your planner.",
    action: () =>
      Linking.openURL(
        "https://www.ndis.gov.au/participants/using-your-plan/managing-your-plan/transport",
      ).catch(() => {}),
    cta: "NDIS transport guide",
    color: "#007AFF",
  },
  {
    icon: "bicycle",
    title: "Active Transport for NDIS",
    desc: "Some NDIS participants can fund e-bikes, scooters and assisted mobility devices as Assistive Technology to support independent transport.",
    action: () =>
      Linking.openURL(
        "https://www.ndis.gov.au/participants/using-your-plan/plan-categories/assistive-technology",
      ).catch(() => {}),
    cta: "Assistive Technology info",
    color: "#30D158",
  },
  {
    icon: "train",
    title: "Free Travel - Disability Concession",
    desc: "Centrelink Disability Support Pension holders may be eligible for a free MetroCard on Adelaide public transport.",
    action: () =>
      Linking.openURL(
        "https://www.adelaidemetro.com.au/tickets-and-fares/concession-eligibility",
      ).catch(() => {}),
    cta: "Check concession eligibility",
    color: "#BF5AF2",
  },
  {
    icon: "map",
    title: "AccessibleAdelaideMap",
    desc: "Community-built map of accessible paths, ramps, toilets and parking across Adelaide.",
    action: () =>
      Linking.openURL(
        "https://www.accessibleaustraliantravel.com.au/south-australia",
      ).catch(() => {}),
    cta: "Explore accessible routes",
    color: "#FF9F0A",
  },
];

const TIP_CARDS = [
  {
    icon: "information-circle" as IconName,
    text: "Always carry your NDIS and Companion Card when using public transport.",
  },
  {
    icon: "megaphone" as IconName,
    text: "Report inaccessible stops or broken ramps to Adelaide Metro on 1300 311 108.",
  },
  {
    icon: "medkit" as IconName,
    text: "For non-emergency ambulance transport, call 1300 360 890 (SA Ambulance Non-Emergency).",
  },
];

export default function TransportScreen() {
  const { colors } = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: { flex: 1, backgroundColor: colors.background },
        intro: {
          paddingHorizontal: Spacing.md,
          paddingTop: Spacing.md,
          paddingBottom: Spacing.sm,
          fontSize: FontSize.sm,
          color: colors.textSecondary,
          lineHeight: 20,
          fontFamily: Fonts.regular,
        },
        card: {
          backgroundColor: colors.surface,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.sm,
          padding: Spacing.md,
          borderRadius: Radius.lg,
          borderWidth: 1,
          borderColor: colors.border,
          flexDirection: "row",
          gap: Spacing.md,
          ...Shadow.sm,
        },
        iconWrap: {
          width: 44,
          height: 44,
          borderRadius: 22,
          alignItems: "center",
          justifyContent: "center",
        },
        cardInfo: { flex: 1 },
        cardTitle: {
          fontSize: FontSize.md,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginBottom: 4,
        },
        cardDesc: {
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.textSecondary,
          marginBottom: Spacing.sm,
          lineHeight: 19,
        },
        ctaBtn: {
          alignSelf: "flex-start",
          paddingHorizontal: Spacing.md,
          paddingVertical: 8,
          borderRadius: Radius.md,
          borderWidth: 1.5,
          minHeight: MIN_TOUCH_TARGET - 8,
          justifyContent: "center",
        },
        ctaText: { fontFamily: Fonts.semibold, fontSize: FontSize.sm },
        sectionTitle: {
          fontSize: FontSize.lg,
          fontFamily: Fonts.bold,
          color: colors.text,
          marginHorizontal: Spacing.md,
          marginTop: Spacing.lg,
          marginBottom: Spacing.sm,
        },
        tipCard: {
          backgroundColor: colors.primaryLight,
          marginHorizontal: Spacing.md,
          marginBottom: Spacing.xs,
          padding: Spacing.md,
          borderRadius: Radius.md,
          flexDirection: "row",
          gap: Spacing.sm,
          alignItems: "flex-start",
        },
        tipText: {
          flex: 1,
          fontSize: FontSize.sm,
          fontFamily: Fonts.regular,
          color: colors.text,
          lineHeight: 18,
        },
        footer: { height: 140 },
      }),
    [colors],
  );

  return (
    <SafeAreaView style={styles.container} edges={["bottom"]}>
      <NavBar title="Transport & Access" />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 120 }}
      >
        <Text style={styles.intro} maxFontSizeMultiplier={1.4}>
          Transport and access resources for people with disability in South
          Australia. Many of these supports can be funded through your NDIS
          plan.
        </Text>

        <Text
          style={styles.sectionTitle}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Transport Resources
        </Text>
        {RESOURCES.map((r) => (
          <View key={r.title} style={styles.card}>
            <View
              style={[styles.iconWrap, { backgroundColor: r.color + "1A" }]}
            >
              <Ionicons name={r.icon} size={22} color={r.color} />
            </View>
            <View style={styles.cardInfo}>
              <Text style={styles.cardTitle} maxFontSizeMultiplier={1.3}>
                {r.title}
              </Text>
              <Text style={styles.cardDesc} maxFontSizeMultiplier={1.4}>
                {r.desc}
              </Text>
              <TouchableOpacity
                style={[styles.ctaBtn, { borderColor: r.color }]}
                onPress={r.action}
                accessibilityRole="link"
                accessibilityLabel={r.cta}
                accessibilityHint={`Opens information about ${r.title}`}
              >
                <Text
                  style={[styles.ctaText, { color: r.color }]}
                  maxFontSizeMultiplier={MaxFontScale.body}
                >
                  {r.cta}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}

        <Text
          style={styles.sectionTitle}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          Quick Tips
        </Text>
        {TIP_CARDS.map((t, i) => (
          <View
            key={i}
            style={styles.tipCard}
            accessible
            accessibilityLabel={t.text}
          >
            <Ionicons
              name={t.icon}
              size={18}
              color={colors.primary}
              style={{ marginTop: 1 }}
            />
            <Text style={styles.tipText} maxFontSizeMultiplier={1.4}>
              {t.text}
            </Text>
          </View>
        ))}

        <View style={styles.footer} />
      </ScrollView>
    </SafeAreaView>
  );
}
