/**
 * IOSButton - iOS-native button with HIG-correct variants and sizes.
 *
 * Variants (Apple HIG):
 *   • filled       - solid system-colour background, white label (primary CTA)
 *   • tinted       - translucent system-colour fill, system-colour label
 *   • plain        - text-only, system-colour label (link / nav style)
 *   • destructive  - filled red, white label
 *   • secondary    - neutral grey fill (cancel / dismiss)
 *
 * Sizes:
 *   • sm - 32pt min height, body-small text
 *   • md - 44pt (HIG minimum tap target), body text
 *   • lg - 56pt (recommended for kids / AAC primary actions), title text
 *
 * Always:
 *   • Spring scale + haptic on press (via IOSPressable)
 *   • accessibilityRole="button"
 *   • Reduce Motion respected
 *
 * Built on top of IOSPressable so we keep one feedback source of truth.
 */

import React from 'react';
import {
  StyleSheet, Text, View, ActivityIndicator, StyleProp, ViewStyle, TextStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import IOSPressable from './IOSPressable';
import { Radius, Fonts, FontSize, Spacing, Shadow } from '@/constants/theme';
import { useTheme } from '@/lib/theme';

type Variant = 'filled' | 'tinted' | 'plain' | 'destructive' | 'secondary';
type Size = 'sm' | 'md' | 'lg' | 'capsule';
type IoniconName = keyof typeof Ionicons.glyphMap;

interface Props {
  title: string;
  onPress?: () => void;
  variant?: Variant;
  size?: Size;
  /** Render the button at full container width. */
  fullWidth?: boolean;
  /** Optional leading icon name (Ionicons). */
  icon?: IoniconName;
  /** Optional trailing icon name (Ionicons). */
  iconRight?: IoniconName;
  /** Show a spinner inside the button. */
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
}

export default function IOSButton({
  title,
  onPress,
  variant = 'filled',
  size = 'md',
  fullWidth,
  icon,
  iconRight,
  loading,
  disabled,
  style,
  textStyle,
  accessibilityLabel,
  accessibilityHint,
  testID,
}: Props) {
  const { colors } = useTheme();

  const palette = (() => {
    switch (variant) {
      case 'filled':
        return { bg: colors.primary,   fg: colors.white,   border: 'transparent' };
      case 'tinted':
        return { bg: colors.primaryLight ?? colors.primary + '22', fg: colors.primary, border: 'transparent' };
      case 'plain':
        return { bg: 'transparent', fg: colors.primary, border: 'transparent' };
      case 'destructive':
        return { bg: colors.danger, fg: colors.white, border: 'transparent' };
      case 'secondary':
        return { bg: colors.searchBg ?? '#E5E5EA', fg: colors.text, border: 'transparent' };
    }
  })();

  const dims = (() => {
    switch (size) {
      case 'sm':      return { minHeight: 32, padH: Spacing.sm + 2, fz: FontSize.sm,  iconSz: 14, gap: 4  };
      case 'md':      return { minHeight: 44, padH: Spacing.md,     fz: FontSize.md,  iconSz: 18, gap: 6  };
      case 'lg':      return { minHeight: 56, padH: Spacing.lg,     fz: FontSize.lg,  iconSz: 22, gap: 8  };
      case 'capsule': return { minHeight: 50, padH: Spacing.xl,     fz: FontSize.md,  iconSz: 20, gap: 8  };
    }
  })();

  const isFilled = variant === 'filled' || variant === 'destructive';

  return (
    <IOSPressable
      onPress={disabled || loading ? undefined : onPress}
      haptic={variant === 'destructive' ? 'medium' : 'light'}
      disabled={disabled || loading}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityHint={accessibilityHint}
      accessibilityState={{ disabled: !!disabled, busy: !!loading }}
      testID={testID}
      style={[
        styles.base,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          minHeight: dims.minHeight,
          paddingHorizontal: dims.padH,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          opacity: disabled ? 0.45 : 1,
        },
        isFilled && Shadow.sm,
        style,
      ]}
    >
      <View style={[styles.row, { gap: dims.gap }]}>
        {loading ? (
          <ActivityIndicator color={palette.fg} size="small" />
        ) : (
          <>
            {icon && <Ionicons name={icon} size={dims.iconSz} color={palette.fg} />}
            <Text
              numberOfLines={1}
              maxFontSizeMultiplier={1.4}
              style={[
                styles.label,
                {
                  color: palette.fg,
                  fontSize: dims.fz,
                  fontFamily: isFilled ? Fonts.semibold : Fonts.medium,
                },
                textStyle,
              ]}
            >
              {title}
            </Text>
            {iconRight && <Ionicons name={iconRight} size={dims.iconSz} color={palette.fg} />}
          </>
        )}
      </View>
    </IOSPressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.full,
    borderWidth: StyleSheet.hairlineWidth,
    justifyContent: 'center',
    alignItems: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    textAlign: 'center',
  },
});
