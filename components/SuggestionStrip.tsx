/**
 * components/SuggestionStrip.tsx
 *
 * Animated horizontal strip that appears below the speech bar (Talk screen)
 * or below the text input (Type screen) when predictions are available.
 *
 * Behaviour:
 *   - Strip fades+slides in when predictions arrive, fades out when cleared.
 *   - Each chip animates in with a staggered spring entrance.
 *   - Tapping a next-word chip calls onWordTap(word) — the caller appends
 *     each character one-by-one via a short stagger into the speech bar.
 *   - Tapping a sentence chip calls onSentenceTap(sentence).
 *   - Chips are 50% opacity ghost-style with a subtle border — they feel
 *     like suggestions rather than committed content.
 *   - Respects Reduce Motion: no stagger, no slide, simple fade only.
 */

import { Duration, Spring, Stagger } from '@/constants/motion';
import { FontSize, Fonts, MaxFontScale, Radius, Spacing } from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useTheme } from '@/lib/theme';
import { Prediction } from '@/lib/prediction';
import React, { useEffect, useRef } from 'react';
import {
  Animated,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

interface SuggestionStripProps {
  predictions: Prediction[];
  onWordTap: (word: string) => void;
  onSentenceTap: (sentence: string) => void;
  /** Controls strip visibility — caller hides strip when bar is empty */
  visible: boolean;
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

  useEffect(() => {
    if (skipAnim) {
      opacity.setValue(1);
      translateX.setValue(0);
      return;
    }
    const delay = index * Stagger.tight;
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: Duration.fast,
        delay,
        useNativeDriver: true,
      }),
      Animated.spring(translateX, {
        toValue: 0,
        delay,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
    ]).start();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handlePressIn = () => {
    if (skipAnim) return;
    Animated.spring(pressScale, { toValue: 0.94, useNativeDriver: true, ...Spring.press }).start();
  };
  const handlePressOut = () => {
    if (skipAnim) return;
    Animated.spring(pressScale, { toValue: 1, useNativeDriver: true, ...Spring.press }).start();
  };

  const isSentence = prediction.mode === 'sentence';

  return (
    <Animated.View
      style={{
        opacity,
        transform: [{ translateX }, { scale: pressScale }],
      }}
    >
      <TouchableOpacity
        style={[
          styles.chip,
          isSentence ? styles.sentenceChip : styles.wordChip,
          {
            borderColor: isSentence
              ? colors.primary + '50'
              : colors.textSecondary + '35',
            backgroundColor: isSentence
              ? colors.primary + '12'
              : colors.searchBg,
          },
        ]}
        onPress={() => {
          if (isSentence) onSentenceTap(prediction.text);
          else onWordTap(prediction.text);
        }}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        accessibilityRole="button"
        accessibilityLabel={
          isSentence
            ? `Complete sentence: ${prediction.text}`
            : `Suggest next word: ${prediction.text}`
        }
        accessibilityHint={
          isSentence
            ? 'Fills the whole sentence and speaks it'
            : 'Adds this word to your message'
        }
      >
        <Text
          style={[
            styles.chipText,
            isSentence ? styles.sentenceText : styles.wordText,
            {
              color: isSentence
                ? colors.primary
                : colors.textSecondary,
              opacity: 0.78,
            },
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
}: SuggestionStripProps) {
  const { colors } = useTheme();
  const skipAnim = useReduceMotion();
  const stripOpacity = useRef(new Animated.Value(0)).current;
  const stripY = useRef(new Animated.Value(-6)).current;

  useEffect(() => {
    const show = visible && predictions.length > 0;
    if (skipAnim) {
      stripOpacity.setValue(show ? 1 : 0);
      stripY.setValue(0);
      return;
    }
    if (show) {
      Animated.parallel([
        Animated.timing(stripOpacity, {
          toValue: 1,
          duration: Duration.fast,
          useNativeDriver: true,
        }),
        Animated.spring(stripY, {
          toValue: 0,
          useNativeDriver: true,
          ...Spring.smooth,
        }),
      ]).start();
    } else {
      Animated.timing(stripOpacity, {
        toValue: 0,
        duration: Duration.instant,
        useNativeDriver: true,
      }).start(() => stripY.setValue(-6));
    }
  }, [visible, predictions.length, skipAnim]);

  if (!visible || predictions.length === 0) return null;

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
        {predictions.map((p, i) => (
          <SuggestionChip
            key={`${p.text}-${i}`}
            prediction={p}
            index={i}
            onWordTap={onWordTap}
            onSentenceTap={onSentenceTap}
            skipAnim={skipAnim}
            colors={colors}
          />
        ))}
      </ScrollView>

      {/* Hairline separator below the strip */}
      <View
        style={[
          styles.separator,
          { backgroundColor: colors.separator ?? 'rgba(120,120,128,0.18)' },
        ]}
        pointerEvents="none"
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  strip: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    paddingVertical: 6,
  },
  scrollContent: {
    paddingHorizontal: Spacing.md,
    alignItems: 'center',
    gap: 7,
  },
  chip: {
    borderRadius: Radius.full,
    borderWidth: 1,
    paddingHorizontal: 13,
    height: 32,
    justifyContent: 'center',
    alignItems: 'center',
  },
  wordChip: {
    // Slightly smaller — single words stay compact
  },
  sentenceChip: {
    // Slightly taller to signal more content
    height: 34,
    borderStyle: 'dashed',
  },
  chipText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.sm,
    letterSpacing: 0.1,
  },
  wordText: {
    // inherits
  },
  sentenceText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.xs,
    maxWidth: 220,
  },
  separator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
});
