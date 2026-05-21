/**
 * components/IOSSettingsRow — Anchored, iOS-native settings row.
 *
 * A single, strictly-aligned 3-column row used to build grouped iOS Settings
 * pages. Every variant has the same column geometry so labels, icons and
 * controls line up perfectly across rows:
 *
 *   [ icon 30×30 ] [ label + sublabel  flex:1 ] [ control  right-aligned ]
 *
 * Variants:
 *   - "switch"  — inline Switch (toggle)
 *   - "value"   — value text + chevron (taps open an ActionSheet dropdown)
 *   - "nav"     — chevron right (taps push to a sub-screen)
 *   - "link"    — open-outline icon (taps open an external URL)
 *   - "static"  — value text only (no chevron, not interactive)
 *
 * All colors come from useTheme(); all sizes from constants/theme. The row
 * height respects MIN_TOUCH_TARGET, every interactive variant declares the
 * right accessibilityRole/State, and Text uses MaxFontScale so Dynamic Type
 * cannot break the layout.
 */

import { Fonts, FontSize, MaxFontScale, MIN_TOUCH_TARGET, Spacing } from '@/constants/theme';
import { useAppHaptics } from '@/hooks/useAppHaptics';
import { useTheme } from '@/lib/theme';
import { tapSound } from '@/lib/tapSound';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
  ViewStyle,
} from 'react-native';

type IoniconName = keyof typeof Ionicons.glyphMap;

type CommonProps = {
  icon: IoniconName;
  iconColor: string;
  label: string;
  sublabel?: string;
  showBorder?: boolean;
  testID?: string;
};

type SwitchRowProps = CommonProps & {
  variant: 'switch';
  value: boolean;
  onValueChange: (v: boolean) => void;
  disabled?: boolean;
};

type ValueRowProps = CommonProps & {
  variant: 'value';
  value: string;
  onPress: () => void;
};

type NavRowProps = CommonProps & {
  variant: 'nav';
  onPress: () => void;
  badge?: string;
};

type LinkRowProps = CommonProps & {
  variant: 'link';
  onPress: () => void;
};

type StaticRowProps = CommonProps & {
  variant: 'static';
  value: string;
};

export type IOSSettingsRowProps =
  | SwitchRowProps
  | ValueRowProps
  | NavRowProps
  | LinkRowProps
  | StaticRowProps;

export default function IOSSettingsRow(props: IOSSettingsRowProps) {
  const { colors } = useTheme();
  const haptics = useAppHaptics();

  const separator: ViewStyle = props.showBorder
    ? { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.separator }
    : {};

  // ── Content (icon + text) is identical across variants ─────────────────
  const content = (
    <>
      <View
        style={[styles.iconWrap, { backgroundColor: props.iconColor }]}
        accessible={false}
        importantForAccessibility="no-hide-descendants"
      >
        <Ionicons name={props.icon} size={17} color="#fff" />
      </View>
      <View style={styles.textWrap}>
        <Text
          style={[styles.label, { color: colors.text }]}
          numberOfLines={1}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          {props.label}
        </Text>
        {!!props.sublabel && (
          <Text
            style={[styles.sublabel, { color: colors.textMuted }]}
            numberOfLines={2}
            maxFontSizeMultiplier={MaxFontScale.compact}
          >
            {props.sublabel}
          </Text>
        )}
      </View>
    </>
  );

  // ── Switch variant — full row is tappable (iOS Settings behaviour) ────────
  if (props.variant === 'switch') {
    return (
      <TouchableOpacity
        style={[styles.row, separator]}
        onPress={() => {
          if (props.disabled) return;
          haptics.select();
          tapSound.toggle();
          props.onValueChange(!props.value);
        }}
        activeOpacity={0.6}
        accessible
        accessibilityRole="switch"
        accessibilityLabel={props.label}
        accessibilityHint={props.sublabel}
        accessibilityState={{ checked: props.value, disabled: !!props.disabled }}
        testID={props.testID}
      >
        {content}
        <Switch
          value={props.value}
          onValueChange={(v) => {
            if (props.disabled) return;
            haptics.select();
            tapSound.toggle();
            props.onValueChange(v);
          }}
          disabled={props.disabled}
          trackColor={{ false: colors.border, true: colors.primary }}
          thumbColor={'#FFFFFF'}
          ios_backgroundColor={colors.border}
          // Prevent double-fire: the row TouchableOpacity owns the tap;
          // the Switch only fires when the thumb is dragged.
          pointerEvents="none"
        />
      </TouchableOpacity>
    );
  }

  // ── Value (dropdown / sub-screen with current value) ───────────────────
  if (props.variant === 'value') {
    return (
      <TouchableOpacity
        style={[styles.row, separator]}
        onPress={() => {
          haptics.select();
          props.onPress();
        }}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={`${props.label}, currently ${props.value}`}
        accessibilityHint={props.sublabel}
        testID={props.testID}
      >
        {content}
        <Text
          style={[styles.valueText, { color: colors.textSecondary }]}
          numberOfLines={1}
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          {props.value}
        </Text>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.textMuted}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        />
      </TouchableOpacity>
    );
  }

  // ── Nav (push to sub-screen) ───────────────────────────────────────────
  if (props.variant === 'nav') {
    return (
      <TouchableOpacity
        style={[styles.row, separator]}
        onPress={() => {
          haptics.select();
          props.onPress();
        }}
        activeOpacity={0.6}
        accessibilityRole="button"
        accessibilityLabel={props.label}
        accessibilityHint={props.sublabel}
        testID={props.testID}
      >
        {content}
        {!!props.badge && (
          <View style={[styles.badge, { backgroundColor: colors.primary }]}>
            <Text
              style={styles.badgeText}
              maxFontSizeMultiplier={MaxFontScale.compact}
            >
              {props.badge}
            </Text>
          </View>
        )}
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.textMuted}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        />
      </TouchableOpacity>
    );
  }

  // ── Link (external URL) ────────────────────────────────────────────────
  if (props.variant === 'link') {
    return (
      <TouchableOpacity
        style={[styles.row, separator]}
        onPress={() => {
          haptics.select();
          props.onPress();
        }}
        activeOpacity={0.6}
        accessibilityRole="link"
        accessibilityLabel={props.label}
        accessibilityHint={props.sublabel ?? 'Opens in browser'}
        testID={props.testID}
      >
        {content}
        <Ionicons
          name="open-outline"
          size={18}
          color={colors.textMuted}
          accessible={false}
          importantForAccessibility="no-hide-descendants"
        />
      </TouchableOpacity>
    );
  }

  // ── Static (no interaction; e.g. version) ──────────────────────────────
  return (
    <View
      style={[styles.row, separator]}
      testID={props.testID}
      accessible
      accessibilityLabel={`${props.label}, ${props.value}`}
    >
      {content}
      <Text
        style={[styles.valueText, { color: colors.textMuted }]}
        numberOfLines={1}
        maxFontSizeMultiplier={MaxFontScale.compact}
      >
        {props.value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    minHeight: MIN_TOUCH_TARGET,
    gap: Spacing.md,
  },
  iconWrap: {
    width: 30,
    height: 30,
    borderRadius: 7,
    justifyContent: 'center',
    alignItems: 'center',
  },
  textWrap: {
    flex: 1,
    justifyContent: 'center',
  },
  label: {
    fontSize: FontSize.md,
    fontFamily: Fonts.regular,
  },
  sublabel: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    marginTop: 2,
    lineHeight: 16,
  },
  valueText: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    maxWidth: 140,
    textAlign: 'right',
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  badgeText: {
    color: '#fff',
    fontSize: 11,
    fontFamily: Fonts.semibold,
  },
});
