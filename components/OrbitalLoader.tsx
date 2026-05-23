/**
 * components/OrbitalLoader.tsx
 *
 * React Native implementation of the orbital loader from
 * docs/design/preview/components-loader.html.
 *
 * Spec:
 *   - 96×96 canvas, 8 orbiting dots (2400ms cycle, staggered 300ms)
 *   - Spinning arc (1400ms linear infinite)
 *   - Breathing center "T" tile (40px, 2400ms ease-in-out)
 *   - Indeterminate progress bar (1600ms)
 *   - Reduce Motion: static ring, no spin, bar filled
 *
 * Usage:
 *   <OrbitalLoader />
 *   <OrbitalLoader size={64} showBar={false} />
 */

import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import { Fonts } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';

// ─── Config ──────────────────────────────────────────────────────────────────
const BRAND = '#0A84FF';
const DOT_COUNT = 8;
const ORBIT_DURATION = 2400;
const ARC_DURATION = 1400;
const BREATHE_DURATION = 2400;
const BAR_DURATION = 1600;
const DOT_SIZE = 8;
const STAGGER = 300; // ms between each dot's animation phase

interface OrbitalLoaderProps {
  /** Overall size of the orbital ring. Default 96. */
  size?: number;
  /** Show the indeterminate progress bar below. Default true. */
  showBar?: boolean;
}

export default function OrbitalLoader({
  size = 96,
  showBar = true,
}: OrbitalLoaderProps) {
  const reduceMotion = useReduceMotion();

  // ── Shared animated values ───────────────────────────────────────────────
  const orbitRotation = useRef(new Animated.Value(0)).current;
  const arcRotation = useRef(new Animated.Value(0)).current;
  const breatheScale = useRef(new Animated.Value(1)).current;
  const barLeft = useRef(new Animated.Value(-0.4)).current;
  const entryScale = useRef(new Animated.Value(reduceMotion ? 1 : 0.6)).current;
  const entryOpacity = useRef(new Animated.Value(reduceMotion ? 1 : 0)).current;

  // Per-dot scale+opacity for stagger effect
  const dotAnims = useRef(
    Array.from({ length: DOT_COUNT }, () => ({
      scale: new Animated.Value(0.4),
      opacity: new Animated.Value(0.4),
    })),
  ).current;

  useEffect(() => {
    if (reduceMotion) {
      entryScale.setValue(1);
      entryOpacity.setValue(1);
      return;
    }

    // Entry bounce
    Animated.parallel([
      Animated.spring(entryScale, {
        toValue: 1,
        damping: 12,
        stiffness: 180,
        useNativeDriver: true,
      }),
      Animated.timing(entryOpacity, {
        toValue: 1,
        duration: 400,
        useNativeDriver: true,
      }),
    ]).start();

    // Orbit rotation (all dots share this rotation, each offset by initial angle)
    const orbitLoop = Animated.loop(
      Animated.timing(orbitRotation, {
        toValue: 1,
        duration: ORBIT_DURATION,
        easing: Easing.inOut(Easing.ease),
        useNativeDriver: true,
      }),
    );
    orbitLoop.start();

    // Arc spin
    const arcLoop = Animated.loop(
      Animated.timing(arcRotation, {
        toValue: 1,
        duration: ARC_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    arcLoop.start();

    // Center tile breathing
    const breatheLoop = Animated.loop(
      Animated.sequence([
        Animated.timing(breatheScale, {
          toValue: 1.06,
          duration: BREATHE_DURATION / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(breatheScale, {
          toValue: 1,
          duration: BREATHE_DURATION / 2,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
    );
    breatheLoop.start();

    // Progress bar sweep
    if (showBar) {
      const barLoop = Animated.loop(
        Animated.timing(barLeft, {
          toValue: 1,
          duration: BAR_DURATION,
          easing: Easing.bezier(0.4, 0, 0.2, 1),
          useNativeDriver: true,
        }),
      );
      barLoop.start();
    }

    // Per-dot scale/opacity stagger
    const dotLoops = dotAnims.map((dot, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(((DOT_COUNT - i) * STAGGER) % ORBIT_DURATION),
          Animated.parallel([
            Animated.timing(dot.scale, {
              toValue: 1.2,
              duration: ORBIT_DURATION / 2,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(dot.opacity, {
              toValue: 1,
              duration: ORBIT_DURATION / 2,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
          Animated.parallel([
            Animated.timing(dot.scale, {
              toValue: 0.4,
              duration: ORBIT_DURATION / 2,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
            Animated.timing(dot.opacity, {
              toValue: 0.4,
              duration: ORBIT_DURATION / 2,
              easing: Easing.inOut(Easing.ease),
              useNativeDriver: true,
            }),
          ]),
        ]),
      ),
    );
    dotLoops.forEach((l) => l.start());

    return () => {
      orbitLoop.stop();
      arcLoop.stop();
      breatheLoop.stop();
      dotLoops.forEach((l) => l.stop());
    };
  }, [reduceMotion]);

  // ── Interpolations ─────────────────────────────────────────────────────────
  const orbitSpin = orbitRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const arcSpin = arcRotation.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });
  const barTranslateX = barLeft.interpolate({
    inputRange: [-0.4, 1],
    outputRange: [-100, 200], // sweep from left offscreen to right offscreen
  });

  const half = size / 2;
  const tileSize = size * (40 / 96);
  const tileBR = size * (10 / 96);
  const dotR = half - DOT_SIZE / 2; // radius of the orbit path

  return (
    <View style={s.container}>
      <Animated.View
        style={[
          s.orbital,
          {
            width: size,
            height: size,
            transform: [{ scale: entryScale }],
            opacity: entryOpacity,
          },
        ]}
      >
        {/* Track ring */}
        <View
          style={[
            s.track,
            {
              borderRadius: half,
              borderColor: 'rgba(10,132,255,0.10)',
            },
          ]}
        />

        {/* Spinning arc — we approximate with a partial border */}
        {!reduceMotion && (
          <Animated.View
            style={[
              s.arc,
              {
                borderRadius: half + 3,
                transform: [{ rotate: arcSpin }],
              },
            ]}
          >
            <View style={[s.arcSegment, { borderRadius: half + 3 }]} />
          </Animated.View>
        )}

        {/* 8 orbiting dots */}
        {dotAnims.map((dot, i) => {
          const baseAngle = (i * 360) / DOT_COUNT;
          const dotRotate = reduceMotion
            ? `${baseAngle}deg`
            : Animated.add(
                orbitSpin.interpolate({
                  inputRange: ['0deg', '360deg'].map((_, idx) => idx) as any,
                  outputRange: [0, 360],
                }) as any,
                baseAngle,
              );

          // For reduce motion — static positioned dots
          if (reduceMotion) {
            const rad = (baseAngle * Math.PI) / 180;
            const dx = Math.sin(rad) * dotR;
            const dy = -Math.cos(rad) * dotR;
            return (
              <View
                key={i}
                style={[
                  s.dot,
                  {
                    left: half - DOT_SIZE / 2 + dx,
                    top: half - DOT_SIZE / 2 + dy,
                  },
                ]}
              />
            );
          }

          // Animated — rotate a container around center, dot sits at top
          return (
            <Animated.View
              key={i}
              style={[
                s.dotOrbit,
                {
                  width: size,
                  height: size,
                  transform: [
                    { rotate: orbitSpin },
                    { rotate: `${baseAngle}deg` },
                  ],
                },
              ]}
            >
              <Animated.View
                style={[
                  s.dot,
                  {
                    top: -DOT_SIZE / 2,
                    left: half - DOT_SIZE / 2,
                    transform: [{ scale: dot.scale }],
                    opacity: dot.opacity,
                  },
                ]}
              />
            </Animated.View>
          );
        })}

        {/* Center "T" tile */}
        <Animated.View
          style={[
            s.centerTile,
            {
              width: tileSize,
              height: tileSize,
              borderRadius: tileBR,
              transform: [{ scale: breatheScale }],
            },
          ]}
        >
          <Animated.Text
            style={[
              s.centerT,
              { fontSize: tileSize * 0.55 },
            ]}
            allowFontScaling={false}
          >
            T
          </Animated.Text>
        </Animated.View>
      </Animated.View>

      {/* Indeterminate progress bar */}
      {showBar && (
        <View style={s.barWrap}>
          {reduceMotion ? (
            <View style={s.barFull} />
          ) : (
            <Animated.View
              style={[
                s.bar,
                { transform: [{ translateX: barTranslateX }] },
              ]}
            />
          )}
        </View>
      )}
    </View>
  );
}

// ─── Styles ──────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: 20,
  },
  orbital: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    ...StyleSheet.absoluteFillObject,
    borderWidth: 1.5,
  },
  arc: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
  },
  arcSegment: {
    flex: 1,
    borderWidth: 2,
    borderColor: 'transparent',
    borderTopColor: BRAND,
    borderRightColor: 'rgba(10,132,255,0.5)',
  },
  dotOrbit: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  dot: {
    position: 'absolute',
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
    backgroundColor: BRAND,
    shadowColor: BRAND,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.9,
    shadowRadius: 10,
    elevation: 6,
  },
  centerTile: {
    position: 'absolute',
    backgroundColor: '#0A0A0F',
    borderWidth: 0.5,
    borderColor: 'rgba(10,132,255,0.30)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
    elevation: 8,
  },
  centerT: {
    fontFamily: Fonts.black,
    color: BRAND,
    letterSpacing: -1,
    includeFontPadding: false,
  },
  barWrap: {
    width: 120,
    height: 3,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  bar: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    width: 60,
    borderRadius: 999,
    backgroundColor: BRAND,
    shadowColor: BRAND,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 10,
  },
  barFull: {
    flex: 1,
    backgroundColor: BRAND,
    borderRadius: 999,
  },
});
