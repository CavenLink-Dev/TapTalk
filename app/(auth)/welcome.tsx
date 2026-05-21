/**
 * app/(auth)/welcome.tsx
 * TapTalk landing screen — faithful port of Landing.jsx (VocaLink reference)
 *
 * Changes vs original:
 *  • Fixed navigation: "Get Started" → /(auth)/login?mode=signup
 *                      "I already have an account" → /(auth)/login
 *  • Replaced horizontal marquee carousel with a paged onboarding carousel:
 *      - One card visible at a time (full-width slide)
 *      - Dot indicators below
 *      - Auto-advances every 5 s; resets on manual swipe
 *      - Fully swipeable by hand
 */
import AuthBackground from '@/components/AuthBackground';
import { Fonts, FontSize, Spacing } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

const { width: SW } = Dimensions.get('window');

const LABEL    = '#FFFFFF';
const TERTIARY = 'rgba(235,235,245,0.30)';

// ─── Feature carousel data ────────────────────────────────────────────────
const FEATURES = [
  { emoji: '💬', title: 'Symbol boards',   body: 'AAC picture boards always at hand.',         tint: '#0A84FF' },
  { emoji: '👥', title: 'Care teams',      body: 'Workers, guardians, businesses connected.',  tint: '#BF5AF2' },
  { emoji: '🛡️', title: 'NDIS ready',      body: 'Consent, reports, privacy for AU care.',     tint: '#30D158' },
  { emoji: '🗣️', title: 'Voice & TTS',     body: 'AI voices, phrases, and speech output.',     tint: '#FF9F0A' },
  { emoji: '📋', title: 'My Plan',         body: 'Routines, First-Then, medication support.',  tint: '#FF375F' },
  { emoji: '📊', title: 'NDIS reporting',  body: 'Evidence, incidents, goals, budget.',        tint: '#5AC8FA' },
];

const AUTO_ADVANCE_MS = 5000;

// ─── Paged onboarding carousel ────────────────────────────────────────────
function OnboardingCarousel({ skip }: { skip: boolean }) {
  const flatRef = useRef<FlatList>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const activeIndexRef = useRef(0);

  const advance = useCallback(() => {
    const next = (activeIndexRef.current + 1) % FEATURES.length;
    flatRef.current?.scrollToIndex({ index: next, animated: !skip });
    activeIndexRef.current = next;
    setActiveIndex(next);
  }, [skip]);

  const startTimer = useCallback(() => {
    if (skip) return;
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(advance, AUTO_ADVANCE_MS);
  }, [advance, skip]);

  useEffect(() => {
    startTimer();
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [startTimer]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index != null) {
        const idx = viewableItems[0].index;
        activeIndexRef.current = idx;
        setActiveIndex(idx);
      }
    },
  ).current;

  const viewabilityConfig = useRef({ viewAreaCoveragePercentThreshold: 50 }).current;

  const onScrollBeginDrag = () => {
    // Reset timer on manual swipe so it doesn't jump mid-swipe
    startTimer();
  };

  const renderItem = ({ item }: { item: typeof FEATURES[0] }) => (
    <View style={car.card}>
      <Text style={car.emoji}>{item.emoji}</Text>
      <Text style={[car.title, { color: item.tint }]}>{item.title}</Text>
      <Text style={car.body}>{item.body}</Text>
    </View>
  );

  return (
    <View style={car.wrapper}>
      <FlatList
        ref={flatRef}
        data={FEATURES}
        renderItem={renderItem}
        keyExtractor={(_, i) => String(i)}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={viewabilityConfig}
        onScrollBeginDrag={onScrollBeginDrag}
        getItemLayout={(_, index) => ({ length: SW - 40, offset: (SW - 40) * index, index })}
        style={{ width: SW - 40 }}
        contentContainerStyle={{ gap: 0 }}
        snapToInterval={SW - 40}
        decelerationRate="fast"
      />

      {/* Dot indicators */}
      <View style={car.dots}>
        {FEATURES.map((_, i) => (
          <View
            key={i}
            style={[
              car.dot,
              i === activeIndex ? car.dotActive : car.dotInactive,
            ]}
          />
        ))}
      </View>
    </View>
  );
}

const car = StyleSheet.create({
  wrapper: { alignItems: 'center', gap: 12, width: SW - 40 },
  card: {
    width: SW - 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 0.5,
    borderColor: 'rgba(255,255,255,0.12)',
    padding: 24,
    gap: 8,
    alignItems: 'center',
    minHeight: 140,
    justifyContent: 'center',
  },
  emoji: { fontSize: 36, marginBottom: 4 },
  title: { fontFamily: Fonts.semibold, fontSize: 18, letterSpacing: -0.3, textAlign: 'center' },
  body:  { fontFamily: Fonts.regular, fontSize: 14, color: 'rgba(235,235,245,0.58)', lineHeight: 20, textAlign: 'center' },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { borderRadius: 999 },
  dotActive:   { width: 20, height: 6, backgroundColor: '#FFFFFF' },
  dotInactive: { width: 6,  height: 6, backgroundColor: 'rgba(255,255,255,0.30)' },
});

// ─── Shimmer CTA ──────────────────────────────────────────────────────────
function ShimmerCTA({ label, onPress, skip }: { label: string; onPress: () => void; skip: boolean }) {
  const shimX = useRef(new Animated.Value(-SW)).current;
  useEffect(() => {
    if (skip) return;
    const loop = Animated.loop(Animated.sequence([
      Animated.delay(2200),
      Animated.timing(shimX, { toValue: SW * 1.4, duration: 820, useNativeDriver: true }),
      Animated.timing(shimX, { toValue: -SW, duration: 0, useNativeDriver: true }),
    ]));
    loop.start();
    return () => loop.stop();
  }, [skip]);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={s.primaryBtn} accessibilityRole="button" accessibilityLabel={label}>
      <LinearGradient colors={['#0A84FF', '#0060CC']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <Animated.View pointerEvents="none" style={[s.shimmer, { transform: [{ translateX: shimX }] }]} />
      <Text style={s.primaryBtnText}>{label}</Text>
      <Text style={s.arrow}> →</Text>
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────
export default function WelcomeScreen() {
  const skip = useReduceMotion();

  // Six independent animated values — NOT in a loop (Rules of Hooks)
  const y0 = useRef(new Animated.Value(skip ? 0 : 16)).current;
  const o0 = useRef(new Animated.Value(skip ? 1 : 0)).current;
  const y1 = useRef(new Animated.Value(skip ? 0 : 16)).current;
  const o1 = useRef(new Animated.Value(skip ? 1 : 0)).current;
  const y2 = useRef(new Animated.Value(skip ? 0 : 16)).current;
  const o2 = useRef(new Animated.Value(skip ? 1 : 0)).current;
  const y3 = useRef(new Animated.Value(skip ? 0 : 16)).current;
  const o3 = useRef(new Animated.Value(skip ? 1 : 0)).current;
  const y4 = useRef(new Animated.Value(skip ? 0 : 16)).current;
  const o4 = useRef(new Animated.Value(skip ? 1 : 0)).current;
  const y5 = useRef(new Animated.Value(skip ? 0 : 16)).current;
  const o5 = useRef(new Animated.Value(skip ? 1 : 0)).current;

  const pairs: [Animated.Value, Animated.Value][] = [
    [y0, o0], [y1, o1], [y2, o2], [y3, o3], [y4, o4], [y5, o5],
  ];

  useEffect(() => {
    if (skip) return;
    const delays = [120, 220, 320, 440, 560, 760];
    pairs.forEach(([y, op], i) => {
      Animated.parallel([
        Animated.spring(y,  { toValue: 0, tension: 60, friction: 10, useNativeDriver: true, delay: delays[i] } as any),
        Animated.timing(op, { toValue: 1, duration: 500, delay: delays[i], useNativeDriver: true } as any),
      ]).start();
    });
  }, [skip]);

  const rise = (i: number) => ({
    opacity: pairs[i][1],
    transform: [{ translateY: pairs[i][0] }],
  });

  return (
    <View style={s.root}>
      <AuthBackground variant="mesh" />
      <View style={s.veil} />

      <SafeAreaView style={s.safe}>
        <View style={s.scroll}>

          {/* ── Hero ── */}
          <View style={s.hero}>

            {/* Wordmark — "Tap" white + "Talk" rainbow per-letter colours */}
            <Animated.View style={rise(0)}>
              <Text style={s.wordmarkRow} accessibilityLabel="TapTalk" accessibilityRole="header">
                <Text style={s.wWhite}>Tap</Text>
                <Text style={s.wR}>T</Text>
                <Text style={s.wA}>a</Text>
                <Text style={s.wL}>l</Text>
                <Text style={s.wK}>k</Text>
              </Text>
            </Animated.View>

            <Animated.Text style={[s.eyebrow, rise(1)]}>
              Where All Is Connected
            </Animated.Text>

            <Animated.Text style={[s.bodyCopy, rise(2)]}>
              TapTalk — made especially for NDIS participants, workers {'&'} businesses
            </Animated.Text>

            {/* Paged carousel — single card + dots */}
            <Animated.View style={[{ alignItems: 'center', width: SW - 40 }, rise(3)]}>
              <OnboardingCarousel skip={skip} />
            </Animated.View>

            {/* NDIS pill */}
            <Animated.View style={[s.pill, rise(4)]}>
              <View style={s.pillDot} />
              <Text style={s.pillText}>NDIS Compliant</Text>
            </Animated.View>
          </View>

          {/* ── CTA dock ── */}
          <Animated.View style={[s.dock, rise(5)]}>
            <ShimmerCTA
              label="Get Started"
              skip={skip}
              onPress={() => {
                Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
                router.push('/(auth)/login?mode=signup');
              }}
            />

            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                router.push('/(auth)/login');
              }}
              activeOpacity={0.85}
              style={s.secondaryBtn}
              accessibilityRole="button"
              accessibilityLabel="I already have an account"
            >
              <Text style={s.secondaryBtnText}>I already have an account</Text>
            </TouchableOpacity>

            <Text style={s.legal}>
              By continuing you agree to our Terms {'&'} Privacy Policy{'\n'}Australian Privacy Act 1988
            </Text>
          </Animated.View>

        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#000000' },
  veil: { ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.52)' },
  safe: { flex: 1 },
  scroll: {
    flex: 1,
    justifyContent: 'space-between',
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
    gap: 24,
  },

  hero: { alignItems: 'center', gap: 16, paddingTop: 8, paddingHorizontal: 20 },

  // Wordmark
  wordmarkRow: { textAlign: 'center' },
  wWhite: { fontFamily: Fonts.heavy, fontSize: 66, letterSpacing: -2.5, lineHeight: 72, color: '#FFFFFF' },
  wR:     { fontFamily: Fonts.heavy, fontSize: 66, letterSpacing: -2.5, lineHeight: 72, color: '#0A84FF' },
  wA:     { fontFamily: Fonts.heavy, fontSize: 66, letterSpacing: -2.5, lineHeight: 72, color: '#5A6EFF' },
  wL:     { fontFamily: Fonts.heavy, fontSize: 66, letterSpacing: -2.5, lineHeight: 72, color: '#BF5AF2' },
  wK:     { fontFamily: Fonts.heavy, fontSize: 66, letterSpacing: -2.5, lineHeight: 72, color: '#FF375F' },

  eyebrow:  { color: '#0A84FF', fontFamily: Fonts.semibold, fontSize: 13, letterSpacing: -0.08 },
  bodyCopy: { color: 'rgba(235,235,245,0.60)', fontFamily: Fonts.regular, fontSize: FontSize.md, lineHeight: 22, textAlign: 'center', maxWidth: 320 },

  pill:    { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: 'rgba(48,209,88,0.12)', borderWidth: 0.5, borderColor: 'rgba(48,209,88,0.30)', borderRadius: 999, paddingHorizontal: 12, paddingVertical: 4 },
  pillDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#30D158' },
  pillText:{ color: '#30D158', fontFamily: Fonts.semibold, fontSize: 11, letterSpacing: 0.02 },

  dock: { gap: 10, backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.08)', borderRadius: 20, padding: 16, marginHorizontal: 20 },

  primaryBtn:     { height: 52, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, overflow: 'hidden' },
  shimmer:        { position: 'absolute', top: 0, bottom: 0, width: 70, backgroundColor: 'rgba(255,255,255,0.25)', transform: [{ skewX: '-18deg' }] },
  primaryBtnText: { color: LABEL, fontFamily: Fonts.semibold, fontSize: 17, letterSpacing: -0.3, zIndex: 1 },
  arrow:          { color: LABEL, fontSize: 17, zIndex: 1 },

  secondaryBtn:     { height: 52, borderRadius: 14, backgroundColor: 'rgba(118,118,128,0.24)', borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  secondaryBtnText: { color: LABEL, fontFamily: Fonts.semibold, fontSize: 17, letterSpacing: -0.3 },

  legal: { color: TERTIARY, fontFamily: Fonts.regular, fontSize: 11, lineHeight: 16, textAlign: 'center', letterSpacing: 0.01, marginTop: 4 },
});
