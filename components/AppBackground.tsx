/**
 * AppBackground - subtle animated orb background for the main app tabs.
 * Same blob mechanic as AuthBackground but:
 *   - lower opacity (always feels ambient, never loud)
 *   - colours pulled from the active theme's primary/secondary/accent
 *   - respects Reduce Motion
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Dimensions, StyleSheet, View } from 'react-native';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';

const { width: W, height: H } = Dimensions.get('window');

interface BlobSpec {
  id: number;
  size: number;
  x: number;
  y: number;
  colorKey: 'primary' | 'secondary' | 'accent';
  opacity: number;
  duration: number;
  delay: number;
  amp: number;
}

const BLOB_SPECS: BlobSpec[] = [
  { id: 0, size: 220, x: -80,      y: -40,      colorKey: 'primary',   opacity: 0.07, duration: 8000, delay: 0,    amp: 20 },
  { id: 1, size: 150, x: W * 0.6,  y: H * 0.05, colorKey: 'secondary', opacity: 0.06, duration: 9200, delay: 800,  amp: 26 },
  { id: 2, size: 90,  x: W * 0.75, y: H * 0.30, colorKey: 'accent',    opacity: 0.05, duration: 6400, delay: 400,  amp: 14 },
  { id: 3, size: 170, x: W * 0.02, y: H * 0.50, colorKey: 'primary',   opacity: 0.05, duration: 10000,delay: 1600, amp: 22 },
  { id: 4, size: 70,  x: W * 0.50, y: H * 0.65, colorKey: 'secondary', opacity: 0.06, duration: 7000, delay: 500,  amp: 12 },
  { id: 5, size: 120, x: -30,      y: H * 0.78, colorKey: 'accent',    opacity: 0.05, duration: 8600, delay: 1000, amp: 18 },
  { id: 6, size: 55,  x: W * 0.72, y: H * 0.86, colorKey: 'primary',   opacity: 0.05, duration: 6600, delay: 200,  amp: 10 },
];

function Blob({
  spec,
  color,
  skipAnim,
}: {
  spec: BlobSpec;
  color: string;
  skipAnim: boolean;
}) {
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (skipAnim) return;
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: spec.duration, delay: spec.delay, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: spec.duration, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1, duration: spec.duration * 1.2, delay: spec.delay, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 0, duration: spec.duration * 1.2, useNativeDriver: true }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [skipAnim, spec.duration, spec.delay]);

  const translateY = skipAnim
    ? 0
    : anim.interpolate({ inputRange: [0, 1], outputRange: [0, -spec.amp] });
  const scale = skipAnim
    ? 1
    : scaleAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.06, 1] });

  return (
    <Animated.View
      style={{
        position: 'absolute',
        left: spec.x,
        top: spec.y,
        width: spec.size,
        height: spec.size,
        borderRadius: spec.size / 2,
        backgroundColor: color,
        opacity: spec.opacity,
        transform: [
          { translateY: translateY as unknown as number },
          { scale: scale as unknown as number },
        ],
      }}
    />
  );
}

export default function AppBackground() {
  const { colors } = useTheme();
  const skipAnim = useReduceMotion();

  const colorMap = {
    primary: colors.primary,
    secondary: colors.secondary ?? colors.primary,
    accent: colors.accent ?? colors.primary,
  };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      {BLOB_SPECS.map((spec) => (
        <Blob
          key={spec.id}
          spec={spec}
          color={colorMap[spec.colorKey]}
          skipAnim={skipAnim}
        />
      ))}
    </View>
  );
}
