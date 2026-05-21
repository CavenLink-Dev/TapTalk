/**
 * components/SpeechRateButton — tap-to-cycle TTS speed control.
 *
 * One-tap interaction that cycles the global `speechRateMultiplier` through:
 *
 *     1× (Normal)  ->  1.5× (Faster)  ->  0.5× (Slower)  ->  1× …
 *
 * The label inside the button always shows the *currently active* multiplier
 * (e.g. "1×", "1.5×", "0.5×") so the user can see at a glance what speed the
 * next "Speak" press will use. A subtle accent background appears when the
 * rate is not 1× to signal that a non-default speed is in effect.
 *
 * The button matches the size + shape of the other circular icon buttons in
 * the speech bar (40×40, rounded) so it slots in cleanly next to Backspace,
 * Clear, Layout, and Edit without any layout surgery. All colors come from
 * `useTheme()` and the row is fully VoiceOver-described (announces the new
 * speed on each tap via accessibilityValue).
 */

import { Fonts, FontSize, MaxFontScale, Radius } from '@/constants/theme';
import { useAppHaptics } from '@/hooks/useAppHaptics';
import { useTheme } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { useAppStore } from '@/store/appStore';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, ViewStyle } from 'react-native';

interface SpeechRateButtonProps {
  /** Override the default 40×40 round footprint (e.g. for compact toolbars). */
  size?: number;
  /** Show a brief toast on change. Default true. */
  toastOnChange?: boolean;
  /** Extra style to merge into the touchable. */
  style?: ViewStyle;
}

function formatRate(rate: number): string {
  // 1.0 -> "1×", 0.5 -> "0.5×", 1.5 -> "1.5×"
  return rate === 1 ? '1\u00D7' : `${rate}\u00D7`;
}

function speedLabel(rate: number): string {
  if (rate === 0.5) return 'Slower';
  if (rate === 1.5) return 'Faster';
  return 'Normal';
}

export default function SpeechRateButton({
  size = 40,
  toastOnChange = true,
  style,
}: SpeechRateButtonProps) {
  const { colors } = useTheme();
  const haptics = useAppHaptics();
  const rate = useAppStore((s) => s.speechRateMultiplier);
  const cycle = useAppStore((s) => s.cycleSpeechRate);

  const isDefault = rate === 1;

  const handlePress = () => {
    haptics.select();
    const next = cycle();
    if (toastOnChange) {
      toast.info(`Speed: ${formatRate(next)}`, {
        description: speedLabel(next),
        duration: 1500,
      });
    }
  };

  return (
    <TouchableOpacity
      onPress={handlePress}
      activeOpacity={0.7}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      style={[
        styles.btn,
        {
          width: size,
          height: size,
          borderRadius: Radius.full,
          backgroundColor: isDefault ? colors.searchBg : colors.primary,
        },
        style,
      ]}
      accessibilityRole="button"
      accessibilityLabel="Speech speed"
      accessibilityValue={{ text: `${formatRate(rate)}, ${speedLabel(rate)}` }}
      accessibilityHint="Tap to cycle between normal, faster, and slower speech"
    >
      <Text
        style={[
          styles.text,
          { color: isDefault ? colors.textSecondary : colors.white },
        ]}
        maxFontSizeMultiplier={MaxFontScale.compact}
        numberOfLines={1}
        allowFontScaling={false}
      >
        {formatRate(rate)}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  btn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
});
