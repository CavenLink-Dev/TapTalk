import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';
import { useAppStore } from '@/store/appStore';
import { Spacing, FontSize, Radius, MIN_TOUCH_TARGET, Fonts, MaxFontScale } from '@/constants/theme';
import { useTheme } from '@/lib/theme';

export default function EmailVerificationBanner() {
  const session = useAppStore((s) => s.session);
  const { colors } = useTheme();
  const [resending, setResending] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  if (!session || dismissed) return null;

  const isVerified = (session.user as unknown as { email_confirmed_at?: string | null }).email_confirmed_at != null;
  if (isVerified) return null;

  const handleResend = async () => {
    if (!session.user.email) return;
    setResending(true);
    try {
      const { error } = await supabase.auth.resend({
        type: 'signup',
        email: session.user.email,
      });
      if (error) {
        toast.error('Could not resend', { description: error.message });
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        toast.success('Email sent', { description: `Verification email sent to ${session.user.email}. Check your inbox.` });
      }
    } catch {
      toast.error('Could not resend', { description: 'Please check your connection and try again.' });
    } finally {
      setResending(false);
    }
  };

  const warningBg     = colors.warning ? `${colors.warning}22` : 'rgba(255,159,10,0.14)';
  const warningBorder = colors.warning ? `${colors.warning}55` : 'rgba(255,159,10,0.35)';
  const warningText   = colors.warning ?? '#FF9F0A';

  return (
    <View style={[styles.banner, { backgroundColor: warningBg, borderColor: warningBorder }]}>
      <View style={styles.bannerContent}>
        <Ionicons name="mail-unread" size={22} color={warningText} style={styles.bannerIcon} />
        <View style={styles.bannerText}>
          <Text style={[styles.bannerTitle, { color: colors.text }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Verify your email</Text>
          <Text style={[styles.bannerDesc, { color: colors.textSecondary }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Check your inbox to verify your email and unlock all features.
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setDismissed(true)}
          style={styles.dismissBtn}
          accessibilityRole="button"
          accessibilityLabel="Dismiss verification banner"
        >
          <Ionicons name="close" size={20} color={colors.textMuted} />
        </TouchableOpacity>
      </View>
      <TouchableOpacity
        style={[
          styles.resendBtn,
          { backgroundColor: colors.surface, borderColor: warningBorder },
          resending && styles.resendBtnDisabled,
        ]}
        onPress={handleResend}
        disabled={resending}
        accessibilityRole="button"
        accessibilityLabel="Resend verification email"
      >
        {resending ? (
          <ActivityIndicator color={warningText} size="small" />
        ) : (
          <Text style={[styles.resendBtnText, { color: warningText }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Resend Email</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderRadius: Radius.lg,
    padding: Spacing.md,
    marginHorizontal: Spacing.md,
    marginTop: Spacing.sm,
    borderWidth: 1,
  },
  bannerContent: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  bannerIcon: { marginTop: 1 },
  bannerText: { flex: 1 },
  bannerTitle: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.md,
    marginBottom: 2,
  },
  bannerDesc: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.sm,
    lineHeight: 18,
  },
  dismissBtn: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: -8,
    marginRight: -8,
  },
  resendBtn: {
    borderRadius: Radius.md,
    borderWidth: 1,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
  },
  resendBtnDisabled: { opacity: 0.6 },
  resendBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.sm,
  },
});
