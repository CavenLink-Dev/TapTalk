/**
 * components/Toast.tsx - Global iOS-style banner host.
 *
 * Mount **once** at the very top of the app tree (just inside
 * SafeAreaProvider) and call `toast.success(...)` / `toast.error(...)`
 * from anywhere - see `lib/toast.ts`.
 *
 * Visual:
 *   • Top-anchored pill (BlurView on iOS, fallback opaque elsewhere).
 *   • Icon chip (variant-tinted) + title + optional description.
 *   • Hairline border, Shadow.lg, theme-aware surfaces.
 *
 * Behaviour:
 *   • Spring drop-in, timed dismiss, swipe-up to dismiss early.
 *   • Selection haptic on appear, success/error notification haptic
 *     matched to variant.
 *   • Reduce-Motion aware (fades instead of springs).
 *   • Respects `useSafeAreaInsets().top` for dynamic-island devices.
 *   • One banner at a time - newer payload replaces older.
 */

import React, { useEffect, useRef, useState } from 'react';
import {
  View, Text, StyleSheet, Animated, Platform, PanResponder,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BlurView } from 'expo-blur';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';

import { Spacing, FontSize, Radius, Fonts, Shadow, MaxFontScale } from '@/constants/theme';
import { Spring, Duration } from '@/constants/motion';
import { useTheme } from '@/lib/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { toast, ToastPayload, ToastVariant } from '@/lib/toast';

type IoniconName = keyof typeof Ionicons.glyphMap;

const VARIANT_ICON: Record<ToastVariant, IoniconName> = {
  success: 'checkmark-circle',
  error:   'alert-circle',
  warning: 'warning',
  info:    'information-circle',
};

const VARIANT_A11Y_LABEL: Record<ToastVariant, string> = {
  success: 'Success',
  error: 'Error',
  warning: 'Warning',
  info: 'Information',
};

export default function ToastHost() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const [current, setCurrent] = useState<ToastPayload | null>(null);
  const translateY = useRef(new Animated.Value(-120)).current;
  const opacity    = useRef(new Animated.Value(0)).current;
  const dismissTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ── Subscribe to bus ──
  useEffect(() => {
    return toast.subscribe((payload) => {
      setCurrent(payload);
    });
  }, []);

  // ── Variant tint ──
  const tintFor = (v: ToastVariant): string => {
    switch (v) {
      case 'success': return colors.success ?? '#34C759';
      case 'error':   return colors.danger  ?? '#FF3B30';
      case 'warning': return colors.warning ?? '#FF9F0A';
      case 'info':    return colors.primary;
    }
  };

  // ── Show / dismiss ──
  const dismiss = (immediate = false): void => {
    if (dismissTimer.current) {
      clearTimeout(dismissTimer.current);
      dismissTimer.current = null;
    }
    if (reduceMotion || immediate) {
      translateY.setValue(-120);
      opacity.setValue(0);
      setCurrent(null);
      return;
    }
    Animated.parallel([
      Animated.timing(translateY, { toValue: -120,           duration: Duration.fast, useNativeDriver: true }),
      Animated.timing(opacity,    { toValue: 0,              duration: Duration.fast, useNativeDriver: true }),
    ]).start(({ finished }) => { if (finished) setCurrent(null); });
  };

  useEffect(() => {
    if (!current) return;

    // Haptic per variant (selection for info; notification for the rest).
    switch (current.variant) {
      case 'success': Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success); break;
      case 'error':   Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);   break;
      case 'warning': Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning); break;
      case 'info':    Haptics.selectionAsync();                                            break;
    }

    if (reduceMotion) {
      translateY.setValue(0);
      opacity.setValue(1);
    } else {
      Animated.parallel([
        Animated.spring(translateY, { toValue: 0, useNativeDriver: true, ...Spring.bouncy }),
        Animated.timing(opacity,    { toValue: 1, duration: Duration.fast, useNativeDriver: true }),
      ]).start();
    }

    const ms = current.duration ?? 3000;
    if (ms > 0) {
      dismissTimer.current = setTimeout(() => dismiss(), ms);
    }
    return () => {
      if (dismissTimer.current) clearTimeout(dismissTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id]);

  // ── Swipe-up to dismiss ──
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => g.dy < -4,
      onPanResponderMove: (_e, g) => {
        if (g.dy < 0) translateY.setValue(g.dy);
      },
      onPanResponderRelease: (_e, g) => {
        if (g.dy < -30) dismiss();
        else Animated.spring(translateY, { toValue: 0, useNativeDriver: true, ...Spring.snappy }).start();
      },
    }),
  ).current;

  if (!current) return null;

  const tint     = tintFor(current.variant);
  const isDark   = scheme === 'dark';
  const surface  = isDark ? 'rgba(28,28,30,0.88)'    : 'rgba(255,255,255,0.94)';
  const border   = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.18)';
  const useBlur  = Platform.OS === 'ios';

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.host,
        {
          paddingTop:       insets.top + Spacing.xs,
          transform:        [{ translateY }],
          opacity,
        },
      ]}
    >
      <Animated.View
        {...pan.panHandlers}
        style={[
          styles.banner,
          { borderColor: border, backgroundColor: useBlur ? 'transparent' : surface },
          Shadow.lg,
        ]}
        accessible
        accessibilityRole="alert"
        accessibilityLiveRegion="polite"
        accessibilityLabel={`${VARIANT_A11Y_LABEL[current.variant]}: ${current.title}${current.description ? '. ' + current.description : ''}`}
      >
        {useBlur ? (
          <BlurView
            intensity={isDark ? 70 : 60}
            tint={isDark ? 'systemChromeMaterialDark' : 'systemMaterial'}
            style={[StyleSheet.absoluteFill, { borderRadius: Radius.lg }]}
          />
        ) : null}

        <View
          style={[styles.iconChip, { backgroundColor: tint + '22' }]}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          <Ionicons name={VARIANT_ICON[current.variant]} size={22} color={tint} />
        </View>

        <View style={styles.copy}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {current.title}
          </Text>
          {current.description ? (
            <Text
              style={[styles.description, { color: colors.textSecondary }]}
              numberOfLines={3}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {current.description}
            </Text>
          ) : null}
        </View>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  host: {
    position: 'absolute',
    top:      0,
    left:     0,
    right:    0,
    paddingHorizontal: Spacing.md,
    zIndex:   9999,
    elevation: 9999,
  },
  banner: {
    flexDirection:     'row',
    alignItems:        'center',
    borderRadius:      Radius.lg,
    borderWidth:       StyleSheet.hairlineWidth,
    paddingVertical:   Spacing.sm + 2,
    paddingHorizontal: Spacing.md,
    gap:               Spacing.sm,
    overflow:          'hidden',
  },
  iconChip: {
    width:          36,
    height:         36,
    borderRadius:   18,
    alignItems:     'center',
    justifyContent: 'center',
  },
  copy: { flex: 1 },
  title: {
    fontSize:   FontSize.callout,
    fontFamily: Fonts.semibold,
  },
  description: {
    fontSize:   FontSize.footnote,
    fontFamily: Fonts.regular,
    marginTop:  2,
  },
});
