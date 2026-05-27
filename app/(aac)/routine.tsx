/**
 * app/(aac)/routine.tsx — My Plan
 * Under construction — full rebuild coming soon.
 */
import AppBackground from '@/components/AppBackground';
import NavBar from '@/components/NavBar';
import { FontSize, Fonts } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function RoutineScreen() {
  const { colors } = useTheme();
  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={['bottom', 'left', 'right']}
    >
      <AppBackground />
      <NavBar title="My Plan" />
      <View style={styles.center}>
        <Text style={styles.emoji}>🚧</Text>
        <Text style={[styles.heading, { color: colors.text }]}>
          Under Construction
        </Text>
        <Text style={[styles.sub, { color: colors.textSecondary }]}>
          My Plan is getting a full rebuild.{'\n'}Check back soon.
        </Text>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 32,
  },
  emoji: {
    fontSize: 52,
    marginBottom: 16,
  },
  heading: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.heavy,
    marginBottom: 8,
    textAlign: 'center',
  },
  sub: {
    fontSize: FontSize.md,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    lineHeight: 22,
  },
});
