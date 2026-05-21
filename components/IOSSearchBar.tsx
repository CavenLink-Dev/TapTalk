/**
 * IOSSearchBar - iOS-native search field per Apple HIG.
 *
 * Behaviour:
 *   • Rounded grey "search" field (translucent system grey)
 *   • Leading magnifier glyph (SF Symbol "magnifyingglass")
 *   • Trailing clear (× in a filled circle) shown only when text is non-empty
 *   • Trailing Cancel button slides in when focused, slides out on blur (HIG)
 *   • Light haptic on Cancel
 *   • Fully accessible: role=search, label, hint
 *
 * Usage:
 *   <IOSSearchBar
 *     value={q}
 *     onChangeText={setQ}
 *     placeholder="Search phrases"
 *   />
 */

import React, { useRef, useState } from 'react';
import {
  View, TextInput, Text, StyleSheet, Animated, Keyboard,
  TouchableOpacity, Pressable, StyleProp, ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { Radius, Fonts, FontSize, Spacing, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';

interface Props {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  /** Show "Cancel" button when focused (default true on iOS-style screens). */
  showCancelOnFocus?: boolean;
  onCancel?: () => void;
  onSubmitEditing?: () => void;
  autoFocus?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
  testID?: string;
}

export default function IOSSearchBar({
  value,
  onChangeText,
  placeholder = 'Search',
  showCancelOnFocus = true,
  onCancel,
  onSubmitEditing,
  autoFocus,
  style,
  accessibilityLabel,
  testID,
}: Props) {
  const { colors } = useTheme();
  const inputRef = useRef<TextInput>(null);
  const [focused, setFocused] = useState(false);
  const cancelWidth = useRef(new Animated.Value(0)).current;
  const cancelOpacity = useRef(new Animated.Value(0)).current;

  const showCancel = focused && showCancelOnFocus;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(cancelWidth,  { toValue: showCancel ? 70 : 0, duration: 200, useNativeDriver: false }),
      Animated.timing(cancelOpacity,{ toValue: showCancel ? 1 : 0,  duration: 200, useNativeDriver: false }),
    ]).start();
  }, [showCancel]);

  return (
    <View style={[styles.row, style]}>
      <View style={[styles.field, { backgroundColor: colors.searchBg ?? 'rgba(120,120,128,0.16)' }]}>
        <Ionicons name="search" size={16} color={colors.textMuted ?? '#8E8E93'} style={styles.glyph} />
        <TextInput
          ref={inputRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={colors.textMuted ?? '#8E8E93'}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          onSubmitEditing={onSubmitEditing}
          autoFocus={autoFocus}
          autoCorrect={false}
          autoCapitalize="none"
          clearButtonMode="never"
          returnKeyType="search"
          maxFontSizeMultiplier={1.4}
          style={[styles.input, { color: colors.text }]}
          accessibilityLabel={accessibilityLabel ?? placeholder}
          accessibilityRole="search"
          testID={testID}
        />
        {value.length > 0 && (
          <Pressable
            onPress={() => { onChangeText(''); Haptics.selectionAsync(); }}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="Clear search"
          >
            <Ionicons name="close-circle" size={18} color={colors.textMuted ?? '#8E8E93'} />
          </Pressable>
        )}
      </View>
      <Animated.View style={{ width: cancelWidth, opacity: cancelOpacity, overflow: 'hidden' }}>
        <TouchableOpacity
          onPress={() => {
            Haptics.selectionAsync();
            onChangeText('');
            Keyboard.dismiss();
            inputRef.current?.blur();
            onCancel?.();
          }}
          accessibilityRole="button"
          accessibilityLabel="Cancel search"
          style={styles.cancelBtn}
        >
          <Text style={[styles.cancelText, { color: colors.primary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
        </TouchableOpacity>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  field: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm + 2,
    height: 36,
    borderRadius: Radius.md,
    gap: 6,
  },
  glyph: {
    marginRight: 2,
  },
  input: {
    flex: 1,
    paddingVertical: 0,
    fontSize: FontSize.md,
    fontFamily: Fonts.regular,
    height: 36,
  },
  cancelBtn: {
    paddingLeft: Spacing.sm,
    height: 36,
    justifyContent: 'center',
    alignItems: 'flex-end',
  },
  cancelText: {
    fontSize: FontSize.md,
    fontFamily: Fonts.regular,
  },
});
