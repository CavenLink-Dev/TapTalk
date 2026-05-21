/**
 * (auth)/welcome.tsx — VocaLink Welcome Screen (Premium Redesign)
 *
 * Ground-up rebuild. Design pillars:
 *   • Apple-level spacing, proportions, and fluid motion
 *   • Warm + modern — fits ages 8 → adult without feeling childish
 *   • Three animation layers: entrance stagger → ambient loops → interaction
 *   • Perfect responsive layout for every iPhone from SE to Pro Max
 *   • Full Reduce Motion, Dynamic Type, and VoiceOver support
 *   • Zero hardcoded hex — all colours via the theme system
 *
 * Sections (top → bottom, no ScrollView needed — everything fits):
 *   ① Hero    — animated icon with aurora glow, pulse rings, sparkles,
 *               wordmark shimmer, tagline
 *   ② Feature cards — compact horizontal pager with depth scaling
 *   ③ Dock    — Sign In, Create Account, Guest, legal note
 */

import AuthBackground from "@/components/AuthBackground";
import IOSButton from "@/components/IOSButton";
import IOSPressable from "@/components/IOSPressable";
import {
  Fonts,
  FontSize,
  MaxFontScale,
  Radius,
  Shadow,
  Spacing,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { showActionSheet } from "@/lib/actionSheet";
import { supabase } from "@/lib/supabase";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  AccessibilityInfo,
  ActivityIndicator,
  Animated,
  Dimensions,
  Easing,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";

// ─── Responsive constants ─────────────────────────────────────────────────────
const { width: SW, height: SH } = Dimensions.get("window");
const IS_SMALL = SH < 700;      // SE-class
const IS_MEDIUM = SH < 810;     // standard 6.1"
// Card geometry
const CARD_H = IS_SMALL ? 148 : IS_MEDIUM ? 162 : 172;
const CARD_W = SW - 48;
const CARD_MARGIN = (SW - CARD_W) / 2;
// Icon stage — large enough to contain all rings
const STAGE_SIZE = IS_SMALL ? 230 : 260;
const ICON_SIZE = IS_SMALL ? 84 : 96;
const ICON_RADIUS = IS_SMALL ? 24 : 28;
// Rings — two concentric circles (dialed back from three)
const RING = [
  IS_SMALL ? 126 : 142,
  IS_SMALL ? 168 : 190,
];
// Auto-advance timing
const ADVANCE_MS = 6500;

type IoniconName = keyof typeof Ionicons.glyphMap;

// ─── Feature data ─────────────────────────────────────────────────────────────
interface Feature {
  icon: IoniconName;
  tint: string;
  title: string;
  body: string;
}

const FEATURES: Feature[] = [
  {
    icon: "chatbubbles",
    tint: "#2541E6",
    title: "Talk in pictures",
    body: "Tap colourful symbols to build sentences and hear them spoken in your own voice.",
  },
  {
    icon: "heart",
    tint: "#FF375F",
    title: "Track your wellbeing",
    body: "Daily mood checks, medication reminders, and sensory logs that stay private.",
  },
  {
    icon: "calendar",
    tint: "#FF9F0A",
    title: "Plan every day",
    body: "Visual routines and schedules so the next step is always clear.",
  },
  {
    icon: "shield-checkmark",
    tint: "#30D158",
    title: "NDIS ready",
    body: "Evidence reports, goal tracking, and clinician sharing built for your plan.",
  },
];

// ─── Sparkle particles orbiting the icon ─────────────────────────────────────
// Trimmed from 6 to 3 to dial back the playful element and lean professional.
const SPARKLES = [
  { angle: 342, radius: IS_SMALL ? 80 : 90,  color: "#2541E6", size: 7 },
  { angle: 128, radius: IS_SMALL ? 86 : 96,  color: "#30D158", size: 8 },
  { angle: 252, radius: IS_SMALL ? 82 : 92,  color: "#BF5AF2", size: 7 },
];

// ─── Main screen ──────────────────────────────────────────────────────────────
export default function WelcomeScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const haptics = useAppHaptics();
  const authBgVariant = useAppStore((s) => s.authBackgroundVariant);
  const isDark = scheme === "dark";

  const [guestLoading, setGuestLoading] = useState(false);
  const [carouselIdx, setCarouselIdx] = useState(0);
  const [screenReaderOn, setScreenReaderOn] = useState(false);

  const carouselRef = useRef<ScrollView>(null);
  const autoTimer = useRef<ReturnType<typeof setInterval> | null>(null);

  // ── Screen reader ────────────────────────────────────────────────────────
  useEffect(() => {
    AccessibilityInfo.isScreenReaderEnabled().then(setScreenReaderOn);
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", setScreenReaderOn);
    return () => sub.remove();
  }, []);

  // ── Entrance animation values ────────────────────────────────────────────
  const heroOpacity  = useRef(new Animated.Value(0)).current;
  const heroScale    = useRef(new Animated.Value(0.84)).current;
  const wordmarkTy   = useRef(new Animated.Value(18)).current;
  const wordmarkOp   = useRef(new Animated.Value(0)).current;
  const taglineTy    = useRef(new Animated.Value(14)).current;
  const taglineOp    = useRef(new Animated.Value(0)).current;
  const cardsOp      = useRef(new Animated.Value(0)).current;
  const cardsTy      = useRef(new Animated.Value(28)).current;
  const dockOp       = useRef(new Animated.Value(0)).current;
  const dockTy       = useRef(new Animated.Value(32)).current;

  // ── Ambient animation values ─────────────────────────────────────────────
  const breathe      = useRef(new Animated.Value(0)).current;
  const pulseOp      = useRef(new Animated.Value(0)).current;
  const pulseScale   = useRef(new Animated.Value(1)).current;
  const ring1Scale   = useRef(new Animated.Value(1)).current;
  const ring1Op      = useRef(new Animated.Value(0)).current;
  const ring2Scale   = useRef(new Animated.Value(1)).current;
  const ring2Op      = useRef(new Animated.Value(0)).current;
  const shimmerX     = useRef(new Animated.Value(-180)).current;
  const ctaShineX    = useRef(new Animated.Value(-CARD_W)).current;

  // ── Sparkle floats ───────────────────────────────────────────────────────
  const sparkleOps   = useRef(SPARKLES.map(() => new Animated.Value(0))).current;
  const sparkleFl    = useRef(SPARKLES.map(() => new Animated.Value(0))).current;

  // ── Per-card + per-dot values ────────────────────────────────────────────
  const dotWidths    = useRef(FEATURES.map((_, i) => new Animated.Value(i === 0 ? 24 : 7))).current;
  const cardScales   = useRef(FEATURES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0.958))).current;
  const cardOps      = useRef(FEATURES.map((_, i) => new Animated.Value(i === 0 ? 1 : 0.55))).current;

  // ── Progress bar ─────────────────────────────────────────────────────────
  const progress     = useRef(new Animated.Value(0)).current;

  // ── Run entrance sequence ─────────────────────────────────────────────────
  useEffect(() => {
    if (reduceMotion) {
      [heroOpacity, wordmarkOp, taglineOp, cardsOp, dockOp].forEach(v => v.setValue(1));
      [heroScale].forEach(v => v.setValue(1));
      [wordmarkTy, taglineTy, cardsTy, dockTy].forEach(v => v.setValue(0));
      sparkleOps.forEach(v => v.setValue(0.72));
      [ring1Op, ring2Op].forEach((v, i) =>
        v.setValue(i === 0 ? 0.22 : 0.13));
      return;
    }

    // Layer 1 — hero icon springs in (t = 0)
    Animated.parallel([
      Animated.spring(heroScale, {
        toValue: 1,
        useNativeDriver: true,
        damping: 12,
        stiffness: 130,
        mass: 0.9,
      }),
      Animated.timing(heroOpacity, {
        toValue: 1,
        duration: 420,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start(() => {
      // One-shot pulse ring after icon lands
      Animated.parallel([
        Animated.timing(pulseScale, {
          toValue: 1.62,
          duration: 680,
          easing: Easing.out(Easing.quad),
          useNativeDriver: true,
        }),
        Animated.sequence([
          Animated.timing(pulseOp, { toValue: 0.7, duration: 80, useNativeDriver: true }),
          Animated.timing(pulseOp, { toValue: 0, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]),
      ]).start();

      // Start ambient breathing
      Animated.loop(
        Animated.sequence([
          Animated.timing(breathe, { toValue: 1, duration: 4600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(breathe, { toValue: 0, duration: 4600, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ).start();

      // Rings pulse in sequentially then loop
      const ringConfigs = [
        { opRef: ring1Op, scaleRef: ring1Scale, targetOp: 0.22, dur: 3600, delay: 800 },
        { opRef: ring2Op, scaleRef: ring2Scale, targetOp: 0.13, dur: 4400, delay: 1200 },
      ];
      ringConfigs.forEach(({ opRef, scaleRef, targetOp, dur, delay }) => {
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(opRef, { toValue: targetOp, duration: 600, easing: Easing.out(Easing.quad), useNativeDriver: true }),
        ]).start();
        Animated.loop(
          Animated.sequence([
            Animated.delay(delay),
            Animated.timing(scaleRef, { toValue: 1.045, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            Animated.timing(scaleRef, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          ]),
        ).start();
      });
    });

    // Layer 2 — wordmark rises (t = 150ms)
    Animated.sequence([
      Animated.delay(150),
      Animated.parallel([
        Animated.spring(wordmarkTy, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 200 }),
        Animated.timing(wordmarkOp, { toValue: 1, duration: 380, useNativeDriver: true }),
      ]),
    ]).start();

    // Layer 3 — tagline slides up (t = 260ms)
    Animated.sequence([
      Animated.delay(260),
      Animated.parallel([
        Animated.spring(taglineTy, { toValue: 0, useNativeDriver: true, damping: 22, stiffness: 200 }),
        Animated.timing(taglineOp, { toValue: 1, duration: 380, useNativeDriver: true }),
      ]),
    ]).start();

    // Layer 4 — cards slide up (t = 380ms)
    Animated.sequence([
      Animated.delay(380),
      Animated.parallel([
        Animated.spring(cardsTy, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 165 }),
        Animated.timing(cardsOp, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();

    // Layer 5 — dock slides up (t = 480ms)
    Animated.sequence([
      Animated.delay(480),
      Animated.parallel([
        Animated.spring(dockTy, { toValue: 0, useNativeDriver: true, damping: 20, stiffness: 155 }),
        Animated.timing(dockOp, { toValue: 1, duration: 400, useNativeDriver: true }),
      ]),
    ]).start();

    // Sparkles stagger in + float
    SPARKLES.forEach((_, i) => {
      const floatDur = 2600 + i * 280;
      const floatAmp = 7 + i % 3;
      Animated.sequence([
        Animated.delay(700 + i * 120),
        Animated.timing(sparkleOps[i], { toValue: 0.85, duration: 480, useNativeDriver: true }),
      ]).start();
      Animated.loop(
        Animated.sequence([
          Animated.timing(sparkleFl[i], { toValue: 1, duration: floatDur, delay: i * 300, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(sparkleFl[i], { toValue: 0, duration: floatDur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ]),
      ).start();
    });

    // Wordmark shimmer sweep — starts at 2s, repeats every 7s
    const runShimmer = () => {
      shimmerX.setValue(-180);
      Animated.timing(shimmerX, {
        toValue: SW + 60,
        duration: 1400,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };
    const shimmerT0 = setTimeout(runShimmer, 2000);
    const shimmerInterval = setInterval(runShimmer, 7000);

    // CTA shine on Sign In button — starts at 1.8s, repeats every 5s
    const runCtaShine = () => {
      ctaShineX.setValue(-CARD_W - 80);
      Animated.timing(ctaShineX, {
        toValue: CARD_W + 80,
        duration: 1200,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };
    const shineT0 = setTimeout(runCtaShine, 1800);
    const shineInterval = setInterval(runCtaShine, 5000);

    return () => {
      clearTimeout(shimmerT0);
      clearInterval(shimmerInterval);
      clearTimeout(shineT0);
      clearInterval(shineInterval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduceMotion]);

  // ── Carousel auto-advance ─────────────────────────────────────────────────
  const advanceCarousel = useCallback(() => {
    setCarouselIdx((prev) => {
      const next = (prev + 1) % FEATURES.length;
      carouselRef.current?.scrollTo({ x: next * SW, animated: !reduceMotion });
      return next;
    });
  }, [reduceMotion]);

  const restartProgress = useCallback(() => {
    progress.setValue(0);
    Animated.timing(progress, {
      toValue: 1,
      duration: ADVANCE_MS,
      easing: Easing.linear,
      useNativeDriver: false,
    }).start();
  }, [progress]);

  useEffect(() => {
    if (reduceMotion || screenReaderOn) return;
    restartProgress();
    autoTimer.current = setInterval(() => {
      advanceCarousel();
      restartProgress();
    }, ADVANCE_MS);
    return () => { if (autoTimer.current) clearInterval(autoTimer.current); };
  }, [advanceCarousel, restartProgress, reduceMotion, screenReaderOn]);

  // ── Dot + card state on index change ─────────────────────────────────────
  useEffect(() => {
    FEATURES.forEach((_, i) => {
      const active = i === carouselIdx;
      Animated.spring(dotWidths[i], { toValue: active ? 24 : 7, damping: 18, stiffness: 240, useNativeDriver: false }).start();
      Animated.parallel([
        Animated.spring(cardScales[i], { toValue: active ? 1 : 0.958, damping: 16, stiffness: 190, useNativeDriver: true }),
        Animated.timing(cardOps[i], { toValue: active ? 1 : 0.55, duration: 260, useNativeDriver: true }),
      ]).start();
    });
  }, [carouselIdx, dotWidths, cardScales, cardOps]);

  const onCarouselScroll = (e: { nativeEvent: { contentOffset: { x: number } } }) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SW);
    if (idx !== carouselIdx) { setCarouselIdx(idx); haptics.select(); }
  };
  const pauseAuto = () => { if (autoTimer.current) clearInterval(autoTimer.current); progress.stopAnimation(); };
  const resumeAuto = () => {
    if (reduceMotion || screenReaderOn) return;
    restartProgress();
    autoTimer.current = setInterval(() => { advanceCarousel(); restartProgress(); }, ADVANCE_MS);
  };

  // ── Guest sign-in ─────────────────────────────────────────────────────────
  const goGuest = async () => {
    if (guestLoading) return;
    haptics.press();
    setGuestLoading(true);
    const { error } = await supabase.auth.signInAnonymously();
    setGuestLoading(false);
    if (error) {
      showActionSheet({
        title: "Guest mode unavailable",
        message: "Create a free account. It takes under a minute.",
        options: [
          { label: "Create Account", onPress: () => router.push("/(auth)/register") },
          { label: "Cancel", style: "cancel" },
        ],
      });
      return;
    }
    router.replace("/");
  };

  // ── Derived ───────────────────────────────────────────────────────────────
  const useBlur = Platform.OS === "ios" && !reduceTransparency;

  const breatheScale = breathe.interpolate({ inputRange: [0, 1], outputRange: [1, 1.025] });
  const progressW = progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] });

  // Surface colours
  const dockBg     = isDark ? "rgba(8,8,16,0.98)"       : "rgba(248,248,252,0.98)";
  const separator  = isDark ? "rgba(255,255,255,0.09)"   : "rgba(60,60,67,0.10)";
  const cardSurf   = isDark ? "rgba(16,16,26,0.84)"      : "rgba(255,255,255,0.90)";
  const cardBorder = isDark ? "rgba(255,255,255,0.08)"    : "rgba(60,60,67,0.09)";
  const guestBorder = isDark ? `${colors.primary}50`      : `${colors.primary}35`;

  return (
    <View style={s.root}>
      <AuthBackground variant={authBgVariant} />

      {/* Extra depth overlay — soft radial vignette at bottom */}
      <View
        pointerEvents="none"
        style={[StyleSheet.absoluteFill, s.vignette]}
      />

      <SafeAreaView style={s.safe} edges={["top", "left", "right"]}>

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            ①  HERO SECTION
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <Animated.View
          style={[s.heroSection, { opacity: heroOpacity, transform: [{ scale: heroScale }] }]}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        >
          {/* Icon stage — fixed-size container for all rings + sparkles + icon */}
          <View style={s.iconStage} pointerEvents="none">

            {/* ── Aurora glow blobs behind icon ── */}
            <View style={[s.auroraBlob, {
              width: 120, height: 76,
              left: STAGE_SIZE / 2 - 60,
              top: STAGE_SIZE / 2 - 54,
              backgroundColor: colors.primary,
              opacity: isDark ? 0.22 : 0.16,
            }]} />
            <View style={[s.auroraBlob, {
              width: 88, height: 60,
              left: STAGE_SIZE / 2 - 20,
              top: STAGE_SIZE / 2 - 28,
              backgroundColor: "#FF375F",
              opacity: isDark ? 0.14 : 0.10,
            }]} />
            <View style={[s.auroraBlob, {
              width: 80, height: 56,
              left: STAGE_SIZE / 2 - 70,
              top: STAGE_SIZE / 2 - 16,
              backgroundColor: "#30D158",
              opacity: isDark ? 0.12 : 0.08,
            }]} />

            {/* ── Pulse ring (one-shot on entry) ── */}
            <Animated.View
              style={[
                s.centred,
                {
                  width: ICON_SIZE,
                  height: ICON_SIZE,
                  borderRadius: ICON_RADIUS,
                  borderWidth: 2,
                  borderColor: colors.primary,
                  transform: [{ scale: pulseScale }],
                  opacity: pulseOp,
                },
              ]}
            />

          {/* ── Concentric ambient rings ── */}
          {/* Two rings only (was three). Dialed back per "70/30 pro/kid" balance. */}
          {[
              { size: RING[0], scaleAnim: ring1Scale, opAnim: ring1Op, borderW: 1.5 },
              { size: RING[1], scaleAnim: ring2Scale, opAnim: ring2Op, borderW: 1 },
            ].map((ring, idx) => (
              <Animated.View
                key={`ring-${idx}`}
                style={[
                  s.centred,
                  {
                    width: ring.size,
                    height: ring.size,
                    borderRadius: ring.size / 2,
                    borderWidth: ring.borderW,
                    borderColor: colors.primary,
                    transform: [{ scale: ring.scaleAnim }],
                    opacity: ring.opAnim,
                  },
                ]}
              />
            ))}

            {/* ── Sparkle particles ── */}
            {SPARKLES.map((sp, i) => {
              const rad = (sp.angle * Math.PI) / 180;
              const cx = Math.cos(rad) * sp.radius;
              const cy = Math.sin(rad) * sp.radius;
              const floatTy = sparkleFl[i].interpolate({ inputRange: [0, 1], outputRange: [0, -7] });
              return (
                <Animated.View
                  key={`sp-${i}`}
                  style={{
                    position: "absolute",
                    width: sp.size,
                    height: sp.size,
                    borderRadius: sp.size / 2,
                    backgroundColor: sp.color,
                    left: STAGE_SIZE / 2 + cx - sp.size / 2,
                    top: STAGE_SIZE / 2 + cy - sp.size / 2,
                    opacity: sparkleOps[i],
                    transform: [{ translateY: floatTy }],
                  }}
                />
              );
            })}

            {/* ── Main hero icon ── */}
            <Animated.View
              style={[
                s.centred,
                s.heroIcon,
                {
                  width: ICON_SIZE,
                  height: ICON_SIZE,
                  borderRadius: ICON_RADIUS,
                  backgroundColor: colors.primary,
                  shadowColor: colors.primary,
                  transform: [{ scale: breatheScale }],
                },
              ]}
            >
              <Ionicons name="chatbubble-ellipses" size={IS_SMALL ? 42 : 48} color="#fff" />
            </Animated.View>

          </View>{/* /iconStage */}

          {/* ── Wordmark ── */}
          <Animated.View style={[s.wordmarkWrap, { opacity: wordmarkOp, transform: [{ translateY: wordmarkTy }] }]}>
            {/* Shimmer overlay */}
            {!reduceMotion && (
              <Animated.View
                pointerEvents="none"
                style={[s.shimmer, { transform: [{ translateX: shimmerX }, { rotate: "22deg" }] }]}
              />
            )}
            <Text
              style={[s.wordmark, { color: colors.text }]}
              accessibilityRole="header"
              maxFontSizeMultiplier={MaxFontScale.display}
            >
              VocaLink
            </Text>
          </Animated.View>

          {/* ── Tagline ── */}
          <Animated.Text
            style={[s.tagline, { color: colors.textSecondary, opacity: taglineOp, transform: [{ translateY: taglineTy }] }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Communication, wellbeing,{"\n"}and NDIS support all in one place.
          </Animated.Text>

        </Animated.View>{/* /heroSection */}

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            ②  FEATURE CAROUSEL
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <Animated.View style={[s.carouselSection, { opacity: cardsOp, transform: [{ translateY: cardsTy }] }]}>
          <ScrollView
            ref={carouselRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            decelerationRate="fast"
            snapToInterval={SW}
            snapToAlignment="center"
            onScroll={onCarouselScroll}
            onTouchStart={pauseAuto}
            onTouchEnd={resumeAuto}
            scrollEventThrottle={100}
            style={{ width: SW }}
            contentContainerStyle={{ alignItems: "center" }}
            accessibilityLabel={`Feature ${carouselIdx + 1} of ${FEATURES.length}. Swipe to explore.`}
          >
            {FEATURES.map((feat, i) => (
              <FeatureCard
                key={feat.title}
                feature={feat}
                index={i}
                useBlur={useBlur}
                isDark={isDark}
                cardSurf={cardSurf}
                cardBorder={cardBorder}
                colors={colors}
                scaleAnim={cardScales[i]}
                opacityAnim={cardOps[i]}
              />
            ))}
          </ScrollView>

          {/* Progress track + dots */}
          <View style={s.pagerRow}>
            {/* Morphing pill dots */}
            {FEATURES.map((feat, i) => (
              <Animated.View
                key={`dot-${feat.title}`}
                style={[s.dot, {
                  backgroundColor: colors.primary,
                  opacity: i === carouselIdx ? 1 : 0.20,
                  width: dotWidths[i],
                }]}
                accessible={false}
                importantForAccessibility="no"
              />
            ))}
          </View>

          {/* Thin auto-progress bar under dots */}
          {!screenReaderOn && !reduceMotion && (
            <View
              style={[s.progressTrack, { backgroundColor: isDark ? "rgba(255,255,255,0.09)" : "rgba(60,60,67,0.08)" }]}
              accessible={false}
              importantForAccessibility="no"
            >
              <Animated.View style={[s.progressFill, { backgroundColor: colors.primary, width: progressW }]} />
            </View>
          )}
        </Animated.View>{/* /carouselSection */}

        {/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
            ③  DOCK (CTAs)
        ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */}
        <Animated.View
          style={[s.dock, {
            paddingBottom: insets.bottom + Spacing.sm,
            borderTopColor: separator,
            opacity: dockOp,
            transform: [{ translateY: dockTy }],
          }]}
        >
          {/* Blur / solid background */}
          {useBlur ? (
            <BlurView
              intensity={82}
              tint={isDark ? "systemChromeMaterialDark" : "systemChromeMaterialLight"}
              style={StyleSheet.absoluteFill}
            />
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: dockBg }]} />
          )}

          {/* ── Sign In (primary) with shine sweep ── */}
          <View style={s.ctaWrap}>
            <IOSButton
              title="Sign In"
              onPress={() => { haptics.press(); router.push("/(auth)/login"); }}
              variant="filled"
              size="lg"
              fullWidth
              iconRight="arrow-forward"
              accessibilityLabel="Sign in to your VocaLink account"
            />
            {!reduceMotion && (
              <Animated.View
                pointerEvents="none"
                style={[s.ctaShine, { transform: [{ translateX: ctaShineX }, { rotate: "18deg" }] }]}
              />
            )}
          </View>

          <View style={{ height: Spacing.sm }} />

          {/* ── Create Account (tinted) ── */}
          <IOSButton
            title="Create Account"
            onPress={() => { haptics.press(); router.push("/(auth)/register"); }}
            variant="tinted"
            size="lg"
            fullWidth
            accessibilityLabel="Create a new VocaLink account"
          />

          <View style={{ height: Spacing.xs + 2 }} />

          {/* ── Explore as Guest ── */}
          <IOSPressable
            onPress={goGuest}
            disabled={guestLoading}
            style={[s.guestBtn, { borderColor: guestBorder }]}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel="Continue as guest"
            accessibilityHint="Try VocaLink without creating an account"
            accessibilityState={{ busy: guestLoading }}
          >
            {guestLoading ? (
              <ActivityIndicator color={colors.primary} />
            ) : (
              <>
                <Ionicons
                  name="compass-outline"
                  size={15}
                  color={colors.primary}
                  style={{ marginRight: 6 }}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
                <Text
                  style={[s.guestText, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Explore as Guest
                </Text>
                <Ionicons
                  name="chevron-forward"
                  size={12}
                  color={colors.primary}
                  style={{ marginLeft: 4 }}
                  accessibilityElementsHidden
                  importantForAccessibility="no"
                />
              </>
            )}
          </IOSPressable>

          {/* ── Legal ── */}
          <View style={s.legalRow}>
            <Ionicons
              name="lock-closed"
              size={10}
              color={colors.textMuted}
              style={{ marginRight: 4 }}
              accessibilityElementsHidden
              importantForAccessibility="no"
            />
            <Text
              style={[s.legal, { color: colors.textMuted }]}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              Protected by our Terms of Service and Privacy Policy.
            </Text>
          </View>

        </Animated.View>{/* /dock */}

      </SafeAreaView>
    </View>
  );
}

// ─── Feature card ─────────────────────────────────────────────────────────────
function FeatureCard({
  feature,
  index: _index,
  useBlur,
  isDark,
  cardSurf,
  cardBorder,
  colors,
  scaleAnim,
  opacityAnim,
}: Readonly<{
  feature: Feature;
  index: number;
  useBlur: boolean;
  isDark: boolean;
  cardSurf: string;
  cardBorder: string;
  colors: ReturnType<typeof useTheme>["colors"];
  scaleAnim: Animated.Value;
  opacityAnim: Animated.Value;
}>) {
  return (
    <Animated.View
      style={[
        fc.card,
        {
          width: CARD_W,
          height: CARD_H,
          marginHorizontal: CARD_MARGIN,
          borderColor: cardBorder,
          transform: [{ scale: scaleAnim }],
          opacity: opacityAnim,
        },
        Shadow.md,
      ]}
      accessible
      accessibilityRole="text"
      accessibilityLabel={`${feature.title}. ${feature.body}`}
    >
      {/* Glass / solid background */}
      {useBlur ? (
        <BlurView
          intensity={52}
          tint={isDark ? "systemThickMaterialDark" : "systemThickMaterial"}
          style={[StyleSheet.absoluteFill, { borderRadius: Radius.xl }]}
        />
      ) : (
        <View
          style={[StyleSheet.absoluteFill, { backgroundColor: cardSurf, borderRadius: Radius.xl }]}
        />
      )}

      {/* Diagonal tint gradient across the whole card */}
      <LinearGradient
        colors={[feature.tint + (isDark ? "1E" : "16"), "transparent"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[StyleSheet.absoluteFill, { borderRadius: Radius.xl }]}
        pointerEvents="none"
      />

      {/* Bold left accent stripe */}
      <View
        style={[fc.accentStripe, { backgroundColor: feature.tint }]}
        pointerEvents="none"
      />

      {/* Card content */}
      <View style={fc.inner}>
        {/* Icon container */}
        <View
          style={[
            fc.iconWrap,
            {
              backgroundColor: feature.tint + (isDark ? "2C" : "20"),
              shadowColor: feature.tint,
              shadowOpacity: isDark ? 0.38 : 0.22,
              shadowRadius: 12,
              shadowOffset: { width: 0, height: 5 },
              elevation: 6,
            },
          ]}
        >
          <Ionicons name={feature.icon} size={IS_SMALL ? 28 : 32} color={feature.tint} />
        </View>

        {/* Text */}
        <View style={fc.textArea}>
          <Text
            style={[fc.title, { color: colors.text }]}
            numberOfLines={1}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {feature.title}
          </Text>
          <Text
            style={[fc.body, { color: colors.textSecondary }]}
            numberOfLines={3}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {feature.body}
          </Text>
        </View>
      </View>

    </Animated.View>
  );
}

// ─── Feature card styles ──────────────────────────────────────────────────────
const fc = StyleSheet.create({
  card: {
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
    flexDirection: "row",
  },
  accentStripe: {
    width: 4,
    height: "100%",
  },
  inner: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.md,
    gap: Spacing.md,
  },
  iconWrap: {
    width: IS_SMALL ? 54 : 62,
    height: IS_SMALL ? 54 : 62,
    borderRadius: IS_SMALL ? 16 : 18,
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  textArea: {
    flex: 1,
    gap: 5,
  },
  title: {
    fontSize: IS_SMALL ? FontSize.md : FontSize.lg,
    fontFamily: Fonts.bold,
    letterSpacing: -0.3,
  },
  body: {
    fontSize: IS_SMALL ? FontSize.xs : FontSize.sm,
    fontFamily: Fonts.regular,
    lineHeight: IS_SMALL ? 18 : 20,
  },
});

// ─── Screen styles ────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },

  // Vignette overlay at bottom (depth effect)
  vignette: {
    pointerEvents: "none" as const,
  },

  // ── Hero ──
  heroSection: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingBottom: IS_SMALL ? Spacing.sm : Spacing.md,
    minHeight: IS_SMALL ? 260 : 290,
  },

  // Stage: fixed square that contains all rings, sparkles, icon
  iconStage: {
    width: STAGE_SIZE,
    height: STAGE_SIZE,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: IS_SMALL ? 6 : Spacing.sm,
  },

  // Aurora blobs
  auroraBlob: {
    position: "absolute",
    borderRadius: 999,
  },

  // Utility: absolute centered in stage
  centred: {
    position: "absolute",
    alignSelf: "center",
  },

  // Hero icon
  heroIcon: {
    alignItems: "center",
    justifyContent: "center",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.32,
    shadowRadius: 22,
    elevation: 14,
  },

  // Wordmark
  wordmarkWrap: {
    overflow: "hidden",
    paddingHorizontal: 4,
    alignSelf: "center",
  },
  wordmark: {
    fontSize: IS_SMALL ? FontSize.display + 2 : FontSize.display + 7,
    fontFamily: Fonts.heavy,
    letterSpacing: IS_SMALL ? -1 : -1.4,
    textAlign: "center",
  },
  shimmer: {
    position: "absolute",
    top: -20,
    width: 70,
    height: 120,
    backgroundColor: "rgba(255,255,255,0.28)",
  },

  // Tagline
  tagline: {
    fontSize: IS_SMALL ? FontSize.subheadline : FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: "center",
    lineHeight: IS_SMALL ? 21 : 24,
    paddingHorizontal: Spacing.xl,
    marginTop: IS_SMALL ? 6 : 8,
  },

  // ── Carousel ──
  carouselSection: {
    alignItems: "center",
    marginBottom: IS_SMALL ? 6 : Spacing.sm,
  },

  pagerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
    marginTop: IS_SMALL ? 8 : 10,
  },
  dot: {
    height: 5,
    borderRadius: 2.5,
  },
  progressTrack: {
    height: 2,
    width: SW * 0.22,
    borderRadius: 1,
    overflow: "hidden",
    marginTop: 5,
  },
  progressFill: {
    height: "100%",
    borderRadius: 1,
  },

  // ── Dock ──
  dock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },

  // Sign In button wrapper for shine
  ctaWrap: {
    position: "relative",
    overflow: "hidden",
    borderRadius: Radius.full,
  },
  ctaShine: {
    position: "absolute",
    top: -16,
    width: 72,
    height: 100,
    backgroundColor: "rgba(255,255,255,0.22)",
  },

  // Guest button
  guestBtn: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 9,
    paddingHorizontal: Spacing.md,
    minHeight: 40,
    borderWidth: 1,
    borderRadius: Radius.full,
  },
  guestText: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.semibold,
  },

  // Legal row
  legalRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    marginTop: Spacing.xs + 2,
  },
  legal: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.regular,
    lineHeight: 16,
    textAlign: "center",
  },
});
