/**
 * (auth)/welcome-aboard.tsx
 *
 * Final celebratory screen shown after the user finishes the onboarding
 * journey (or skips the paywall). Acts as a clean handoff into the
 * main app, congratulating them and giving a single primary action.
 *
 * Visual language strictly matches the rest of the auth flow.
 * No emojis and no dashes in copy.
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import AuthBackground from '@/components/AuthBackground';
import IOSButton from '@/components/IOSButton';
import IOSPressable from '@/components/IOSPressable';
import { Duration, Spring } from '@/constants/motion';
import {
  Fonts,
  FontSize,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';
import { useAppStore } from '@/store/appStore';

const { width: SW } = Dimensions.get('window');

// A small set of confetti orbs that bloom outward from the tick badge.
interface ConfettiDef {
  angle: number;
  radius: number;
  color: string;
  size: number;
}

const CONFETTI: ConfettiDef[] = [
  { angle: 12,  radius: 110, color: '#2541E6', size: 9 },
  { angle: 58,  radius: 124, color: '#FF9F0A', size: 7 },
  { angle: 110, radius: 118, color: '#30D158', size: 10 },
  { angle: 158, radius: 128, color: '#BF5AF2', size: 6 },
  { angle: 200, radius: 116, color: '#FF375F', size: 8 },
  { angle: 248, radius: 130, color: '#0A84FF', size: 7 },
  { angle: 298, radius: 120, color: '#FFCC00', size: 9 },
  { angle: 340, radius: 126, color: '#5E5CE6', size: 6 },
];

export default function WelcomeAboardScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const isDark = scheme === 'dark';
  const profile = useAppStore((s) => s.profile);

  const firstName = useMemo(() => {
    const full = profile?.full_name ?? '';
    return full.trim().split(/\s+/)[0] || '';
  }, [profile?.full_name]);

  // Entrance.
  const badgeScale = useRef(new Animated.Value(0.4)).current;
  const badgeOpacity = useRef(new Animated.Value(0)).current;
  const titleY = useRef(new Animated.Value(20)).current;
  const titleOpacity = useRef(new Animated.Value(0)).current;
  const subY = useRef(new Animated.Value(16)).current;
  const subOpacity = useRef(new Animated.Value(0)).current;
  const dockY = useRef(new Animated.Value(24)).current;
  const dockOpacity = useRef(new Animated.Value(0)).current;
  const confettiOpacities = useRef(CONFETTI.map(() => new Animated.Value(0))).current;
  const confettiScale = useRef(new Animated.Value(0)).current;

  // Ambient idle pulse on the badge.
  const idle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduceMotion) {
      badgeScale.setValue(1); badgeOpacity.setValue(1);
      titleY.setValue(0); titleOpacity.setValue(1);
      subY.setValue(0); subOpacity.setValue(1);
      dockY.setValue(0); dockOpacity.setValue(1);
      confettiOpacities.forEach((v) => v.setValue(0.85));
      confettiScale.setValue(1);
      return;
    }

    Animated.sequence([
      // Badge springs in.
      Animated.parallel([
        Animated.spring(badgeScale, { toValue: 1, useNativeDriver: true, ...Spring.bouncy }),
        Animated.timing(badgeOpacity, { toValue: 1, duration: Duration.medium, useNativeDriver: true }),
      ]),
      // Confetti orbs bloom out.
      Animated.parallel([
        Animated.timing(confettiScale, {
          toValue: 1,
          duration: 560,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.stagger(
          40,
          confettiOpacities.map((v) =>
            Animated.sequence([
              Animated.timing(v, { toValue: 0.9, duration: 220, useNativeDriver: true }),
              Animated.timing(v, { toValue: 0.55, duration: 380, useNativeDriver: true }),
            ]),
          ),
        ),
      ]),
      Animated.parallel([
        Animated.spring(titleY, { toValue: 0, useNativeDriver: true, ...Spring.smooth }),
        Animated.timing(titleOpacity, { toValue: 1, duration: Duration.slow, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(subY, { toValue: 0, useNativeDriver: true, ...Spring.smooth }),
        Animated.timing(subOpacity, { toValue: 1, duration: Duration.slow, useNativeDriver: true }),
      ]),
      Animated.parallel([
        Animated.spring(dockY, { toValue: 0, useNativeDriver: true, ...Spring.smooth }),
        Animated.timing(dockOpacity, { toValue: 1, duration: Duration.slow, useNativeDriver: true }),
      ]),
    ]).start();

    // Subtle continuous idle pulse on the badge.
    const idleLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(idle, { toValue: 1, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(idle, { toValue: 0, duration: 2600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ]),
    );
    idleLoop.start();
    return () => idleLoop.stop();
  }, [reduceMotion, badgeScale, badgeOpacity, titleY, titleOpacity, subY, subOpacity, dockY, dockOpacity, confettiScale, confettiOpacities, idle]);

  const goHome = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    useAppStore.getState().setPendingTour(true);
    router.replace('/');
  };

  const goTour = () => {
    Haptics.selectionAsync();
    useAppStore.getState().setPendingTour(true);
    router.replace('/');
  };

  // Surfaces.
  const dockBg = isDark ? 'rgba(15,23,35,0.92)' : 'rgba(255,255,255,0.92)';
  const separator = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.16)';

  const idleScale = idle.interpolate({ inputRange: [0, 1], outputRange: [1, 1.035] });

  return (
    <View style={styles.root}>
      <AuthBackground variant={useAppStore.getState().authBackgroundVariant} />

      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <View style={styles.body}>
          {/* Badge with confetti */}
          <View style={styles.stage} pointerEvents="none">
            {CONFETTI.map((c, i) => {
              const rad = (c.angle * Math.PI) / 180;
              const tx = Math.cos(rad) * c.radius;
              const ty = Math.sin(rad) * c.radius;
              return (
                <Animated.View
                  key={`confetti-${i}`}
                  style={{
                    position: 'absolute',
                    width: c.size,
                    height: c.size,
                    borderRadius: c.size / 2,
                    backgroundColor: c.color,
                    opacity: confettiOpacities[i],
                    transform: [
                      { translateX: Animated.multiply(confettiScale, tx) },
                      { translateY: Animated.multiply(confettiScale, ty) },
                    ],
                  }}
                />
              );
            })}
            <Animated.View
              style={[
                styles.badge,
                { backgroundColor: colors.success ?? '#30D158' },
                Shadow.lg,
                {
                  opacity: badgeOpacity,
                  transform: [{ scale: Animated.multiply(badgeScale, idleScale) }],
                },
              ]}
              testID="welcome-aboard-badge"
            >
              <Ionicons name="checkmark" size={56} color="#fff" />
            </Animated.View>
          </View>

          <Animated.Text
            style={[styles.title, { color: colors.text, opacity: titleOpacity, transform: [{ translateY: titleY }] }]}
            accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.display}
            testID="welcome-aboard-title"
          >
            {firstName ? `You are all set, ${firstName}.` : 'You are all set.'}
          </Animated.Text>

          <Animated.Text
            style={[styles.subtitle, { color: colors.textSecondary, opacity: subOpacity, transform: [{ translateY: subY }] }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Your boards, routines, and supports are ready. Take a moment to look around or jump straight in.
          </Animated.Text>
        </View>

        {/* Dock */}
        <Animated.View
          style={[
            styles.dock,
            {
              paddingBottom: insets.bottom + Spacing.md,
              backgroundColor: dockBg,
              borderTopColor: separator,
              opacity: dockOpacity,
              transform: [{ translateY: dockY }],
            },
          ]}
        >
          <IOSButton
            title="Open VocaLink"
            onPress={goHome}
            variant="filled"
            size="lg"
            fullWidth
            iconRight="arrow-forward"
            accessibilityLabel="Open VocaLink and start using it"
            testID="welcome-aboard-open"
          />

          <View style={{ height: Spacing.xs + 2 }} />

          <IOSPressable
            onPress={goTour}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel="Take a quick tour first"
            style={styles.tourBtn}
            testID="welcome-aboard-tour"
          >
            <Ionicons name="compass-outline" size={16} color={colors.primary} style={{ marginRight: 6 }} />
            <Text
              style={[styles.tourLabel, { color: colors.primary }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              Show me around first
            </Text>
          </IOSPressable>
        </Animated.View>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  body: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },

  // Stage holds the badge and orbiting confetti.
  stage: {
    width: SW,
    height: 260,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.lg,
  },
  badge: {
    width: 120,
    height: 120,
    borderRadius: 60,
    alignItems: 'center',
    justifyContent: 'center',
  },

  title: {
    fontSize: FontSize.display,
    fontFamily: Fonts.heavy,
    letterSpacing: -0.8,
    textAlign: 'center',
    lineHeight: 40,
    marginBottom: Spacing.md,
  },
  subtitle: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    lineHeight: 24,
    paddingHorizontal: Spacing.lg,
  },

  dock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  tourBtn: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
  },
  tourLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },
});
