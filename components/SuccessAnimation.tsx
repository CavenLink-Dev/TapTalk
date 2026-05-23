/**
 * components/SuccessAnimation.tsx
 *
 * React Native implementation of deliverables/05-success.html
 *
 * Spec (from AnimSpec.success in designBridge.ts):
 *   - 240×240 canvas, 156pt green circle, white checkmark
 *   - 0ms:   circle pops in with bouncy spring (scale 0.4→1.06→1.0)
 *   - 280ms: checkmark draws via stroke-dashoffset (380ms)
 *   - 660ms: ripple fades outward (800ms)
 *   - Holds on final frame — caller dismisses with opacity fade
 *   - Reduce Motion: static circle + check, no spring/ripple
 *
 * Usage:
 *   <SuccessAnimation onComplete={() => router.back()} />
 */

import { AnimSpec } from "@/constants/designBridge";
import { Shadow } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import * as Haptics from "expo-haptics";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

const spec = AnimSpec.success;

interface SuccessAnimationProps {
  onComplete?: () => void; // called after animation settles (~900ms)
  autoHaptic?: boolean; // default true — fires Notification.success
}

export default function SuccessAnimation({
  onComplete,
  autoHaptic = true,
}: SuccessAnimationProps) {
  const reduceMotion = useReduceMotion();

  // Circle scale + opacity
  const circleScale = useRef(
    new Animated.Value(reduceMotion ? 1 : 0.4),
  ).current;
  const circleOpacity = useRef(
    new Animated.Value(reduceMotion ? 1 : 0),
  ).current;

  // Checkmark draw (stroke-dashoffset approximated with scaleX 0→1)
  const checkScale = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  // Ripple scale + opacity
  const rippleScale = useRef(new Animated.Value(1)).current;
  const rippleOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (autoHaptic) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }

    if (reduceMotion) {
      onComplete?.();
      return;
    }

    // Circle entrance — bouncy spring
    Animated.spring(circleScale, {
      toValue: 1,
      damping: spec.spring.damping,
      stiffness: spec.spring.stiffness,
      mass: spec.spring.mass,
      useNativeDriver: true,
    } as any).start();

    Animated.timing(circleOpacity, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();

    // Checkmark draws after 280ms
    setTimeout(() => {
      Animated.timing(checkScale, {
        toValue: 1,
        duration: spec.checkDuration,
        useNativeDriver: true,
      }).start();
    }, spec.checkDelay);

    // Ripple after 660ms
    setTimeout(() => {
      Animated.parallel([
        Animated.timing(rippleScale, {
          toValue: 1.55,
          duration: spec.rippleDuration,
          useNativeDriver: true,
        }),
        Animated.timing(rippleOpacity, {
          toValue: 0,
          duration: spec.rippleDuration,
          useNativeDriver: true,
        }),
      ]).start();
      // Set initial ripple opacity
      rippleOpacity.setValue(0.55);
    }, spec.rippleDelay);

    // Notify caller after total animation settles
    const t = setTimeout(() => onComplete?.(), spec.totalDuration + 100);
    return () => clearTimeout(t);
  }, []);

  const circleSize = spec.circleDiameter;

  return (
    <View
      style={s.canvas}
      accessibilityLabel="Success"
      accessibilityRole="image"
    >
      {/* Ripple ring behind the circle */}
      <Animated.View
        style={[
          s.ripple,
          {
            width: circleSize,
            height: circleSize,
            borderRadius: circleSize / 2,
            transform: [{ scale: rippleScale }],
            opacity: rippleOpacity,
          },
        ]}
      />

      {/* Green circle */}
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
          Shadow.glow,
        ]}
      >
        {/* Checkmark — scaleX 0→1 approximates stroke draw */}
        <Animated.View style={{ transform: [{ scaleX: checkScale }] }}>
          <View style={s.checkWrapper}>
            {/* Left leg of checkmark */}
            <View
              style={[s.checkLegLeft, { backgroundColor: spec.checkColor }]}
            />
            {/* Right leg of checkmark */}
            <View
              style={[s.checkLegRight, { backgroundColor: spec.checkColor }]}
            />
          </View>
        </Animated.View>
      </Animated.View>
    </View>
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
  ripple: {
    position: "absolute",
    borderWidth: 2,
    borderColor: spec.circleColor,
  },
  circle: {
    alignItems: "center",
    justifyContent: "center",
  },
  checkWrapper: {
    width: 56,
    height: 40,
    position: "relative",
  },
  checkLegLeft: {
    position: "absolute",
    width: 4,
    height: 22,
    borderRadius: 2,
    bottom: 0,
    left: 12,
    transform: [{ rotate: "45deg" }],
  },
  checkLegRight: {
    position: "absolute",
    width: 4,
    height: 38,
    borderRadius: 2,
    bottom: 0,
    right: 8,
    transform: [{ rotate: "-45deg" }],
  },
});
