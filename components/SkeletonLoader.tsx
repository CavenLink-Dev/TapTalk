/**
 * SkeletonLoader - reusable loading placeholders for VocaLink.
 *
 * Three exported shapes:
 *   TileSkeleton     - 80×80 rounded square (symbol tile placeholder)
 *   CardRowSkeleton  - icon circle + two text bars (list row placeholder)
 *   BubbleSkeleton   - full-width × 48 pill (chat bubble placeholder)
 *
 * Animation: Animated.loop shimmer (opacity 0.3 → 0.7 → 0.3, 1.2 s/cycle).
 * Gated behind useReduceMotion() - when ON, renders a static grey (opacity 0.4).
 * Dark-mode aware: uses colors.border as the base skeleton colour.
 */

import React, { useEffect, useRef } from 'react';
import { Animated, View, ViewStyle } from 'react-native';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';

// Each half-cycle is 600 ms → full shimmer cycle = 1 200 ms.
const SHIMMER_HALF_MS = 600;

/**
 * Internal hook - returns a stable Animated.Value that pulses between
 * 0.3 and 0.7 indefinitely, or holds at 0.4 when reduce-motion is active.
 */
function useShimmer(reduceMotion: boolean): Animated.Value {
  const opacity = useRef(new Animated.Value(reduceMotion ? 0.4 : 0.3)).current;
  const animRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    if (reduceMotion) {
      animRef.current?.stop();
      animRef.current = null;
      opacity.setValue(0.4);
      return;
    }

    opacity.setValue(0.3);
    animRef.current = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: SHIMMER_HALF_MS,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.3,
          duration: SHIMMER_HALF_MS,
          useNativeDriver: true,
        }),
      ]),
    );
    animRef.current.start();

    return () => {
      animRef.current?.stop();
      animRef.current = null;
    };
  }, [reduceMotion, opacity]);

  return opacity;
}

// ─────────────────────────────────────────────────────────────────────────────
// TileSkeleton - grey rounded square matching symbol tile dimensions (80 × 80)
// ─────────────────────────────────────────────────────────────────────────────

export function TileSkeleton({ style }: { style?: ViewStyle }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const opacity = useShimmer(reduceMotion);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          width: 80,
          height: 80,
          borderRadius: 16,
          backgroundColor: colors.border,
        },
        { opacity },
        style,
      ]}
    />
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// CardRowSkeleton - circle icon (40 × 40) + two text bars stacked on the right
// ─────────────────────────────────────────────────────────────────────────────

export function CardRowSkeleton({ style }: { style?: ViewStyle }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const opacity = useShimmer(reduceMotion);
  const bg = { backgroundColor: colors.border };

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        },
        { opacity },
        style,
      ]}
    >
      {/* Icon placeholder - circle */}
      <View style={[{ width: 40, height: 40, borderRadius: 20 }, bg]} />

      {/* Text line placeholders */}
      <View style={{ flex: 1, gap: 8 }}>
        {/* Full-width line - 14 px tall */}
        <View style={[{ height: 14, borderRadius: 7, width: '100%' }, bg]} />
        {/* Half-width line - 10 px tall */}
        <View style={[{ height: 10, borderRadius: 5, width: '50%' }, bg]} />
      </View>
    </Animated.View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// BubbleSkeleton - full-width chat bubble (height 48, borderRadius 24)
// ─────────────────────────────────────────────────────────────────────────────

export function BubbleSkeleton({ style }: { style?: ViewStyle }) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const opacity = useShimmer(reduceMotion);

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        {
          height: 48,
          borderRadius: 24,
          width: '100%',
          backgroundColor: colors.border,
        },
        { opacity },
        style,
      ]}
    />
  );
}
