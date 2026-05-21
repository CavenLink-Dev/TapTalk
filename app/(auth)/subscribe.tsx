/**
 * app/(auth)/subscribe.tsx
 *
 * Onboarding paywall — shown to every new user after the appearance picker.
 *
 * Design goals:
 *  • Gorgeous iOS-native full-screen paywall with AuthBackground.
 *  • 7-day free trial prominent at the top.
 *  • Three plans: Yearly (pre-selected, best value), Monthly, Lifetime.
 *  • Prices from RevenueCat / App Store Connect live.
 *  • Sticky CTA: "Start 7-day Free Trial" -> selects plan, starts trial.
 *  • X dismiss button (top-right) skips to home — for dev testing.
 *    In production you can remove or gate this.
 *  • Zero emoji, zero hardcoded colors, zero any.
 */

import AuthBackground from '@/components/AuthBackground';
import {
  Fonts,
  FontSize,
  MaxFontScale,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import { Spring, Duration } from '@/constants/motion';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';
import { toast } from '@/lib/toast';
import {
  fetchCurrentOffering,
  purchasePackage,
  restorePurchases,
} from '@/lib/revenuecat';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { PurchasesOffering, PurchasesPackage } from 'react-native-purchases';

// ─── Plan config ──────────────────────────────────────────────────────────────

interface PlanOption {
  id: string;
  label: string;
  period: string | null; // null = one-time
  badge: string | null;
  trialNote: string | null; // null = no trial (lifetime)
}

const PLANS: PlanOption[] = [
  {
    id: 'yearly',
    label: 'Yearly',
    period: 'per year',
    badge: 'Best Value',
    trialNote: '7 days free, then',
  },
  {
    id: 'monthly',
    label: 'Monthly',
    period: 'per month',
    badge: null,
    trialNote: '7 days free, then',
  },
  {
    id: 'lifetime',
    label: 'Lifetime',
    period: null,
    badge: 'Single payment',
    trialNote: null,
  },
];

const PRO_FEATURES = [
  { icon: 'infinite-outline', text: 'Unlimited boards, symbols, and phrases' },
  { icon: 'mic-outline', text: 'Natural AI voices powered by ElevenLabs' },
  { icon: 'bulb-outline', text: 'AI word prediction' },
  { icon: 'people-outline', text: 'Caregiver analytics and sharing' },
  { icon: 'document-text-outline', text: 'Export your data as CSV or PDF' },
  { icon: 'shield-checkmark-outline', text: 'Priority support within 24 hours' },
];

// ─── Component ────────────────────────────────────────────────────────────────

export default function SubscribeScreen() {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const refreshPremium = useAppStore((s) => s.refreshPremium);

  const [selectedId, setSelectedId] = useState('yearly');
  const [offering, setOffering] = useState<PurchasesOffering | null>(null);
  const [loadingOffering, setLoadingOffering] = useState(true);
  const [purchasing, setPurchasing] = useState(false);
  const [restoring, setRestoring] = useState(false);

  // Entrance animation
  const opacity = useRef(new Animated.Value(0)).current;
  const translateY = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    if (reduceMotion) { opacity.setValue(1); translateY.setValue(0); return; }
    Animated.parallel([
      Animated.timing(opacity,     { toValue: 1, duration: Duration.medium, useNativeDriver: true }),
      Animated.spring(translateY,  { toValue: 0, useNativeDriver: true, ...Spring.smooth }),
    ]).start();
  }, [reduceMotion]);

  // Fetch offering on mount
  useEffect(() => {
    let mounted = true;
    fetchCurrentOffering().then((o) => {
      if (mounted) { setOffering(o); setLoadingOffering(false); }
    }).catch(() => { if (mounted) setLoadingOffering(false); });
    return () => { mounted = false; };
  }, []);

  const findPackage = (id: string): PurchasesPackage | null =>
    offering?.availablePackages.find((p) => p.identifier === id) ?? null;

  const priceFor = (id: string): string => {
    const pkg = findPackage(id);
    return pkg?.product.priceString ?? '…';
  };

  // ── Navigate to the success screen (skip / after purchase) ──────────────
  const goHome = useCallback(() => router.replace('/(auth)/welcome-aboard'), []);

  // ── Dismiss (X) ───────────────────────────────────────────────────────────
  const handleDismiss = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    goHome();
  };

  // ── Plan tap ──────────────────────────────────────────────────────────────
  const handleSelectPlan = (id: string) => {
    Haptics.selectionAsync();
    setSelectedId(id);
  };

  // ── Subscribe / start trial ───────────────────────────────────────────────
  const handleSubscribe = async () => {
    const pkg = findPackage(selectedId);
    if (!pkg) {
      toast.error('Plans unavailable', { description: 'Please check your internet connection and try again.' });
      return;
    }

    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setPurchasing(true);
    const result = await purchasePackage(pkg);
    setPurchasing(false);

    if (result.cancelled) return; // user dismissed payment sheet — no toast

    if (result.success) {
      await refreshPremium();
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      toast.success('Welcome to VocaLink Pro', {
        description: 'Your free trial has started.',
      });
      router.replace('/(auth)/welcome-aboard');
    } else {
      toast.error('Purchase failed', { description: result.errorMessage });
    }
  };

  // ── Restore ───────────────────────────────────────────────────────────────
  const handleRestore = async () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    setRestoring(true);
    const result = await restorePurchases();
    setRestoring(false);

    if (result.success) {
      await refreshPremium();
      if (result.isPremium) {
        toast.success('Subscription restored!', { description: 'VocaLink Pro is active.' });
        goHome();
      } else {
        toast.success('No active subscription found', {
          description: 'We could not find a previous purchase on this Apple ID.',
        });
      }
    } else {
      toast.error('Restore failed', { description: result.errorMessage });
    }
  };

  // ── Render ────────────────────────────────────────────────────────────────
  const selectedPlan = PLANS.find((p) => p.id === selectedId) ?? PLANS[0];
  const ctaLabel = purchasing
    ? 'Processing'
    : selectedPlan.trialNote
      ? 'Start Free Trial'
      : `Get ${selectedPlan.label} Access`;

  return (
    <View style={styles.root}>
      <AuthBackground />
      <SafeAreaView style={styles.safe}>
        {/* X dismiss */}
        <Pressable
          style={({ pressed }) => [styles.closeBtn, { opacity: pressed ? 0.7 : 1 }]}
          onPress={handleDismiss}
          accessibilityRole="button"
          accessibilityLabel="Skip for now"
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <View style={[styles.closePill, { backgroundColor: colors.surface + 'CC' }]}>
            <Ionicons name="close" size={18} color={colors.text} />
          </View>
        </Pressable>

        <Animated.View style={[styles.content, { opacity, transform: [{ translateY }] }]}>
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
            bounces={false}
          >
            {/* ── Hero ── */}
            <View style={styles.hero}>
              <View style={[styles.heroIcon, { backgroundColor: colors.primary + '22' }]}>
                <Ionicons name="star" size={40} color={colors.primary} />
              </View>

              <Text
                style={[styles.heroEyebrow, { color: colors.primary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                VocaLink Pro
              </Text>

              <Text
                style={[styles.heroTitle, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.display}
              >
                Start your free trial
              </Text>

              <View style={[styles.trialBadge, { backgroundColor: colors.success + '22', borderColor: colors.success + '55' }]}>
                <Ionicons name="gift-outline" size={15} color={colors.success} />
                <Text
                  style={[styles.trialBadgeText, { color: colors.success }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  7 days free. Cancel anytime.
                </Text>
              </View>
            </View>

            {/* ── Features ── */}
            <View style={[styles.featureCard, { backgroundColor: colors.surface + 'CC' }]}>
              {PRO_FEATURES.map((f) => (
                <View key={f.icon} style={styles.featureRow}>
                  <View style={[styles.featureIconWrap, { backgroundColor: colors.primary + '18' }]}>
                    <Ionicons name={f.icon as 'star'} size={17} color={colors.primary} />
                  </View>
                  <Text
                    style={[styles.featureText, { color: colors.text }]}
                    maxFontSizeMultiplier={MaxFontScale.body}
                  >
                    {f.text}
                  </Text>
                </View>
              ))}
            </View>

            {/* ── Plan selector ── */}
            <View style={styles.plansSection}>
              {loadingOffering ? (
                <View style={styles.loadingRow}>
                  <ActivityIndicator color={colors.primary} />
                  <Text style={[styles.loadingText, { color: colors.textSecondary }]}>
                    Loading plans...
                  </Text>
                </View>
              ) : (
                PLANS.map((plan) => {
                  const isSelected = selectedId === plan.id;
                  const price = priceFor(plan.id);
                  return (
                    <Pressable
                      key={plan.id}
                      style={({ pressed }) => [
                        styles.planCard,
                        {
                          backgroundColor: isSelected
                            ? colors.primary + '18'
                            : colors.surface + 'AA',
                          borderColor: isSelected ? colors.primary : colors.border,
                          opacity: pressed ? 0.82 : 1,
                          ...Shadow.sm,
                        },
                      ]}
                      onPress={() => handleSelectPlan(plan.id)}
                      accessibilityRole="radio"
                      accessibilityState={{ selected: isSelected }}
                      accessibilityLabel={`${plan.label} plan, ${price}${plan.period ? ' ' + plan.period : ''}${plan.badge ? ', ' + plan.badge : ''}`}
                    >
                      {/* Radio */}
                      <View style={[styles.radio, { borderColor: isSelected ? colors.primary : colors.textMuted }]}>
                        {isSelected && <View style={[styles.radioFill, { backgroundColor: colors.primary }]} />}
                      </View>

                      {/* Info */}
                      <View style={styles.planMeta}>
                        <View style={styles.planTopRow}>
                          <Text style={[styles.planLabel, { color: colors.text }]} maxFontSizeMultiplier={MaxFontScale.body}>
                            {plan.label}
                          </Text>
                          {plan.badge && (
                            <View style={[styles.badge, { backgroundColor: isSelected ? colors.primary + '25' : colors.surface }]}>
                              <Text style={[styles.badgeText, { color: isSelected ? colors.primary : colors.textSecondary }]}>
                                {plan.badge}
                              </Text>
                            </View>
                          )}
                        </View>

                        <View style={styles.planPriceRow}>
                          {plan.trialNote && (
                            <Text style={[styles.planTrial, { color: colors.textMuted }]} maxFontSizeMultiplier={MaxFontScale.compact}>
                              {plan.trialNote}{' '}
                            </Text>
                          )}
                          <Text style={[styles.planPrice, { color: isSelected ? colors.primary : colors.text }]} maxFontSizeMultiplier={MaxFontScale.body}>
                            {price}
                          </Text>
                          {plan.period && (
                            <Text style={[styles.planPeriod, { color: colors.textMuted }]} maxFontSizeMultiplier={MaxFontScale.compact}>
                              {' '}{plan.period}
                            </Text>
                          )}
                        </View>
                      </View>
                    </Pressable>
                  );
                })
              )}
            </View>

            {/* ── Legal ── */}
            <Text style={[styles.legal, { color: colors.textMuted }]}>
              Free trial automatically converts to a paid subscription unless cancelled at least 24 hours before the end of the trial period. Payment charged to your Apple ID. Manage or cancel in Settings {'>'} Apple ID {'>'} Subscriptions.
            </Text>

            <View style={styles.footerLinks}>
              <Pressable
                onPress={handleRestore}
                disabled={restoring || purchasing}
                accessibilityRole="button"
                accessibilityLabel="Restore previous purchases"
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <Text style={[styles.footerLink, { color: colors.primary }]}>
                  {restoring ? 'Restoring...' : 'Restore Purchases'}
                </Text>
              </Pressable>
              <Text style={[styles.footerDot, { color: colors.textMuted }]}> · </Text>
              <Pressable
                onPress={() => router.push('/(aac)/privacy-policy')}
                accessibilityRole="link"
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <Text style={[styles.footerLink, { color: colors.primary }]}>Privacy</Text>
              </Pressable>
              <Text style={[styles.footerDot, { color: colors.textMuted }]}> · </Text>
              <Pressable
                onPress={() => router.push('/(aac)/terms')}
                accessibilityRole="link"
                style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
              >
                <Text style={[styles.footerLink, { color: colors.primary }]}>Terms</Text>
              </Pressable>
            </View>

            {/* Bottom padding for CTA */}
            <View style={{ height: 110 }} />
          </ScrollView>
        </Animated.View>

        {/* ── Sticky CTA ── */}
        <View style={[styles.ctaContainer, { backgroundColor: colors.background + 'E8', borderTopColor: colors.separator }]}>
          <Pressable
            style={({ pressed }) => [
              styles.ctaBtn,
              {
                backgroundColor: purchasing || restoring ? colors.border : colors.primary,
                opacity: pressed ? 0.88 : 1,
              },
            ]}
            onPress={handleSubscribe}
            disabled={purchasing || restoring || loadingOffering}
            accessibilityRole="button"
            accessibilityLabel={ctaLabel}
            accessibilityHint="Initiates the in app purchase via App Store"
          >
            {purchasing ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text style={styles.ctaText} maxFontSizeMultiplier={MaxFontScale.body}>
                {ctaLabel}
              </Text>
            )}
          </Pressable>

          <Text style={[styles.ctaSub, { color: colors.textMuted }]} maxFontSizeMultiplier={MaxFontScale.compact}>
            {selectedPlan.trialNote
              ? 'No charge until your trial ends. Cancel anytime.'
              : 'Single payment. No subscription.'}
          </Text>
        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  content: { flex: 1 },
  scroll:  { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xs },

  // Close
  closeBtn:  { position: 'absolute', top: 56, right: Spacing.lg, zIndex: 10 },
  closePill: {
    width: 34, height: 34, borderRadius: 17,
    alignItems: 'center', justifyContent: 'center',
    ...Shadow.sm,
  },

  // Hero
  hero: { alignItems: 'center', paddingTop: Spacing.lg, paddingBottom: Spacing.xl },
  heroIcon: {
    width: 80, height: 80, borderRadius: 40,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  heroEyebrow: {
    fontSize: FontSize.footnote, fontFamily: Fonts.semibold,
    letterSpacing: 1.4, textTransform: 'uppercase', marginBottom: 4,
  },
  heroTitle: {
    fontSize: 32, fontFamily: Fonts.bold,
    textAlign: 'center', marginBottom: Spacing.md,
  },
  trialBadge: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    borderRadius: Radius.full, borderWidth: 1,
    paddingHorizontal: Spacing.md, paddingVertical: 6,
  },
  trialBadgeText: { fontSize: FontSize.footnote, fontFamily: Fonts.semibold },

  // Features
  featureCard: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    gap: 10,
    marginBottom: Spacing.lg,
  },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  featureIconWrap: {
    width: 32, height: 32, borderRadius: Radius.sm,
    alignItems: 'center', justifyContent: 'center',
  },
  featureText: { fontSize: FontSize.callout, fontFamily: Fonts.regular, flex: 1 },

  // Plans
  plansSection: { gap: Spacing.sm, marginBottom: Spacing.lg },
  loadingRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, justifyContent: 'center', padding: Spacing.md },
  loadingText: { fontSize: FontSize.callout, fontFamily: Fonts.regular },
  planCard: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: Radius.lg, borderWidth: 1.5,
    padding: Spacing.md, gap: Spacing.sm,
  },
  radio: {
    width: 22, height: 22, borderRadius: 11, borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
  },
  radioFill: { width: 12, height: 12, borderRadius: 6 },
  planMeta: { flex: 1, gap: 3 },
  planTopRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.xs },
  planLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },
  badge: { borderRadius: Radius.sm, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontSize: FontSize.caption1, fontFamily: Fonts.semibold },
  planPriceRow: { flexDirection: 'row', alignItems: 'baseline' },
  planTrial: { fontSize: FontSize.caption1, fontFamily: Fonts.regular },
  planPrice: { fontSize: FontSize.callout, fontFamily: Fonts.bold },
  planPeriod: { fontSize: FontSize.caption1, fontFamily: Fonts.regular },

  // Legal
  legal: {
    fontSize: FontSize.caption1, fontFamily: Fonts.regular,
    textAlign: 'center', lineHeight: 16, marginBottom: Spacing.sm,
  },
  footerLinks: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center', flexWrap: 'wrap',
    marginBottom: Spacing.lg,
  },
  footerLink: { fontSize: FontSize.footnote, fontFamily: Fonts.medium },
  footerDot:  { fontSize: FontSize.footnote },

  // CTA
  ctaContainer: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md, paddingBottom: Platform.OS === 'ios' ? 34 : Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  ctaBtn: {
    height: MIN_TOUCH_TARGET + 8,
    borderRadius: Radius.full,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.xs,
    ...Shadow.md,
  },
  ctaText: { color: '#FFFFFF', fontSize: FontSize.callout, fontFamily: Fonts.bold },
  ctaSub:  { fontSize: FontSize.caption1, fontFamily: Fonts.regular, textAlign: 'center' },
});
