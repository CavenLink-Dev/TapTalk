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
import AuthBackground from "@/components/AuthBackground";
import LoadingScreen from "@/components/LoadingScreen";
import { Fonts, FontSize, Spacing } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { router } from "expo-router";
import { useFocusEffect } from "expo-router";
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  ViewToken,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

const { width: SW } = Dimensions.get("window");

const LABEL = "#FFFFFF";
const TERTIARY = "rgba(235,235,245,0.30)";

// ─── Feature carousel data (matches web FeatureCarousel.jsx) ─────────────
const FEATURES: {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}[] = [
  {
    icon: "people",
    title: "Participants",
    body: "Beautiful profiles with care plans, goals & contacts in one place.",
  },
  {
    icon: "calendar",
    title: "Shifts & Roster",
    body: "A live roster that keeps every worker on the same page.",
  },
  {
    icon: "shield-checkmark",
    title: "Compliance",
    body: "NDIS-ready by default — privacy, consent & audit logs built in.",
  },
  {
    icon: "flag",
    title: "Goal Tracking",
    body: "Track progress with evidence and celebrate every milestone.",
  },
  {
    icon: "chatbubbles",
    title: "Communications",
    body: "Family updates and shift handovers — clear and timely.",
  },
  {
    icon: "document-text",
    title: "Reports",
    body: "Audit-ready documentation generated automatically.",
  },
  {
    icon: "clipboard",
    title: "Incident Reports",
    body: "Log, escalate and resolve incidents with full traceability.",
  },
  {
    icon: "book",
    title: "Support Plans",
    body: "Living support plans that adapt as the person grows.",
  },
];

const AUTO_ADVANCE_MS = 4000;
const SYSTEM_BLUE = "#0A84FF";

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

  const viewabilityConfig = useRef({
    viewAreaCoveragePercentThreshold: 50,
  }).current;

  const onScrollBeginDrag = () => {
    // Reset timer on manual swipe so it doesn't jump mid-swipe
    startTimer();
  };

  const renderItem = ({ item }: { item: (typeof FEATURES)[0] }) => (
    <View
      style={car.card}
      accessible
      accessibilityLabel={`${item.title}. ${item.body}`}
    >
      <LinearGradient
        colors={["rgba(10,132,255,0.30)", "rgba(94,92,230,0.30)"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={car.iconBox}
      >
        <Ionicons name={item.icon} size={28} color={SYSTEM_BLUE} />
      </LinearGradient>
      <Text style={car.title}>{item.title}</Text>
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
        getItemLayout={(_, index) => ({
          length: SW - 40,
          offset: (SW - 40) * index,
          index,
        })}
        style={{ width: SW - 40 }}
        contentContainerStyle={{ gap: 0 }}
        snapToInterval={SW - 40}
        decelerationRate="fast"
      />

      {/* Dot indicators — tappable with 44pt hit area */}
      <View style={car.dots} accessibilityRole="tablist">
        {FEATURES.map((_, i) => (
          <TouchableOpacity
            key={i}
            onPress={() => {
              flatRef.current?.scrollToIndex({ index: i, animated: !skip });
              activeIndexRef.current = i;
              setActiveIndex(i);
              startTimer();
            }}
            hitSlop={{ top: 12, bottom: 12, left: 6, right: 6 }}
            accessibilityRole="tab"
            accessibilityLabel={`Slide ${i + 1} of ${FEATURES.length}`}
            accessibilityState={{ selected: i === activeIndex }}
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
  // wrapper fills the full-width container; card provides its own 20pt insets
  wrapper: { alignItems: "center", gap: 16, width: SW },
  card: {
    width: SW - 40,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.10)",
    padding: 20,
    gap: 12,
    alignItems: "center",
    minHeight: 150,
    justifyContent: "center",
  },
  iconBox: {
    width: 56,
    height: 56,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 0.5,
    borderColor: "rgba(10,132,255,0.35)",
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: 22,
    letterSpacing: 0.35,
    textAlign: "center",
    color: "#FFFFFF",
  },
  body: {
    fontFamily: Fonts.regular,
    fontSize: 15,
    color: "rgba(235,235,245,0.62)",
    lineHeight: 20,
    textAlign: "center",
    maxWidth: 280,
    letterSpacing: -0.24,
  },
  dots: { flexDirection: "row", gap: 6, alignItems: "center" },
  dot: { borderRadius: 999 },
  dotActive: { width: 18, height: 6, backgroundColor: SYSTEM_BLUE },
  dotInactive: {
    width: 6,
    height: 6,
    backgroundColor: "rgba(235,235,245,0.30)",
  },
});

// ─── Shimmer CTA ──────────────────────────────────────────────────────────
function ShimmerCTA({
  label,
  onPress,
  skip,
}: {
  label: string;
  onPress: () => void;
  skip: boolean;
}) {
  const shimX = useRef(new Animated.Value(-SW)).current;
  useEffect(() => {
    if (skip) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.delay(2200),
        Animated.timing(shimX, {
          toValue: SW * 1.4,
          duration: 820,
          useNativeDriver: true,
        }),
        Animated.timing(shimX, {
          toValue: -SW,
          duration: 0,
          useNativeDriver: true,
        }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [skip]);

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.85}
      style={s.primaryBtn}
      accessibilityRole="button"
      accessibilityLabel={label}
    >
      <LinearGradient
        colors={["#0A84FF", "#0060CC"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <Animated.View
        pointerEvents="none"
        style={[s.shimmer, { transform: [{ translateX: shimX }] }]}
      />
      <Text style={s.primaryBtnText}>{label}</Text>
      <Text style={s.arrow}> →</Text>
    </TouchableOpacity>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────
export default function WelcomeScreen() {
  const skip = useReduceMotion();
  const [isNavigating, setIsNavigating] = useState(false);
  const navTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Reset the loading state whenever the screen comes back into focus
  // (e.g. user presses back from login/register).
  useFocusEffect(
    useCallback(() => {
      setIsNavigating(false);
      return () => {
        // Cancel any pending navigation timer when leaving the screen
        if (navTimerRef.current) {
          clearTimeout(navTimerRef.current);
          navTimerRef.current = null;
        }
      };
    }, []),
  );

  const navigate = (path: string) => {
    setIsNavigating(true);
    const delay = 800 + Math.random() * 400; // 0.8–1.2 s — snappier, less frustrating
    navTimerRef.current = setTimeout(() => {
      navTimerRef.current = null;
      router.push(path as any);
    }, delay);
  };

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
    [y0, o0],
    [y1, o1],
    [y2, o2],
    [y3, o3],
    [y4, o4],
    [y5, o5],
  ];

  useEffect(() => {
    if (skip) return;
    const delays = [120, 220, 320, 440, 560, 760];
    pairs.forEach(([y, op], i) => {
      Animated.parallel([
        Animated.spring(y, {
          toValue: 0,
          tension: 60,
          friction: 10,
          useNativeDriver: true,
          delay: delays[i],
        } as any),
        Animated.timing(op, {
          toValue: 1,
          duration: 500,
          delay: delays[i],
          useNativeDriver: true,
        } as any),
      ]).start();
    });
  }, [skip]);

  const rise = (i: number) => ({
    opacity: pairs[i][1],
    transform: [{ translateY: pairs[i][0] }],
  });

  if (isNavigating) return <LoadingScreen />;

  return (
    <View style={s.root}>
      <AuthBackground variant="mesh" />
      <View style={s.veil} />

      <SafeAreaView style={s.safe}>
        <View style={s.scroll}>
          {/* ── Hero ── */}
          <View style={s.hero}>
            {/* Text elements — padded 20pt from edges */}
            <View style={s.heroText}>
              {/* Wordmark — "Tap" white + "Talk" rainbow per-letter colours */}
              <Animated.View style={rise(0)}>
                <Text
                  style={s.wordmarkRow}
                  accessibilityLabel="TapTalk"
                  accessibilityRole="header"
                  adjustsFontSizeToFit
                  numberOfLines={1}
                >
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
                TapTalk — made especially for NDIS participants, workers {"&"}{" "}
                businesses
              </Animated.Text>
            </View>

            {/* Paged carousel — full width, card insets its own 20pt margins */}
            <Animated.View
              style={[{ alignItems: "center", width: SW }, rise(3)]}
            >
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
                navigate("/(auth)/login?mode=signup");
              }}
            />

            <TouchableOpacity
              onPress={() => {
                Haptics.selectionAsync();
                navigate("/(auth)/login");
              }}
              activeOpacity={0.85}
              style={s.secondaryBtn}
              accessibilityRole="button"
              accessibilityLabel="I already have an account"
            >
              <Text style={s.secondaryBtnText}>I already have an account</Text>
            </TouchableOpacity>

            <Text style={s.legal}>
              By continuing you agree to our Terms {"&"} Privacy Policy{"\n"}
              Australian Privacy Act 1988
            </Text>
          </Animated.View>
        </View>
      </SafeAreaView>
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000000" },
  veil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.52)",
  },
  safe: { flex: 1 },
  scroll: {
    flex: 1,
    justifyContent: "flex-start",
    paddingTop: Spacing.xl,
    paddingBottom: Spacing.lg,
  },

  // Hero — no horizontal padding; text wrapper handles its own insets
  hero: { alignItems: "center", gap: 16, paddingTop: 8 },
  // Text-only content — inset 20pt from screen edges (iOS standard content margin)
  heroText: {
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 20,
    width: "100%",
  },

  // Wordmark — SF Pro Rounded Black, 56pt, -1.8 tracking (iOS display text standard)
  wordmarkRow: { textAlign: "center" },
  wWhite: {
    fontFamily: Fonts.black,
    fontSize: 56,
    letterSpacing: -1.8,
    lineHeight: 64,
    color: "#FFFFFF",
  },
  wR: {
    fontFamily: Fonts.black,
    fontSize: 56,
    letterSpacing: -1.8,
    lineHeight: 64,
    color: "#0A84FF",
  },
  wA: {
    fontFamily: Fonts.black,
    fontSize: 56,
    letterSpacing: -1.8,
    lineHeight: 64,
    color: "#5A6EFF",
  },
  wL: {
    fontFamily: Fonts.black,
    fontSize: 56,
    letterSpacing: -1.8,
    lineHeight: 64,
    color: "#BF5AF2",
  },
  wK: {
    fontFamily: Fonts.black,
    fontSize: 56,
    letterSpacing: -1.8,
    lineHeight: 64,
    color: "#FF375F",
  },

  eyebrow: {
    color: "#0A84FF",
    fontFamily: Fonts.semibold,
    fontSize: 13,
    letterSpacing: -0.08,
  },
  bodyCopy: {
    color: "rgba(235,235,245,0.60)",
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    lineHeight: 22,
    textAlign: "center",
    maxWidth: 320,
  },

  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "rgba(48,209,88,0.12)",
    borderWidth: 0.5,
    borderColor: "rgba(48,209,88,0.30)",
    borderRadius: 999,
    paddingHorizontal: 12,
    paddingVertical: 4,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "#30D158" },
  pillText: {
    color: "#30D158",
    fontFamily: Fonts.semibold,
    fontSize: 11,
    letterSpacing: 0.02,
  },

  dock: {
    gap: 10,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.08)",
    borderRadius: 20,
    padding: 16,
    marginHorizontal: 20,
    marginTop: "auto",
  },

  primaryBtn: {
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 4,
    overflow: "hidden",
  },
  shimmer: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 70,
    backgroundColor: "rgba(255,255,255,0.25)",
    transform: [{ skewX: "-18deg" }],
  },
  primaryBtnText: {
    color: LABEL,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    letterSpacing: -0.3,
    zIndex: 1,
  },
  arrow: { color: LABEL, fontSize: 17, zIndex: 1 },

  secondaryBtn: {
    height: 52,
    borderRadius: 14,
    backgroundColor: "rgba(118,118,128,0.24)",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.08)",
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryBtnText: {
    color: LABEL,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    letterSpacing: -0.3,
  },

  legal: {
    color: TERTIARY,
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
    letterSpacing: 0.01,
    marginTop: 4,
  },
});
