/**
 * components/PullToRefreshIndicator.tsx
 *
 * React Native implementation of deliverables/04-pull-to-refresh.html
 *
 * Spec:
 *   - 80×80 canvas, "T" tile mark
 *   - Bounces ±7px vertical, rocks ±8deg, cycle 1000ms
 *   - Dashed ring spins at 1200ms
 *   - Reduce Motion: static, ring at 0.4 opacity
 *
 * Usage (inside a ScrollView's refreshControl):
 *   Pass `refreshing` prop. The animation runs while refreshing === true.
 *
 *   <PullToRefreshIndicator refreshing={refreshing} />
 *
 * Or use directly above list content when pulled:
 *   {isPulling && <PullToRefreshIndicator refreshing />}
 */

import { AnimSpec, Canvas, Sep } from "@/constants/designBridge";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import React, { useEffect, useRef } from "react";
import { Animated, Image, StyleSheet, View } from "react-native";

const spec = AnimSpec.pullToRefresh;

interface Props {
  refreshing: boolean;
}

export default function PullToRefreshIndicator({ refreshing }: Props) {
  const reduceMotion = useReduceMotion();
  const bounceY = useRef(new Animated.Value(0)).current;
  const rotate = useRef(new Animated.Value(0)).current;
  const ringRot = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!refreshing) {
      bounceY.setValue(0);
      rotate.setValue(0);
      return;
    }

    if (reduceMotion) return;

    // Tile bounce + rock — use spec's bouncy spring (d13 / s180)
    const { damping, stiffness, mass } = spec.spring;
    const tileAnim = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.spring(bounceY, {
            toValue: spec.bouncePx,
            damping,
            stiffness,
            mass,
            useNativeDriver: true,
          }),
          Animated.spring(rotate, {
            toValue: -spec.rotateDeg,
            damping,
            stiffness,
            mass,
            useNativeDriver: true,
          }),
        ]),
        Animated.parallel([
          Animated.spring(bounceY, {
            toValue: -spec.bouncePx,
            damping,
            stiffness,
            mass,
            useNativeDriver: true,
          }),
          Animated.spring(rotate, {
            toValue: spec.rotateDeg,
            damping,
            stiffness,
            mass,
            useNativeDriver: true,
          }),
        ]),
      ]),
    );

    // Ring spin
    const ringAnim = Animated.loop(
      Animated.timing(ringRot, {
        toValue: 1,
        duration: 1200,
        useNativeDriver: true,
      }),
    );

    tileAnim.start();
    ringAnim.start();

    return () => {
      tileAnim.stop();
      ringAnim.stop();
    };
  }, [refreshing, reduceMotion]);

  const rotateDeg = rotate.interpolate({
    inputRange: [-spec.rotateDeg, spec.rotateDeg],
    outputRange: [`-${spec.rotateDeg}deg`, `${spec.rotateDeg}deg`],
  });
  const ringDeg = ringRot.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "360deg"],
  });

  return (
    <View style={s.canvas}>
      {/* Dashed ring */}
      <Animated.View
        style={[
          s.ring,
          {
            opacity: reduceMotion ? 0.4 : 1,
            transform: [{ rotate: ringDeg }],
          },
        ]}
      />

      {/* Tile mark */}
      <Animated.View
        style={[
          s.tile,
          {
            transform: [{ translateY: bounceY }, { rotate: rotateDeg }],
          },
        ]}
      >
        <Image
          source={require("@/assets/brand/tile-mark-128.png")}
          style={s.tileImg}
          accessibilityLabel="TapTalk loading"
        />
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
  ring: {
    position: "absolute",
    width: 110,
    height: 110,
    borderRadius: 55,
    borderWidth: 1.5,
    borderColor: "rgba(10,132,255,0.20)",
    borderStyle: "dashed",
  },
  tile: {
    width: 54,
    height: 54,
    borderRadius: 12,
    backgroundColor: Canvas.base,
    borderWidth: 0.5,
    borderColor: Sep.hairline,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#0A84FF",
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },
  tileImg: {
    width: "78%",
    height: "78%",
  },
});
