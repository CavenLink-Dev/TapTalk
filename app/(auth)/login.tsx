/**
 * (auth)/login.tsx - VocaLink sign-in (UPGRADED EDITION)
 *
 * Upgrades:
 *   • Time-of-day greeting (Good morning / afternoon / evening)
 *   • Returning user avatar circle (deterministic colour from name hash)
 *   • Biometric-ready green dot badge on hero icon
 *   • Left-edge accent bar on focused fields
 *   • Email format checkmark (valid) / cross (invalid) indicator
 *   • Shake animation + danger flash on validation error
 *   • Biometric pill button extracted below the form (more prominent)
 *   • Pulse ring around biometric button
 *   • Vertical OAuth stack with proper Apple black / Google styled buttons
 *   • Brand-coloured "or continue with" divider
 *   • Success overlay on sign-in (green circle expand)
 */

import AuthBackground from '@/components/AuthBackground';
import IOSButton from '@/components/IOSButton';
import IOSPressable from '@/components/IOSPressable';
import {
  ChipColors,
  Fonts,
  FontSize,
  MaxFontScale,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { useReduceTransparency } from '@/hooks/useReduceTransparency';
import { isAppleAvailable, signInWithApple, signInWithGoogle } from '@/lib/auth';
import { getBiometricCapability, describeBiometric } from '@/lib/biometric';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';
import { useTheme } from '@/lib/theme';
import { useAppStore } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import * as LocalAuthentication from 'expo-local-authentication';
import * as SecureStore from 'expo-secure-store';
import { BlurView } from 'expo-blur';
import { router } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

type IoniconName = keyof typeof Ionicons.glyphMap;

const { width: SCREEN_W } = Dimensions.get('window');

// SecureStore keys
const LAST_EMAIL_KEY = 'vocalink.lastEmail';
const LAST_NAME_KEY  = 'vocalink.lastName';

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getGreeting(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12)  return 'Good morning';
  if (h >= 12 && h < 17) return 'Good afternoon';
  if (h >= 17 && h < 21) return 'Good evening';
  return 'Welcome back';
}

function avatarColorFromName(name: string): string {
  if (!name) return ChipColors[0];
  const code = name.charCodeAt(0);
  return ChipColors[code % ChipColors.length];
}

function isEmailValid(v: string): boolean {
  return /\S+@\S+\.\S+/.test(v);
}

// ─── Inline Auth Field with left accent + valid indicator ────────────────────
interface FieldProps {
  icon: IoniconName;
  label: string;
  value: string;
  onChangeText: (v: string) => void;
  error?: string;
  secureTextEntry?: boolean;
  showToggle?: boolean;
  toggleOn?: boolean;
  onToggle?: () => void;
  validIndicator?: 'valid' | 'invalid' | null;
  autoComplete?: TextInput['props']['autoComplete'];
  textContentType?: TextInput['props']['textContentType'];
  keyboardType?: TextInput['props']['keyboardType'];
  returnKeyType?: TextInput['props']['returnKeyType'];
  onSubmitEditing?: () => void;
  isLast?: boolean;
  colors: ReturnType<typeof useTheme>['colors'];
  isDark: boolean;
  errorFlash: Animated.Value;
}

function InlineField(props: Readonly<FieldProps>) {
  const [focused, setFocused] = useState(false);
  const accentAnim = useRef(new Animated.Value(0)).current;
  const validScale = useRef(new Animated.Value(props.validIndicator ? 1 : 0)).current;

  const onFocus = () => {
    setFocused(true);
    Animated.spring(accentAnim, {
      toValue: 1,
      damping: 14,
      stiffness: 220,
      useNativeDriver: false,
    }).start();
  };
  const onBlur = () => {
    setFocused(false);
    Animated.spring(accentAnim, {
      toValue: 0,
      damping: 14,
      stiffness: 220,
      useNativeDriver: false,
    }).start();
  };

  // Valid indicator scale animation
  useEffect(() => {
    Animated.spring(validScale, {
      toValue: props.validIndicator ? 1 : 0,
      damping: 12,
      stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [props.validIndicator, validScale]);

  const accentH = accentAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const iconColor = focused ? props.colors.primary : props.colors.textMuted;

  // Error flash background
  const flashBg = props.errorFlash.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', props.isDark ? 'rgba(255,69,58,0.14)' : 'rgba(255,59,48,0.08)'],
  });

  return (
    <View style={f.wrap}>
      <Animated.View style={[f.rowAbs, { backgroundColor: flashBg }]}>
        <View style={f.row}>
          {/* Left accent bar */}
          <Animated.View
            style={[
              f.leftAccent,
              {
                backgroundColor: props.colors.primary,
                height: accentH,
              },
            ]}
          />

          <Ionicons name={props.icon} size={20} color={iconColor} style={f.icon} />
          <TextInput
            style={[f.input, { color: props.colors.text }]}
            value={props.value}
            onChangeText={props.onChangeText}
            onFocus={onFocus}
            onBlur={onBlur}
            placeholder={props.label}
            placeholderTextColor={props.colors.textMuted}
            secureTextEntry={props.secureTextEntry && !props.toggleOn}
            autoComplete={props.autoComplete}
            textContentType={props.textContentType}
            keyboardType={props.keyboardType}
            autoCapitalize="none"
            returnKeyType={props.returnKeyType ?? (props.isLast ? 'done' : 'next')}
            onSubmitEditing={props.onSubmitEditing}
            accessibilityLabel={props.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          />

          {/* Valid indicator */}
          {props.validIndicator && (
            <Animated.View style={{ transform: [{ scale: validScale }], marginRight: 6 }}>
              <Ionicons
                name={props.validIndicator === 'valid' ? 'checkmark-circle' : 'close-circle'}
                size={18}
                color={
                  props.validIndicator === 'valid'
                    ? props.colors.success
                    : props.colors.danger
                }
              />
            </Animated.View>
          )}

          {/* Password toggle */}
          {props.showToggle && (
            <TouchableOpacity
              onPress={props.onToggle}
              style={f.toggle}
              accessibilityRole="button"
              accessibilityLabel={props.toggleOn ? 'Hide password' : 'Show password'}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              <Ionicons
                name={props.toggleOn ? 'eye-off-outline' : 'eye-outline'}
                size={20}
                color={props.colors.textMuted}
              />
            </TouchableOpacity>
          )}
        </View>
      </Animated.View>

      {/* Bottom separator (only between fields) */}
      {!props.isLast && (
        <View
          style={[
            f.divider,
            { backgroundColor: props.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.16)' },
          ]}
        />
      )}

      {props.error ? (
        <Text
          style={[f.error, { color: props.colors.danger }]}
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={1.2}
        >
          {props.error}
        </Text>
      ) : null}
    </View>
  );
}

const f = StyleSheet.create({
  wrap: { },
  rowAbs: { },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET + 4,
    paddingHorizontal: Spacing.md,
    position: 'relative',
  },
  leftAccent: {
    position: 'absolute',
    left: 0,
    top: 8,
    width: 3,
    borderRadius: 2,
  },
  icon: { marginRight: Spacing.sm, width: 22 },
  input: { flex: 1, fontSize: FontSize.md, fontFamily: Fonts.regular, paddingVertical: 14 },
  toggle: { paddingLeft: Spacing.xs, minWidth: 36, alignItems: 'center' },
  divider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.md + 22 + Spacing.sm,
  },
  error: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    paddingHorizontal: Spacing.md,
    paddingTop: 4,
    paddingBottom: 6,
  },
});

// ─── Login screen ─────────────────────────────────────────────────────────────
export default function LoginScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();
  const reduceTransparency = useReduceTransparency();
  const isDark = scheme === 'dark';

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw]     = useState(false);
  const [loading, setLoading]   = useState(false);
  const [oauth, setOauth]       = useState<'apple' | 'google' | null>(null);
  const [errors, setErrors]     = useState<{ email?: string; password?: string }>({});
  const [appleAvailable, setAppleAvailable]   = useState(false);
  const [savedName, setSavedName]             = useState<string | null>(null);
  const [biometricIcon, setBiometricIcon]     = useState<IoniconName>('finger-print');
  const [biometricLabel, setBiometricLabel]   = useState('');
  const [biometricAvail, setBiometricAvail]   = useState(false);
  const [showSuccess, setShowSuccess]         = useState(false);

  const greeting = useMemo(getGreeting, []);
  const firstName = savedName ? savedName.split(' ')[0] : null;
  const avatarColor = useMemo(() => avatarColorFromName(savedName ?? ''), [savedName]);

  // Email valid state for inline indicator
  const emailValidIndicator: 'valid' | 'invalid' | null = email.length === 0
    ? null
    : (isEmailValid(email) ? 'valid' : (email.length > 5 ? 'invalid' : null));

  // ── Entrance anims ──
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroY       = useRef(new Animated.Value(20)).current;
  const formOpacity = useRef(new Animated.Value(0)).current;
  const formY       = useRef(new Animated.Value(24)).current;
  const dockOpacity = useRef(new Animated.Value(0)).current;
  const dockY       = useRef(new Animated.Value(20)).current;
  const avatarScale = useRef(new Animated.Value(0)).current;

  // ── Continuous + reactive anims ──
  const formShake = useRef(new Animated.Value(0)).current;
  const emailFlash = useRef(new Animated.Value(0)).current;
  const passwordFlash = useRef(new Animated.Value(0)).current;
  const biometricPulse = useRef(new Animated.Value(1)).current;
  const biometricPulseOpacity = useRef(new Animated.Value(0)).current;

  // ── Success overlay anims ──
  const successScale = useRef(new Animated.Value(0)).current;
  const successOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Load saved name + email
    Promise.all([
      SecureStore.getItemAsync(LAST_NAME_KEY),
      SecureStore.getItemAsync(LAST_EMAIL_KEY),
    ]).then(([name, lastEmail]) => {
      if (name) setSavedName(name);
      if (lastEmail) setEmail(lastEmail);
    });

    // Check biometrics
    isAppleAvailable().then(setAppleAvailable);
    getBiometricCapability().then((cap) => {
      if (cap.available && cap.enrolled) {
        setBiometricAvail(true);
        const desc = describeBiometric(cap);
        setBiometricLabel(desc);
        setBiometricIcon(cap.faceId ? 'scan' : 'finger-print');
      }
    });

    // Entrance
    if (reduceMotion) {
      heroOpacity.setValue(1); heroY.setValue(0);
      formOpacity.setValue(1); formY.setValue(0);
      dockOpacity.setValue(1); dockY.setValue(0);
      avatarScale.setValue(1);
    } else {
      Animated.parallel([
        Animated.sequence([
          Animated.parallel([
            Animated.spring(heroY,       { toValue: 0, useNativeDriver: true, damping: 16, stiffness: 200 }),
            Animated.timing(heroOpacity, { toValue: 1, duration: 340, useNativeDriver: true }),
          ]),
          Animated.spring(avatarScale, { toValue: 1, useNativeDriver: true, damping: 11, stiffness: 200 }),
        ]),
        Animated.sequence([
          Animated.delay(120),
          Animated.parallel([
            Animated.spring(formY,       { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 170 }),
            Animated.timing(formOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
          ]),
        ]),
        Animated.sequence([
          Animated.delay(220),
          Animated.parallel([
            Animated.spring(dockY,       { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 170 }),
            Animated.timing(dockOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
          ]),
        ]),
      ]).start();
    }

    // Auto-trigger biometric 400ms after mount
    const bio = setTimeout(async () => {
      const cap = await getBiometricCapability();
      if (!cap.available || !cap.enrolled) return;
      const lastEmail = await SecureStore.getItemAsync(LAST_EMAIL_KEY);
      if (!lastEmail) return;
      triggerBiometric();
    }, 400);

    return () => clearTimeout(bio);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Biometric pulse ring loop (only when available + not reduce motion)
  useEffect(() => {
    if (!biometricAvail || reduceMotion) return;
    const loop = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(biometricPulse, {
            toValue: 1.18,
            duration: 1200,
            easing: Easing.out(Easing.cubic),
            useNativeDriver: true,
          }),
          Animated.sequence([
            Animated.timing(biometricPulseOpacity, {
              toValue: 0.45,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(biometricPulseOpacity, {
              toValue: 0,
              duration: 1000,
              useNativeDriver: true,
            }),
          ]),
        ]),
        Animated.timing(biometricPulse, {
          toValue: 1,
          duration: 0,
          useNativeDriver: true,
        }),
        Animated.delay(900),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [biometricAvail, reduceMotion, biometricPulse, biometricPulseOpacity]);

  const runShake = () => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.timing(formShake, { toValue: -12, duration: 60, useNativeDriver: true }),
      Animated.timing(formShake, { toValue:  12, duration: 60, useNativeDriver: true }),
      Animated.timing(formShake, { toValue:  -9, duration: 55, useNativeDriver: true }),
      Animated.timing(formShake, { toValue:   9, duration: 55, useNativeDriver: true }),
      Animated.timing(formShake, { toValue:  -5, duration: 50, useNativeDriver: true }),
      Animated.timing(formShake, { toValue:   5, duration: 50, useNativeDriver: true }),
      Animated.timing(formShake, { toValue:   0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const flashField = (anim: Animated.Value) => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 120, useNativeDriver: false }),
      Animated.delay(180),
      Animated.timing(anim, { toValue: 0, duration: 300, useNativeDriver: false }),
    ]).start();
  };

  const triggerBiometric = async () => {
    const result = await LocalAuthentication.authenticateAsync({
      promptMessage: 'Sign in to VocaLink',
      fallbackLabel: 'Use password instead',
      disableDeviceFallback: false,
      cancelLabel: 'Cancel',
    });
    if (result.success) {
      const { data: { session: activeSession } } = await supabase.auth.getSession();
      if (!activeSession) {
        toast.error('Session expired', { description: 'Please sign in with your email and password.' });
        return;
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      playSuccessAndNavigate();
    }
  };

  const playSuccessAndNavigate = () => {
    if (reduceMotion) {
      router.replace('/');
      return;
    }
    setShowSuccess(true);
    Animated.parallel([
      Animated.timing(successScale, {
        toValue: 14,
        duration: 380,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(successOpacity, {
        toValue: 1,
        duration: 120,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setTimeout(() => router.replace('/'), 180);
    });
  };

  const validate = (): boolean => {
    const e: typeof errors = {};
    if (!email.trim()) e.email = 'Email is required.';
    else if (!isEmailValid(email)) e.email = 'Enter a valid email.';
    if (!password) e.password = 'Password is required.';
    setErrors(e);
    if (e.email) flashField(emailFlash);
    if (e.password) flashField(passwordFlash);
    return Object.keys(e).length === 0;
  };

  const handleSignIn = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      runShake();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        toast.error('Sign in failed', { description: error.message });
        runShake();
      } else {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
        await SecureStore.setItemAsync(LAST_EMAIL_KEY, email);
        const fullName = data.user?.user_metadata?.full_name as string | undefined;
        if (fullName) await SecureStore.setItemAsync(LAST_NAME_KEY, fullName);
        playSuccessAndNavigate();
      }
    } catch {
      toast.error('Something went wrong', { description: 'Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleForgot = async () => {
    Haptics.selectionAsync();
    if (!email.trim()) { toast.error('Enter your email first'); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: 'vocalink://reset-password',
      });
      if (error) toast.error('Error', { description: error.message });
      else toast.success('Check your email', { description: `Reset link sent to ${email}` });
    } catch {
      toast.error('Something went wrong', { description: 'Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const handleApple = async () => {
    if (oauth) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOauth('apple');
    const { error } = await signInWithApple();
    setOauth(null);
    if (error) toast.error('Apple sign in failed', { description: error.message });
  };

  const handleGoogle = async () => {
    if (oauth) return;
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setOauth('google');
    const { error } = await signInWithGoogle();
    setOauth(null);
    if (error) toast.error('Google sign in failed', { description: error.message });
  };

  const goBack     = () => { Haptics.selectionAsync(); if (router.canGoBack()) router.back(); else router.replace('/(auth)/welcome'); };
  const goRegister = () => { Haptics.selectionAsync(); router.push('/(auth)/register'); };

  // ── Surfaces ──
  const separator = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.14)';
  const dockBg    = isDark ? 'rgba(10,10,15,0.94)'    : 'rgba(248,248,250,0.96)';
  const formBg    = isDark ? 'rgba(22,22,28,0.72)'    : 'rgba(255,255,255,0.78)';
  const formBorder = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.10)';
  const useBlur = Platform.OS === 'ios' && !reduceTransparency;

  return (
    <View style={l.root}>
      <AuthBackground variant={useAppStore.getState().authBackgroundVariant} />

      <SafeAreaView style={l.safe} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView style={l.kav} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>

          {/* Back */}
          <View style={l.topBar}>
            <IOSPressable
              onPress={goBack}
              style={l.backChip}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
              <Text style={[l.backLabel, { color: colors.primary }]} maxFontSizeMultiplier={MaxFontScale.compact}>Back</Text>
            </IOSPressable>
          </View>

          <ScrollView
            style={l.scrollView}
            contentContainerStyle={[l.scroll, { paddingBottom: Spacing.xl }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* HERO */}
            <Animated.View
              style={[l.hero, { opacity: heroOpacity, transform: [{ translateY: heroY }] }]}
            >
              {/* Returning-user avatar (only if name saved) */}
              {firstName ? (
                <Animated.View
                  style={[
                    l.avatar,
                    {
                      backgroundColor: avatarColor,
                      transform: [{ scale: avatarScale }],
                    },
                    Shadow.md,
                  ]}
                >
                  <Text style={l.avatarLetter} maxFontSizeMultiplier={1.2}>
                    {firstName.charAt(0).toUpperCase()}
                  </Text>
                </Animated.View>
              ) : null}

              {/* Connector line (only if avatar shown) */}
              {firstName ? (
                <View style={[l.connectorLine, { backgroundColor: separator }]} />
              ) : null}

              {/* App icon with biometric-ready badge */}
              <View style={[l.heroIcon, { backgroundColor: colors.primary }, Shadow.lg]}>
                <Ionicons name="chatbubble-ellipses" size={44} color="#fff" />
                {biometricAvail ? (
                  <View
                    style={[
                      l.biometricBadge,
                      {
                        backgroundColor: colors.success,
                        borderColor: isDark ? '#1C1C1E' : '#FFFFFF',
                      },
                    ]}
                  >
                    <Ionicons name="checkmark" size={9} color="#fff" />
                  </View>
                ) : null}
              </View>

              <Text
                style={[l.greeting, { color: colors.text }]}
                accessibilityRole="header"
                maxFontSizeMultiplier={MaxFontScale.display}
              >
                {firstName ? `${greeting},\n${firstName}.` : `${greeting}.`}
              </Text>
              <Text style={[l.sub, { color: colors.textSecondary }]} maxFontSizeMultiplier={MaxFontScale.body}>
                Sign in to access your boards, routines and NDIS support tools.
              </Text>
            </Animated.View>

            {/* FORM CARD */}
            <Animated.View
              style={[
                l.form,
                {
                  opacity: formOpacity,
                  transform: [{ translateY: formY }, { translateX: formShake }],
                  backgroundColor: formBg,
                  borderColor: formBorder,
                },
              ]}
            >
              {useBlur && (
                <BlurView
                  intensity={58}
                  tint={isDark ? 'systemThickMaterialDark' : 'systemThickMaterial'}
                  style={StyleSheet.absoluteFill}
                />
              )}

              {/* Form section header */}
              <View style={l.formHeader}>
                <Ionicons name="lock-closed" size={12} color={colors.textMuted} />
                <Text
                  style={[l.formHeaderText, { color: colors.textMuted }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Account details
                </Text>
              </View>

              <InlineField
                icon="mail-outline"
                label="Email"
                value={email}
                onChangeText={(v) => { setEmail(v); if (errors.email) setErrors({ ...errors, email: undefined }); }}
                error={errors.email}
                validIndicator={emailValidIndicator}
                autoComplete="email"
                textContentType="emailAddress"
                keyboardType="email-address"
                returnKeyType="next"
                colors={colors}
                isDark={isDark}
                errorFlash={emailFlash}
              />
              <InlineField
                icon="lock-closed-outline"
                label="Password"
                value={password}
                onChangeText={(v) => { setPassword(v); if (errors.password) setErrors({ ...errors, password: undefined }); }}
                error={errors.password}
                secureTextEntry
                showToggle
                toggleOn={showPw}
                onToggle={() => setShowPw((v) => !v)}
                autoComplete="current-password"
                textContentType="password"
                returnKeyType="done"
                onSubmitEditing={handleSignIn}
                isLast
                colors={colors}
                isDark={isDark}
                errorFlash={passwordFlash}
              />
            </Animated.View>

            {/* Forgot password (outside card, centered) */}
            <IOSPressable
              onPress={handleForgot}
              style={l.forgotBtn}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel="Forgot password"
            >
              <Text style={[l.forgotLabel, { color: colors.primary }]} maxFontSizeMultiplier={MaxFontScale.compact}>
                Forgot password?
              </Text>
            </IOSPressable>

            {/* Biometric pill button (extracted, prominent) */}
            {biometricAvail && (
              <View style={l.bioPillWrap}>
                {!reduceMotion && (
                  <Animated.View
                    pointerEvents="none"
                    style={[
                      l.bioPillPulse,
                      {
                        borderColor: colors.primary,
                        transform: [{ scale: biometricPulse }],
                        opacity: biometricPulseOpacity,
                      },
                    ]}
                  />
                )}
                <TouchableOpacity
                  style={[l.bioPill, { borderColor: colors.primary }]}
                  onPress={() => { Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light); triggerBiometric(); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Sign in with ${biometricLabel}`}
                  activeOpacity={0.85}
                >
                  <Ionicons name={biometricIcon} size={20} color={colors.primary} />
                  <Text
                    style={[l.bioPillLabel, { color: colors.primary }]}
                    maxFontSizeMultiplier={MaxFontScale.compact}
                  >
                    Use {biometricLabel}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>

          {/* DOCK */}
          <Animated.View
            style={[
              l.dock,
              {
                paddingBottom: insets.bottom + Spacing.sm,
                borderTopColor: separator,
                opacity: dockOpacity,
                transform: [{ translateY: dockY }],
              },
            ]}
          >
            {useBlur ? (
              <BlurView
                intensity={76}
                tint={isDark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <View style={[StyleSheet.absoluteFill, { backgroundColor: dockBg }]} />
            )}

            <IOSButton
              title={loading ? 'Signing in…' : 'Sign In'}
              onPress={handleSignIn}
              variant="filled"
              size="lg"
              fullWidth
              loading={loading}
              iconRight={loading ? undefined : 'arrow-forward'}
              accessibilityLabel="Sign in to VocaLink"
            />

            {/* Or continue with divider */}
            <View style={l.orRow}>
              <View style={[l.orLine, { backgroundColor: separator }]} />
              <Text
                style={[l.orText, { color: colors.textMuted }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                or continue with
              </Text>
              <View style={[l.orLine, { backgroundColor: separator }]} />
            </View>

            {/* Vertical OAuth stack */}
            <View style={l.oauthStack}>
              {appleAvailable && (
                <AppleBtn
                  loading={oauth === 'apple'}
                  onPress={handleApple}
                  isDark={isDark}
                />
              )}
              <GoogleBtn
                loading={oauth === 'google'}
                onPress={handleGoogle}
                colors={colors}
                isDark={isDark}
              />
            </View>

            {/* Register prompt */}
            <View style={l.signupRow}>
              <Text
                style={[l.signupPrompt, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                New to VocaLink?{' '}
              </Text>
              <IOSPressable
                onPress={goRegister}
                style={l.signupBtn}
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel="Create a new account"
              >
                <Text
                  style={[l.signupLink, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Create account
                </Text>
              </IOSPressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>

        {/* Success overlay */}
        {showSuccess && (
          <View style={l.successOverlay} pointerEvents="none">
            <Animated.View
              style={[
                l.successCircle,
                {
                  backgroundColor: colors.success,
                  opacity: successOpacity,
                  transform: [{ scale: successScale }],
                },
              ]}
            />
            <Animated.View style={[l.successCheck, { opacity: successOpacity }]}>
              <Ionicons name="checkmark" size={56} color="#fff" />
            </Animated.View>
          </View>
        )}
      </SafeAreaView>
    </View>
  );
}

// ─── Apple OAuth button (black brand pill) ───────────────────────────────────
function AppleBtn({ loading, onPress, isDark }: Readonly<{
  loading: boolean; onPress: () => void; isDark: boolean;
}>) {
  return (
    <TouchableOpacity
      style={[
        l.oauthBtn,
        {
          backgroundColor: isDark ? '#FFFFFF' : '#000000',
          borderColor: isDark ? '#FFFFFF' : '#000000',
        },
        Shadow.sm,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Continue with Apple"
    >
      <Ionicons name="logo-apple" size={20} color={isDark ? '#000' : '#fff'} />
      <Text
        style={[l.oauthLabel, { color: isDark ? '#000' : '#fff' }]}
        maxFontSizeMultiplier={1.2}
      >
        {loading ? 'Signing in…' : 'Continue with Apple'}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Google OAuth button (white surface with colour G) ───────────────────────
function GoogleBtn({ loading, onPress, colors, isDark }: Readonly<{
  loading: boolean; onPress: () => void;
  colors: ReturnType<typeof useTheme>['colors']; isDark: boolean;
}>) {
  return (
    <TouchableOpacity
      style={[
        l.oauthBtn,
        {
          backgroundColor: isDark ? '#FFFFFF' : '#FFFFFF',
          borderColor: isDark ? 'rgba(255,255,255,0.20)' : 'rgba(0,0,0,0.16)',
        },
        Shadow.sm,
      ]}
      onPress={onPress}
      disabled={loading}
      activeOpacity={0.85}
      accessibilityRole="button"
      accessibilityLabel="Continue with Google"
    >
      <View style={l.googleG}>
        <Text style={l.googleGText} maxFontSizeMultiplier={1}>G</Text>
      </View>
      <Text style={[l.oauthLabel, { color: '#1F1F1F' }]} maxFontSizeMultiplier={1.2}>
        {loading ? 'Signing in…' : 'Continue with Google'}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const l = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  kav:  { flex: 1 },

  topBar:    { flexDirection: 'row', paddingHorizontal: Spacing.md, paddingTop: Spacing.xs },
  backChip:  { flexDirection: 'row', alignItems: 'center', padding: Spacing.xs },
  backLabel: { fontSize: FontSize.md, fontFamily: Fonts.regular, marginLeft: 2 },

  scrollView: { flex: 1 },
  scroll: { paddingTop: Spacing.lg, flexGrow: 1 },

  // Hero
  hero: { alignItems: 'center', paddingHorizontal: Spacing.xl, marginBottom: Spacing.lg },
  avatar: {
    width: 52, height: 52, borderRadius: 26,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 6,
  },
  avatarLetter: {
    color: '#fff',
    fontFamily: Fonts.heavy,
    fontSize: FontSize.title2,
    letterSpacing: -0.5,
  },
  connectorLine: {
    width: 1.5,
    height: 14,
    marginBottom: 6,
  },
  heroIcon: {
    width: 72, height: 72, borderRadius: 22,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  biometricBadge: {
    position: 'absolute',
    right: -2,
    bottom: -2,
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  greeting: {
    fontSize: FontSize.display, fontFamily: Fonts.heavy,
    letterSpacing: -0.8, textAlign: 'center',
    marginBottom: Spacing.xs, lineHeight: 38,
  },
  sub: { fontSize: FontSize.callout, fontFamily: Fonts.regular, textAlign: 'center', lineHeight: 22 },

  // Form
  form: {
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    borderRadius: Radius.xl,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
    ...Shadow.md,
  },
  formHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: Spacing.xs + 2,
  },
  formHeaderText: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },

  // Forgot
  forgotBtn: {
    alignSelf: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    minHeight: MIN_TOUCH_TARGET - 8,
    justifyContent: 'center',
    marginTop: Spacing.xs,
  },
  forgotLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  // Biometric pill
  bioPillWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  bioPillPulse: {
    position: 'absolute',
    width: '60%',
    height: 54,
    borderRadius: 27,
    borderWidth: 2,
  },
  bioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: Spacing.lg,
    paddingVertical: 12,
    borderWidth: 2,
    borderRadius: Radius.full,
    minHeight: 50,
  },
  bioPillLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  // Dock
  dock: {
    paddingHorizontal: Spacing.lg, paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth, overflow: 'hidden',
  },

  orRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: Spacing.md,
    marginBottom: Spacing.sm,
  },
  orLine: { flex: 1, height: StyleSheet.hairlineWidth },
  orText: { fontSize: FontSize.caption1, fontFamily: Fonts.regular },

  oauthStack: {
    gap: 10,
  },
  oauthBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 13,
    borderRadius: Radius.lg,
    borderWidth: 1,
    minHeight: 50,
  },
  oauthLabel: { fontSize: FontSize.callout, fontFamily: Fonts.semibold },

  googleG: {
    width: 20, height: 20, borderRadius: 4,
    backgroundColor: '#4285F4',
    alignItems: 'center', justifyContent: 'center',
  },
  googleGText: {
    color: '#fff',
    fontFamily: Fonts.heavy,
    fontSize: 13,
    lineHeight: 16,
  },

  signupRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm + 2,
  },
  signupPrompt: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },
  signupBtn: { paddingHorizontal: 4, paddingVertical: 4 },
  signupLink: { fontSize: FontSize.subheadline, fontFamily: Fonts.semibold },

  // Success overlay
  successOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 999,
  },
  successCircle: {
    position: 'absolute',
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  successCheck: {
    width: 56,
    height: 56,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
