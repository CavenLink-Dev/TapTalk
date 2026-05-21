/**
 * EmptyState - centred, illustrated placeholder for screens with no data.
 *
 * Props:
 *   icon     - Ionicons glyph name (no emoji - uses Ionicons pictogram instead)
 *   title    - bold 18 pt heading
 *   subtitle - regular 14 pt descriptive line
 *   action?  - optional CTA { label, onPress } rendered as a pill button
 *
 * Layout: centred column, 48 px horizontal padding, 16 px gap between elements.
 * Icon sits inside a 120 × 120 circle at 20 % opacity of colors.primary.
 */

import { Fonts, FontSize, Spacing, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import React from 'react';
import {
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface EmptyStateProps {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  title: string;
  subtitle: string;
  action?: { label: string; onPress: () => void };
  /**
   * When true, the empty state renders without `flex: 1`, anchored to the
   * top of its parent. Use this inside a FlatList `ListEmptyComponent`
   * where you don't want the placeholder stretched into a giant dead
   * region above the page's FAB row.
   */
  inline?: boolean;
}

export default function EmptyState({
  icon,
  title,
  subtitle,
  action,
  inline = false,
}: EmptyStateProps) {
  const { colors } = useTheme();

  return (
    <View style={[styles.container, inline && styles.containerInline]}>
      {/* ── Icon badge - 120 × 120 circle at 20 % primary opacity ── */}
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: colors.primary + '66' /* 0x66 / 255 ≈ 40 % */ },
        ]}
        accessible={false}
      >
        <Ionicons
          name={icon}
          size={72}
          color={colors.primary}
          // Decorative - title text conveys the meaning to VoiceOver
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        />
      </View>

      {/* ── Title ── */}
      <Text
        style={[styles.title, { color: colors.textSecondary }]}
        accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >
        {title}
      </Text>

      {/* ── Subtitle ── */}
      <Text style={[styles.subtitle, { color: colors.textMuted }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
        {subtitle}
      </Text>

      {/* ── Optional CTA pill button ── */}
      {action ? (
        <TouchableOpacity
          style={[styles.actionBtn, { backgroundColor: colors.primary }]}
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityHint="Activates the suggested action"
        >
          <Text style={styles.actionText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{action.label}</Text>
        </TouchableOpacity>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    // flex: 1 fills available space when parent has defined height (e.g.
    // SafeAreaView direct child in history.tsx).  paddingVertical provides
    // visual breathing room when inside a FlatList ListEmptyComponent.
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xxl, // 48 pt
    paddingVertical: Spacing.xxl,   // 48 pt
    gap: Spacing.md,                // 16 pt between each element
  },
  // `inline` opt-in: drop flex:1 and tighten vertical padding so the
  // empty state sits compactly at the top of its parent. Used inside
  // FlatList ListEmptyComponent on the home screen so the placeholder
  // doesn't float in a giant empty void above the FAB row.
  containerInline: {
    flex: 0,
    paddingTop: Spacing.xxl + Spacing.lg,  // pushed noticeably lower
    paddingBottom: Spacing.lg,
  },
  iconCircle: {
    width: 120,
    height: 120,
    borderRadius: 60,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: FontSize.lg,   // 18 pt
    fontFamily: Fonts.bold,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: FontSize.sm,   // 14 pt
    fontFamily: Fonts.regular,
    textAlign: 'center',
    lineHeight: 20,
  },
  actionBtn: {
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginTop: Spacing.xs,
  },
  actionText: {
    color: '#FFFFFF',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
});
