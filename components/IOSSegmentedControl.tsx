/**
 * IOSSegmentedControl - exact iOS UISegmentedControl replica.
 * Spring animation on segment switch, haptic feedback, dark-mode aware.
 *
 * Usage:
 *   <IOSSegmentedControl
 *     segments={['Folders', 'Flat']}
 *     selectedIndex={0}
 *     onChange={(i) => setMode(i === 0 ? 'folders' : 'flat')}
 *   />
 */

import React, { useRef, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity, Animated, StyleProp, ViewStyle,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import { useTheme } from '@/lib/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { Fonts, FontSize, Radius, Shadow, MaxFontScale } from '@/constants/theme';

interface IOSSegmentedControlProps {
  segments: string[];
  selectedIndex: number;
  onChange: (index: number) => void;
  style?: StyleProp<ViewStyle>;
  /** Accessible label for the control */
  accessibilityLabel?: string;
}

export default function IOSSegmentedControl({
  segments,
  selectedIndex,
  onChange,
  style,
  accessibilityLabel = 'Segmented control',
}: IOSSegmentedControlProps) {
  const { colors } = useTheme();
  const reduceMotion = useReduceMotion();

  // Animate the active slider pill position
  const thumbLeft = useRef(new Animated.Value(0)).current;
  const THUMB_W = 1 / segments.length; // fractional width

  useEffect(() => {
    const toValue = selectedIndex;
    if (reduceMotion) { thumbLeft.setValue(toValue); return; }
    Animated.spring(thumbLeft, {
      toValue,
      useNativeDriver: false,
      damping: 20,
      stiffness: 280,
      mass: 0.6,
    }).start();
  }, [selectedIndex, reduceMotion, segments.length]);

  return (
    <View
      style={[styles.track, { backgroundColor: colors.searchBg }, style]}
      accessibilityRole="tablist"
      accessibilityLabel={accessibilityLabel}
    >
      {/* Animated thumb pill */}
      <Animated.View
        style={[
          styles.thumb,
          {
            backgroundColor: colors.surface,
            width: `${THUMB_W * 100}%` as any,
            left: thumbLeft.interpolate({
              inputRange: segments.map((_, i) => i),
              outputRange: segments.map((_, i) => `${i * THUMB_W * 100}%`),
            }) as any,
          },
          Shadow.sm,
        ]}
        pointerEvents="none"
      />

      {segments.map((seg, i) => {
        const active = i === selectedIndex;
        return (
          <TouchableOpacity
            key={seg}
            style={styles.segment}
            onPress={() => {
              if (active) return;
              Haptics.selectionAsync();
              onChange(i);
            }}
            accessibilityRole="tab"
            accessibilityLabel={seg}
            accessibilityState={{ selected: active }}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.segText,
                { color: active ? colors.text : colors.textSecondary },
                active && styles.segTextActive,
              ]}
              numberOfLines={1}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              {seg}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row', borderRadius: Radius.md,
    padding: 2, position: 'relative', overflow: 'hidden',
  },
  thumb: {
    position: 'absolute', top: 2, bottom: 2,
    borderRadius: Radius.sm - 2,
  },
  segment: {
    flex: 1, paddingVertical: 6, paddingHorizontal: 8,
    alignItems: 'center', justifyContent: 'center', minHeight: 32,
    zIndex: 1,
  },
  segText: {
    fontSize: FontSize.sm, fontFamily: Fonts.medium,
  },
  segTextActive: {
    fontFamily: Fonts.semibold,
  },
});
