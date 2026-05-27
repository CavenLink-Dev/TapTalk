/**
 * components/PasscodeDots.tsx — Six circular dot indicators.
 *
 * iPhone-lock-screen style. Empty dots are outlines; filled dots use the
 * primary colour. When `shake` is incremented (parent toggles a counter),
 * the row plays a brief left/right shake animation, then the parent
 * usually resets `filledCount` to 0 so the dots clear together.
 *
 * Respects Reduce Motion — shake becomes an instant red flash and dots
 * fill without scale animation.
 */
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useTheme } from "@/lib/theme";
import React, { useEffect, useRef } from "react";
import { Animated, StyleSheet, View } from "react-native";

const DOT_SIZE = 16;
const DOT_GAP = 20;

interface PasscodeDotsProps {
  filledCount: number;
  /** When this number changes, the row shakes once. */
  shakeKey?: number;
  /** Optional override for the fill colour. Defaults to theme primary. */
  fillColor?: string;
  /** When true, dots flash success-green briefly. Toggle to trigger. */
  successKey?: number;
}

export default function PasscodeDots({
  filledCount,
  shakeKey = 0,
  fillColor,
  successKey = 0,
}: PasscodeDotsProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();
  const shakeX = useRef(new Animated.Value(0)).current;
  const successGlow = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (shakeKey === 0) return;
    if (reduceMotion) {
      shakeX.setValue(0);
      return;
    }
    Animated.sequence([
      Animated.timing(shakeX, { toValue: -10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 10, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: -8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 8, duration: 60, useNativeDriver: true }),
      Animated.timing(shakeX, { toValue: 0, duration: 60, useNativeDriver: true }),
    ]).start();
  }, [shakeKey, reduceMotion, shakeX]);

  useEffect(() => {
    if (successKey === 0) return;
    successGlow.setValue(0);
    Animated.sequence([
      Animated.timing(successGlow, { toValue: 1, duration: 180, useNativeDriver: false }),
      Animated.timing(successGlow, { toValue: 0, duration: 240, useNativeDriver: false }),
    ]).start();
  }, [successKey, successGlow]);

  const activeColor = fillColor ?? colors.primary;

  return (
    <Animated.View
      style={[styles.row, { transform: [{ translateX: shakeX }] }]}
      accessibilityRole="text"
      accessibilityLabel={`${filledCount} of 6 digits entered`}
      accessibilityLiveRegion="polite"
    >
      {Array.from({ length: 6 }).map((_, i) => (
        <Dot
          key={i}
          filled={i < filledCount}
          color={activeColor}
          emptyBorder={colors.textTertiary}
          reduceMotion={reduceMotion}
          successGlow={successGlow}
        />
      ))}
    </Animated.View>
  );
}

function Dot({
  filled,
  color,
  emptyBorder,
  reduceMotion,
  successGlow,
}: {
  filled: boolean;
  color: string;
  emptyBorder: string;
  reduceMotion: boolean;
  successGlow: Animated.Value;
}) {
  const scale = useRef(new Animated.Value(filled ? 1 : 1)).current;
  const fillOpacity = useRef(new Animated.Value(filled ? 1 : 0)).current;

  useEffect(() => {
    if (reduceMotion) {
      scale.setValue(1);
      fillOpacity.setValue(filled ? 1 : 0);
      return;
    }
    if (filled) {
      scale.setValue(0.7);
      Animated.parallel([
        Animated.spring(scale, {
          toValue: 1,
          useNativeDriver: true,
          damping: 12,
          stiffness: 320,
        }),
        Animated.timing(fillOpacity, {
          toValue: 1,
          duration: 120,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(fillOpacity, {
        toValue: 0,
        duration: 140,
        useNativeDriver: true,
      }).start();
    }
  }, [filled, reduceMotion, scale, fillOpacity]);

  return (
    <View
      style={[
        styles.dot,
        { borderColor: emptyBorder },
      ]}
    >
      <Animated.View
        style={[
          styles.dotFill,
          {
            backgroundColor: color,
            opacity: fillOpacity,
            transform: [{ scale }],
          },
        ]}
      />
      <Animated.View
        pointerEvents="none"
        style={[
          styles.dotFill,
          {
            backgroundColor: "#30D158",
            opacity: successGlow.interpolate({
              inputRange: [0, 1],
              outputRange: [0, filled ? 1 : 0],
            }),
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: DOT_GAP,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    borderWidth: 1.5,
    overflow: "hidden",
  },
  dotFill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: DOT_SIZE / 2,
  },
});
