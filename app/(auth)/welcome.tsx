/**
 * TapTalk landing screen.
 * Native Expo translation of the exported landing design.
 */
import AuthBackground from '@/components/AuthBackground';
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React from 'react';
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Feature = {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  tint: string;
};

const FEATURES: Feature[] = [
  {
    icon: 'chatbubbles-outline',
    title: 'AAC that travels with you',
    body: 'Picture boards, phrases, routines, and communication tools stay together.',
    tint: '#0A84FF',
  },
  {
    icon: 'people-outline',
    title: 'Care teams connected',
    body: 'Support workers, guardians, businesses, and practitioners land in the right space.',
    tint: '#BF5AF2',
  },
  {
    icon: 'shield-checkmark-outline',
    title: 'NDIS ready',
    body: 'Consent, reports, documentation, and privacy controls are designed for Australian care.',
    tint: '#30D158',
  },
];

export default function WelcomeScreen() {
  const { colors } = useTheme();

  const openSignup = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    router.push('/(auth)/register');
  };

  const openSignin = () => {
    Haptics.selectionAsync();
    router.push('/(auth)/login');
  };

  return (
    <View style={styles.root}>
      <AuthBackground variant="mesh" />
      <View style={styles.blackVeil} />

      <SafeAreaView style={styles.safe}>
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.hero}>
            <View style={[styles.brandMark, Shadow.lg]}>
              <Ionicons name="sparkles" size={34} color="#111318" />
            </View>

            <Text style={styles.wordmark} accessibilityRole="header">
              Tap
              <Text style={styles.wordmarkAccent}>Talk</Text>
            </Text>

            <Text style={styles.eyebrow}>Where All Is Connected</Text>
            <Text style={styles.bodyCopy}>
              TapTalk connects AAC, NDIS care teams, support workers, businesses,
              and practitioners in one secure mobile app.
            </Text>

            <View style={styles.featureRail}>
              {FEATURES.map((feature) => (
                <View key={feature.title} style={styles.featureCard}>
                  <View style={[styles.featureIcon, { backgroundColor: feature.tint + '24' }]}>
                    <Ionicons name={feature.icon} size={21} color={feature.tint} />
                  </View>
                  <Text style={styles.featureTitle}>{feature.title}</Text>
                  <Text style={styles.featureBody}>{feature.body}</Text>
                </View>
              ))}
            </View>

            <View style={styles.compliancePill}>
              <View style={styles.statusDot} />
              <Text style={styles.complianceText}>NDIS Compliant</Text>
            </View>
          </View>

          <View style={styles.ctaDock}>
            {Platform.OS === 'ios' ? (
              <BlurView
                intensity={36}
                tint="systemUltraThinMaterialDark"
                style={StyleSheet.absoluteFill}
              />
            ) : null}
            <TouchableOpacity
              onPress={openSignup}
              activeOpacity={0.86}
              style={styles.primaryButton}
              accessibilityRole="button"
              accessibilityLabel="Get started with TapTalk"
            >
              <Text style={styles.primaryButtonText}>Get Started</Text>
              <Ionicons name="arrow-forward" size={19} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={openSignin}
              activeOpacity={0.86}
              style={styles.secondaryButton}
              accessibilityRole="button"
              accessibilityLabel="Sign in to an existing TapTalk account"
            >
              <Text style={styles.secondaryButtonText}>I already have an account</Text>
            </TouchableOpacity>

            <Text style={[styles.legal, { color: colors.textMuted }]}>
              By continuing you agree to our Terms and Privacy Policy.
              {'\n'}Australian Privacy Act 1988.
            </Text>
          </View>
        </ScrollView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#000000',
  },
  blackVeil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.64)',
  },
  safe: {
    flex: 1,
  },
  scroll: {
    flexGrow: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingTop: Spacing.sm,
  },
  brandMark: {
    width: 78,
    height: 78,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    marginBottom: Spacing.sm,
  },
  wordmark: {
    color: '#FFFFFF',
    fontFamily: Fonts.heavy,
    fontSize: 64,
    letterSpacing: -2.4,
    lineHeight: 70,
    textAlign: 'center',
  },
  wordmarkAccent: {
    color: '#8FD3FF',
  },
  eyebrow: {
    color: '#0A84FF',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
    letterSpacing: -0.08,
  },
  bodyCopy: {
    color: 'rgba(235,235,245,0.68)',
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: 22,
    maxWidth: 340,
    textAlign: 'center',
  },
  featureRail: {
    width: '100%',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  featureCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: Radius.lg,
    backgroundColor: 'rgba(255,255,255,0.055)',
    padding: Spacing.md,
  },
  featureIcon: {
    width: 38,
    height: 38,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.sm,
  },
  featureTitle: {
    color: '#FFFFFF',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    marginBottom: 4,
  },
  featureBody: {
    color: 'rgba(235,235,245,0.62)',
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: 19,
  },
  compliancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(48,209,88,0.34)',
    borderRadius: 999,
    backgroundColor: 'rgba(48,209,88,0.12)',
    paddingHorizontal: 12,
    paddingVertical: 5,
    marginTop: Spacing.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#30D158',
  },
  complianceText: {
    color: '#30D158',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xs,
  },
  ctaDock: {
    overflow: 'hidden',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.10)',
    borderRadius: 22,
    backgroundColor: 'rgba(255,255,255,0.06)',
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  primaryButton: {
    minHeight: 54,
    borderRadius: 15,
    backgroundColor: '#0A84FF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
  },
  secondaryButton: {
    minHeight: 54,
    borderRadius: 15,
    backgroundColor: 'rgba(118,118,128,0.28)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryButtonText: {
    color: '#FFFFFF',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
  },
  legal: {
    textAlign: 'center',
    fontFamily: Fonts.regular,
    fontSize: FontSize.xs,
    lineHeight: 17,
    marginTop: 2,
  },
});
