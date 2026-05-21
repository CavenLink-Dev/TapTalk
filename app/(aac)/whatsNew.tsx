import React, { useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, Modal,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as Haptics from 'expo-haptics';
import { router } from 'expo-router';
import { Spacing, FontSize, Radius, Fonts, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';
import { Ionicons } from '@expo/vector-icons';
import whatsNewData from '@/app/data/whatsNew.json';
import SheetGrabber from '@/components/SheetGrabber';

type ThemeColors = ReturnType<typeof useTheme>['colors'];

function createThemed(colors: ThemeColors) {
  return StyleSheet.create({
    container: { backgroundColor: colors.background },
    hero: { backgroundColor: colors.primary + '10' },
    heroTitle: { color: colors.primary },
    heroVersion: { color: colors.textSecondary },
    headline: { color: colors.text },
    featureRow: { backgroundColor: colors.surface, borderColor: colors.border },
    featureIcon: { backgroundColor: colors.primary + '15' },
    featureTitle: { color: colors.text },
    featureBody: { color: colors.textSecondary },
    footer: { borderTopColor: colors.border },
    topBar: { borderBottomColor: colors.border, backgroundColor: colors.surface },
    backText: { color: colors.primary },
    continueBtn: { backgroundColor: colors.primary },
    continueBtnText: { color: colors.white },
  });
}

// Shared content - rendered both as a full-page route and inside the launch modal
function WhatsNewContent({ onContinue, showBack }: { onContinue: () => void; showBack?: boolean }) {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => createThemed(colors), [colors]);
  const release = whatsNewData[whatsNewData.length - 1];
  if (!release) return null;

  return (
    <View style={[styles.container, themed.container]}>
      {showBack && (
        <View style={[styles.topBar, themed.topBar]}>
          <TouchableOpacity
            onPress={() => router.canGoBack() ? router.back() : router.replace('/(aac)/more')}
            style={styles.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Go back"
          >
            <Text style={[styles.backText, themed.backText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >← Back</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Grabber (modal only) */}
      {!showBack && <SheetGrabber />}

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Hero */}
        <View style={[styles.hero, themed.hero]}>
          <Ionicons name="sparkles" size={56} color={colors.primary} style={{ marginBottom: Spacing.sm }} />
          <Text style={[styles.heroTitle, themed.heroTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >What's New in VocaLink</Text>
          <Text style={[styles.heroVersion, themed.heroVersion]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Version {release.version} · {release.date}</Text>
        </View>

        {/* Headline */}
        <Text style={[styles.headline, themed.headline]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{release.headline}</Text>

        {/* Feature list */}
        {release.features.map((feature, i) => (
          <View key={i} style={[styles.featureRow, themed.featureRow]}>
            <View style={[styles.featureIcon, themed.featureIcon]}>
              <Ionicons
                name={feature.icon as keyof typeof Ionicons.glyphMap}
                size={24}
                color={colors.primary}
                accessibilityElementsHidden
                importantForAccessibility="no"
              />
            </View>
            <View style={styles.featureText}>
              <Text style={[styles.featureTitle, themed.featureTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{feature.title}</Text>
              <Text style={[styles.featureBody, themed.featureBody]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{feature.body}</Text>
            </View>
          </View>
        ))}
      </ScrollView>

      {/* CTA */}
      <View style={[styles.footer, themed.footer]}>
        <TouchableOpacity
          style={[styles.continueBtn, themed.continueBtn]}
          onPress={onContinue}
          accessibilityRole="button"
          accessibilityLabel="Continue"
          accessibilityHint="Double-tap to dismiss What's New and get started"
        >
          <Text style={[styles.continueBtnText, themed.continueBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Get Started</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─── Default export: full-page route (used when navigating from More screen) ─

export default function WhatsNewScreen() {
  const { colors } = useTheme();
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <WhatsNewContent
        showBack
        onContinue={() => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          router.canGoBack() ? router.back() : router.replace('/(aac)/more');
        }}
      />
    </SafeAreaView>
  );
}

// ─── Named export: modal wrapper (used by _layout.tsx on version bump) ────────

interface ModalProps {
  visible: boolean;
  onDismiss: () => void;
}

export function WhatsNewModal({ visible, onDismiss }: ModalProps) {
  function handleContinue() {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    onDismiss();
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onDismiss}
    >
      <WhatsNewContent onContinue={handleContinue} />
    </Modal>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    marginBottom: Spacing.lg,
    paddingVertical: Spacing.xl,
    backgroundColor: colors.primary + '10',
    borderRadius: Radius.lg,
  },
  heroTitle: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.xl,
    color: colors.primary,
    textAlign: 'center',
  },
  heroVersion: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    color: colors.textSecondary,
    marginTop: 4,
  },
  headline: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.lg,
    color: colors.text,
    marginBottom: Spacing.md,
    textAlign: 'center',
  },
  featureRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
    marginBottom: Spacing.md,
    padding: Spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: Radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  featureIcon: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary + '15',
    alignItems: 'center',
    justifyContent: 'center',
  },
  featureText: {
    flex: 1,
  },
  featureTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    color: colors.text,
    marginBottom: 2,
  },
  featureBody: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    color: colors.textSecondary,
    lineHeight: 18,
  },
  footer: {
    padding: Spacing.lg,
    paddingBottom: Spacing.xl,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  topBar: {
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xs,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.surface,
  },
  backBtn: {
    minHeight: 44,
    justifyContent: 'center',
  },
  backText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    color: colors.primary,
  },
  continueBtn: {
    backgroundColor: colors.primary,
    borderRadius: Radius.md,
    height: 50,
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    color: '#fff',
  },
}), [colors]);
}
