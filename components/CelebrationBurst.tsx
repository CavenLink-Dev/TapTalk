/**
 * CelebrationBurst - short, accessible confetti-style burst used to mark
 * achievements (e.g. all medications taken today, routine completed).
 *
 * Design:
 *   - 8 small dots radiate outward from a centre point with a spring.
 *   - Opacity fades from 1 -> 0 over Duration.slow.
 *   - Auto-unmounts via `onDone` callback after the animation completes.
 *   - Reduce Motion: renders nothing (no dots, no animation). The parent
 *     should provide an alternative confirmation (toast / haptic).
 *   - VoiceOver: hidden (decorative).
 *
 * Usage:
 *   {showBurst && (
 *     <CelebrationBurst
 *       x={centreX}
 *       y={centreY}
 *       onDone={() => setShowBurst(false)}
 *     />
 *   )}
 */

import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';
import { Spring, Duration } from '@/constants/motion';

interface Props {
  /** Centre X (in px, relative to parent View). */
  x: number;
  /** Centre Y. */
  y: number;
  /** Dot radius. Default 5. */
  radius?: number;
  /** Distance each dot travels. Default 60. */
  distance?: number;
  /** Number of dots. Default 8. */
  count?: number;
  /** Called after the animation finishes (cleanup). */
  onDone?: () => void;
}

export default function CelebrationBurst({
  x,
  y,
  radius = 5,
  distance = 60,
  count = 8,
  onDone,
}: Props) {
  const reduceMotion = useReduceMotion();
  const { colors } = useTheme();

  // Pre-compute each dot's offset + colour so render is deterministic.
  const dots = useMemo(() => {
    const palette = [
      colors.primary,
      colors.accent ?? colors.primary,
      colors.success,
      colors.warning,
    ];
    return Array.from({ length: count }).map((_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return {
        dx: Math.cos(angle) * distance,
        dy: Math.sin(angle) * distance,
        color: palette[i % palette.length],
      };
    });
  }, [count, distance, colors]);

  const progress = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) {
      // No animation - fire onDone next tick so parent can clean up.
      const t = setTimeout(() => onDone?.(), 0);
      return () => clearTimeout(t);
    }
    Animated.parallel([
      Animated.spring(progress, {
        toValue: 1,
        useNativeDriver: true,
        ...Spring.bouncy,
      }),
      Animated.timing(opacity, {
        toValue: 0,
        duration: Duration.slow,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) onDone?.();
    });
  }, [reduceMotion, progress, opacity, onDone]);

  if (reduceMotion) return null;

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      {dots.map((d, i) => {
        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, d.dx],
        });
        const translateY = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, d.dy],
        });
        return (
          <Animated.View
            key={i}
            style={{
              position: 'absolute',
              left: x - radius,
              top: y - radius,
              width: radius * 2,
              height: radius * 2,
              borderRadius: radius,
              backgroundColor: d.color,
              opacity,
              transform: [{ translateX }, { translateY }],
            }}
          />
        );
      })}
    </View>
  );
}
