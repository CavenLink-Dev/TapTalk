/**
 * VocaLogin — iOS-native auth screen
 * ──────────────────────────────────────────────────────────────────────────────
 * • Liquid Glass backdrop (vivid orbs behind heavy dark blur)
 * • iOS Segmented Control (Sign In | Create Account)
 * • SF Pro semantic typography, .systemBlue accent, 44pt touch targets
 * • Real-time password validation with spring success tick
 * • Primary CTA in lower half (one-handed ergonomics)
 */
import { useState, useEffect, useMemo, useRef } from 'react';
import { Navigate, Link, useLocation } from 'react-router-dom';
import { useVocaAuth } from '@/context/AuthContext';
import BrandMark from '@/components/vocalink/BrandMark';
import LiquidGlassBackdrop from '@/components/vocalink/LiquidGlassBackdrop';
import PasswordStrengthMeter from '@/components/vocalink/PasswordStrengthMeter';
import BiometricPrompt, { markRemembered, clearRemembered } from '@/components/vocalink/BiometricPrompt';
import { haptics } from '@/lib/haptics';
import { Eye, EyeOff, Check, ChevronLeft, HeartHandshake, Users, User, Building2, Stethoscope, Loader2, X, ArrowBigUp, ChevronDown, Upload } from 'lucide-react';

// Neutral mono palette — no blue/teal accents
const SYSTEM_BLUE  = '#FFFFFF';  // White as primary accent
const SYSTEM_GREEN = '#30D158';
const SYSTEM_RED   = '#FF453A';
const LABEL        = '#FFFFFF';
const SECONDARY    = 'rgba(235,235,245,0.60)';
const TERTIARY     = 'rgba(235,235,245,0.30)';
const SEPARATOR    = 'rgba(84,84,88,0.65)';
const FILL_FIELD   = 'rgba(20,20,25,0.80)';
const FILL_TRACK   = 'rgba(20,20,25,0.60)';
const ORANGE_BADGE = '#FF9500';

// ─────────────────────────────────────────────────────────────────────────────
// Native-feeling text field
// ─────────────────────────────────────────────────────────────────────────────
const Field = function Field({
  label, value, onChange, type = 'text', placeholder, autoComplete,
  inputMode, rightSlot, inputRef, enterKeyHint, onKeyDown, onKeyUp,
}) {
  const [focused, setFocused] = useState(false);
  return (
    <label style={{ display: 'block' }}>
      <span
        style={{
          display: 'block',
          fontSize: 13,
          fontWeight: 600,
          color: SECONDARY,
          marginBottom: 6,
          letterSpacing: '-0.006em',
        }}
      >
        {label}
      </span>
      <div
        style={{
          position: 'relative',
          display: 'flex',
          alignItems: 'center',
          height: 48,
          borderRadius: 12,
          background: FILL_FIELD,
          border: `0.5px solid ${focused ? 'rgba(255,255,255,0.50)' : 'rgba(255,255,255,0.06)'}`,
          boxShadow: focused ? '0 0 0 3px rgba(255,255,255,0.10)' : 'none',
          transition: 'border-color 200ms cubic-bezier(0.32,0.72,0,1), box-shadow 200ms cubic-bezier(0.32,0.72,0,1)',
        }}
      >
        <input
          ref={inputRef}
          type={type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete={autoComplete}
          inputMode={inputMode}
          enterKeyHint={enterKeyHint}
          onKeyDown={onKeyDown}
          onKeyUp={onKeyUp}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          required
          style={{
            flex: 1,
            height: '100%',
            background: 'transparent',
            border: 'none',
            outline: 'none',
            padding: '0 14px',
            color: LABEL,
            fontSize: 17,            // iOS Body
            letterSpacing: '-0.011em',
            fontFamily: 'inherit',
            minWidth: 0,
          }}
        />
        {rightSlot && (
          <div style={{ display: 'flex', alignItems: 'center', paddingRight: 8 }}>
            {rightSlot}
          </div>
        )}
      </div>
    </label>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
export default function VocaLogin() {
  const { user, signIn, signUp, signInAsGuest, loading: authLoading } = useVocaAuth();
  const location = useLocation();
  const initialMode = new URLSearchParams(location.search).get('mode') === 'signup' ? 'signup' : 'signin';

  const [tab, setTab] = useState(initialMode); // 'signin' | 'signup'
  const [rememberMe, setRememberMe] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState('participant');
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const [roleSheetOpen, setRoleSheetOpen] = useState(false);
  const [sheetDragY, setSheetDragY] = useState(0);
  const sheetDragRef = useRef({ startY: 0, dragging: false });

  // Role-specific fields — Business Owner (SA / Australia)
  const [abn, setAbn] = useState('');
  const [acn, setAcn] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [legalEntityName, setLegalEntityName] = useState('');
  const [businessEntityType, setBusinessEntityType] = useState('sole_trader');
  const [ndisProviderNumber, setNdisProviderNumber] = useState('');
  const [ndisRegistered, setNdisRegistered] = useState(false);
  const [businessAddress, setBusinessAddress] = useState('');
  const [businessPhone, setBusinessPhone] = useState('');
  // Participant
  const [ndisNumber, setNdisNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  // Guardian
  const [guardianRelationship, setGuardianRelationship] = useState('');
  const [dependentName, setDependentName] = useState('');
  const [dependentNdisNumber, setDependentNdisNumber] = useState('');
  const [guardianDependentDob, setGuardianDependentDob] = useState('');
  const [guardianAuthorityConfirmed, setGuardianAuthorityConfirmed] = useState(false);
  // Support Worker
  const [supportWorkerBusinessId, setSupportWorkerBusinessId] = useState('');
  const [workerScreeningNumber, setWorkerScreeningNumber] = useState('');
  // Practitioner (NDIS allied-health)
  const [practitionerType, setPractitionerType] = useState('behaviour_practitioner');
  const [practitionerNdis, setPractitionerNdis] = useState('');
  const [practitionerDob, setPractitionerDob] = useState('');
  // Verification (Owner / Guardian / Practitioner share this)
  const [verificationMethod, setVerificationMethod] = useState('');
  const [verifNumber, setVerifNumber] = useState('');
  const [verifExpiry, setVerifExpiry] = useState('');
  const [verifBackPhoto, setVerifBackPhoto] = useState(null);
  // Practitioner sign-in extra
  const [signInPractitionerRef, setSignInPractitionerRef] = useState('');
  // Sign-in role-specific fields (UI only — sign-in itself is demo-mode)
  const [signInRole, setSignInRole] = useState('participant');
  const [signInRoleSheetOpen, setSignInRoleSheetOpen] = useState(false);
  const [signInBusinessId, setSignInBusinessId] = useState('');
  const [signInGuardianRef, setSignInGuardianRef] = useState('');

  const ROLE_OPTIONS = [
    { value: 'participant',    label: 'Participant',          desc: 'I receive NDIS support',        Icon: HeartHandshake },
    { value: 'guardian',       label: 'Parental Supervision', desc: 'I manage care for a loved one', Icon: Users },
    { value: 'support_worker', label: 'Support Worker',       desc: 'I provide care services',       Icon: User },
    { value: 'owner',          label: 'Business Owner',       desc: 'I run a care business',         Icon: Building2 },
    { value: 'practitioner',   label: 'Practitioner',         desc: 'Allied health · therapist',     Icon: Stethoscope },
  ];

  const VERIFICATION_OPTIONS = [
    { value: 'drivers_licence',        label: "Driver's Licence" },
    { value: 'passport',               label: 'Passport' },
    { value: 'medicare',               label: 'Medicare Card' },
    { value: 'ndis_worker_screening',  label: 'NDIS Worker Screening Card' },
    { value: 'professional_registration', label: 'Professional Registration Number' },
  ];

  const PRACTITIONER_TYPES = [
    { value: 'behaviour_practitioner',   label: 'Behaviour Practitioner' },
    { value: 'speech_pathologist',       label: 'Speech Pathologist' },
    { value: 'occupational_therapist',   label: 'Occupational Therapist' },
    { value: 'psychologist',             label: 'Psychologist' },
    { value: 'physiotherapist',          label: 'Physiotherapist' },
    { value: 'other',                    label: 'Other Allied Health' },
  ];

  const verificationRequiresBackPhoto = verificationMethod === 'drivers_licence';
  const verificationNumberLabel = ({
    drivers_licence: 'Licence number',
    passport: 'Passport number',
    medicare: 'Medicare card number',
    ndis_worker_screening: 'NDIS Worker Screening number',
    professional_registration: 'AHPRA / Professional registration #',
  })[verificationMethod] || 'ID number';
  const selectedRole = ROLE_OPTIONS.find(r => r.value === role) || ROLE_OPTIONS[0];

  // Refs for auto-focus on the first empty field
  const nameRef = useRef(null);
  const emailRef = useRef(null);
  const passRef = useRef(null);
  const confirmRef = useRef(null);

  // Auto-focus first empty field whenever the tab changes
  useEffect(() => {
    const t = setTimeout(() => {
      if (isSignup) {
        if (!fullName) nameRef.current?.focus();
        else if (!email) emailRef.current?.focus();
        else passRef.current?.focus();
      } else {
        if (!email) emailRef.current?.focus();
        else passRef.current?.focus();
      }
    }, 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  // Caps Lock detection (only update when key event carries modifier state)
  const handleCapsKey = (e) => {
    if (typeof e.getModifierState === 'function') {
      setCapsLock(e.getModifierState('CapsLock'));
    }
  };

  // Haptic-aware tab switcher
  const switchTab = (next) => {
    if (next === tab) return;
    haptics.selection();
    setTab(next);
    setError('');
  };

  const passValidations = useMemo(() => ({
    length:  password.length >= 8,
    number:  /\d/.test(password),
    special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
  }), [password]);
  const isPasswordValid =
    passValidations.length && passValidations.number && passValidations.special;
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  if (user) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    haptics.medium();
    try {
      if (tab === 'signin') {
        // Persist remember-me intent so biometric prompt appears next visit
        if (rememberMe) markRemembered(); else clearRemembered();
        // Hidden demo: any sign-in attempt enters demo mode silently — use selected role
        await signInAsGuest(signInRole);
        haptics.success();
      } else {
        if (!fullName.trim())   { haptics.error(); setError('Please enter your full name'); setSubmitting(false); return; }
        if (!isPasswordValid)   { haptics.error(); setError('Password must meet all requirements'); setSubmitting(false); return; }
        if (!passwordsMatch)    { haptics.error(); setError('Passwords do not match'); setSubmitting(false); return; }
        // Role-specific validation
        if (role === 'owner') {
          if (!legalEntityName.trim()) { haptics.error(); setError('Legal entity name is required'); setSubmitting(false); return; }
          if (!businessName.trim())    { haptics.error(); setError('Business / trading name is required'); setSubmitting(false); return; }
          if (abn.replace(/\s/g,'').length !== 11) { haptics.error(); setError('ABN must be 11 digits'); setSubmitting(false); return; }
          if (!businessAddress.trim()) { haptics.error(); setError('Registered business address is required'); setSubmitting(false); return; }
          if (!businessPhone.trim())   { haptics.error(); setError('Business contact phone is required'); setSubmitting(false); return; }
          if (ndisRegistered && !ndisProviderNumber.trim()) {
            haptics.error(); setError('NDIS provider number is required for registered providers'); setSubmitting(false); return;
          }
        }
        if (role === 'support_worker' && !supportWorkerBusinessId.trim()) {
          haptics.error(); setError('Business ID is required — please ask your employer'); setSubmitting(false); return;
        }
        if (role === 'practitioner') {
          if (practitionerNdis.replace(/\s/g,'').length !== 9) { haptics.error(); setError('NDIS number must be 9 digits'); setSubmitting(false); return; }
          if (!practitionerDob) { haptics.error(); setError('Date of birth is required'); setSubmitting(false); return; }
        }
        // Shared verification — required for Owner, Guardian, Practitioner
        if (['owner', 'guardian', 'practitioner'].includes(role)) {
          if (!verificationMethod) { haptics.error(); setError('Please choose a verification method'); setSubmitting(false); return; }
          if (!verifNumber.trim()) { haptics.error(); setError('Verification number is required'); setSubmitting(false); return; }
          if (!verifExpiry && verificationMethod !== 'medicare' && verificationMethod !== 'professional_registration') {
            haptics.error(); setError('Expiry date is required'); setSubmitting(false); return;
          }
          if (verificationRequiresBackPhoto && !verifBackPhoto) {
            haptics.error(); setError('Photo of the back of your licence is required'); setSubmitting(false); return;
          }
        }
        if (role === 'participant' && !ndisNumber.trim()) { haptics.error(); setError('NDIS Number is required for Participants'); setSubmitting(false); return; }
        if (role === 'guardian') {
          if (!dependentName.trim())           { haptics.error(); setError('Please enter the name of the person you care for'); setSubmitting(false); return; }
          if (!guardianRelationship.trim())    { haptics.error(); setError('Please enter your relationship to them'); setSubmitting(false); return; }
          if (dependentNdisNumber.replace(/\s/g,'').length !== 9) {
            haptics.error(); setError("Their NDIS number is required (9 digits) to link to the participant's account"); setSubmitting(false); return;
          }
          if (!guardianAuthorityConfirmed) {
            haptics.error(); setError('Please confirm you have legal authority to act on their behalf'); setSubmitting(false); return;
          }
        }
        const extra = {
          ...(role === 'owner' && {
            abn: abn.replace(/\s/g,''),
            acn: acn.replace(/\s/g,'') || undefined,
            business_name: businessName,
            legal_entity_name: legalEntityName,
            business_entity_type: businessEntityType,
            ndis_registered: ndisRegistered,
            ndis_provider_number: ndisRegistered ? ndisProviderNumber : undefined,
            business_address: businessAddress,
            business_phone: businessPhone,
          }),
          ...(role === 'support_worker' && {
            support_worker_business_id: supportWorkerBusinessId.trim(),
            worker_screening_number: workerScreeningNumber.trim() || undefined,
          }),
          ...(role === 'participant' && { ndis_number: ndisNumber, date_of_birth: dateOfBirth }),
          ...(role === 'guardian'    && {
            dependent_name: dependentName,
            guardian_relationship: guardianRelationship,
            dependent_ndis_number: dependentNdisNumber.trim(),
            guardian_dob: guardianDependentDob || undefined,
            guardian_authority_confirmed: true,
          }),
          ...(role === 'practitioner' && {
            practitioner_type: practitionerType,
            ndis_number: practitionerNdis,
            date_of_birth: practitionerDob,
          }),
          ...(['owner', 'guardian', 'practitioner'].includes(role) && verificationMethod && {
            verification: {
              method: verificationMethod,
              number: verifNumber.trim(),
              expiry: verifExpiry || undefined,
              back_photo_name: verifBackPhoto?.name,
              verified_at: new Date().toISOString(),
            },
          }),
        };
        await signUp(email, password, fullName, role, extra);
        haptics.success();
      }
    } catch (err) {
      haptics.error();
      setError(err.message || 'Something went wrong');
    } finally {
      setSubmitting(false);
    }
  };

  const handleBiometricSuccess = async () => {
    setSubmitting(true);
    try { await signInAsGuest(signInRole); } finally { setSubmitting(false); }
  };

  const isSignup = tab === 'signup';
  const submitLabel = submitting
    ? (isSignup ? 'Creating account…' : 'Signing in…')
    : (isSignup ? 'Create Account' : 'Sign In');

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        overflow: 'hidden',
        background: '#0A0A0F',
        color: LABEL,
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", Inter, sans-serif',
      }}
    >
      <LiquidGlassBackdrop intensity="strong" />

      {/* iOS-style top nav bar — title centered, back left */}
      <div
        style={{
          position: 'relative',
          zIndex: 20,
          paddingTop: 'max(env(safe-area-inset-top), 14px)',
          height: 'calc(max(env(safe-area-inset-top), 14px) + 44px)',
        }}
      >
        {/* Back button (absolute-positioned left) */}
        <Link
          to="/"
          className="ios-press"
          style={{
            position: 'absolute',
            left: 12,
            bottom: 0,
            height: 44, minWidth: 44,
            display: 'flex', alignItems: 'center', gap: 2,
            padding: '0 8px',
            color: SYSTEM_BLUE,
            textDecoration: 'none',
            fontSize: 17,
            letterSpacing: '-0.014em',
          }}
        >
          <ChevronLeft style={{ width: 22, height: 22 }} strokeWidth={2.5} />
          <span style={{ fontWeight: 400 }}>Back</span>
        </Link>
        {/* Title — perfectly centered */}
        <div
          style={{
            position: 'absolute',
            inset: 'auto 0 0 0',
            height: 44,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            pointerEvents: 'none',
          }}
        >
          <span
            style={{
              fontSize: 17,
              fontWeight: 600,
              letterSpacing: '-0.014em',
              color: LABEL,
            }}
          >
            {isSignup ? 'Create Account' : 'Sign In'}
          </span>
        </div>
      </div>

      {/* Scrollable content */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          height:
            'calc(100dvh - (max(env(safe-area-inset-top), 14px) + 44px))',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
          paddingBottom: 'max(env(safe-area-inset-bottom), 24px)',
        }}
        className="hide-scrollbar"
      >
        <div
          style={{
            maxWidth: 420,
            margin: '0 auto',
            padding: '20px 20px 0',
            animation: 'auth-rise 600ms 60ms cubic-bezier(0.32,0.72,0,1) both',
          }}
        >
          {/* ── Hero ── (sign-in only — sign-up gets extra vertical space) */}
          {!isSignup ? (
            <div style={{ textAlign: 'center', marginBottom: 22 }}>
              <div
                style={{
                  width: 72, height: 72, borderRadius: 20,
                  background:
                    'linear-gradient(135deg, rgba(60,60,67,0.90), rgba(30,30,35,0.95))',
                  border: '0.5px solid rgba(255,255,255,0.14)',
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow:
                    '0 10px 32px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.10)',
                  animation: 'auth-pop 700ms 120ms cubic-bezier(0.32,1.4,0.32,1) both',
                }}
              >
                <BrandMark size={38} />
              </div>
              <h1
                style={{
                  fontSize: 28,
                  lineHeight: 1.15,
                  fontWeight: 700,
                  letterSpacing: '-0.019em',
                  margin: '14px 0 4px',
                }}
              >
                Welcome back
              </h1>
              <p
                style={{
                  fontSize: 15,
                  color: SECONDARY,
                  lineHeight: 1.4,
                  margin: 0,
                  letterSpacing: '-0.006em',
                }}
              >
                Sign in to your care workspace
              </p>
            </div>
          ) : (
            <h1
              style={{
                fontSize: 28,
                lineHeight: 1.15,
                fontWeight: 700,
                letterSpacing: '-0.019em',
                margin: '4px 0 18px',
                textAlign: 'center',
              }}
            >
              Join VocaLink
            </h1>
          )}

          {/* ── iOS Segmented Control (with sliding indicator pill) ── */}
          <div
            role="tablist"
            style={{
              position: 'relative',
              display: 'flex',
              padding: 2,
              background: FILL_TRACK,
              borderRadius: 9,
              marginBottom: 20,
              height: 32,
            }}
          >
            {/* Sliding active pill */}
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 2,
                bottom: 2,
                left: 2,
                width: 'calc(50% - 2px)',
                borderRadius: 7,
                background: 'rgba(255,255,255,0.14)',
                boxShadow: '0 1px 2px rgba(0,0,0,0.20), 0 0 0 0.5px rgba(255,255,255,0.06)',
                transform: `translate3d(${isSignup ? '100%' : '0%'}, 0, 0)`,
                transition: 'transform 380ms cubic-bezier(0.32, 0.72, 0, 1)',
                willChange: 'transform',
              }}
            />
            {[
              ['signin', 'Sign In'],
              ['signup', 'Create Account'],
            ].map(([key, label]) => {
              const active = tab === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => switchTab(key)}
                  style={{
                    position: 'relative',
                    zIndex: 1,
                    flex: 1,
                    border: 'none',
                    height: '100%',
                    borderRadius: 7,
                    background: 'transparent',
                    color: LABEL,
                    fontSize: 13,             // iOS Footnote
                    fontWeight: active ? 600 : 500,
                    letterSpacing: '-0.006em',
                    cursor: 'pointer',
                    transition: 'font-weight 220ms cubic-bezier(0.32,0.72,0,1)',
                  }}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* ── Form (animated horizontal slide between tabs) ── */}
          <form
            key={tab}
            onSubmit={handleSubmit}
            style={{
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
              animation: `${isSignup ? 'tab-slide-in-right' : 'tab-slide-in-left'} 420ms cubic-bezier(0.32,0.72,0,1) both`,
            }}
          >
            {/* Sign-in role selector — mirrors sign-up so users land in the right experience */}
            {!isSignup && (() => {
              const sel = ROLE_OPTIONS.find(r => r.value === signInRole) || ROLE_OPTIONS[0];
              return (
                <div>
                  <span
                    style={{
                      display: 'block',
                      fontSize: 13, fontWeight: 600, color: SECONDARY,
                      marginBottom: 6, letterSpacing: '-0.006em',
                      textAlign: 'center',
                    }}
                  >
                    I'm signing in as
                  </span>
                  <button
                    type="button"
                    onClick={() => { haptics.selection(); setSignInRoleSheetOpen(true); }}
                    className="ios-press"
                    style={{
                      width: '100%',
                      minHeight: 56,
                      padding: '10px 14px',
                      borderRadius: 12,
                      border: '0.5px solid rgba(255,255,255,0.08)',
                      background: FILL_FIELD,
                      color: LABEL,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 36, height: 36, borderRadius: 10,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        background: 'rgba(255,255,255,0.10)',
                        border: '0.5px solid rgba(255,255,255,0.08)',
                        flexShrink: 0,
                      }}
                    >
                      <sel.Icon style={{ width: 18, height: 18, color: LABEL }} strokeWidth={2} />
                    </span>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.011em', color: LABEL }}>
                        {sel.label}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 400, color: SECONDARY }}>
                        {sel.desc}
                      </span>
                    </span>
                    <ChevronDown style={{ width: 18, height: 18, color: SECONDARY, flexShrink: 0 }} strokeWidth={2} />
                  </button>
                </div>
              );
            })()}

            {/* Role picker — anchored at top of sign-up form, centered label */}
            {isSignup && (
              <div>
                <span
                  style={{
                    display: 'block',
                    fontSize: 13, fontWeight: 600, color: SECONDARY,
                    marginBottom: 6, letterSpacing: '-0.006em',
                    textAlign: 'center',
                  }}
                >
                  I'm signing up as
                </span>
                <button
                  type="button"
                  onClick={() => { haptics.selection(); setRoleSheetOpen(true); }}
                  className="ios-press"
                  style={{
                    width: '100%',
                    minHeight: 56,
                    padding: '10px 14px',
                    borderRadius: 12,
                    border: '0.5px solid rgba(255,255,255,0.08)',
                    background: FILL_FIELD,
                    color: LABEL,
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 36, height: 36, borderRadius: 10,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      background: 'rgba(255,255,255,0.10)',
                      border: '0.5px solid rgba(255,255,255,0.08)',
                      flexShrink: 0,
                    }}
                  >
                    <selectedRole.Icon style={{ width: 18, height: 18, color: LABEL }} strokeWidth={2} />
                  </span>
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.011em', color: LABEL }}>
                      {selectedRole.label}
                    </span>
                    <span style={{ fontSize: 12, fontWeight: 400, color: SECONDARY }}>
                      {selectedRole.desc}
                    </span>
                  </span>
                  <ChevronDown style={{ width: 18, height: 18, color: SECONDARY, flexShrink: 0 }} strokeWidth={2} />
                </button>
              </div>
            )}

            {isSignup && (
              <Field
                label="Full Name"
                value={fullName}
                onChange={setFullName}
                placeholder="Jane Doe"
                autoComplete="name"
                type="text"
                inputRef={nameRef}
                enterKeyHint="next"
              />
            )}

            <Field
              label="Email"
              value={email}
              onChange={setEmail}
              placeholder="you@example.com"
              autoComplete="email"
              inputMode="email"
              type="email"
              inputRef={emailRef}
              enterKeyHint="next"
            />

            <Field
              label="Password"
              value={password}
              onChange={setPassword}
              placeholder={isSignup ? 'Choose a strong password' : 'Enter your password'}
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              type={showPass ? 'text' : 'password'}
              inputRef={passRef}
              enterKeyHint={isSignup ? 'next' : 'go'}
              onKeyDown={handleCapsKey}
              onKeyUp={handleCapsKey}
              rightSlot={
                <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                  {isSignup && isPasswordValid && (
                    <span
                      style={{
                        width: 22, height: 22, borderRadius: 999,
                        background: SYSTEM_GREEN,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        animation: 'auth-pop 380ms cubic-bezier(0.32,1.4,0.32,1) both',
                        boxShadow: `0 0 12px ${SYSTEM_GREEN}66`,
                      }}
                      aria-label="Password meets all requirements"
                    >
                      <Check style={{ width: 14, height: 14, color: '#fff' }} strokeWidth={3} />
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                    style={{
                      width: 36, height: 36,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      background: 'transparent',
                      border: 'none',
                      cursor: 'pointer',
                      color: SECONDARY,
                      borderRadius: 8,
                    }}
                  >
                    {showPass
                      ? <EyeOff style={{ width: 18, height: 18 }} strokeWidth={2} />
                      : <Eye    style={{ width: 18, height: 18 }} strokeWidth={2} />}
                  </button>
                </div>
              }
            />

            {/* Caps Lock indicator */}
            {capsLock && (
              <div
                style={{
                  display: 'inline-flex',
                  alignSelf: 'flex-start',
                  alignItems: 'center',
                  gap: 6,
                  marginTop: -6,
                  padding: '4px 10px',
                  borderRadius: 999,
                  background: `rgba(255,149,0,0.20)`,
                  border: `0.5px solid ${ORANGE_BADGE}66`,
                  color: ORANGE_BADGE,
                  fontSize: 12,
                  fontWeight: 600,
                  letterSpacing: '-0.003em',
                  animation: 'auth-pop 280ms cubic-bezier(0.32,1.4,0.32,1) both',
                }}
                role="status"
                aria-live="polite"
              >
                <ArrowBigUp style={{ width: 12, height: 12 }} strokeWidth={2.5} />
                Caps Lock On
              </div>
            )}

            {/* Confirm Password — sign-up only */}
            {isSignup && (
              <Field
                label="Retype Password"
                value={confirmPassword}
                onChange={setConfirmPassword}
                placeholder="Re-enter your password"
                autoComplete="new-password"
                type={showConfirm ? 'text' : 'password'}
                inputRef={confirmRef}
                enterKeyHint="go"
                onKeyDown={handleCapsKey}
                onKeyUp={handleCapsKey}
                rightSlot={
                  <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                    {confirmPassword.length > 0 && (
                    <span
                      style={{
                        width: 22, height: 22, borderRadius: 999,
                        background: passwordsMatch ? SYSTEM_GREEN : SYSTEM_RED,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        animation: 'auth-pop 380ms cubic-bezier(0.32,1.4,0.32,1) both',
                        boxShadow: `0 0 12px ${passwordsMatch ? SYSTEM_GREEN : SYSTEM_RED}66`,
                        color: '#fff',
                      }}
                      aria-label={passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                    >
                        {passwordsMatch
                          ? <Check style={{ width: 14, height: 14, color: '#fff' }} strokeWidth={3} />
                          : <X     style={{ width: 14, height: 14, color: '#fff' }} strokeWidth={3} />}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowConfirm((v) => !v)}
                      aria-label={showConfirm ? 'Hide password' : 'Show password'}
                      style={{
                        width: 36, height: 36,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        background: 'transparent',
                        border: 'none',
                        cursor: 'pointer',
                        color: SECONDARY,
                        borderRadius: 8,
                      }}
                    >
                      {showConfirm
                        ? <EyeOff style={{ width: 18, height: 18 }} strokeWidth={2} />
                        : <Eye    style={{ width: 18, height: 18 }} strokeWidth={2} />}
                    </button>
                  </div>
                }
              />
            )}

            {/* Password strength meter (sign-up only) */}
            {isSignup && password.length > 0 && (
              <PasswordStrengthMeter password={password} />
            )}

            {/* ── Role-specific fields (sign-up only) ── */}

            {/* Business Owner — Australian / SA legal requirements */}
            {isSignup && role === 'owner' && (
              <>
                {/* Section heading */}
                <div style={{
                  marginTop: 4, marginBottom: -4,
                  fontSize: 12, fontWeight: 600, color: TERTIARY,
                  textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  Business details · Australia
                </div>
                <Field
                  label="Legal Entity Name (as registered with ASIC)"
                  value={legalEntityName}
                  onChange={setLegalEntityName}
                  placeholder="e.g. Smith Family Care Pty Ltd"
                  autoComplete="organization"
                  type="text"
                />
                <Field
                  label="Business / Trading Name"
                  value={businessName}
                  onChange={setBusinessName}
                  placeholder="e.g. Smith Care"
                  autoComplete="organization"
                  type="text"
                />
                {/* Entity type segmented control */}
                <div>
                  <span style={{
                    display: 'block', fontSize: 13, fontWeight: 600, color: SECONDARY,
                    marginBottom: 6, letterSpacing: '-0.006em',
                  }}>
                    Business Structure
                  </span>
                  <div style={{
                    display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 6,
                  }}>
                    {[
                      ['sole_trader', 'Sole Trader'],
                      ['partnership', 'Partnership'],
                      ['company',     'Company (Pty Ltd)'],
                      ['trust',       'Trust'],
                    ].map(([val, label]) => {
                      const active = businessEntityType === val;
                      return (
                        <button
                          key={val}
                          type="button"
                          onClick={() => { haptics.selection(); setBusinessEntityType(val); }}
                          className="ios-press"
                          style={{
                            minHeight: 40, padding: '8px 10px',
                            borderRadius: 10,
                            border: active ? '1px solid rgba(255,255,255,0.4)' : '0.5px solid rgba(255,255,255,0.08)',
                            background: active ? 'rgba(255,255,255,0.10)' : FILL_FIELD,
                            color: LABEL, fontSize: 13, fontWeight: active ? 600 : 500,
                            letterSpacing: '-0.006em', cursor: 'pointer',
                          }}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
                <Field
                  label="ABN (Australian Business Number)"
                  value={abn}
                  onChange={(v) => setAbn(v.replace(/[^0-9 ]/g, '').slice(0, 14))}
                  placeholder="11 digits — e.g. 51 824 753 556"
                  inputMode="numeric"
                  type="text"
                />
                {businessEntityType === 'company' && (
                  <Field
                    label="ACN (Australian Company Number)"
                    value={acn}
                    onChange={(v) => setAcn(v.replace(/[^0-9 ]/g, '').slice(0, 11))}
                    placeholder="9 digits — required for Pty Ltd"
                    inputMode="numeric"
                    type="text"
                  />
                )}
                <Field
                  label="Registered Business Address"
                  value={businessAddress}
                  onChange={setBusinessAddress}
                  placeholder="Street, Suburb, SA Postcode"
                  autoComplete="street-address"
                  type="text"
                />
                <Field
                  label="Business Phone"
                  value={businessPhone}
                  onChange={(v) => setBusinessPhone(v.replace(/[^0-9+ ]/g, ''))}
                  placeholder="e.g. 08 8XXX XXXX or +61 4XX XXX XXX"
                  inputMode="tel"
                  autoComplete="tel"
                  type="tel"
                />
                {/* NDIS provider toggle */}
                <button
                  type="button"
                  onClick={() => { haptics.selection(); setNdisRegistered((v) => !v); }}
                  className="ios-press"
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    gap: 10, padding: '12px 14px', minHeight: 52,
                    borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.08)',
                    background: FILL_FIELD, color: LABEL, cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minWidth: 0 }}>
                    <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.011em' }}>
                      NDIS Registered Provider
                    </span>
                    <span style={{ fontSize: 12, color: SECONDARY }}>
                      Toggle on if registered with NDIS Commission
                    </span>
                  </span>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 50, height: 30, borderRadius: 999,
                      background: ndisRegistered ? SYSTEM_GREEN : 'rgba(118,118,128,0.40)',
                      position: 'relative',
                      transition: 'background-color 220ms cubic-bezier(0.32,0.72,0,1)',
                      flexShrink: 0,
                    }}
                  >
                    <span style={{
                      position: 'absolute', top: 2,
                      left: ndisRegistered ? 22 : 2,
                      width: 26, height: 26, borderRadius: 999, background: '#fff',
                      transition: 'left 220ms cubic-bezier(0.32,0.72,0,1)',
                      boxShadow: '0 2px 4px rgba(0,0,0,0.3)',
                    }} />
                  </span>
                </button>
                {ndisRegistered && (
                  <Field
                    label="NDIS Provider Registration Number"
                    value={ndisProviderNumber}
                    onChange={(v) => setNdisProviderNumber(v.replace(/[^0-9]/g, ''))}
                    placeholder="Issued by NDIS Quality and Safeguards Commission"
                    inputMode="numeric"
                    type="text"
                  />
                )}
                <p style={{
                  fontSize: 11, lineHeight: 1.45, color: TERTIARY,
                  margin: '2px 2px 0', letterSpacing: 0.01,
                }}>
                  We collect this information to comply with the NDIS Act 2013, Australian Privacy Act 1988, and SA Disability Inclusion Act 2018. You can verify your ABN at abr.business.gov.au.
                </p>
              </>
            )}

            {/* Support Worker */}
            {isSignup && role === 'support_worker' && (
              <>
                <Field
                  label="Business ID (provided by your employer)"
                  value={supportWorkerBusinessId}
                  onChange={setSupportWorkerBusinessId}
                  placeholder="Ask your Business Owner for this code"
                  autoComplete="off"
                  type="text"
                />
                <Field
                  label="NDIS Worker Screening Check Number (optional)"
                  value={workerScreeningNumber}
                  onChange={setWorkerScreeningNumber}
                  placeholder="From DHS SA Worker Screening Unit"
                  autoComplete="off"
                  type="text"
                />
                <p style={{
                  fontSize: 11, lineHeight: 1.45, color: TERTIARY,
                  margin: '2px 2px 0', letterSpacing: 0.01,
                }}>
                  Your Business ID links you to your employer's workspace so they can assign shifts and verify your credentials.
                </p>
              </>
            )}

            {/* Practitioner — allied health, SA / Australia */}
            {isSignup && role === 'practitioner' && (
              <>
                <div style={{
                  marginTop: 4, marginBottom: -4,
                  fontSize: 12, fontWeight: 600, color: TERTIARY,
                  textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  Practitioner profile
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: SECONDARY, marginBottom: 6, letterSpacing: '-0.006em' }}>
                    Practitioner type
                  </span>
                  <select
                    value={practitionerType}
                    onChange={(e) => setPractitionerType(e.target.value)}
                    style={{
                      width: '100%', height: 48, padding: '0 14px', borderRadius: 12,
                      background: FILL_FIELD, border: '0.5px solid rgba(255,255,255,0.08)',
                      color: LABEL, fontSize: 15, fontFamily: 'inherit', appearance: 'none',
                    }}
                  >
                    {PRACTITIONER_TYPES.map(t => <option key={t.value} value={t.value} style={{ background: '#1c1c20', color: LABEL }}>{t.label}</option>)}
                  </select>
                </div>
                <Field
                  label="NDIS Number"
                  value={practitionerNdis}
                  onChange={(v) => setPractitionerNdis(v.replace(/[^0-9]/g, '').slice(0, 9))}
                  placeholder="9 digit NDIS number"
                  inputMode="numeric"
                  type="text"
                />
                <Field
                  label="Date of Birth"
                  value={practitionerDob}
                  onChange={setPractitionerDob}
                  placeholder="YYYY-MM-DD"
                  type="date"
                />
              </>
            )}

            {/* Shared Verification block — Owner, Guardian, Practitioner */}
            {isSignup && ['owner', 'guardian', 'practitioner'].includes(role) && (
              <>
                <div style={{
                  marginTop: 4, marginBottom: -4,
                  fontSize: 12, fontWeight: 600, color: TERTIARY,
                  textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  Identity verification · SA / Australia
                </div>
                <div>
                  <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: SECONDARY, marginBottom: 6, letterSpacing: '-0.006em' }}>
                    Verification method
                  </span>
                  <select
                    value={verificationMethod}
                    onChange={(e) => { setVerificationMethod(e.target.value); setVerifNumber(''); setVerifExpiry(''); setVerifBackPhoto(null); }}
                    style={{
                      width: '100%', height: 48, padding: '0 14px', borderRadius: 12,
                      background: FILL_FIELD, border: '0.5px solid rgba(255,255,255,0.08)',
                      color: LABEL, fontSize: 15, fontFamily: 'inherit', appearance: 'none',
                    }}
                  >
                    <option value="" style={{ background: '#1c1c20', color: LABEL }}>Choose a method…</option>
                    {VERIFICATION_OPTIONS.map(v => <option key={v.value} value={v.value} style={{ background: '#1c1c20', color: LABEL }}>{v.label}</option>)}
                  </select>
                </div>

                {verificationMethod && (
                  <>
                    <Field
                      label={verificationNumberLabel}
                      value={verifNumber}
                      onChange={setVerifNumber}
                      placeholder="Enter exactly as printed"
                      autoComplete="off"
                      type="text"
                    />
                    {verificationMethod !== 'medicare' && verificationMethod !== 'professional_registration' && (
                      <Field
                        label="Expiry Date"
                        value={verifExpiry}
                        onChange={setVerifExpiry}
                        placeholder="YYYY-MM-DD"
                        type="date"
                      />
                    )}
                    {verificationMethod === 'medicare' && (
                      <Field
                        label="Card Expiry (MM/YYYY)"
                        value={verifExpiry}
                        onChange={setVerifExpiry}
                        placeholder="MM/YYYY"
                        type="text"
                      />
                    )}
                    {verificationRequiresBackPhoto && (
                      <label
                        style={{
                          display: 'flex', alignItems: 'center', gap: 10,
                          padding: '12px 14px', minHeight: 52,
                          borderRadius: 12, border: '0.5px dashed rgba(255,255,255,0.18)',
                          background: FILL_FIELD, color: LABEL, cursor: 'pointer',
                        }}
                      >
                        <Upload style={{ width: 18, height: 18, color: SECONDARY }} strokeWidth={2} />
                        <span style={{ display: 'flex', flexDirection: 'column', gap: 1, flex: 1, minWidth: 0 }}>
                          <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.011em' }}>
                            Photo of licence back
                          </span>
                          <span style={{ fontSize: 12, color: SECONDARY, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                            {verifBackPhoto?.name || 'Required — SA legal proof'}
                          </span>
                        </span>
                        {verifBackPhoto && <Check style={{ width: 18, height: 18, color: SYSTEM_GREEN }} strokeWidth={2.5} />}
                        <input
                          type="file"
                          accept="image/*"
                          capture="environment"
                          onChange={(e) => setVerifBackPhoto(e.target.files?.[0] || null)}
                          style={{ display: 'none' }}
                        />
                      </label>
                    )}
                  </>
                )}
                <p style={{ fontSize: 11, lineHeight: 1.45, color: TERTIARY, margin: '2px 2px 0', letterSpacing: 0.01 }}>
                  Verification is stored encrypted under the Australian Privacy Act 1988 and is only released to NDIS auditors on lawful request.
                </p>
              </>
            )}

            {/* Participant */}
            {isSignup && role === 'participant' && (
              <>
                <Field
                  label="NDIS Number"
                  value={ndisNumber}
                  onChange={(v) => setNdisNumber(v.replace(/[^0-9]/g, ''))}
                  placeholder="9 digit NDIS participant number"
                  inputMode="numeric"
                  type="text"
                />
                <Field
                  label="Date of Birth"
                  value={dateOfBirth}
                  onChange={setDateOfBirth}
                  placeholder="YYYY-MM-DD"
                  type="date"
                />
              </>
            )}

            {/* Guardian / Parental Supervision */}
            {isSignup && role === 'guardian' && (
              <>
                <div style={{
                  marginTop: 4, marginBottom: -4,
                  fontSize: 12, fontWeight: 600, color: TERTIARY,
                  textTransform: 'uppercase', letterSpacing: '0.06em',
                }}>
                  Participant you support
                </div>
                <Field
                  label="Their full name"
                  value={dependentName}
                  onChange={setDependentName}
                  placeholder="As shown on their NDIS plan"
                  autoComplete="off"
                  type="text"
                />
                <Field
                  label="Their NDIS Number"
                  value={dependentNdisNumber}
                  onChange={(v) => setDependentNdisNumber(v.replace(/[^0-9]/g, '').slice(0, 9))}
                  placeholder="9 digit NDIS participant number"
                  inputMode="numeric"
                  type="text"
                />
                <Field
                  label="Their date of birth"
                  value={guardianDependentDob}
                  onChange={setGuardianDependentDob}
                  placeholder="YYYY-MM-DD"
                  type="date"
                />
                <Field
                  label="Your relationship to them"
                  value={guardianRelationship}
                  onChange={setGuardianRelationship}
                  placeholder="Parent · Legal Guardian · Nominee · Carer"
                  autoComplete="off"
                  type="text"
                />
                {/* Legal authority confirmation */}
                <button
                  type="button"
                  onClick={() => { haptics.selection(); setGuardianAuthorityConfirmed((v) => !v); }}
                  className="ios-press"
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 10,
                    padding: '12px 14px', minHeight: 56,
                    borderRadius: 12, border: '0.5px solid rgba(255,255,255,0.08)',
                    background: FILL_FIELD, color: LABEL, cursor: 'pointer',
                    textAlign: 'left',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 22, height: 22, borderRadius: 7,
                      background: guardianAuthorityConfirmed ? SYSTEM_GREEN : 'rgba(118,118,128,0.30)',
                      border: guardianAuthorityConfirmed ? `0.5px solid ${SYSTEM_GREEN}` : '0.5px solid rgba(255,255,255,0.10)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      flexShrink: 0, marginTop: 1,
                      transition: 'background-color 200ms cubic-bezier(0.32,0.72,0,1)',
                    }}
                  >
                    {guardianAuthorityConfirmed && <Check style={{ width: 14, height: 14, color: '#fff' }} strokeWidth={3} />}
                  </span>
                  {/* (green background — white check is fine) */}
                  <span style={{ fontSize: 13, lineHeight: 1.4, color: SECONDARY, letterSpacing: '-0.006em' }}>
                    I confirm I have legal authority (parent, court-appointed guardian, or NDIS-appointed nominee) to access this participant's care information under the NDIS Act 2013.
                  </span>
                </button>
                <p style={{
                  fontSize: 11, lineHeight: 1.45, color: TERTIARY,
                  margin: '2px 2px 0', letterSpacing: 0.01,
                }}>
                  Their NDIS number links your account to their participant record. False declarations may breach the Privacy Act 1988.
                </p>
              </>
            )}

            {/* Sign-in role-specific extras */}
            {!isSignup && signInRole === 'support_worker' && (
              <>
                <Field
                  label="Business ID (from your employer)"
                  value={signInBusinessId}
                  onChange={setSignInBusinessId}
                  placeholder="Required to access your workspace"
                  autoComplete="off"
                  type="text"
                />
                <p style={{ fontSize: 11, lineHeight: 1.45, color: TERTIARY, margin: '-4px 2px 0', letterSpacing: 0.01 }}>
                  Your employer issued this ID when they invited you.
                </p>
              </>
            )}
            {!isSignup && signInRole === 'owner' && (
              <p style={{ fontSize: 11, lineHeight: 1.45, color: TERTIARY, margin: '-4px 2px 0', letterSpacing: 0.01 }}>
                Use the email tied to your ABN-registered business account.
              </p>
            )}
            {!isSignup && signInRole === 'guardian' && (
              <>
                <Field
                  label="Participant Reference (optional)"
                  value={signInGuardianRef}
                  onChange={setSignInGuardianRef}
                  placeholder="NDIS number of the person you support"
                  inputMode="numeric"
                  type="text"
                />
                <p style={{ fontSize: 11, lineHeight: 1.45, color: TERTIARY, margin: '-4px 2px 0', letterSpacing: 0.01 }}>
                  Helps us load the right participant's care plan.
                </p>
              </>
            )}
            {!isSignup && signInRole === 'practitioner' && (
              <>
                <Field
                  label="Participant Reference Number"
                  value={signInPractitionerRef}
                  onChange={(v) => setSignInPractitionerRef(v.toUpperCase())}
                  placeholder="e.g. CL-7K4P-29X"
                  autoComplete="off"
                  type="text"
                />
                <p style={{ fontSize: 11, lineHeight: 1.45, color: TERTIARY, margin: '-4px 2px 0', letterSpacing: 0.01 }}>
                  Issued to you by the Participant or their Parental Supervision account. Without it you cannot access participant data.
                </p>
              </>
            )}

            {/* Remember me — sign-in only */}
            {!isSignup && (
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: -2 }}>
                <button
                  type="button"
                  onClick={() => { haptics.selection(); setRememberMe((v) => !v); }}
                  className="ios-press"
                  style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    background: 'transparent', border: 'none', padding: 0,
                    cursor: 'pointer', color: LABEL,
                    fontSize: 14, letterSpacing: '-0.006em',
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 22, height: 22, borderRadius: 7,
                      background: rememberMe ? SYSTEM_BLUE : 'rgba(118,118,128,0.30)',
                      border: rememberMe ? `0.5px solid ${SYSTEM_BLUE}` : '0.5px solid rgba(255,255,255,0.10)',
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      transition: 'background-color 200ms cubic-bezier(0.32,0.72,0,1), border-color 200ms cubic-bezier(0.32,0.72,0,1)',
                      boxShadow: rememberMe ? `0 0 0 3px ${SYSTEM_BLUE}26` : 'none',
                    }}
                  >
                    {rememberMe && <Check style={{ width: 14, height: 14, color: '#000' }} strokeWidth={3} />}
                  </span>
                  <span style={{ color: SECONDARY, fontWeight: 500 }}>Remember me</span>
                </button>
                <span style={{ color: SYSTEM_BLUE, fontSize: 14, fontWeight: 500, letterSpacing: '-0.006em' }}>
                  Forgot password?
                </span>
              </div>
            )}

            {/* Error */}
            {error && (
              <div
                role="alert"
                style={{
                  padding: '10px 12px',
                  borderRadius: 10,
                  background: 'rgba(255,69,58,0.14)',
                  border: `0.5px solid ${SYSTEM_RED}66`,
                  color: SYSTEM_RED,
                  fontSize: 13,
                  letterSpacing: '-0.006em',
                  animation: 'auth-rise 280ms cubic-bezier(0.32,0.72,0,1) both',
                }}
              >
                {error}
              </div>
            )}

            {/* Primary CTA */}
            <button
              type="submit"
              disabled={submitting || authLoading}
              className="ios-press"
              style={{
                marginTop: 4,
                height: 50,
                borderRadius: 14,
                border: '0.5px solid rgba(255,255,255,0.08)',
                background: 'rgba(118,118,128,0.24)',
                backdropFilter: 'blur(20px)',
                WebkitBackdropFilter: 'blur(20px)',
                color: LABEL,
                fontSize: 17,
                fontWeight: 600,
                letterSpacing: '-0.014em',
                cursor: submitting ? 'not-allowed' : 'pointer',
                opacity: (submitting || authLoading) ? 0.55 : 1,
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              {submitting && (
                <Loader2 style={{ width: 18, height: 18, animation: 'spin 1s linear infinite' }} />
              )}
              {submitLabel}
            </button>

          </form>

          {/* Legal */}
          <p
            style={{
              fontSize: 11,
              lineHeight: 1.45,
              color: TERTIARY,
              textAlign: 'center',
              marginTop: 16,
              marginBottom: 24,
              letterSpacing: 0.01,
            }}
          >
            By continuing you agree to our{' '}
            <a
              href="/terms"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: SYSTEM_BLUE, textDecoration: 'none', fontWeight: 500 }}
            >
              Terms
            </a>{' '}
            and{' '}
            <a
              href="/privacy"
              target="_blank"
              rel="noopener noreferrer"
              style={{ color: SYSTEM_BLUE, textDecoration: 'none', fontWeight: 500 }}
            >
              Privacy Policy
            </a>.
            <br />
            NDIS compliant · Australian Privacy Act 1988
          </p>
        </div>
      </div>

      {/* Role selection bottom sheet */}
      {roleSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select your role"
          onClick={() => setRoleSheetOpen(false)}
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'center',
            animation: 'auth-rise 220ms cubic-bezier(0.32,0.72,0,1) both',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            onTouchStart={(e) => {
              sheetDragRef.current = { startY: e.touches[0].clientY, dragging: true };
            }}
            onTouchMove={(e) => {
              if (!sheetDragRef.current.dragging) return;
              const dy = e.touches[0].clientY - sheetDragRef.current.startY;
              if (dy > 0) setSheetDragY(dy);
            }}
            onTouchEnd={() => {
              sheetDragRef.current.dragging = false;
              if (sheetDragY > 100) {
                haptics.selection();
                setRoleSheetOpen(false);
              }
              setSheetDragY(0);
            }}
            style={{
              width: '100%',
              maxWidth: 480,
              background: 'rgba(28,28,32,0.96)',
              backdropFilter: 'blur(40px) saturate(180%)',
              WebkitBackdropFilter: 'blur(40px) saturate(180%)',
              borderTop: '0.5px solid rgba(255,255,255,0.10)',
              borderRadius: '20px 20px 0 0',
              padding: '10px 16px max(env(safe-area-inset-bottom), 20px)',
              transform: `translate3d(0, ${sheetDragY}px, 0)`,
              transition: sheetDragRef.current.dragging
                ? 'none'
                : 'transform 380ms cubic-bezier(0.32,0.72,0,1)',
              animation: sheetDragY === 0 && !sheetDragRef.current.dragging
                ? 'sheet-up 380ms cubic-bezier(0.32,0.72,0,1) both'
                : 'none',
              touchAction: 'none',
            }}
          >
            {/* Grabber */}
            <div
              style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 10px', cursor: 'grab' }}
              onMouseDown={(e) => {
                sheetDragRef.current = { startY: e.clientY, dragging: true };
                const onMove = (ev) => {
                  const dy = ev.clientY - sheetDragRef.current.startY;
                  if (dy > 0) setSheetDragY(dy);
                };
                const onUp = () => {
                  sheetDragRef.current.dragging = false;
                  if (sheetDragY > 100) { haptics.selection(); setRoleSheetOpen(false); }
                  setSheetDragY(0);
                  window.removeEventListener('mousemove', onMove);
                  window.removeEventListener('mouseup', onUp);
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onUp);
              }}
            >
              <div style={{ width: 36, height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.22)' }} />
            </div>
            <h2
              style={{
                fontSize: 17, fontWeight: 600, letterSpacing: '-0.014em',
                color: LABEL, textAlign: 'center', margin: '0 0 12px',
              }}
            >
              I'm signing up as
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ROLE_OPTIONS.map(({ value, label, desc, Icon }) => {
                const active = role === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      haptics.selection();
                      setRole(value);
                      setRoleSheetOpen(false);
                    }}
                    className="ios-press"
                    style={{
                      width: '100%',
                      minHeight: 64,
                      padding: '12px 14px',
                      borderRadius: 14,
                      border: active
                        ? '1px solid rgba(255,255,255,0.40)'
                        : '0.5px solid rgba(255,255,255,0.08)',
                      background: active ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)',
                      color: LABEL,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 12,
                      textAlign: 'left',
                      cursor: 'pointer',
                    }}
                  >
                    <span
                      aria-hidden="true"
                      style={{
                        width: 38, height: 38, borderRadius: 10,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        background: active ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)',
                        border: '0.5px solid rgba(255,255,255,0.08)',
                        flexShrink: 0,
                      }}
                    >
                      <Icon style={{ width: 20, height: 20, color: active ? LABEL : SECONDARY }} strokeWidth={2} />
                    </span>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.011em', color: LABEL }}>
                        {label}
                      </span>
                      <span style={{ fontSize: 12, fontWeight: 400, color: SECONDARY }}>
                        {desc}
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        width: 22, height: 22, borderRadius: 999,
                        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                        background: active ? '#FFFFFF' : 'transparent',
                        border: active ? 'none' : '1.5px solid rgba(255,255,255,0.20)',
                        flexShrink: 0,
                      }}
                    >
                      {active && <Check style={{ width: 14, height: 14, color: '#000' }} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Sign-in role selection bottom sheet */}
      {signInRoleSheetOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Select sign-in role"
          onClick={() => setSignInRoleSheetOpen(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 60,
            background: 'rgba(0,0,0,0.55)',
            backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)',
            display: 'flex', alignItems: 'flex-end', justifyContent: 'center',
            animation: 'auth-rise 220ms cubic-bezier(0.32,0.72,0,1) both',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '100%', maxWidth: 480,
              background: 'rgba(28,28,32,0.96)',
              backdropFilter: 'blur(40px) saturate(180%)',
              WebkitBackdropFilter: 'blur(40px) saturate(180%)',
              borderTop: '0.5px solid rgba(255,255,255,0.10)',
              borderRadius: '20px 20px 0 0',
              padding: '10px 16px max(env(safe-area-inset-bottom), 20px)',
              animation: 'sheet-up 380ms cubic-bezier(0.32,0.72,0,1) both',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'center', padding: '6px 0 10px' }}>
              <div style={{ width: 36, height: 5, borderRadius: 999, background: 'rgba(255,255,255,0.22)' }} />
            </div>
            <h2 style={{
              fontSize: 17, fontWeight: 600, letterSpacing: '-0.014em',
              color: LABEL, textAlign: 'center', margin: '0 0 12px',
            }}>
              I'm signing in as
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ROLE_OPTIONS.map(({ value, label, desc, Icon }) => {
                const active = signInRole === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => {
                      haptics.selection();
                      setSignInRole(value);
                      setSignInRoleSheetOpen(false);
                    }}
                    className="ios-press"
                    style={{
                      width: '100%', minHeight: 64,
                      padding: '12px 14px', borderRadius: 14,
                      border: active ? '1px solid rgba(255,255,255,0.40)' : '0.5px solid rgba(255,255,255,0.08)',
                      background: active ? 'rgba(255,255,255,0.10)' : 'rgba(255,255,255,0.04)',
                      color: LABEL, display: 'flex', alignItems: 'center', gap: 12,
                      textAlign: 'left', cursor: 'pointer',
                    }}
                  >
                    <span aria-hidden="true" style={{
                      width: 38, height: 38, borderRadius: 10,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      background: active ? 'rgba(255,255,255,0.16)' : 'rgba(255,255,255,0.06)',
                      border: '0.5px solid rgba(255,255,255,0.08)', flexShrink: 0,
                    }}>
                      <Icon style={{ width: 20, height: 20, color: active ? LABEL : SECONDARY }} strokeWidth={2} />
                    </span>
                    <span style={{ display: 'flex', flexDirection: 'column', gap: 2, flex: 1, minWidth: 0 }}>
                      <span style={{ fontSize: 15, fontWeight: 600, letterSpacing: '-0.011em', color: LABEL }}>{label}</span>
                      <span style={{ fontSize: 12, fontWeight: 400, color: SECONDARY }}>{desc}</span>
                    </span>
                    <span aria-hidden="true" style={{
                      width: 22, height: 22, borderRadius: 999,
                      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                      background: active ? '#FFFFFF' : 'transparent',
                      border: active ? 'none' : '1.5px solid rgba(255,255,255,0.20)',
                      flexShrink: 0,
                    }}>
                      {active && <Check style={{ width: 14, height: 14, color: '#000' }} strokeWidth={3} />}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Inline keyframes */}
      <style>{`
        @keyframes sheet-up {
          from { transform: translate3d(0, 100%, 0); }
          to   { transform: translate3d(0, 0,    0); }
        }
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        @keyframes auth-rise {
          from { opacity: 0; transform: translate3d(0, 10px, 0); }
          to   { opacity: 1; transform: translate3d(0, 0,    0); }
        }
        @keyframes auth-pop {
          0%   { opacity: 0; transform: scale(0.7); }
          60%  { opacity: 1; transform: scale(1.06); }
          100% { opacity: 1; transform: scale(1);    }
        }
        @keyframes tab-slide-in-right {
          0%   { opacity: 0; transform: translate3d(24px, 0, 0); }
          100% { opacity: 1; transform: translate3d(0,    0, 0); }
        }
        @keyframes tab-slide-in-left {
          0%   { opacity: 0; transform: translate3d(-24px, 0, 0); }
          100% { opacity: 1; transform: translate3d(0,     0, 0); }
        }
        @keyframes spin {
          from { transform: rotate(0deg); }
          to   { transform: rotate(360deg); }
        }
        @media (prefers-reduced-motion: reduce) {
          [style*="auth-rise"], [style*="auth-pop"] {
            animation: none !important;
            opacity: 1 !important;
            transform: none !important;
          }
        }
      `}</style>
    </div>
  );
}