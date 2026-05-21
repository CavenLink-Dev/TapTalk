/**
 * AuthBackground - iOS-style animated gradient + floating blob background
 * Used on all auth screens (login, register, welcome, consent, appearance).
 * Adapts to light / dark theme. Respects Reduce Motion.
 */

import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';
import { BlurView } from 'expo-blur';
import { Accelerometer } from 'expo-sensors';
import React, { useEffect, useMemo, useRef } from 'react';
import { Animated, Dimensions, Platform, StyleSheet, View } from 'react-native';
import Svg, { Defs, Rect, Stop, LinearGradient as SvgLinearGradient } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';

export type AuthBackgroundVariant = 'mesh' | 'symbols' | 'timeOfDay';

interface AuthBackgroundProps {
  variant?: AuthBackgroundVariant;
}

const { width: W, height: H } = Dimensions.get('window');

// ── Parallax tilt hook ────────────────────────────────────────────────────
// Subscribes to the accelerometer and returns a smoothed {x, y} pair of
// Animated values that drift the orb layer by a few points when the device
// tilts. Skipped on web and when Reduce Motion is on.
const PARALLAX_RANGE = 8; // points of drift at full tilt — subtle iOS depth
function useParallaxTilt(disabled: boolean) {
  const tx = useRef(new Animated.Value(0)).current;
  const ty = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (disabled || Platform.OS === 'web') return;
    let cancelled = false;
    Accelerometer.setUpdateInterval(80);
    const sub = Accelerometer.addListener(({ x, y }) => {
      if (cancelled) return;
      // Clamp accelerometer reading to ±1 g, then scale to the drift range.
      const cx = Math.max(-1, Math.min(1, x));
      const cy = Math.max(-1, Math.min(1, y));
      Animated.spring(tx, {
        toValue: -cx * PARALLAX_RANGE,
        useNativeDriver: true,
        speed: 6,
        bounciness: 4,
      }).start();
      Animated.spring(ty, {
        toValue: cy * PARALLAX_RANGE,
        useNativeDriver: true,
        speed: 6,
        bounciness: 4,
      }).start();
    });
    return () => {
      cancelled = true;
      sub.remove();
    };
  }, [disabled, tx, ty]);

  return { tx, ty };
}

interface BlobDef {
  id: number;
  size: number;
  x: number;
  y: number;
  color: string;
  opacity: number;
  duration: number;
  delay: number;
  amp: number;
}

// ── Hand-tuned to feel like an iOS "Liquid" wallpaper — soft, colourful,
//    confident. Works for kids ≥ 6 without feeling babyish for teens.
const LIGHT_BLOBS: BlobDef[] = [
  { id: 0, size: 280, x: -90,       y: -80,       color: '#1B8EF8', opacity: 0.22, duration: 7200, delay: 0,    amp: 24 },
  { id: 1, size: 220, x: W * 0.52,  y: -40,       color: '#C44AE8', opacity: 0.20, duration: 8500, delay: 700,  amp: 30 },
  { id: 2, size: 140, x: W * 0.78,  y: H * 0.22,  color: '#FF8C00', opacity: 0.18, duration: 5800, delay: 350,  amp: 18 },
  { id: 3, size: 200, x: -40,       y: H * 0.40,  color: '#4CAF50', opacity: 0.16, duration: 9200, delay: 1400, amp: 26 },
  { id: 4, size: 110, x: W * 0.46,  y: H * 0.50,  color: '#FF4081', opacity: 0.18, duration: 6300, delay: 450,  amp: 16 },
  { id: 5, size: 170, x: W * 0.62,  y: H * 0.62,  color: '#5E5CE6', opacity: 0.16, duration: 7800, delay: 900,  amp: 22 },
  { id: 6, size: 90,  x: W * 0.14,  y: H * 0.72,  color: '#00BCD4', opacity: 0.18, duration: 6000, delay: 200,  amp: 14 },
  { id: 7, size: 160, x: W * 0.70,  y: H * 0.85,  color: '#FFD60A', opacity: 0.14, duration: 8400, delay: 1100, amp: 20 },
  { id: 8, size: 70,  x: W * 0.36,  y: H * 0.92,  color: '#FF375F', opacity: 0.18, duration: 5500, delay: 550,  amp: 12 },
  { id: 9, size: 95,  x: W * 0.04,  y: H * 0.16,  color: '#30D158', opacity: 0.15, duration: 7000, delay: 1700, amp: 14 },
];

const DARK_BLOBS: BlobDef[] = [
  { id: 0, size: 300, x: -110,      y: -90,       color: '#0A84FF', opacity: 0.32, duration: 7200, delay: 0,    amp: 26 },
  { id: 1, size: 230, x: W * 0.50,  y: -60,       color: '#BF5AF2', opacity: 0.30, duration: 8500, delay: 700,  amp: 32 },
  { id: 2, size: 150, x: W * 0.76,  y: H * 0.20,  color: '#FF9F0A', opacity: 0.26, duration: 5800, delay: 350,  amp: 20 },
  { id: 3, size: 210, x: -50,       y: H * 0.38,  color: '#30D158', opacity: 0.24, duration: 9200, delay: 1400, amp: 28 },
  { id: 4, size: 120, x: W * 0.48,  y: H * 0.50,  color: '#FF375F', opacity: 0.28, duration: 6300, delay: 450,  amp: 18 },
  { id: 5, size: 180, x: W * 0.60,  y: H * 0.62,  color: '#5E5CE6', opacity: 0.26, duration: 7800, delay: 900,  amp: 24 },
  { id: 6, size: 100, x: W * 0.12,  y: H * 0.72,  color: '#64D2FF', opacity: 0.28, duration: 6000, delay: 200,  amp: 14 },
  { id: 7, size: 170, x: W * 0.68,  y: H * 0.86,  color: '#FFD60A', opacity: 0.22, duration: 8400, delay: 1100, amp: 22 },
  { id: 8, size: 80,  x: W * 0.34,  y: H * 0.92,  color: '#FF6B9D', opacity: 0.26, duration: 5500, delay: 550,  amp: 14 },
  { id: 9, size: 105, x: W * 0.02,  y: H * 0.14,  color: '#26FFA8', opacity: 0.22, duration: 7000, delay: 1700, amp: 16 },
];

function Blob({ def, skipAnim }: { def: BlobDef; skipAnim: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (skipAnim) return;
    const loop = Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(anim, { toValue: 1, duration: def.duration, delay: def.delay, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: def.duration, useNativeDriver: true }),
        ]),
        Animated.sequence([
          Animated.timing(scaleAnim, { toValue: 1, duration: def.duration * 1.15, delay: def.delay, useNativeDriver: true }),
          Animated.timing(scaleAnim, { toValue: 0, duration: def.duration * 1.15, useNativeDriver: true }),
        ]),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [skipAnim, def.duration, def.delay]);

  const translateY = skipAnim
    ? 0
    : anim.interpolate({ inputRange: [0, 1], outputRange: [0, -def.amp] });
  const scale = skipAnim
    ? 1
    : scaleAnim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [1, 1.07, 1] });

  return (
    <Animated.View
      style={[
        styles.blob,
        {
          width: def.size,
          height: def.size,
          borderRadius: def.size / 2,
          backgroundColor: def.color,
          opacity: def.opacity,
          left: def.x,
          top: def.y,
          transform: [
            { translateY: translateY as any },
            { scale: scale as any },
          ],
        },
      ]}
    />
  );
}

export default function AuthBackground({ variant = 'mesh' }: AuthBackgroundProps = {}) {
  const { scheme } = useTheme();
  const reduceMotion = useReduceMotion();

  if (variant === 'symbols') {
    return <SymbolsBackground scheme={scheme} reduceMotion={reduceMotion} />;
  }
  if (variant === 'timeOfDay') {
    return <TimeOfDayBackground scheme={scheme} reduceMotion={reduceMotion} />;
  }
  return <MeshBackground scheme={scheme} reduceMotion={reduceMotion} />;
}

function MeshBackground({ scheme, reduceMotion }: { scheme: 'light' | 'dark'; reduceMotion: boolean }) {
  const blobs = scheme === 'dark' ? DARK_BLOBS : LIGHT_BLOBS;
  const { tx, ty } = useParallaxTilt(reduceMotion);
  // iOS-native deep gradient. Dark scheme leans into navy → indigo → near-black
  // to make the colourful blobs read like glass orbs on a moody backdrop —
  // mature enough for teens, dreamy enough for younger users.
  const g = scheme === 'dark'
    ? { c0: '#070C1A', c1: '#0F0A24', c2: '#050810' }
    : { c0: '#C2DEFF', c1: '#D9C2FF', c2: '#EEF8FF' };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinearGradient id="authGrad" x1="0" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor={g.c0} stopOpacity="1" />
            <Stop offset="0.45" stopColor={g.c1} stopOpacity="1" />
            <Stop offset="1" stopColor={g.c2} stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#authGrad)" />
      </Svg>

      {/* Colour blobs — drift with device tilt for an iOS parallax feel */}
      <Animated.View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { transform: [{ translateX: tx }, { translateY: ty }] },
        ]}
      >
        {blobs.map((b) => (
          <Blob key={b.id} def={b} skipAnim={reduceMotion} />
        ))}
      </Animated.View>

      {/* iOS-style frosted blur veil — softens the orbs into "liquid glass"
          and lets the foreground content sit crisply on top. */}
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={scheme === 'dark' ? 38 : 30}
          tint={scheme === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : (
        <View
          style={[
            StyleSheet.absoluteFill,
            { backgroundColor: scheme === 'dark' ? 'rgba(5,8,16,0.18)' : 'rgba(255,255,255,0.22)' },
          ]}
          pointerEvents="none"
        />
      )}

      {/* Subtle top-edge sheen for that iOS depth */}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: scheme === 'dark' ? 'rgba(255,255,255,0.02)' : 'rgba(255,255,255,0.04)',
          },
        ]}
      />
    </View>
  );
}

interface FloatingSymbolDef {
  id: number;
  icon: keyof typeof Ionicons.glyphMap;
  size: number;
  x: number;
  y: number;
  color: string;
  opacity: number;
  duration: number;
  delay: number;
  amp: number;
}

const SYMBOL_DEFS: FloatingSymbolDef[] = [
  { id: 0, icon: 'chatbubbles',       size: 96, x: W * 0.08, y: H * 0.10, color: '#1B8EF8', opacity: 0.18, duration: 7400, delay: 0,    amp: 18 },
  { id: 1, icon: 'heart',             size: 64, x: W * 0.72, y: H * 0.16, color: '#FF4081', opacity: 0.16, duration: 6800, delay: 600,  amp: 14 },
  { id: 2, icon: 'happy',             size: 80, x: W * 0.60, y: H * 0.36, color: '#FF8C00', opacity: 0.15, duration: 8100, delay: 300,  amp: 20 },
  { id: 3, icon: 'calendar',          size: 70, x: W * 0.10, y: H * 0.46, color: '#5E5CE6', opacity: 0.14, duration: 7200, delay: 1200, amp: 16 },
  { id: 4, icon: 'shield-checkmark',  size: 78, x: W * 0.68, y: H * 0.58, color: '#4CAF50', opacity: 0.15, duration: 8600, delay: 800,  amp: 18 },
  { id: 5, icon: 'hand-right',        size: 60, x: W * 0.18, y: H * 0.72, color: '#C44AE8', opacity: 0.14, duration: 6500, delay: 400,  amp: 14 },
  { id: 6, icon: 'sparkles',          size: 56, x: W * 0.78, y: H * 0.82, color: '#1B8EF8', opacity: 0.13, duration: 6000, delay: 200,  amp: 12 },
];

function FloatingSymbol({ def, skipAnim, dim }: { def: FloatingSymbolDef; skipAnim: boolean; dim: boolean }) {
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (skipAnim) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: def.duration, delay: def.delay, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0, duration: def.duration, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [skipAnim, def.duration, def.delay]);

  const translateY = skipAnim
    ? 0
    : anim.interpolate({ inputRange: [0, 1], outputRange: [0, -def.amp] });

  return (
    <Animated.View
      style={[
        styles.blob,
        {
          left: def.x,
          top: def.y,
          opacity: dim ? def.opacity * 0.7 : def.opacity,
          transform: [{ translateY: translateY as any }],
        },
      ]}
    >
      <Ionicons name={def.icon} size={def.size} color={def.color} />
    </Animated.View>
  );
}

function SymbolsBackground({ scheme, reduceMotion }: { scheme: 'light' | 'dark'; reduceMotion: boolean }) {
  const g = scheme === 'dark'
    ? { c0: '#0A1525', c1: '#10182A', c2: '#0D1B2A' }
    : { c0: '#E8F1FF', c1: '#F4EBFF', c2: '#FFF5E8' };

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinearGradient id="authGradSymbols" x1="0" y1="0" x2="0.7" y2="1">
            <Stop offset="0" stopColor={g.c0} stopOpacity="1" />
            <Stop offset="0.5" stopColor={g.c1} stopOpacity="1" />
            <Stop offset="1" stopColor={g.c2} stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#authGradSymbols)" />
      </Svg>
      {SYMBOL_DEFS.map((s) => (
        <FloatingSymbol key={s.id} def={s} skipAnim={reduceMotion} dim={scheme === 'dark'} />
      ))}
    </View>
  );
}

function getTimeOfDayPalette(scheme: 'light' | 'dark') {
  const hour = new Date().getHours();
  // Dawn 5-8, Day 8-17, Dusk 17-20, Night 20-5
  if (hour >= 5 && hour < 8) {
    return scheme === 'dark'
      ? { c0: '#2A1830', c1: '#3D1F2B', c2: '#4A2B1A' }
      : { c0: '#FFD8C2', c1: '#FFC2D8', c2: '#E8C2FF' };
  }
  if (hour >= 8 && hour < 17) {
    return scheme === 'dark'
      ? { c0: '#0A2540', c1: '#143358', c2: '#1E4670' }
      : { c0: '#C2E0FF', c1: '#DEEEFF', c2: '#F0F8FF' };
  }
  if (hour >= 17 && hour < 20) {
    return scheme === 'dark'
      ? { c0: '#3A1A2A', c1: '#4A2030', c2: '#2A1840' }
      : { c0: '#FFC8A8', c1: '#FFB8C8', c2: '#D8C2FF' };
  }
  // Night
  return scheme === 'dark'
    ? { c0: '#050B18', c1: '#0A1228', c2: '#0E1A38' }
    : { c0: '#1A2540', c1: '#2A3558', c2: '#3D4880' };
}

function TimeOfDayBackground({ scheme, reduceMotion }: { scheme: 'light' | 'dark'; reduceMotion: boolean }) {
  const palette = useMemo(() => getTimeOfDayPalette(scheme), [scheme]);
  const blobs = scheme === 'dark' ? DARK_BLOBS : LIGHT_BLOBS;

  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={W} height={H} style={StyleSheet.absoluteFill}>
        <Defs>
          <SvgLinearGradient id="authGradTOD" x1="0" y1="0" x2="0.8" y2="1">
            <Stop offset="0" stopColor={palette.c0} stopOpacity="1" />
            <Stop offset="0.5" stopColor={palette.c1} stopOpacity="1" />
            <Stop offset="1" stopColor={palette.c2} stopOpacity="1" />
          </SvgLinearGradient>
        </Defs>
        <Rect width={W} height={H} fill="url(#authGradTOD)" />
      </Svg>
      {blobs.slice(0, 6).map((b) => (
        <Blob key={b.id} def={{ ...b, opacity: b.opacity * 0.85 }} skipAnim={reduceMotion} />
      ))}
      {Platform.OS !== 'web' ? (
        <BlurView
          intensity={scheme === 'dark' ? 34 : 28}
          tint={scheme === 'dark' ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
          style={StyleSheet.absoluteFill}
          pointerEvents="none"
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  blob: { position: 'absolute' },
});
