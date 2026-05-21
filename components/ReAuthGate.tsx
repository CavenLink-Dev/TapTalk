import SheetGrabber from '@/components/SheetGrabber';
import { Colors, Fonts, FontSize, MIN_TOUCH_TARGET, Radius, Spacing, MaxFontScale } from '@/constants/theme';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput, TouchableOpacity,
  View,
} from 'react-native';

interface ReAuthGateProps {
  visible: boolean;
  title?: string;
  description?: string;
  mode?: 'password' | 'session';
  confirmLabel?: string;
  confirmAccessibilityLabel?: string;
  confirmAccessibilityHint?: string;
  destructive?: boolean;
  onSuccess: () => void;
  onCancel: () => void;
}

export default function ReAuthGate({
  visible,
  title = 'Confirm Identity',
  description = 'Please re-enter your password to continue with this sensitive action.',
  mode = 'password',
  confirmLabel = 'Confirm',
  confirmAccessibilityLabel,
  confirmAccessibilityHint,
  destructive = false,
  onSuccess,
  onCancel,
}: ReAuthGateProps) {
  const session = useAppStore((s) => s.session);
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleConfirm = async () => {
    if (mode === 'session') {
      if (!session?.user.id) {
        toast.error('Not signed in', { description: 'Please sign in again to continue.' });
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
      setPassword('');
      setError('');
      onSuccess();
      return;
    }

    if (!password.trim()) {
      setError('Password is required.');
      return;
    }
    if (!session?.user.email) {
      toast.error('Not signed in', { description: 'Please sign in again to continue.' });
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error: authError } = await supabase.auth.signInWithPassword({
        email: session.user.email,
        password,
      });

      if (authError) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        setError('Incorrect password. Please try again.');
        setLoading(false);
        return;
      }

      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      setPassword('');
      setError('');
      onSuccess();
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setPassword('');
    setError('');
    onCancel();
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={handleCancel}
      accessibilityViewIsModal
    >
      <KeyboardAvoidingView
        style={styles.container}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <SheetGrabber />

        <View style={styles.content}>
          <View style={styles.lockIcon} accessibilityElementsHidden>
            <Ionicons name="lock-closed" size={42} color={Colors.primary} />
          </View>
          <Text style={styles.title} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >{title}</Text>
          <Text style={styles.description}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{description}</Text>

          {mode === 'password' ? (
            <View style={styles.fieldGroup}>
              <Text style={styles.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={[styles.input, error ? styles.inputError : null]}
                  value={password}
                  onChangeText={(t) => { setPassword(t); setError(''); }}
                  secureTextEntry={!showPassword}
                  autoComplete="current-password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={handleConfirm}
                  accessibilityLabel="Password"
                  accessibilityHint="Enter your account password to confirm this sensitive action"
                  placeholder="Enter your password"
                  placeholderTextColor={Colors.textMuted}
                />
                <TouchableOpacity
                  style={styles.eyeButton}
                  onPress={() => setShowPassword((v) => !v)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                  accessibilityState={{ selected: showPassword }}
                >
                  <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={22} color={Colors.textSecondary} />
                </TouchableOpacity>
              </View>
              {error !== '' && (
                <Text style={styles.errorText} accessibilityRole="alert"
            maxFontSizeMultiplier={MaxFontScale.body}
          >{error}</Text>
              )}
            </View>
          ) : (
            <View style={styles.sessionWarning} accessibilityRole="summary">
              <Ionicons name="warning-outline" size={22} color={Colors.danger} />
              <Text style={styles.sessionWarningText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                This account uses a sign-in provider, so VocaLink will rely on your current authenticated session and the server deletion check instead of asking for a password you may not have.
              </Text>
            </View>
          )}

          <TouchableOpacity
            style={[styles.confirmBtn, destructive && styles.confirmBtnDestructive, loading && styles.confirmBtnDisabled]}
            onPress={handleConfirm}
            disabled={loading}
            accessibilityRole="button"
            accessibilityLabel={confirmAccessibilityLabel ?? (mode === 'password' ? 'Confirm identity' : confirmLabel)}
            accessibilityHint={confirmAccessibilityHint ?? (mode === 'password' ? 'Verifies your password and continues the sensitive action' : 'Continues using your current signed-in session')}
            accessibilityState={{ busy: loading }}
          >
            {loading ? (
              <ActivityIndicator color={Colors.white} />
            ) : (
              <Text style={styles.confirmBtnText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{confirmLabel}</Text>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancel}
            accessibilityRole="button"
            accessibilityLabel="Cancel"
            accessibilityHint="Closes identity confirmation without continuing"
          >
            <Text style={styles.cancelBtnText}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  content: {
    flex: 1,
    padding: Spacing.xl,
    paddingTop: Spacing.lg,
    alignItems: 'center',
  },
  lockIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: Colors.primaryLight,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: Spacing.md,
  },
  title: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.xxl,
    color: Colors.text,
    textAlign: 'center',
    marginBottom: Spacing.sm,
  },
  description: {
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
    textAlign: 'center',
    lineHeight: 22,
    marginBottom: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  fieldGroup: { width: '100%', marginBottom: Spacing.lg },
  label: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.sm,
    color: Colors.textSecondary,
    marginBottom: 6,
  },
  passwordRow: { flexDirection: 'row', alignItems: 'center' },
  input: {
    flex: 1,
    borderWidth: 2,
    borderColor: Colors.border,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: 14,
    fontFamily: Fonts.regular,
    fontSize: FontSize.md,
    color: Colors.text,
    backgroundColor: Colors.surface,
    minHeight: MIN_TOUCH_TARGET,
  },
  inputError: { borderColor: Colors.danger },
  eyeButton: {
    minWidth: MIN_TOUCH_TARGET,
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: Spacing.xs,
  },
  errorText: {
    fontFamily: Fonts.regular,
    color: Colors.danger,
    fontSize: FontSize.sm,
    marginTop: 4,
  },
  sessionWarning: {
    width: '100%',
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
    backgroundColor: Colors.errorLight,
    borderColor: Colors.danger,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.md,
    marginBottom: Spacing.lg,
  },
  sessionWarningText: {
    flex: 1,
    fontFamily: Fonts.regular,
    color: Colors.text,
    fontSize: FontSize.sm,
    lineHeight: 20,
  },
  confirmBtn: {
    width: '100%',
    backgroundColor: Colors.primary,
    borderRadius: Radius.lg,
    minHeight: MIN_TOUCH_TARGET + 8,
    justifyContent: 'center',
    alignItems: 'center',
  },
  confirmBtnDestructive: { backgroundColor: Colors.danger },
  confirmBtnDisabled: { opacity: 0.6 },
  confirmBtnText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.lg,
    color: Colors.white,
  },
  cancelBtn: {
    width: '100%',
    minHeight: MIN_TOUCH_TARGET,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: Spacing.sm,
  },
  cancelBtnText: {
    fontFamily: Fonts.medium,
    fontSize: FontSize.md,
    color: Colors.textSecondary,
  },
});
