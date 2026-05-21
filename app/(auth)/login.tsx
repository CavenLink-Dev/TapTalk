/**
 * TapTalk unified auth screen.
 * Native Expo port of the exported login/create-account design.
 */
import AuthBackground from '@/components/AuthBackground';
import IOSButton from '@/components/IOSButton';
import { Fonts, FontSize, Radius, Shadow, Spacing } from '@/constants/theme';
import { ensureProfileExists } from '@/lib/profiles';
import { supabase } from '@/lib/supabase';
import { toast } from '@/lib/toast';
import { useTheme } from '@/lib/theme';
import { useAppStore, type AppRole } from '@/store/appStore';
import { Ionicons } from '@expo/vector-icons';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

type Mode = 'signin' | 'signup';
type IoniconName = keyof typeof Ionicons.glyphMap;

type AuthFormScreenProps = {
  initialMode?: Mode;
  lockedMode?: boolean;
};

type RoleOption = {
  value: AppRole;
  label: string;
  desc: string;
  icon: IoniconName;
};

const ROLE_OPTIONS: RoleOption[] = [
  { value: 'participant', label: 'Participant', desc: 'I receive AAC or NDIS support', icon: 'heart-circle-outline' },
  { value: 'guardian', label: 'Guardian', desc: 'I manage care for a loved one', icon: 'people-outline' },
  { value: 'support_worker', label: 'Support Worker', desc: 'I provide care services', icon: 'person-outline' },
  { value: 'owner', label: 'Business Owner', desc: 'I run a care business', icon: 'business-outline' },
  { value: 'practitioner', label: 'Practitioner', desc: 'Allied health or therapist', icon: 'medkit-outline' },
];

const PRACTITIONER_TYPES = [
  { value: 'behaviour_practitioner', label: 'Behaviour Practitioner' },
  { value: 'speech_pathologist', label: 'Speech Pathologist' },
  { value: 'occupational_therapist', label: 'Occupational Therapist' },
  { value: 'psychologist', label: 'Psychologist' },
  { value: 'physiotherapist', label: 'Physiotherapist' },
  { value: 'other', label: 'Other Allied Health' },
];

function isEmailValid(value: string) {
  return /\S+@\S+\.\S+/.test(value);
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  rightSlot,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address' | 'number-pad' | 'phone-pad';
  rightSlot?: React.ReactNode;
}) {
  const { colors } = useTheme();
  const [focused, setFocused] = useState(false);

  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>{label}</Text>
      <View
        style={[
          styles.fieldShell,
          {
            backgroundColor: 'rgba(20,20,25,0.80)',
            borderColor: focused ? 'rgba(255,255,255,0.50)' : 'rgba(255,255,255,0.08)',
          },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder ?? label}
          placeholderTextColor="rgba(235,235,245,0.38)"
          secureTextEntry={secureTextEntry}
          keyboardType={keyboardType}
          autoCapitalize="none"
          autoCorrect={false}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={styles.fieldInput}
        />
        {rightSlot ? <View style={styles.rightSlot}>{rightSlot}</View> : null}
      </View>
    </View>
  );
}

function RolePicker({ value, onChange }: { value: AppRole; onChange: (role: AppRole) => void }) {
  const { colors } = useTheme();
  const selected = ROLE_OPTIONS.find((role) => role.value === value) ?? ROLE_OPTIONS[0];

  return (
    <View style={{ marginBottom: Spacing.md }}>
      <Text style={[styles.fieldLabel, { color: colors.textSecondary }]}>Role</Text>
      <View style={styles.roleGrid}>
        {ROLE_OPTIONS.map((role) => {
          const active = role.value === value;
          return (
            <TouchableOpacity
              key={role.value}
              activeOpacity={0.86}
              onPress={() => {
                Haptics.selectionAsync();
                onChange(role.value);
              }}
              style={[
                styles.roleCard,
                {
                  borderColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.08)',
                  backgroundColor: active ? 'rgba(255,255,255,0.18)' : 'rgba(20,20,25,0.62)',
                },
              ]}
            >
              <Ionicons name={role.icon} size={18} color={active ? '#FFFFFF' : 'rgba(235,235,245,0.62)'} />
              <View style={{ flex: 1 }}>
                <Text style={styles.roleLabel}>{role.label}</Text>
                <Text style={styles.roleDesc} numberOfLines={1}>{role.desc}</Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
      <Text style={styles.selectedRoleCopy}>Selected: {selected.label}</Text>
    </View>
  );
}

function PractitionerTypePicker({ value, onChange }: { value: string; onChange: (value: string) => void }) {
  return (
    <View style={styles.pillWrap}>
      {PRACTITIONER_TYPES.map((type) => {
        const active = type.value === value;
        return (
          <TouchableOpacity
            key={type.value}
            onPress={() => onChange(type.value)}
            style={[styles.pill, { backgroundColor: active ? '#FFFFFF' : 'rgba(255,255,255,0.08)' }]}
          >
            <Text style={[styles.pillText, { color: active ? '#111318' : '#FFFFFF' }]}>{type.label}</Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

function LiquidGlassBackdrop() {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <LinearGradient colors={['#050506', '#111318', '#050506']} style={StyleSheet.absoluteFill} />
      <View style={[styles.orb, styles.orbOne]} />
      <View style={[styles.orb, styles.orbTwo]} />
      <View style={[styles.orb, styles.orbThree]} />
      {Platform.OS === 'ios' ? <BlurView intensity={70} tint="dark" style={StyleSheet.absoluteFill} /> : null}
    </View>
  );
}

export function AuthFormScreen({ initialMode, lockedMode = false }: AuthFormScreenProps = {}) {
  const { colors } = useTheme();
  const params = useLocalSearchParams<{ mode?: string }>();
  const setSession = useAppStore((s) => s.setSession);
  const loadProfile = useAppStore((s) => s.loadProfile);

  const [mode, setMode] = useState<Mode>(initialMode ?? (params.mode === 'signup' ? 'signup' : 'signin'));
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<AppRole>('participant');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const [businessName, setBusinessName] = useState('');
  const [businessId, setBusinessId] = useState('');
  const [abn, setAbn] = useState('');
  const [guardianRelationship, setGuardianRelationship] = useState('');
  const [dependentName, setDependentName] = useState('');
  const [dependentNdisNumber, setDependentNdisNumber] = useState('');
  const [supportWorkerBusinessId, setSupportWorkerBusinessId] = useState('');
  const [workerScreeningNumber, setWorkerScreeningNumber] = useState('');
  const [practitionerType, setPractitionerType] = useState('behaviour_practitioner');
  const [practitionerNdis, setPractitionerNdis] = useState('');
  const [participantNdis, setParticipantNdis] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');

  useEffect(() => {
    if (initialMode) {
      setMode(initialMode);
      return;
    }
    if (params.mode === 'signup') setMode('signup');
  }, [initialMode, params.mode]);

  const passwordChecks = useMemo(() => ({
    length: password.length >= 8,
    number: /\d/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  }), [password]);

  const passwordReady = passwordChecks.length && passwordChecks.number && passwordChecks.special;
  const selectedRole = ROLE_OPTIONS.find((item) => item.value === role) ?? ROLE_OPTIONS[0];

  const switchMode = (next: Mode) => {
    if (lockedMode) return;
    Haptics.selectionAsync();
    setMode(next);
  };

  async function updateProfileForRole(userId: string) {
    await ensureProfileExists(userId);
    const updates: Record<string, unknown> = {
      full_name: fullName || null,
      display_name: fullName || null,
      role,
      user_role: role,
      user_type: role,
      ndis_number: role === 'participant' ? participantNdis || null : null,
      date_of_birth: role === 'participant' ? dateOfBirth || null : null,
      support_worker_business_id: role === 'support_worker' ? supportWorkerBusinessId || null : null,
      worker_screening_number: role === 'support_worker' ? workerScreeningNumber || null : null,
      business_id: role === 'owner' ? businessId || null : undefined,
      business_name: role === 'owner' ? businessName || null : undefined,
      abn: role === 'owner' ? abn || null : undefined,
      guardian_relationship: role === 'guardian' ? guardianRelationship || null : undefined,
      dependent_name: role === 'guardian' ? dependentName || null : undefined,
      dependent_ndis_number: role === 'guardian' ? dependentNdisNumber || null : undefined,
      practitioner_type: role === 'practitioner' ? practitionerType : undefined,
      practitioner_ndis_number: role === 'practitioner' ? practitionerNdis || null : undefined,
    };

    Object.keys(updates).forEach((key) => updates[key] === undefined && delete updates[key]);
    const { error } = await supabase.from('profiles').update(updates as any).eq('id', userId);
    if (error) throw error;
  }

  async function handleSignIn() {
    if (!isEmailValid(email)) {
      toast.error('Enter a valid email');
      return;
    }
    if (!password) {
      toast.error('Enter your password');
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    setLoading(false);

    if (error) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error('Sign in failed', { description: error.message });
      return;
    }

    if (data.session) setSession(data.session as any);
    if (data.user?.id) await loadProfile(data.user.id);
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    router.replace('/');
  }

  async function handleSignUp() {
    if (!fullName.trim()) {
      toast.error('Enter your full name');
      return;
    }
    if (!isEmailValid(email)) {
      toast.error('Enter a valid email');
      return;
    }
    if (!passwordReady) {
      toast.error('Use a stronger password', { description: 'Use at least 8 characters, a number, and a symbol.' });
      return;
    }
    if (password !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }

    setLoading(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
          role,
          user_role: role,
        },
      },
    });

    if (error) {
      setLoading(false);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      toast.error('Could not create account', { description: error.message });
      return;
    }

    try {
      if (data.session) setSession(data.session as any);
      if (data.user?.id && data.session) {
        await updateProfileForRole(data.user.id);
        await loadProfile(data.user.id);
      }
    } catch (profileError) {
      const message = profileError instanceof Error ? profileError.message : 'Profile setup failed.';
      toast.error('Account created', { description: message });
    } finally {
      setLoading(false);
    }

    if (data.session) {
      router.replace('/(auth)/consent');
    } else {
      router.replace({ pathname: '/(auth)/verify-email', params: { email } });
    }
  }

  async function handleForgotPassword() {
    if (!isEmailValid(email)) {
      toast.error('Enter your email first');
      return;
    }
    setLoading(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: 'taptalk://reset-password' });
    setLoading(false);
    if (error) toast.error('Reset failed', { description: error.message });
    else toast.success('Check your email', { description: `Reset link sent to ${email}` });
  }

  return (
    <View style={styles.root}>
      <AuthBackground />
      <LiquidGlassBackdrop />
      <SafeAreaView style={styles.safe}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
          <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <TouchableOpacity onPress={() => router.replace('/(auth)/welcome')} style={styles.backButton} accessibilityLabel="Back to welcome">
              <Ionicons name="chevron-back" size={22} color="#FFFFFF" />
            </TouchableOpacity>

            <View style={styles.brandBlock}>
              <View style={[styles.brandMark, Shadow.lg]}>
                <Ionicons name="chatbubbles" size={34} color="#111318" />
              </View>
              <Text style={styles.title}>TapTalk</Text>
              <Text style={styles.subtitle}>AAC, care, and support in one secure app.</Text>
            </View>

            <View style={styles.segmented}>
              {(['signin', 'signup'] as Mode[]).map((item) => {
                const active = mode === item;
                return (
                  <TouchableOpacity
                    key={item}
                    onPress={() => switchMode(item)}
                    style={[styles.segment, active && styles.segmentActive]}
                    disabled={lockedMode}
                  >
                    <Text style={[styles.segmentText, active && styles.segmentTextActive]}>{item === 'signin' ? 'Sign In' : 'Create Account'}</Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            <View style={styles.card}>
              <Text style={styles.cardTitle}>{mode === 'signin' ? `Welcome back as ${selectedRole.label}` : 'Create your account'}</Text>
              <Text style={styles.cardCopy}>{mode === 'signin' ? 'Choose your role and sign in securely.' : 'Tell us who you are so TapTalk opens the right experience.'}</Text>

              <RolePicker value={role} onChange={setRole} />

              {mode === 'signup' ? (
                <Field label="Full name" value={fullName} onChangeText={setFullName} placeholder="Jane Smith" />
              ) : null}

              <Field label="Email" value={email} onChangeText={setEmail} placeholder="you@example.com" keyboardType="email-address" />
              <Field
                label="Password"
                value={password}
                onChangeText={setPassword}
                placeholder="Password"
                secureTextEntry={!showPassword}
                rightSlot={
                  <TouchableOpacity onPress={() => setShowPassword((value) => !value)}>
                    <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color="rgba(235,235,245,0.70)" />
                  </TouchableOpacity>
                }
              />

              {mode === 'signup' ? (
                <>
                  <View style={styles.passwordChecks}>
                    <CheckRow ok={passwordChecks.length} label="8+ characters" />
                    <CheckRow ok={passwordChecks.number} label="A number" />
                    <CheckRow ok={passwordChecks.special} label="A symbol" />
                  </View>
                  <Field label="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} placeholder="Confirm password" secureTextEntry={!showPassword} />
                </>
              ) : null}

              {role === 'participant' && mode === 'signup' ? (
                <>
                  <Field label="NDIS number" value={participantNdis} onChangeText={setParticipantNdis} placeholder="Optional" />
                  <Field label="Date of birth" value={dateOfBirth} onChangeText={setDateOfBirth} placeholder="DD/MM/YYYY" />
                </>
              ) : null}

              {role === 'guardian' ? (
                <>
                  <Field label="Relationship" value={guardianRelationship} onChangeText={setGuardianRelationship} placeholder="Parent, guardian, nominee" />
                  <Field label="Client name" value={dependentName} onChangeText={setDependentName} placeholder="Person you support" />
                  <Field label="Client NDIS number" value={dependentNdisNumber} onChangeText={setDependentNdisNumber} placeholder="Optional" />
                </>
              ) : null}

              {role === 'support_worker' ? (
                <>
                  <Field label="Business ID" value={supportWorkerBusinessId} onChangeText={setSupportWorkerBusinessId} placeholder="Provided by your business" />
                  {mode === 'signup' ? <Field label="Worker screening number" value={workerScreeningNumber} onChangeText={setWorkerScreeningNumber} placeholder="Optional" /> : null}
                </>
              ) : null}

              {role === 'owner' && mode === 'signup' ? (
                <>
                  <Field label="Business name" value={businessName} onChangeText={setBusinessName} placeholder="Business trading name" />
                  <Field label="Business ID" value={businessId} onChangeText={setBusinessId} placeholder="Internal code or provider ID" />
                  <Field label="ABN" value={abn} onChangeText={setAbn} placeholder="Optional" keyboardType="number-pad" />
                </>
              ) : null}

              {role === 'practitioner' ? (
                <>
                  {mode === 'signup' ? <PractitionerTypePicker value={practitionerType} onChange={setPractitionerType} /> : null}
                  <Field label="Practitioner reference" value={practitionerNdis} onChangeText={setPractitionerNdis} placeholder="NDIS or professional reference" />
                </>
              ) : null}

              {mode === 'signin' ? (
                <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotButton}>
                  <Text style={styles.forgotText}>Forgot password?</Text>
                </TouchableOpacity>
              ) : null}

              <IOSButton
                title={loading ? (mode === 'signin' ? 'Signing in' : 'Creating account') : (mode === 'signin' ? 'Sign In' : 'Create Account')}
                onPress={mode === 'signin' ? handleSignIn : handleSignUp}
                disabled={loading}
                icon={loading ? undefined : mode === 'signin' ? 'log-in-outline' : 'person-add-outline'}
              />

              {loading ? <ActivityIndicator color={colors.primary} style={{ marginTop: Spacing.md }} /> : null}
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

function CheckRow({ ok, label }: { ok: boolean; label: string }) {
  return (
    <View style={styles.checkRow}>
      <Ionicons name={ok ? 'checkmark-circle' : 'ellipse-outline'} size={16} color={ok ? '#30D158' : 'rgba(235,235,245,0.35)'} />
      <Text style={styles.checkText}>{label}</Text>
    </View>
  );
}

export default function LoginScreen() {
  return <AuthFormScreen />;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#050506' },
  safe: { flex: 1 },
  scroll: { flexGrow: 1, padding: Spacing.lg, paddingBottom: 48 },
  backButton: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginLeft: -8 },
  brandBlock: { alignItems: 'center', paddingTop: 8, paddingBottom: Spacing.lg },
  brandMark: { width: 74, height: 74, borderRadius: 24, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' },
  title: { marginTop: Spacing.md, fontSize: 34, fontFamily: Fonts.bold, color: '#FFFFFF', letterSpacing: -0.8 },
  subtitle: { marginTop: 6, maxWidth: 270, textAlign: 'center', color: 'rgba(235,235,245,0.62)', fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: 20 },
  segmented: { flexDirection: 'row', backgroundColor: 'rgba(20,20,25,0.64)', borderRadius: 16, padding: 4, marginBottom: Spacing.md, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  segment: { flex: 1, height: 42, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  segmentActive: { backgroundColor: '#FFFFFF' },
  segmentText: { color: 'rgba(235,235,245,0.62)', fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  segmentTextActive: { color: '#111318' },
  card: { borderRadius: 26, padding: Spacing.lg, backgroundColor: 'rgba(10,10,15,0.84)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  cardTitle: { color: '#FFFFFF', fontFamily: Fonts.bold, fontSize: FontSize.xl, letterSpacing: -0.4 },
  cardCopy: { color: 'rgba(235,235,245,0.60)', fontFamily: Fonts.regular, fontSize: FontSize.sm, lineHeight: 20, marginTop: 4, marginBottom: Spacing.lg },
  fieldLabel: { fontSize: 13, fontFamily: Fonts.semibold, marginBottom: 6 },
  fieldShell: { minHeight: 50, borderRadius: 14, borderWidth: 1, flexDirection: 'row', alignItems: 'center' },
  fieldInput: { flex: 1, height: 50, paddingHorizontal: 14, color: '#FFFFFF', fontSize: 17, fontFamily: Fonts.regular },
  rightSlot: { paddingRight: 12 },
  roleGrid: { gap: 8 },
  roleCard: { minHeight: 58, borderRadius: 16, borderWidth: 1, paddingHorizontal: 12, paddingVertical: 10, flexDirection: 'row', alignItems: 'center', gap: 10 },
  roleLabel: { color: '#FFFFFF', fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  roleDesc: { color: 'rgba(235,235,245,0.54)', fontFamily: Fonts.regular, fontSize: 12, marginTop: 2 },
  selectedRoleCopy: { color: 'rgba(235,235,245,0.44)', fontFamily: Fonts.medium, fontSize: 12, marginTop: 8 },
  passwordChecks: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: -4, marginBottom: Spacing.md },
  checkRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  checkText: { color: 'rgba(235,235,245,0.58)', fontFamily: Fonts.medium, fontSize: 12 },
  forgotButton: { alignSelf: 'flex-end', paddingVertical: Spacing.sm },
  forgotText: { color: '#FFFFFF', fontFamily: Fonts.semibold, fontSize: FontSize.sm },
  pillWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: Spacing.md },
  pill: { borderRadius: 999, paddingHorizontal: 12, paddingVertical: 8 },
  pillText: { fontFamily: Fonts.semibold, fontSize: 12 },
  orb: { position: 'absolute', borderRadius: 999, opacity: 0.32 },
  orbOne: { width: 220, height: 220, backgroundColor: '#FFFFFF', top: 82, left: -82 },
  orbTwo: { width: 190, height: 190, backgroundColor: '#30D158', top: 220, right: -70 },
  orbThree: { width: 180, height: 180, backgroundColor: '#7C3AED', bottom: 90, left: 28 },
});
