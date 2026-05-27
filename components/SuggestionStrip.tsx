/**
 * components/SuggestionStrip.tsx
 *
 * Animated horizontal strip below speech bar (Talk) and input (Type).
 *
 * Behaviour:
 *   - Strip fades+slides in when predictions arrive, fades out when cleared.
 *   - Each chip animates in with staggered spring entrance.
 *   - Word chips: spring scale on pressIn/pressOut.
 *   - Sentence chips: spring scale + border-color flash on tap.
 *   - Loading shimmer: 3 ghost chips shown while computing (shimmer=true prop).
 *   - Dismiss button (×) at right edge hides strip without clearing text.
 *   - Chips capped: word 120pt, sentence 220pt, numberOfLines={1}.
 *   - Respects Reduce Motion: no stagger/slide, simple fade + activeOpacity.
 */

import { Duration, Spring, Stagger } from '@/constants/motion';
import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';
import { Prediction } from '@/lib/prediction';
import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SuggestionStripProps {
  predictions: Prediction[];
  onWordTap: (word: string) => void;
  onSentenceTap: (sentence: string) => void;
  visible: boolean;
  /** Show shimmer loading state while predictions are computing */
  loading?: boolean;
  /** Called when user dismisses the strip */
  onDismiss?: () => void;
}

// ─── Shimmer ghost chip ───────────────────────────────────────────────────────

function ShimmerChip({ index, colors }: { index: number; colors: any }) {
  const shimmer = useRef(new Animated.Value(0.3)).current;

  useEffect(() => {
    const delay = index * 80;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(shimmer, { toValue: 0.65, duration: 700, delay, useNativeDriver: true }),
        Animated.timing(shimmer, { toValue: 0.3, duration: 700, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  return (
    <Animated.View
      style={{
        width: index === 1 ? 100 : 72,
        height: 32,
        borderRadius: Radius.full,
        backgroundColor: colors.surface,
        opacity: shimmer,
        borderWidth: 1,
        borderColor: colors.border,
      }}
    />
  );
}

// ─── Individual chip ──────────────────────────────────────────────────────────

function SuggestionChip({
  prediction,
  index,
  onWordTap,
  onSentenceTap,
  skipAnim,
  colors,
}: {
  prediction: Prediction;
  index: number;
  onWordTap: (word: string) => void;
  onSentenceTap: (sentence: string) => void;
  skipAnim: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
}) {
  const opacity = useRef(new Animated.Value(skipAnim ? 1 : 0)).current;
  const translateX = useRef(new Animated.Value(skipAnim ? 0 : 12)).current;
  const pressScale = useRef(new Animated.Value(1)).current;
  const flashOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (skipAnim) { opacity.setValue(1); translateX.setValue(0); return; }
    const delay = index * Stagger.tight;
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: Duration.fast, delay, useNativeDriver: true }),
      Animated.spring(translateX, { toValue: 0, delay, useNativeDriver: true, ...Spring.snappy }),
    ]).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isSentence = prediction.mode === 'sentence';
  const accentColor = isSentence ? colors.primary : colors.textSecondary;

  const handlePressIn = () => {
    if (skipAnim) return;
    Animated.spring(pressScale, { toValue: 0.93, useNativeDriver: true, ...Spring.press }).start();
  };

  const handlePressOut = () => {
    if (skipAnim) return;
    Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, ...Spring.press }).start();
  };

  const handlePress = () => {
    if (isSentence) {
      // Sentence chips: flash the border color before calling handler
      if (!skipAnim) {
        Animated.sequence([
          Animated.timing(flashOpacity, { toValue: 0.30, duration: 80, useNativeDriver: true }),
          Animated.timing(flashOpacity, { toValue: 0, duration: 200, useNativeDriver: true }),
        ]).start();
      }
      onSentenceTap(prediction.text);
    } else {
      onWordTap(prediction.text);
    }
  };

  return (
    <Animated.View style={{ opacity, transform: [{ translateX }, { scale: pressScale }] }}>
      <TouchableOpacity
        style={[
          styles.chip,
          isSentence ? styles.sentenceChip : styles.wordChip,
          {
            borderColor: isSentence ? colors.primary + '50' : colors.textSecondary + '35',
            backgroundColor: isSentence ? colors.primary + '12' : colors.searchBg,
            maxWidth: isSentence ? 220 : 120,
          },
        ]}
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={skipAnim ? 0.7 : 1}
        accessibilityRole="button"
        accessibilityLabel={
          isSentence
            ? `Suggested sentence: ${prediction.text}`
            : `Suggested word: ${prediction.text}`
        }
        accessibilityHint={
          isSentence
            ? 'Double-tap to fill and speak this sentence'
            : 'Double-tap to add this word to your message'
        }
      >
        {/* Sentence flash overlay */}
        {isSentence && (
          <Animated.View
            pointerEvents="none"
            style={[
              StyleSheet.absoluteFill,
              { borderRadius: Radius.full, backgroundColor: colors.primary, opacity: flashOpacity },
            ]}
          />
        )}
        <Text
          style={[
            styles.chipText,
            isSentence ? styles.sentenceText : styles.wordText,
            { color: accentColor, opacity: 0.78 },
          ]}
          numberOfLines={1}
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          {prediction.text}
        </Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

// ─── Strip container ──────────────────────────────────────────────────────────

export default function SuggestionStrip({
  predictions,
  onWordTap,
  onSentenceTap,
  visible,
  loading = false,
  onDismiss,
}: SuggestionStripProps) {
  const { colors } = useTheme();
  const skipAnim = useReduceMotion();
  const stripOpacity = useRef(new Animated.Value(0)).current;
  const stripY = useRef(new Animated.Value(-6)).current;
  const [dismissed, setDismissed] = useState(false);

  // Reset dismissed whenever new predictions arrive
  useEffect(() => {
    if (predictions.length > 0) setDismissed(false);
  }, [predictions.length]);

  const shouldShow = visible && !dismissed && (loading || predictions.length > 0);

  useEffect(() => {
    if (skipAnim) { stripOpacity.setValue(shouldShow ? 1 : 0); stripY.setValue(0); return; }
    if (shouldShow) {
      Animated.parallel([
        Animated.timing(stripOpacity, { toValue: 1, duration: Duration.fast, useNativeDriver: true }),
        Animated.spring(stripY, { toValue: 0, useNativeDriver: true, ...Spring.smooth }),
      ]).start();
    } else {
      Animated.timing(stripOpacity, { toValue: 0, duration: Duration.instant, useNativeDriver: true })
        .start(() => stripY.setValue(-6));
    }
  }, [shouldShow, skipAnim]);

  if (!shouldShow) return null;

  return (
    <Animated.View
      style={[
        styles.strip,
        {
          opacity: stripOpacity,
          transform: [{ translateY: stripY }],
          borderBottomColor: colors.separator ?? 'rgba(120,120,128,0.2)',
          backgroundColor: colors.background,
        },
      ]}
      accessibilityRole="toolbar"
      accessibilityLabel="Word and sentence suggestions"
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="always"
      >
        {loading ? (
          // Shimmer ghost chips while computing
          [0, 1, 2].map(i => (
            <ShimmerChip key={i} index={i} colors={colors} />
          ))
        ) : (
          predictions.map((p, i) => (
            <SuggestionChip
              key={`${p.text}-${i}`}
              prediction={p}
              index={i}
              onWordTap={onWordTap}
              onSentenceTap={onSentenceTap}
              skipAnim={skipAnim}
              colors={colors}
            />
          ))
        )}
      </ScrollView>

      {/* Dismiss button */}
      {!loading && (
        <TouchableOpacity
          style={styles.dismissBtn}
          onPress={() => {
            setDismissed(true);
            onDismiss?.();
          }}
          accessibilityRole="button"
          accessibilityLabel="Dismiss suggestions"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close" size={14} color={colors.textMuted} />
        </TouchableOpacity>
      )}

      <View
        style={[styles.separator, { backgroundColor: colors.separator ?? 'rgba(120,120,128,0.18)' }]}
        pointerEvents="none"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
    flexDirection: 'row',
    alignItems: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    gap: 7,
    flexGrow: 1,
  },
  chip: {
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 13,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  wordChip: {},
  sentenceChip: {
    height: 34,
    borderStyle: 'dashed',
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.sm,
    letterSpacing: 0.1,
  },
  wordText: {},
  sentenceText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xs,
  },
  dismissBtn: {
    width: 28,
    height: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
    flexShrink: 0,
  },
  separator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
});
