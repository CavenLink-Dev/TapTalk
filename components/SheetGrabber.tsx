/**
 * SheetGrabber - standard iOS-style modal grabber pill.
 *
 * Place at the very top of any <Modal presentationStyle="pageSheet"> or
 * router screen with presentation: 'modal' | 'formSheet'.
 *
 * Spec: 36 × 5 pt, radius 3, opaqueSeparator colour, centered, small top/
 * bottom padding so it doesn't kiss content below.
 */

import React from 'react';
import { View, StyleSheet } from 'react-native';
import { useTheme } from '@/lib/theme';
import { Spacing } from '@/constants/theme';

export default function SheetGrabber() {
  const { colors } = useTheme();
  return (
    <View style={styles.wrap}>
      <View style={[styles.bar, { backgroundColor: colors.opaqueSeparator }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    alignItems: 'center',
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  bar: {
    width: 36,
    height: 5,
    borderRadius: 3,
  },
});
