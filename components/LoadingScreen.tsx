/**
 * components/LoadingScreen.tsx
 *
 * React Native implementation of deliverables/03-loading.html
 * from the TapTalk design system (design_taptalk/).
 *
 * Spec:
 *   - TapTalk wordmark centered
 *   - 3 pulsing dots: 8pt, 12pt gap, stagger 150ms, cycle 600ms, scale 0.6→1.0
 *   - Reassurance string rotates every 2200ms
 *   - Reduce Motion: static dots (no pulse), first string only
 *
 * Usage:
 *   <LoadingScreen />                    ← full screen, brand mesh bg
 *   <LoadingScreen overlay />            ← transparent, over existing bg
 *   <LoadingScreen message="Custom." />  ← override reassurance string
 */

import AuthBackground from "@/components/AuthBackground";
import {
  AnimSpec,
  Canvas,
  Fg,
  Rainbow,
  WordmarkSpec,
} from "@/constants/designBridge";
import { Fonts } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import React, { useEffect, useRef, useState } from "react";
import { Animated, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

const { loadingDots } = AnimSpec;

// ─── Pulsing dot ──────────────────────────────────────────────────────────
function PulseDot({
  delay,
  reduceMotion,
}: {
  delay: number;
  reduceMotion: boolean;
}) {
  const scale = useRef(
    new Animated.Value(reduceMotion ? 1 : loadingDots.scaleFrom),
  ).current;
  const opacity = useRef(new Animated.Value(reduceMotion ? 1 : 0.55)).current;

  useEffect(() => {
    if (reduceMotion) return;

    const anim = Animated.loop(
      Animated.sequence([
        Animated.delay(delay),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: loadingDots.scaleTo,
            duration: loadingDots.cycleDuration / 2,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 1,
            duration: loadingDots.cycleDuration / 2,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.timing(scale, {
            toValue: loadingDots.scaleFrom,
            duration: loadingDots.cycleDuration / 2,
            useNativeDriver: true,
          }),
          Animated.timing(opacity, {
            toValue: 0.55,
            duration: loadingDots.cycleDuration / 2,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [reduceMotion]);

  return <Animated.View style={[s.dot, { transform: [{ scale }], opacity }]} />;
}

// ─── Reassurance string rotator ───────────────────────────────────────────
function ReassureText({ reduceMotion }: { reduceMotion: boolean }) {
  const [idx, setIdx] = useState(0);
  const fadeAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (reduceMotion) return;

    const interval = setInterval(() => {
      Animated.sequence([
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
      setIdx((i) => (i + 1) % loadingDots.strings.length);
    }, loadingDots.reassureInterval);

    return () => clearInterval(interval);
  }, [reduceMotion]);

  return (
    <Animated.Text style={[s.reassure, { opacity: fadeAnim }]}>
      {loadingDots.strings[idx]}
    </Animated.Text>
  );
}

// ─── Main component ───────────────────────────────────────────────────────
interface LoadingScreenProps {
  overlay?: boolean; // if true, renders transparent (no bg)
  message?: string; // override all reassurance strings
}

export default function LoadingScreen({
  overlay = false,
  message,
}: LoadingScreenProps) {
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const content = (
    <View style={[s.inner, { paddingBottom: insets.bottom + 32 }]}>
      {/* Wordmark — row of individual Text views avoids RN nested-span clipping */}
      <View
        style={s.wordmarkRow}
        accessibilityLabel="TapTalk"
        accessibilityRole="text"
      >
        <Text style={s.wTap}>Tap</Text>
        <Text style={[s.wLetter, { color: Rainbow.T }]}>T</Text>
        <Text style={[s.wLetter, { color: Rainbow.a }]}>a</Text>
        <Text style={[s.wLetter, { color: Rainbow.l }]}>l</Text>
        <Text style={[s.wLetter, { color: Rainbow.k }]}>k</Text>
      </View>

      {/* Pulsing dots */}
      <View
        style={s.dotsRow}
        accessibilityLabel="Loading"
        accessibilityRole="progressbar"
      >
        <PulseDot delay={0} reduceMotion={reduceMotion} />
        <PulseDot delay={loadingDots.stagger} reduceMotion={reduceMotion} />
        <PulseDot delay={loadingDots.stagger * 2} reduceMotion={reduceMotion} />
      </View>

      {/* Reassurance string */}
      {message ? (
        <Text style={s.reassure}>{message}</Text>
      ) : (
        <ReassureText reduceMotion={reduceMotion} />
      )}
    </View>
  );

  if (overlay) {
    return <View style={s.overlay}>{content}</View>;
  }

  return (
    <View style={s.root}>
      <AuthBackground variant="mesh" />
      <View style={s.veil} />
      {content}
    </View>
  );
}

const s = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: Canvas.base,
  },
  veil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: Canvas.veil,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: "center",
    justifyContent: "center",
  },
  inner: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 28,
  },
  wordmarkRow: {
    flexDirection: "row",
    alignItems: "baseline",
    // No width constraint — let letters size naturally
  },
  wTap: {
    fontFamily: Fonts.black,
    fontSize: WordmarkSpec.fontSize,
    letterSpacing: WordmarkSpec.letterSpacing,
    lineHeight: WordmarkSpec.lineHeight,
    color: "#FFFFFF",
  },
  wLetter: {
    fontFamily: Fonts.black,
    fontSize: WordmarkSpec.fontSize,
    letterSpacing: WordmarkSpec.letterSpacing,
    lineHeight: WordmarkSpec.lineHeight,
  },
  dotsRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: loadingDots.dotGap,
  },
  dot: {
    width: loadingDots.dotSize,
    height: loadingDots.dotSize,
    borderRadius: loadingDots.dotSize / 2,
    backgroundColor: loadingDots.color,
  },
  reassure: {
    fontFamily: Fonts.regular,
    fontSize: 14,
    color: Fg.secondary,
    textAlign: "center",
  },
});
