/**
 * components/ErrorAnimation.tsx
 *
 * React Native implementation of deliverables/06-error.html
 *
 * Spec (from AnimSpec.error in designBridge.ts):
 *   - 240×240 canvas, 156pt red circle, white exclamation mark
 *   - 0ms:   circle scale 0.4 → 1.0 (280ms)
 *   - 100ms: exclamation stem draws (240ms)
 *   - 280ms: dot pops in (200ms, bouncy)
 *   - 320ms: gentle side-to-side shake (360ms, 4 cycles ±6px)
 *   - Holds on final frame
 *   - Reduce Motion: static, no shake
 *
 * Usage:
 *   <ErrorAnimation onComplete={() => setShowError(false)} />
 */

import { AnimSpec } from "@/constants/designBridge";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet } from "react-native";

const spec = AnimSpec.error;

interface ErrorAnimationProps {
  onComplete?: () => void;
  autoHaptic?: boolean; // default true — fires Notification.error
}

export default function ErrorAnimation({
  onComplete,
  autoHaptic = true,
}: ErrorAnimationProps) {
  const reduceMotion = useReduceMotion();

  const circleScale = useRef(
    new Animated.Value(reduceMotion ? 1 : 0.4),
  ).current;
  const circleOpacity = useRef(
    new Animated.Value(reduceMotion ? 1 : 0),
  ).current;
  const stemScale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const dotScale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;
  const shakeX = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (autoHaptic) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
    }

    if (reduceMotion) {
      onComplete?.();
      return;
    }

    // Circle entrance
    Animated.parallel([
      Animated.timing(circleScale, {
        toValue: 1,
        duration: spec.circleDuration,
        useNativeDriver: true,
      }),
      Animated.timing(circleOpacity, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start();

    // Stem draws after stemDelay
    setTimeout(() => {
      Animated.timing(stemScale, {
        toValue: 1,
        duration: spec.stemDuration,
        useNativeDriver: true,
      }).start();
    }, spec.stemDelay);

    // Dot pops in after dotDelay
    setTimeout(() => {
      Animated.spring(dotScale, {
        toValue: 1,
        damping: 13,
        stiffness: 280,
        mass: 1,
        useNativeDriver: true,
      } as any).start();
    }, spec.dotDelay);

    // Shake after shakeDelay — 4 cycles ±6px
    setTimeout(() => {
      Animated.sequence([
        Animated.timing(shakeX, {
          toValue: -spec.shakePx,
          duration: 50,
          useNativeDriver: true,
        }),
        Animated.timing(shakeX, {
          toValue: spec.shakePx,
          duration: 70,
          useNativeDriver: true,
        }),
        Animated.timing(shakeX, {
          toValue: -spec.shakePx * 0.6,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeX, {
          toValue: spec.shakePx * 0.4,
          duration: 60,
          useNativeDriver: true,
        }),
        Animated.timing(shakeX, {
          toValue: 0,
          duration: 60,
          useNativeDriver: true,
        }),
      ]).start();
    }, spec.shakeDelay);

    const t = setTimeout(() => onComplete?.(), spec.totalDuration + 100);
    return () => clearTimeout(t);
  }, []);

  const circleSize = spec.circleDiameter;

  return (
    <Animated.View
      style={[s.canvas, { transform: [{ translateX: shakeX }] }]}
      accessibilityLabel="Error"
      accessibilityRole="image"
    >
      <Animated.View
        style={[
          s.circle,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
            backgroundColor: spec.circleColor,
            transform: [{ scale: circleScale }],
            opacity: circleOpacity,
          },
          {
            shadowColor: "#FF453A",
            shadowOffset: { width: 0, height: 0 },
            shadowOpacity: 0.45,
            shadowRadius: 40,
            elevation: 12,
          },
        ]}
      >
        {/* Exclamation stem */}
        <Animated.View
          style={[
            s.stem,
            {
              backgroundColor: spec.markColor,
              transform: [{ scaleY: stemScale }],
            },
          ]}
        />
        {/* Exclamation dot */}
        <Animated.View
          style={[
            s.dot,
            {
              backgroundColor: spec.markColor,
              transform: [{ scale: dotScale }],
            },
          ]}
        />
      </Animated.View>
    </Animated.View>
  );
}

const CANVAS = spec.canvasSize;

const s = StyleSheet.create({
  canvas: {
    width: CANVAS,
    height: CANVAS,
    alignItems: "center",
    justifyContent: "center",
  },
  circle: {
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  stem: {
    width: 7,
    height: 36,
    borderRadius: 4,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
  },
});
