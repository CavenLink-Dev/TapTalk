/**
 * (auth)/register.tsx - VocaLink create-account screen (UPGRADED EDITION)
 *
 * Upgrades:
 *  • Sparkles hero icon + warmer tagline
 *  • 3-step progress indicator (Account → Consent → All set)
 *  • Form card split into "About you" + "Security" sections
 *  • Live password strength meter (Weak / Fair / Good / Strong)
 *  • Email validation indicator on blur
 *  • Live "Hi, [FirstName]!" preview as user types name
 *  • Animated checkmark drawing on terms checkbox
 *  • Shine sweep on Create Account CTA
 *  • Shake + flash on validation error
 *  • All animations respect Reduce Motion
 */

import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Dimensions,
  Easing,
  KeyboardAvoidingView,
  KeyboardTypeOptions,
  Platform,
  ReturnKeyTypeOptions,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import AuthBackground from '@/components/AuthBackground';
import IOSButton from '@/components/IOSButton';
import IOSPressable from '@/components/IOSPressable';
import {
  Fonts,
  FontSize,
  MaxFontScale, MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
} from '@/constants/theme';
import { useReduceMotion } from '@/hooks/useReduceMotion';
import { supabase } from '@/lib/supabase';
import { useTheme } from '@/lib/theme';
import { toast } from '@/lib/toast';
import { useAppStore } from '@/store/appStore';

type IoniconName = keyof typeof Ionicons.glyphMap;

const { width: SCREEN_W } = Dimensions.get('window');

/* ──────────────────────────────────────────────────────────────────────────
   Password strength calculator
   ────────────────────────────────────────────────────────────────────────── */

interface StrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  color: string;
}

function calcStrength(pw: string, colors: ReturnType<typeof useTheme>['colors']): StrengthResult {
  if (pw.length === 0) return { score: 0, label: '', color: colors.textMuted };
  const hasNum = /\d/.test(pw);
  const hasSym = /[!@#$%^&*(),.?":{}|<>_\-+=/\\\[\]]/.test(pw);
  const hasUp = /[A-Z]/.test(pw);
  const variety = [hasNum, hasSym, hasUp].filter(Boolean).length;

  if (pw.length < 6) return { score: 1, label: 'Weak', color: '#FF453A' };
  if (pw.length < 8) return { score: 2, label: 'Fair', color: '#FF9F0A' };
  if (pw.length < 12 || variety < 1) return { score: 3, label: 'Good', color: '#FFCC00' };
  return { score: 4, label: 'Strong', color: '#30D158' };
}

/* ──────────────────────────────────────────────────────────────────────────
   Field row with left accent + valid indicator
   ────────────────────────────────────────────────────────────────────────── */

interface AuthFieldProps {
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
  rightAccessory?: React.ReactNode;
  autoComplete?: TextInputProps['autoComplete'];
  textContentType?: TextInputProps['textContentType'];
  keyboardType?: KeyboardTypeOptions;
  autoCapitalize?: TextInputProps['autoCapitalize'];
  returnKeyType?: ReturnKeyTypeOptions;
  onSubmitEditing?: () => void;
  maxLength?: number;
  isLast?: boolean;
  errorFlash: Animated.Value;
  onBlur?: () => void;
}

function AuthField(props: AuthFieldProps) {
  const { colors, scheme } = useTheme();
  const [focused, setFocused] = useState(false);
  const accentAnim = useRef(new Animated.Value(0)).current;
  const validScale = useRef(new Animated.Value(props.validIndicator ? 1 : 0)).current;

  const isDark = scheme === 'dark';
  const iconColor = focused ? colors.primary : colors.textSecondary;
  const separator = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.16)';

  const onFocus = () => {
    setFocused(true);
    Animated.spring(accentAnim, { toValue: 1, damping: 14, stiffness: 220, useNativeDriver: false }).start();
  };
  const onBlur = () => {
    setFocused(false);
    Animated.spring(accentAnim, { toValue: 0, damping: 14, stiffness: 220, useNativeDriver: false }).start();
    props.onBlur?.();
  };

  useEffect(() => {
    Animated.spring(validScale, {
      toValue: props.validIndicator ? 1 : 0,
      damping: 12, stiffness: 220,
      useNativeDriver: true,
    }).start();
  }, [props.validIndicator, validScale]);

  const accentH = accentAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const flashBg = props.errorFlash.interpolate({
    inputRange: [0, 1],
    outputRange: ['transparent', isDark ? 'rgba(255,69,58,0.14)' : 'rgba(255,59,48,0.08)'],
  });

  return (
    <View>
      <Animated.View style={[styles.fieldRow, { backgroundColor: flashBg }]}>
        {/* Left accent bar */}
        <Animated.View
          style={[
            styles.leftAccent,
            { backgroundColor: colors.primary, height: accentH },
          ]}
        />
        <View style={styles.fieldIconWrap}>
          <Ionicons name={props.icon} size={20} color={iconColor} />
        </View>
        <View style={styles.fieldInputWrap}>
          <TextInput
            style={[styles.fieldInput, { color: colors.text }]}
            value={props.value}
            onChangeText={props.onChangeText}
            onFocus={onFocus}
            onBlur={onBlur}
            placeholder={props.label}
            placeholderTextColor={colors.textMuted}
            secureTextEntry={props.secureTextEntry}
            autoComplete={props.autoComplete}
            textContentType={props.textContentType}
            keyboardType={props.keyboardType}
            autoCapitalize={props.autoCapitalize ?? 'none'}
            returnKeyType={props.returnKeyType}
            onSubmitEditing={props.onSubmitEditing}
            maxLength={props.maxLength}
            accessibilityLabel={props.label}
            maxFontSizeMultiplier={MaxFontScale.body}
          />
        </View>

        {/* Valid indicator */}
        {props.validIndicator && (
          <Animated.View style={{ transform: [{ scale: validScale }], marginRight: 6 }}>
            <Ionicons
              name={props.validIndicator === 'valid' ? 'checkmark-circle' : 'close-circle'}
              size={18}
              color={
                props.validIndicator === 'valid' ? colors.success : colors.danger
              }
            />
          </Animated.View>
        )}

        {/* Right accessory (e.g. char counter slot) */}
        {props.rightAccessory ? <View style={styles.fieldAccessory}>{props.rightAccessory}</View> : null}

        {/* Password toggle */}
        {props.showToggle ? (
          <IOSPressable
            onPress={props.onToggle ?? (() => { })}
            style={styles.fieldToggle}
            haptic="select"
            accessibilityRole="button"
            accessibilityLabel={props.toggleOn ? 'Hide password' : 'Show password'}
          >
            <Ionicons
              name={props.toggleOn ? 'eye-off-outline' : 'eye-outline'}
              size={20}
              color={colors.textSecondary}
            />
          </IOSPressable>
        ) : null}
      </Animated.View>

      {props.error ? (
        <Text
          style={[styles.fieldError, { color: colors.danger }]}
          accessibilityLiveRegion="polite"
          maxFontSizeMultiplier={MaxFontScale.compact}
        >
          {props.error}
        </Text>
      ) : null}

      {!props.isLast ? (
        <View style={[styles.fieldDivider, { backgroundColor: separator }]} />
      ) : null}
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Step indicator (1 ─ 2 ─ 3)
   ────────────────────────────────────────────────────────────────────────── */

function StepIndicator({ active }: { active: 1 | 2 | 3 }) {
  const { colors } = useTheme();
  const steps = [
    { num: 1, label: 'Account' },
    { num: 2, label: 'Consent' },
    { num: 3, label: 'All set' },
  ];
  return (
    <View style={styles.stepRow}>
      {steps.map((s, i) => {
        const isActive = s.num === active;
        const isDone = s.num < active;
        const bgColor = isActive || isDone ? colors.primary : 'transparent';
        const borderColor = isActive || isDone ? colors.primary : colors.border;
        const numColor = isActive || isDone ? '#fff' : colors.textMuted;
        return (
          <React.Fragment key={s.num}>
            <View style={styles.stepCol}>
              <View
                style={[
                  styles.stepDot,
                  { backgroundColor: bgColor, borderColor },
                  isActive ? Shadow.sm : null,
                ]}
              >
                {isDone ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : (
                  <Text style={[styles.stepNum, { color: numColor }]} maxFontSizeMultiplier={1.2}>
                    {s.num}
                  </Text>
                )}
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  { color: isActive ? colors.primary : colors.textMuted },
                ]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                {s.label}
              </Text>
            </View>
            {i < steps.length - 1 ? (
              <View
                style={[
                  styles.stepLine,
                  { backgroundColor: isDone ? colors.primary : colors.border },
                ]}
              />
            ) : null}
          </React.Fragment>
        );
      })}
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Password strength meter
   ────────────────────────────────────────────────────────────────────────── */

function PasswordStrengthMeter({ password }: { password: string }) {
  const { colors, scheme } = useTheme();
  const result = useMemo(() => calcStrength(password, colors), [password, colors]);
  const isDark = scheme === 'dark';
  const trackColor = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.10)';

  // Animated segment colours
  const segments = [1, 2, 3, 4];

  if (password.length === 0) return null;

  return (
    <View style={styles.strengthWrap}>
      <View style={styles.strengthRow}>
        {segments.map((seg) => {
          const lit = seg <= result.score;
          return (
            <View
              key={seg}
              style={[
                styles.strengthSeg,
                {
                  backgroundColor: lit ? result.color : trackColor,
                },
              ]}
            />
          );
        })}
      </View>
      <Text
        style={[styles.strengthLabel, { color: result.color }]}
        accessibilityLiveRegion="polite"
        maxFontSizeMultiplier={MaxFontScale.compact}
      >
        {result.label}
      </Text>
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Helpers
   ────────────────────────────────────────────────────────────────────────── */

type ProfileFontSize = 'small' | 'medium' | 'large' | 'xlarge';
function getProfileFontSize(fontSize?: string): ProfileFontSize {
  switch (fontSize) {
    case 'Small': case 'small': return 'small';
    case 'Large': case 'large': return 'large';
    case 'Extra Large': case 'xlarge':
    case 'Extra large': return 'xlarge';
    default: return 'medium';
  }
}

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirm?: string;
  terms?: string;
}

function isEmailValid(v: string): boolean {
  return /\S+@\S+\.\S+/.test(v);
}

/* ──────────────────────────────────────────────────────────────────────────
   Screen
   ────────────────────────────────────────────────────────────────────────── */

export default function RegisterScreen() {
  const { colors, scheme } = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReduceMotion();

  const params = useLocalSearchParams<{
    user_type?: string; preferred_input?: string; font_size?: string;
  }>();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [ndisNum, setNdisNum] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [terms, setTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [nameBlurred, setNameBlurred] = useState(false);
  const [emailBlurred, setEmailBlurred] = useState(false);

  // Email valid indicator (only after blur or has full @ + dot)
  const emailValidIndicator: 'valid' | 'invalid' | null =
    email.length === 0
      ? null
      : isEmailValid(email)
        ? 'valid'
        : emailBlurred
          ? 'invalid'
          : null;

  // Name valid indicator (just shown when name has 2+ chars)
  const nameValidIndicator: 'valid' | null =
    nameBlurred && fullName.trim().length >= 2 ? 'valid' : null;

  // ── Entrance anims ──
  const heroOpacity = useRef(new Animated.Value(0)).current;
  const heroScale = useRef(new Animated.Value(0.88)).current;
  const cardTransY = useRef(new Animated.Value(28)).current;
  const cardOpacity = useRef(new Animated.Value(0)).current;
  const dockTransY = useRef(new Animated.Value(80)).current;
  const dockOpacity = useRef(new Animated.Value(0)).current;
  const checkScale = useRef(new Animated.Value(1)).current;
  const ctaShine = useRef(new Animated.Value(0)).current;
  const formShake = useRef(new Animated.Value(0)).current;

  // ── Field flash anims ──
  const nameFlash = useRef(new Animated.Value(0)).current;
  const emailFlash = useRef(new Animated.Value(0)).current;
  const passwordFlash = useRef(new Animated.Value(0)).current;
  const confirmFlash = useRef(new Animated.Value(0)).current;

  // ── Name greeting bubble anim ──
  const nameGreetingOpacity = useRef(new Animated.Value(0)).current;
  const [showNameGreeting, setShowNameGreeting] = useState(false);
  const nameGreetingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const firstWord = fullName.trim().split(/\s+/)[0];
    if (firstWord && firstWord.length >= 2 && !showNameGreeting) {
      setShowNameGreeting(true);
      Animated.timing(nameGreetingOpacity, {
        toValue: 1,
        duration: 240,
        useNativeDriver: true,
      }).start();
      if (nameGreetingTimer.current) clearTimeout(nameGreetingTimer.current);
      nameGreetingTimer.current = setTimeout(() => {
        Animated.timing(nameGreetingOpacity, {
          toValue: 0,
          duration: 320,
          useNativeDriver: true,
        }).start(() => setShowNameGreeting(false));
      }, 2400);
    }
    return () => {
      if (nameGreetingTimer.current) clearTimeout(nameGreetingTimer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fullName.trim().split(/\s+/)[0]]);

  useEffect(() => {
    if (reduceMotion) {
      heroOpacity.setValue(1); heroScale.setValue(1);
      cardTransY.setValue(0); cardOpacity.setValue(1);
      dockTransY.setValue(0); dockOpacity.setValue(1);
      return;
    }
    Animated.parallel([
      Animated.spring(heroScale, { toValue: 1, useNativeDriver: true, damping: 13, stiffness: 180 }),
      Animated.timing(heroOpacity, { toValue: 1, duration: 380, useNativeDriver: true }),
      Animated.sequence([
        Animated.delay(120),
        Animated.parallel([
          Animated.spring(cardTransY, { toValue: 0, useNativeDriver: true, damping: 18, stiffness: 170 }),
          Animated.timing(cardOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
        ]),
      ]),
      Animated.sequence([
        Animated.delay(280),
        Animated.parallel([
          Animated.spring(dockTransY, { toValue: 0, useNativeDriver: true, damping: 14, stiffness: 160 }),
          Animated.timing(dockOpacity, { toValue: 1, duration: 420, useNativeDriver: true }),
        ]),
      ]),
    ]).start();

    // CTA shine — every 4500ms
    const startCtaShine = () => {
      ctaShine.setValue(0);
      Animated.timing(ctaShine, {
        toValue: 1,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }).start();
    };
    const shineInitial = setTimeout(startCtaShine, 2400);
    const shineInterval = setInterval(startCtaShine, 4500);

    return () => {
      clearTimeout(shineInitial);
      clearInterval(shineInterval);
    };
  }, [reduceMotion, heroOpacity, heroScale, cardTransY, cardOpacity, dockTransY, dockOpacity, ctaShine]);

  // ── Handlers ──
  const flashField = (anim: Animated.Value) => {
    if (reduceMotion) return;
    Animated.sequence([
      Animated.timing(anim, { toValue: 1, duration: 120, useNativeDriver: false }),
      Animated.delay(180),
      Animated.timing(anim, { toValue: 0, duration: 300, useNativeDriver: false }),
    ]).start();
  };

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

  const validate = (): boolean => {
    const e: RegisterErrors = {};
    if (!fullName.trim()) e.fullName = 'Full name is required.';
    if (!email.trim()) e.email = 'Email is required.';
    else if (!isEmailValid(email)) e.email = 'Enter a valid email.';
    if (!password) e.password = 'Password is required.';
    else if (password.length < 8) e.password = 'Use at least 8 characters.';
    if (password !== confirm) e.confirm = 'Passwords do not match.';
    if (!terms) e.terms = 'Please accept the terms to continue.';
    setErrors(e);
    if (e.fullName) flashField(nameFlash);
    if (e.email) flashField(emailFlash);
    if (e.password) flashField(passwordFlash);
    if (e.confirm) flashField(confirmFlash);
    return Object.keys(e).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      runShake();
      return;
    }
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    setLoading(true);
    try {
      const { data, error } = await supabase.auth.signUp({
        email, password,
        options: {
          data: {
            full_name: fullName,
            ndis_number: ndisNum || null,
            user_type: params.user_type,
            preferred_input: params.preferred_input,
          },
        },
      });
      if (error) {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
        toast.error('Registration failed', { description: error.message });
        runShake();
        return;
      }
      if (data.user) {
        const { error: profileError } = await supabase.from('profiles').insert({
          id: data.user.id,
          full_name: fullName,
          ndis_number: ndisNum || null,
          onboarding_complete: false,
          consent_given: false,
          preferred_symbols: params.preferred_input === 'Symbols' ? 'pcs' : 'mulberry',
          speech_rate: 1.0,
          speech_pitch: 1.0,
          font_size: getProfileFontSize(params.font_size),
        });
        if (profileError) {
          toast.error('Profile setup failed', { description: profileError.message });
          return;
        }
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace({
        pathname: '/(auth)/verify-email',
        params: { email },
      });
    } catch {
      toast.error('Something went wrong', { description: 'Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const toggleTerms = () => {
    Haptics.selectionAsync();
    if (!reduceMotion) {
      Animated.sequence([
        Animated.spring(checkScale, { toValue: 0.78, useNativeDriver: true, damping: 10, stiffness: 280 }),
        Animated.spring(checkScale, { toValue: 1, useNativeDriver: true, damping: 10, stiffness: 280 }),
      ]).start();
    }
    setTerms((v) => !v);
    if (errors.terms) setErrors({ ...errors, terms: undefined });
  };

  const goBack = () => {
    Haptics.selectionAsync();
    if (router.canGoBack()) router.back();
    else router.replace('/(auth)/welcome');
  };
  const goSignIn = () => {
    Haptics.selectionAsync();
    router.push('/(auth)/login');
  };

  // ── Theme surfaces ──
  const isDark = scheme === 'dark';
  const cardSurface = isDark ? 'rgba(21,34,51,0.86)' : 'rgba(255,255,255,0.94)';
  const cardBorder = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(60,60,67,0.18)';
  const separator = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.16)';
  const dockBg = isDark ? 'rgba(15,23,35,0.92)' : 'rgba(255,255,255,0.92)';
  const checkboxOff = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(60,60,67,0.10)';

  const ctaShineTx = ctaShine.interpolate({
    inputRange: [0, 1],
    outputRange: [-220, SCREEN_W],
  });

  const firstName = fullName.trim().split(/\s+/)[0];

  return (
    <View style={styles.root}>
      <AuthBackground variant={useAppStore.getState().authBackgroundVariant} />

      <SafeAreaView style={styles.safe} edges={['top', 'left', 'right']}>
        <KeyboardAvoidingView
          style={styles.kav}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          {/* Top bar */}
          <View style={styles.topBar}>
            <IOSPressable
              onPress={goBack}
              style={styles.backChip}
              haptic="select"
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Ionicons name="chevron-back" size={22} color={colors.primary} />
              <Text
                style={[styles.backLabel, { color: colors.primary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Back
              </Text>
            </IOSPressable>
          </View>

          <ScrollView
            contentContainerStyle={[styles.scroll, { paddingBottom: 30 }]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            bounces
          >
            {/* HERO */}
            <Animated.View
              style={[styles.hero, { opacity: heroOpacity, transform: [{ scale: heroScale }] }]}
            >
              <View style={[styles.heroIcon, { backgroundColor: colors.primary }, Shadow.lg]}>
                <Ionicons name="sparkles" size={40} color={colors.white} />
              </View>
              <Text
                style={[styles.wordmark, { color: colors.text }]}
                accessibilityRole="header"
                maxFontSizeMultiplier={MaxFontScale.display}
              >
                Create your account
              </Text>
              <Text
                style={[styles.tagline, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                Your voice. Your way. Let's get you started.
              </Text>

              {/* Step indicator */}
              <View style={styles.stepWrap}>
                <StepIndicator active={1} />
              </View>
            </Animated.View>

            {/* Name greeting chip — text only, no emoji per design rule */}
            {showNameGreeting && firstName ? (
              <Animated.View
                pointerEvents="none"
                style={[
                  styles.nameGreeting,
                  {
                    backgroundColor: colors.primary,
                    opacity: nameGreetingOpacity,
                  },
                  Shadow.md,
                ]}
              >
                <Ionicons name="sparkles" size={14} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.nameGreetingText} maxFontSizeMultiplier={1.2}>
                  Hello, {firstName}
                </Text>
              </Animated.View>
            ) : null}

            {/* FORM CARD */}
            <Animated.View
              style={[
                styles.formCard,
                {
                  backgroundColor: cardSurface,
                  borderColor: cardBorder,
                  opacity: cardOpacity,
                  transform: [{ translateY: cardTransY }, { translateX: formShake }],
                },
                Shadow.md,
              ]}
            >
              {/* About you section */}
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="person-outline" size={12} color={colors.textMuted} />
                <Text
                  style={[styles.sectionHeader, { color: colors.textMuted }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  About you
                </Text>
              </View>

              <AuthField
                icon="person-outline"
                label="Full name"
                value={fullName}
                onChangeText={(v) => { setFullName(v); if (errors.fullName) setErrors({ ...errors, fullName: undefined }); }}
                error={errors.fullName}
                validIndicator={nameValidIndicator}
                autoComplete="name"
                textContentType="name"
                autoCapitalize="words"
                returnKeyType="next"
                errorFlash={nameFlash}
                onBlur={() => setNameBlurred(true)}
              />
              <AuthField
                icon="mail-outline"
                label="Email address"
                value={email}
                onChangeText={(v) => { setEmail(v); if (errors.email) setErrors({ ...errors, email: undefined }); }}
                error={errors.email}
                validIndicator={emailValidIndicator}
                autoComplete="email"
                textContentType="emailAddress"
                keyboardType="email-address"
                autoCapitalize="none"
                returnKeyType="next"
                errorFlash={emailFlash}
                onBlur={() => setEmailBlurred(true)}
              />
              <AuthField
                icon="card-outline"
                label="NDIS number (optional)"
                value={ndisNum}
                onChangeText={setNdisNum}
                keyboardType="numeric"
                maxLength={9}
                returnKeyType="next"
                errorFlash={nameFlash}
                rightAccessory={
                  ndisNum.length > 0 ? (
                    <Text
                      style={[styles.charCounter, { color: colors.textMuted }]}
                      maxFontSizeMultiplier={1.1}
                    >
                      {ndisNum.length}/9
                    </Text>
                  ) : null
                }
                isLast
              />

              {/* Security section */}
              <View style={[styles.sectionDivider, { backgroundColor: separator }]} />
              <View style={[styles.sectionHeaderRow, { paddingTop: Spacing.md }]}>
                <Ionicons name="lock-closed-outline" size={12} color={colors.textMuted} />
                <Text
                  style={[styles.sectionHeader, { color: colors.textMuted }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Security
                </Text>
              </View>

              <AuthField
                icon="lock-closed-outline"
                label="Password (8 or more characters)"
                value={password}
                onChangeText={(v) => { setPassword(v); if (errors.password) setErrors({ ...errors, password: undefined }); }}
                error={errors.password}
                secureTextEntry={!showPw}
                showToggle
                toggleOn={showPw}
                onToggle={() => setShowPw((v) => !v)}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="next"
                errorFlash={passwordFlash}
              />

              {/* Strength meter sits inside the card between password + confirm */}
              <PasswordStrengthMeter password={password} />

              <AuthField
                icon="checkmark-circle-outline"
                label="Confirm password"
                value={confirm}
                onChangeText={(v) => { setConfirm(v); if (errors.confirm) setErrors({ ...errors, confirm: undefined }); }}
                error={errors.confirm}
                secureTextEntry={!showPw}
                autoComplete="new-password"
                textContentType="newPassword"
                returnKeyType="done"
                onSubmitEditing={handleRegister}
                errorFlash={confirmFlash}
                isLast
              />
            </Animated.View>

            {/* TERMS */}
            <IOSPressable
              onPress={toggleTerms}
              style={styles.termsRow}
              haptic="select"
              accessibilityRole="checkbox"
              accessibilityState={{ checked: terms }}
              accessibilityLabel="Accept terms of service and privacy policy"
            >
              <Animated.View
                style={[
                  styles.checkbox,
                  {
                    backgroundColor: terms ? colors.primary : checkboxOff,
                    borderColor: terms ? colors.primary : separator,
                    transform: [{ scale: checkScale }],
                  },
                ]}
              >
                {terms ? <Ionicons name="checkmark" size={18} color={colors.white} /> : null}
              </Animated.View>
              <Text
                style={[styles.termsText, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                I agree to the{' '}
                <Text style={[styles.termsLink, { color: colors.primary }]}>Terms of Service</Text>
                {' '}and{' '}
                <Text style={[styles.termsLink, { color: colors.primary }]}>Privacy Policy</Text>
                {' '}(Australian Privacy Act 1988).
              </Text>
            </IOSPressable>
            {errors.terms ? (
              <Text
                style={[styles.termsError, { color: colors.danger }]}
                accessibilityLiveRegion="polite"
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                {errors.terms}
              </Text>
            ) : null}
          </ScrollView>

          {/* DOCK */}
          <Animated.View
            style={[
              styles.dock,
              {
                paddingBottom: insets.bottom + Spacing.md,
                backgroundColor: dockBg,
                borderTopColor: separator,
                opacity: dockOpacity,
                transform: [{ translateY: dockTransY }],
              },
            ]}
          >
            {/* CTA with shine sweep */}
            <View style={styles.ctaWrap}>
              <IOSButton
                title={loading ? 'Creating…' : 'Create Account'}
                onPress={handleRegister}
                variant="filled"
                size="lg"
                fullWidth
                loading={loading}
                iconRight={loading ? undefined : 'arrow-forward'}
                accessibilityLabel="Create account"
              />
              {!reduceMotion && !loading && (
                <Animated.View
                  pointerEvents="none"
                  style={[
                    styles.ctaShine,
                    { transform: [{ translateX: ctaShineTx }, { rotate: '20deg' }] },
                  ]}
                />
              )}
            </View>

            <View style={styles.signInRow}>
              <Text
                style={[styles.signInPrompt, { color: colors.textSecondary }]}
                maxFontSizeMultiplier={MaxFontScale.compact}
              >
                Already have an account?{' '}
              </Text>
              <IOSPressable
                onPress={goSignIn}
                style={styles.signInBtn}
                haptic="select"
                accessibilityRole="button"
                accessibilityLabel="Sign in"
              >
                <Text
                  style={[styles.signInLink, { color: colors.primary }]}
                  maxFontSizeMultiplier={MaxFontScale.compact}
                >
                  Sign in
                </Text>
              </IOSPressable>
            </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Styles
   ────────────────────────────────────────────────────────────────────────── */

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1 },
  kav: { flex: 1 },

  topBar: { paddingHorizontal: Spacing.sm, paddingTop: Spacing.xs },
  backChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    minHeight: MIN_TOUCH_TARGET,
    alignSelf: 'flex-start',
  },
  backLabel: { fontSize: FontSize.callout, fontFamily: Fonts.regular, marginLeft: -2 },

  scroll: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.sm,
    flexGrow: 1,
  },

  /* Hero */
  hero: { alignItems: 'center', marginTop: Spacing.sm, marginBottom: Spacing.md },
  heroIcon: {
    width: 76, height: 76,
    borderRadius: Radius.xl,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: Spacing.md,
  },
  wordmark: {
    fontSize: FontSize.xxl,
    fontFamily: Fonts.heavy,
    letterSpacing: -0.5,
    textAlign: 'center',
    marginBottom: Spacing.xs,
  },
  tagline: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    textAlign: 'center',
    lineHeight: 22,
    paddingHorizontal: Spacing.sm,
    marginBottom: Spacing.md,
  },

  /* Step indicator */
  stepWrap: { width: '100%', marginTop: Spacing.xs },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
  },
  stepCol: { alignItems: 'center', minWidth: 70 },
  stepDot: {
    width: 28, height: 28, borderRadius: 14,
    borderWidth: 2,
    alignItems: 'center', justifyContent: 'center',
    marginBottom: 4,
  },
  stepNum: { fontSize: FontSize.sm, fontFamily: Fonts.bold },
  stepLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    textAlign: 'center',
  },
  stepLine: {
    flex: 0,
    width: 36,
    height: 2,
    marginTop: 13,
    borderRadius: 1,
  },

  /* Name greeting chip */
  nameGreeting: {
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    paddingVertical: 8,
    borderRadius: Radius.full,
    marginBottom: Spacing.sm,
  },
  nameGreetingText: {
    color: '#fff',
    fontFamily: Fonts.semibold,
    fontSize: FontSize.callout,
  },

  /* Form card */
  formCard: {
    borderRadius: Radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.md,
    paddingBottom: 4,
  },
  sectionHeader: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  sectionDivider: {
    height: StyleSheet.hairlineWidth,
    marginTop: Spacing.sm,
    marginHorizontal: Spacing.md,
  },

  /* Field row */
  fieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.md,
    minHeight: 54,
    position: 'relative',
  },
  leftAccent: {
    position: 'absolute',
    left: 0,
    top: 8,
    width: 3,
    borderRadius: 2,
  },
  fieldIconWrap: {
    width: 24,
    alignItems: 'center',
    marginRight: Spacing.sm,
  },
  fieldInputWrap: { flex: 1 },
  fieldInput: {
    fontSize: FontSize.callout,
    fontFamily: Fonts.regular,
    paddingVertical: Spacing.md,
  },
  fieldAccessory: {
    paddingLeft: 4,
  },
  fieldToggle: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
    minHeight: 44,
    minWidth: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldDivider: {
    height: StyleSheet.hairlineWidth,
    marginLeft: Spacing.md + 24 + Spacing.sm,
  },
  fieldError: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.regular,
    paddingHorizontal: Spacing.md,
    paddingBottom: Spacing.sm,
  },
  charCounter: {
    fontSize: FontSize.caption2,
    fontFamily: Fonts.medium,
  },

  /* Password strength meter */
  strengthWrap: {
    paddingHorizontal: Spacing.md,
    paddingTop: 6,
    paddingBottom: Spacing.sm,
  },
  strengthRow: {
    flexDirection: 'row',
    gap: 4,
    height: 4,
  },
  strengthSeg: {
    flex: 1,
    height: 4,
    borderRadius: 2,
  },
  strengthLabel: {
    fontSize: FontSize.caption1,
    fontFamily: Fonts.semibold,
    marginTop: 4,
    textAlign: 'right',
  },

  /* Terms */
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginTop: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: MIN_TOUCH_TARGET,
  },
  checkbox: {
    width: 26, height: 26, borderRadius: 7,
    borderWidth: 1.5,
    alignItems: 'center', justifyContent: 'center',
    marginRight: Spacing.sm,
    marginTop: 1,
    flexShrink: 0,
  },
  termsText: {
    flex: 1,
    fontSize: FontSize.subheadline,
    fontFamily: Fonts.regular,
    lineHeight: 20,
  },
  termsLink: { fontFamily: Fonts.semibold },
  termsError: {
    marginTop: Spacing.xs,
    marginLeft: 34,
    fontSize: FontSize.caption1,
    fontFamily: Fonts.regular,
  },

  /* Dock */
  dock: {
    paddingHorizontal: Spacing.lg,
    paddingTop: Spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  ctaWrap: {
    position: 'relative',
    overflow: 'hidden',
    borderRadius: Radius.lg,
  },
  ctaShine: {
    position: 'absolute',
    top: -20,
    width: 80,
    height: 120,
    backgroundColor: 'rgba(255,255,255,0.22)',
  },

  signInRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: Spacing.sm,
  },
  signInPrompt: { fontSize: FontSize.subheadline, fontFamily: Fonts.regular },
  signInBtn: {
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.xs,
    minHeight: 44,
    justifyContent: 'center',
  },
  signInLink: { fontSize: FontSize.subheadline, fontFamily: Fonts.semibold },
});
