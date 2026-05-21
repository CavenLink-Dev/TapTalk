/**
 * app/(aac)/paywall.tsx
 *
 * VocaLink paywall — powered by RevenueCat.
 *
 * Flow:
 *   1. App launches -> RevenueCatUI.presentPaywall() is called imperatively OR
 *      this screen is pushed directly via router.push('/(aac)/paywall').
 *   2. Screen fetches the current offering (monthly / yearly / lifetime).
 *   3. User taps a plan -> purchasePackage() -> store updated -> route back.
 *   4. "Restore Purchases" calls restorePurchases().
 *   5. Already-premium users see a confirmation card with Manage Subscription.
 *
 * RevenueCat Paywall UI is used for the native paywall sheet (presentPaywall).
 * This screen is the custom in-app paywall for when we need inline control.
 */

import React, { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useFocusEffect, router } from "expo-router";
import * as Haptics from "expo-haptics";
import RevenueCatUI, { PAYWALL_RESULT } from "react-native-purchases-ui";
import type {
  PurchasesOffering,
  PurchasesPackage,
} from "react-native-purchases";

import {
  Spacing,
  FontSize,
  Radius,
  Fonts,
  MaxFontScale,
  Shadow,
} from "@/constants/theme";
import { useTheme } from "@/lib/theme";
import { toast } from "@/lib/toast";
import { Ionicons } from "@expo/vector-icons";
import NavBar from "@/components/NavBar";
import IOSButton from "@/components/IOSButton";
import { useAppStore } from "@/store/appStore";
import {
  fetchCurrentOffering,
  purchasePackage,
  restorePurchases,
  ENTITLEMENT_PRO,
} from "@/lib/revenuecat";

// ─── Plan display config ──────────────────────────────────────────────────────

interface PlanConfig {
  id: string; // RevenueCat package identifier
  label: string;
  badge: string | null;
  note: string;
}

const PLAN_CONFIG: PlanConfig[] = [
  {
    id: "yearly",
    label: "Yearly",
    badge: "Best Value",
    note: "Billed annually. Cancel anytime.",
  },
  {
    id: "monthly",
    label: "Monthly",
    badge: null,
    note: "Billed monthly. Cancel anytime.",
  },
  {
    id: "lifetime",
    label: "Lifetime",
    badge: "One-time",
    note: "Pay once, own forever.",
  },
];

const FREE_FEATURES = [
  "1 communication board (up to 50 symbols)",
  "20 saved phrases",
  "5 daily routines",
  "Device TTS voices",
  "Emotion check-in (10 entries)",
  "Core AAC communication",
];

const PREMIUM_FEATURES = [
  "Unlimited boards & symbols",
  "Unlimited phrases & routines",
  "Natural AI voices (ElevenLabs)",
  "AI word prediction",
  "Accessible venue finder",
  "Data export (CSV & PDF)",
  "Caregiver analytics",
  "Clinician sharing",
  "Priority support (24 h)",
  "Multi-device sync priority",
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function PaywallScreen() {
  const { colors } = useTheme();

  const isPremium = useAppStore((s) => s.isPremium);
  const refreshPremium = useAppStore((s) => s.refreshPremium);

  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [selectedId, setSelectedId] = useState<string>("yearly");
  const [loading, setLoading] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // Fetch offering once on mount
  useFocusEffect(
    useCallback(() => {
      let mounted = true;
      setLoading(true);
      fetchCurrentOffering()
        .then((o) => {
          if (mounted) {
            setOffering(o);
            setLoading(false);
          }
        })
        .catch(() => {
          if (mounted) setLoading(false);
        });
      return () => {
        mounted = false;
      };
    }, []),
  );

  // Helper: find a package by its identifier
  const findPackage = (id: string): PurchasesPackage | null =>
    offering?.availablePackages.find((p) => p.identifier === id) ?? null;

  // Get the price string for a plan config
  const priceFor = (id: string): string => {
    const pkg = findPackage(id);
    if (!pkg) return "...";
    return pkg.product.priceString;
  };

  // ── Purchase handler ───────────────────────────────────────────────────────
  const handlePurchase = async () => {
    const pkg = findPackage(selectedId);
    if (!pkg) {
      toast.error("Product not found", {
        description: "Please try again or restart the app.",
      });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPurchasing(true);

    const result = await purchasePackage(pkg);
    setPurchasing(false);

    if (result.cancelled) return; // user dismissed — no toast

    if (result.success) {
      await refreshPremium();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success("VocaLink Pro activated!", {
        description: "Thank you. All premium features are now unlocked.",
      });
      router.back();
    } else {
      toast.error("Purchase failed", { description: result.errorMessage });
    }
  };

  // ── Restore handler ────────────────────────────────────────────────────────
  const handleRestore = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRestoring(true);
    const result = await restorePurchases();
    setRestoring(false);

    if (result.success) {
      await refreshPremium();
      if (result.isPremium) {
        toast.success("Purchases restored!", {
          description: "VocaLink Pro is active.",
        });
        router.back();
      } else {
        toast.success("No active subscription found", {
          description:
            "No previous VocaLink Pro purchase was found on this Apple ID.",
        });
      }
    } else {
      toast.error("Restore failed", { description: result.errorMessage });
    }
  };

  // ── Present native RevenueCat paywall (alternative entry) ─────────────────
  const handleNativePaywall = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const result = await RevenueCatUI.presentPaywall({
      displayCloseButton: true,
    });
    if (
      result === PAYWALL_RESULT.PURCHASED ||
      result === PAYWALL_RESULT.RESTORED
    ) {
      await refreshPremium();
      toast.success("VocaLink Pro activated!", {
        description: "All premium features are now unlocked.",
      });
      router.back();
    }
  };

  // ── Already premium ────────────────────────────────────────────────────────
  if (isPremium) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.background }]}
        edges={["bottom"]}
      >
        <NavBar title="VocaLink Pro" onBack={() => router.back()} />
        <View style={styles.premiumContainer}>
          <View
            style={[
              styles.premiumCard,
              { backgroundColor: colors.surface, ...Shadow.md },
            ]}
          >
            <Ionicons
              name="checkmark-circle"
              size={56}
              color={colors.success}
            />
            <Text
              style={[styles.premiumTitle, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.display}
            >
              You are a Pro member
            </Text>
            <Text
              style={[styles.premiumSubtitle, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              All VocaLink Pro features are active on this device.
            </Text>
            <IOSButton
              title="Manage Subscription"
              variant="tinted"
              onPress={() => router.push("/(aac)/customer-center")}
              style={styles.manageBtn}
              accessibilityLabel="Manage your subscription"
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  // ── Loading state ──────────────────────────────────────────────────────────
  if (loading) {
    return (
      <SafeAreaView
        style={[styles.safe, { backgroundColor: colors.background }]}
        edges={["bottom"]}
      >
        <NavBar title="VocaLink Pro" onBack={() => router.back()} />
        <View style={styles.centred}>
          <ActivityIndicator size="large" color={colors.primary} />
          <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
            Loading plans...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  // ── Main paywall ───────────────────────────────────────────────────────────
  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: colors.background }]}
      edges={["bottom"]}
    >
      <NavBar title="VocaLink Pro" onBack={() => router.back()} />

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* ── Hero ── */}
        <View style={styles.hero}>
          <View
            style={[
              styles.heroIcon,
              { backgroundColor: colors.primary + "22" },
            ]}
          >
            <Ionicons name="star" size={36} color={colors.primary} />
          </View>
          <Text
            style={[styles.heroTitle, { color: colors.text }]}
            maxFontSizeMultiplier={MaxFontScale.display}
          >
            Unlock VocaLink Pro
          </Text>
          <Text
            style={[styles.heroSub, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Full AAC power. No limits. Cancel anytime.
          </Text>
        </View>

        {/* ── Plan selector ── */}
        <View style={styles.plansSection}>
          {PLAN_CONFIG.map((plan) => {
            const isSelected = selectedId === plan.id;
            const price = priceFor(plan.id);
            return (
              <Pressable
                key={plan.id}
                style={({ pressed }) => [
                  styles.planCard,
                  {
                    backgroundColor: isSelected
                      ? colors.primary + "15"
                      : colors.surface,
                    borderColor: isSelected ? colors.primary : colors.border,
                    opacity: pressed ? 0.82 : 1,
                    ...Shadow.sm,
                  },
                ]}
                onPress={() => {
                  Haptics.selectionAsync();
                  setSelectedId(plan.id);
                }}
                accessibilityRole="radio"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${plan.label} plan, ${price}${plan.badge ? ", " + plan.badge : ""}`}
              >
                {/* Selection indicator */}
                <View
                  style={[
                    styles.radioOuter,
                    {
                      borderColor: isSelected ? colors.primary : colors.border,
                    },
                  ]}
                >
                  {isSelected && (
                    <View
                      style={[
                        styles.radioInner,
                        { backgroundColor: colors.primary },
                      ]}
                    />
                  )}
                </View>

                {/* Plan info */}
                <View style={styles.planInfo}>
                  <View style={styles.planRow}>
                    <Text
                      style={[styles.planLabel, { color: colors.text }]}
                      maxFontSizeMultiplier={MaxFontScale.body}
                    >
                      {plan.label}
                    </Text>
                    {plan.badge && (
                      <View
                        style={[
                          styles.badge,
                          { backgroundColor: colors.secondary + "22" },
                        ]}
                      >
                        <Text
                          style={[
                            styles.badgeText,
                            { color: colors.secondary },
                          ]}
                        >
                          {plan.badge}
                        </Text>
                      </View>
                    )}
                  </View>
                  <Text
                    style={[
                      styles.planPrice,
                      { color: isSelected ? colors.primary : colors.text },
                    ]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {price}
                  </Text>
                  <Text
                    style={[styles.planNote, { color: colors.textMuted }]}
                    maxFontSizeMultiplier={MaxFontScale.compact}
                  >
                    {plan.note}
                  </Text>
                </View>
              </Pressable>
            );
          })}
        </View>

        {/* ── Feature comparison ── */}
        <View style={styles.featuresSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>
            What you get with Pro
          </Text>
          {PREMIUM_FEATURES.map((f) => (
            <View key={f} style={styles.featureRow}>
              <Ionicons
                name="checkmark-circle"
                size={18}
                color={colors.success}
              />
              <Text
                style={[styles.featureText, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {f}
              </Text>
            </View>
          ))}

          <Text
            style={[
              styles.sectionTitle,
              { color: colors.textSecondary, marginTop: Spacing.lg },
            ]}
          >
            Free plan includes
          </Text>
          {FREE_FEATURES.map((f) => (
            <View key={f} style={styles.featureRow}>
              <Ionicons
                name="remove-circle-outline"
                size={18}
                color={colors.textMuted}
              />
              <Text
                style={[styles.featureText, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {f}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Legal ── */}
        <Text style={[styles.legal, { color: colors.textMuted }]}>
          Payment will be charged to your Apple ID. Subscriptions automatically
          renew unless cancelled at least 24 hours before the end of the current
          period. Manage in Settings.
        </Text>
      </ScrollView>

      {/* ── Sticky CTA footer ── */}
      <View
        style={[
          styles.footer,
          {
            backgroundColor: colors.background,
            borderTopColor: colors.separator,
          },
        ]}
      >
        <IOSButton
          title={
            purchasing
              ? "Processing..."
              : `Start ${PLAN_CONFIG.find((p) => p.id === selectedId)?.label ?? ""} Plan`
          }
          variant="filled"
          onPress={handlePurchase}
          disabled={purchasing || restoring || !offering}
          style={styles.ctaBtn}
          accessibilityLabel="Purchase selected plan"
          accessibilityHint="Initiates in-app purchase via App Store"
        />

        <View style={styles.footerLinks}>
          <Pressable
            onPress={handleRestore}
            disabled={restoring || purchasing}
            accessibilityRole="button"
            accessibilityLabel="Restore previous purchases"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={[styles.footerLink, { color: colors.primary }]}>
              {restoring ? "Restoring..." : "Restore Purchases"}
            </Text>
          </Pressable>

          <Text style={[styles.footerDot, { color: colors.textMuted }]}>
            {" "}
            ·{" "}
          </Text>

          <Pressable
            onPress={() => router.push("/(aac)/privacy-policy")}
            accessibilityRole="link"
            accessibilityLabel="Privacy Policy"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={[styles.footerLink, { color: colors.primary }]}>
              Privacy
            </Text>
          </Pressable>

          <Text style={[styles.footerDot, { color: colors.textMuted }]}>
            {" "}
            ·{" "}
          </Text>

          <Pressable
            onPress={handleNativePaywall}
            accessibilityRole="button"
            accessibilityLabel="Open RevenueCat native paywall"
            style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
          >
            <Text style={[styles.footerLink, { color: colors.primary }]}>
              More options
            </Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { padding: Spacing.lg, paddingBottom: 200 },

  centred: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.md,
  },
  loadingText: { fontSize: FontSize.callout, fontFamily: Fonts.regular },

  // Premium already-active
  premiumContainer: { flex: 1, padding: Spacing.lg, justifyContent: "center" },
  premiumCard: {
    borderRadius: Radius.lg,
    padding: Spacing.xl,
    alignItems: "center",
    gap: Spacing.md,
  },
  premiumTitle: {
    fontSize: FontSize.title2,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  premiumSubtitle: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: "center",
  },
  manageBtn: { marginTop: Spacing.sm, width: "100%" },

  // Hero
  hero: { alignItems: "center", marginBottom: Spacing.xl },
  heroIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: Spacing.md,
  },
  heroTitle: {
    fontSize: FontSize.title2,
    fontFamily: Fonts.bold,
    textAlign: "center",
  },
  heroSub: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: "center",
    marginTop: Spacing.xs,
  },

  // Plans
  plansSection: { gap: Spacing.sm, marginBottom: Spacing.xl },
  planCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.lg,
    borderWidth: 1.5,
    padding: Spacing.md,
    gap: Spacing.md,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  radioInner: { width: 12, height: 12, borderRadius: 6 },
  planInfo: { flex: 1, gap: 2 },
  planRow: { flexDirection: "row", alignItems: "center", gap: Spacing.xs },
  planLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },
  planPrice: { fontSize: FontSize.body, fontFamily: Fonts.bold },
  planNote: { fontSize: FontSize.caption1, fontFamily: Fonts.regular },
  badge: { borderRadius: Radius.sm, paddingHorizontal: 6, paddingVertical: 2 },
  badgeText: { fontSize: FontSize.caption1, fontFamily: Fonts.semibold },

  // Features
  featuresSection: { marginBottom: Spacing.xl },
  sectionTitle: {
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.semibold,
    marginBottom: Spacing.sm,
  },
  featureRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
    marginBottom: Spacing.xs,
  },
  featureText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    flex: 1,
  },

  // Legal
  legal: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: 16,
  },

  // Footer
  footer: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
    gap: Spacing.sm,
  },
  ctaBtn: { width: "100%" },
  footerLinks: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    flexWrap: "wrap",
  },
  footerLink: { fontSize: FontSize.footnote, fontFamily: Fonts.medium },
  footerDot: { fontSize: FontSize.footnote },
});
