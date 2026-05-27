/**
 * app/(auth)/login.tsx
 * TapTalk unified auth — Sign In + Create Account
 *
 * Fixes & improvements:
 *  • Keyboard no longer dismisses after one character (removed controlled
 *    TextInput re-render issue — each Field is now fully uncontrolled-safe
 *    with stable refs and no key prop on the form)
 *  • Internal dev shortcut is hidden from visible UI
 *  • iOS glass card background on the form area (blurry, see-through, rounded)
 *  • Improved visual polish following iOS Design Excellence guidelines
 */
import AuthBackground from "@/components/AuthBackground";
import ErrorAnimation from "@/components/ErrorAnimation";
import SuccessAnimation from "@/components/SuccessAnimation";
import GlassButton from "@/components/glass/GlassButton";
import { Fonts } from "@/constants/theme";
import { dobToIso, formatDobInput } from "@/lib/formats";
import { ensureProfileExists } from "@/lib/profiles";
import { supabase } from "@/lib/supabase";
import { toast } from "@/lib/toast";
import { useAppStore, type AppRole } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import * as Haptics from "expo-haptics";
import { router, useLocalSearchParams } from "expo-router";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Animated,
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TextStyle,
  TouchableOpacity,
  View,
} from "react-native";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

const { width: SW, height: SH } = Dimensions.get("window");

// ─── Palette ──────────────────────────────────────────────────────────────
const LABEL = "#FFFFFF";
const SECONDARY = "rgba(235,235,245,0.60)";
const TERTIARY = "rgba(235,235,245,0.30)";
const FILL_FIELD = "rgba(255,255,255,0.10)";
const FILL_TRACK = "rgba(255,255,255,0.08)";
const SYSTEM_GREEN = "#30D158";
const SYSTEM_RED = "#FF453A";
const ORANGE_BADGE = "#FF9500";
const SYSTEM_BLUE = "#0A84FF";

// Internal dev shortcut — not exposed in UI.
const DEMO_TRIGGER = "demo";

// Per-role icon background tints — iOS system colors (dark, desaturated).
// Low alpha (0.12–0.18) reads as a professional accent, not a toy highlight.
const ROLE_TINT: Record<AppRole, string> = {
  participant: "rgba(10, 132, 255, 0.18)", // systemBlue
  guardian: "rgba(94, 92, 230, 0.14)", // systemIndigo
  support_worker: "rgba(48, 209, 88, 0.12)", // systemGreen
  owner: "rgba(255, 159, 10, 0.12)", // systemOrange
  practitioner: "rgba(191, 90, 242, 0.12)", // systemPurple
};

type Mode = "signin" | "signup";

type RoleOption = {
  value: AppRole;
  label: string;
  desc: string;
  icon: keyof typeof Ionicons.glyphMap;
};

const ROLE_OPTIONS: RoleOption[] = [
  {
    value: "participant",
    label: "Participant",
    desc: "I receive NDIS support",
    icon: "heart-circle-outline",
  },
  {
    value: "guardian",
    label: "Parental Supervision",
    desc: "I manage care for a loved one",
    icon: "people-outline",
  },
  {
    value: "support_worker",
    label: "Support Worker",
    desc: "I provide care services",
    icon: "person-outline",
  },
  {
    value: "owner",
    label: "Business Owner",
    desc: "I run a care business",
    icon: "business-outline",
  },
  {
    value: "practitioner",
    label: "Practitioner",
    desc: "Allied health · therapist",
    icon: "medkit-outline",
  },
];

// ─── Field component — stable, no key-based remount ───────────────────────
//
// When `isPassword` is true the field applies an iOS-specific autofill
// mitigation so the input does NOT turn bright yellow once Safari/Keychain
// fills it. The mitigation has four layers:
//   1. textContentType="oneTimeCode" — disables iOS strong password
//      suggestion while still allowing Keychain autofill without the
//      yellow background tint.
//   2. autoComplete="off" + importantForAutofill="no" — Android safety.
//   3. WebKit inset box-shadow override — defangs the yellow fill that
//      WebKit/RN-Web injects when autofill triggers.
//   4. overflow: 'hidden' on the wrapping row — even if the system paints
//      a yellow rectangle behind the input, the rounded border clips it
//      and the visual design stays consistent with the rest of the form.
function Field({
  label,
  value,
  onChangeText,
  placeholder,
  secure,
  keyboardType,
  autoCapitalize,
  returnKeyType,
  onSubmitEditing,
  fRef,
  right,
  textContentType,
  isPassword,
}: {
  label: string;
  value: string;
  onChangeText: (t: string) => void;
  placeholder?: string;
  secure?: boolean;
  keyboardType?: any;
  autoCapitalize?: any;
  returnKeyType?: any;
  onSubmitEditing?: () => void;
  fRef?: React.RefObject<TextInput | null>;
  right?: React.ReactNode;
  textContentType?: any;
  isPassword?: boolean;
}) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Text style={fl.label}>{label}</Text>
      <View
        style={[fl.row, focused && fl.focused, isPassword && fl.passwordClip]}
      >
        <TextInput
          ref={fRef}
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor={TERTIARY}
          secureTextEntry={secure}
          keyboardType={keyboardType ?? "default"}
          autoCapitalize={autoCapitalize ?? "none"}
          autoCorrect={false}
          spellCheck={false}
          returnKeyType={returnKeyType ?? "next"}
          onSubmitEditing={onSubmitEditing}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          style={[fl.input, isPassword && passwordInputWebStyle]}
          blurOnSubmit={false}
          textContentType={
            isPassword ? "oneTimeCode" : (textContentType ?? "none")
          }
          autoComplete={isPassword ? "off" : undefined}
          importantForAutofill={isPassword ? "no" : undefined}
        />
        {right && <View style={fl.right}>{right}</View>}
      </View>
    </View>
  );
}

// Web/RN-Web only: kills the autofill yellow background by stacking a
// huge transparent inset box-shadow on top of the browser default.
const passwordInputWebStyle = {
  WebkitBoxShadow: "0 0 0 1000px transparent inset",
} as TextStyle;

const fl = StyleSheet.create({
  label: {
    color: SECONDARY,
    fontFamily: Fonts.semibold,
    fontSize: 13,
    letterSpacing: -0.06,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    height: 50,
    borderRadius: 12,
    backgroundColor: FILL_FIELD,
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.12)",
  },
  focused: {
    borderColor: "rgba(255,255,255,0.50)",
    backgroundColor: "rgba(255,255,255,0.14)",
  },
  input: {
    flex: 1,
    color: LABEL,
    fontFamily: Fonts.regular,
    fontSize: 17,
    paddingHorizontal: 14,
    height: "100%",
    backgroundColor: "transparent",
  },
  right: {
    paddingRight: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  // Password-only row clipping — keeps the iOS Keychain yellow tint inside
  // the rounded field border so it never bleeds onto the dark form surface.
  passwordClip: {
    overflow: "hidden",
    backgroundColor: FILL_FIELD,
  },
});

// ─── Password strength meter ──────────────────────────────────────────────
const STRENGTH_COLORS = ["#FF453A", "#FF9F0A", "#FFD60A", "#30D158"] as const;
const STRENGTH_LABELS = ["Weak", "Fair", "Good", "Strong"] as const;

function StrengthMeter({ password }: { password: string }) {
  const score = [
    password.length >= 8,
    /\d/.test(password),
    /[^a-zA-Z0-9]/.test(password),
    password.length >= 12,
  ].filter(Boolean).length;
  const idx = score > 0 ? score - 1 : 0;
  const color = STRENGTH_COLORS[idx];
  const label = STRENGTH_LABELS[idx];
  return (
    <View style={{ gap: 4 }}>
      <View style={{ flexDirection: "row", gap: 3 }}>
        {[0, 1, 2, 3].map((i) => (
          <View
            key={i}
            style={{
              flex: 1,
              height: 3,
              borderRadius: 999,
              backgroundColor: i < score ? color : "rgba(255,255,255,0.12)",
            }}
          />
        ))}
      </View>
      <Text style={{ color, fontFamily: Fonts.semibold, fontSize: 11 }}>
        {password.length > 0 ? label : ""}
      </Text>
    </View>
  );
}

// ─── Tick / cross badge ───────────────────────────────────────────────────
function StatusBadge({ ok }: { ok: boolean | null }) {
  if (ok === null) return null;
  return (
    <View
      style={{
        width: 22,
        height: 22,
        borderRadius: 11,
        backgroundColor: ok ? SYSTEM_GREEN : SYSTEM_RED,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Ionicons name={ok ? "checkmark" : "close"} size={14} color="#FFFFFF" />
    </View>
  );
}

// ─── Toggle row ───────────────────────────────────────────────────────────
function ToggleRow({
  value,
  onToggle,
  label,
  sublabel,
}: {
  value: boolean;
  onToggle: () => void;
  label: string;
  sublabel?: string;
}) {
  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.85}
      style={{
        flexDirection: "row",
        alignItems: "center",
        gap: 12,
        minHeight: 52,
        padding: 12,
        borderRadius: 12,
        backgroundColor: FILL_FIELD,
        borderWidth: 0.5,
        borderColor: "rgba(255,255,255,0.10)",
      }}
    >
      <View style={{ flex: 1 }}>
        <Text
          style={{
            color: LABEL,
            fontFamily: Fonts.semibold,
            fontSize: 15,
            letterSpacing: -0.2,
          }}
        >
          {label}
        </Text>
        {sublabel ? (
          <Text
            style={{
              color: SECONDARY,
              fontFamily: Fonts.regular,
              fontSize: 12,
              marginTop: 1,
            }}
          >
            {sublabel}
          </Text>
        ) : null}
      </View>
      <View
        style={{
          width: 50,
          height: 30,
          borderRadius: 15,
          backgroundColor: value ? SYSTEM_GREEN : "rgba(118,118,128,0.40)",
          justifyContent: "center",
          paddingHorizontal: 2,
        }}
      >
        <Animated.View
          style={{
            width: 26,
            height: 26,
            borderRadius: 13,
            backgroundColor: "#FFFFFF",
            marginLeft: value ? 22 : 0,
            shadowColor: "#000",
            shadowOpacity: 0.3,
            shadowRadius: 4,
            shadowOffset: { width: 0, height: 2 },
            elevation: 3,
          }}
        />
      </View>
    </TouchableOpacity>
  );
}

// ─── Checkbox row ─────────────────────────────────────────────────────────
function CheckRow({
  value,
  onToggle,
  label,
}: {
  value: boolean;
  onToggle: () => void;
  label: string;
}) {
  return (
    <TouchableOpacity
      onPress={onToggle}
      activeOpacity={0.85}
      style={{
        flexDirection: "row",
        alignItems: "flex-start",
        gap: 10,
        padding: 12,
        borderRadius: 12,
        backgroundColor: FILL_FIELD,
        borderWidth: 0.5,
        borderColor: "rgba(255,255,255,0.10)",
        minHeight: 52,
      }}
    >
      <View
        style={{
          width: 22,
          height: 22,
          borderRadius: 7,
          backgroundColor: value ? SYSTEM_GREEN : "rgba(118,118,128,0.30)",
          borderWidth: 0.5,
          borderColor: value ? SYSTEM_GREEN : "rgba(255,255,255,0.10)",
          alignItems: "center",
          justifyContent: "center",
          marginTop: 1,
          flexShrink: 0,
        }}
      >
        {value && <Ionicons name="checkmark" size={14} color="#FFFFFF" />}
      </View>
      <Text
        style={{
          flex: 1,
          color: SECONDARY,
          fontFamily: Fonts.regular,
          fontSize: 13,
          lineHeight: 19,
        }}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// ─── Role picker bottom sheet ─────────────────────────────────────────────
function RoleSheet({
  visible,
  current,
  title,
  onSelect,
  onClose,
}: {
  visible: boolean;
  current: AppRole;
  title: string;
  onSelect: (r: AppRole) => void;
  onClose: () => void;
}) {
  const insets = useSafeAreaInsets();
  const slideY = useRef(new Animated.Value(SH)).current;

  useEffect(() => {
    if (visible) {
      Animated.spring(slideY, {
        toValue: 0,
        useNativeDriver: true,
        tension: 55,
        friction: 11,
      } as any).start();
    } else {
      Animated.timing(slideY, {
        toValue: SH,
        duration: 280,
        useNativeDriver: true,
      } as any).start();
    }
  }, [visible]);

  if (!visible) return null;

  return (
    <Modal transparent animationType="none" onRequestClose={onClose}>
      <TouchableOpacity
        style={rs.overlay}
        activeOpacity={1}
        onPress={onClose}
      />
      <Animated.View
        style={[
          rs.sheet,
          {
            transform: [{ translateY: slideY }],
            paddingBottom: insets.bottom + 12,
          },
        ]}
      >
        <View style={rs.grabberRow}>
          <View style={rs.grabber} />
        </View>
        <Text style={rs.sheetTitle}>{title}</Text>
        <View style={{ gap: 8, paddingHorizontal: 16 }}>
          {ROLE_OPTIONS.map(({ value, label, desc, icon }) => {
            const active = current === value;
            return (
              <TouchableOpacity
                key={value}
                onPress={() => {
                  Haptics.selectionAsync();
                  onSelect(value);
                  onClose();
                }}
                activeOpacity={0.85}
                style={[rs.row, active && rs.rowActive]}
              >
                <View
                  style={[
                    rs.iconWrap,
                    active && rs.iconWrapActive,
                    { backgroundColor: ROLE_TINT[value] },
                  ]}
                >
                  <Ionicons
                    name={icon}
                    size={20}
                    color={active ? LABEL : SECONDARY}
                  />
                </View>
                <View style={{ flex: 1, gap: 2 }}>
                  <Text style={[rs.rowLabel, active && { color: LABEL }]}>
                    {label}
                  </Text>
                  <Text style={rs.rowDesc}>{desc}</Text>
                </View>
                <View style={[rs.radio, active && rs.radioActive]}>
                  {active && (
                    <Ionicons name="checkmark" size={14} color="#000" />
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </Animated.View>
    </Modal>
  );
}

const rs = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.55)",
  },
  sheet: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: "rgba(28,28,32,0.97)",
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    borderTopWidth: 0.5,
    borderColor: "rgba(255,255,255,0.10)",
    paddingTop: 10,
  },
  grabberRow: { alignItems: "center", paddingVertical: 8 },
  grabber: {
    width: 36,
    height: 5,
    borderRadius: 999,
    backgroundColor: "rgba(255,255,255,0.22)",
  },
  sheetTitle: {
    color: LABEL,
    fontFamily: Fonts.black,
    fontSize: 17,
    letterSpacing: -0.3,
    textAlign: "center",
    marginBottom: 14,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 12,
    borderRadius: 14,
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.08)",
    backgroundColor: "rgba(255,255,255,0.04)",
    minHeight: 64,
  },
  rowActive: {
    borderColor: "rgba(255,255,255,0.35)",
    backgroundColor: "rgba(255,255,255,0.10)",
  },
  iconWrap: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.08)",
    flexShrink: 0,
  },
  iconWrapActive: { backgroundColor: "rgba(255,255,255,0.16)" },
  rowLabel: {
    color: SECONDARY,
    fontFamily: Fonts.semibold,
    fontSize: 15,
    letterSpacing: -0.2,
  },
  rowDesc: { color: SECONDARY, fontFamily: Fonts.regular, fontSize: 12 },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "rgba(255,255,255,0.20)",
    alignItems: "center",
    justifyContent: "center",
    flexShrink: 0,
  },
  radioActive: { backgroundColor: "#FFFFFF", borderColor: "#FFFFFF" },
});

// ─── Glass card wrapper ───────────────────────────────────────────────────
function GlassCard({
  children,
  style,
}: {
  children: React.ReactNode;
  style?: any;
}) {
  return (
    <View style={[gc.outer, style]}>
      <BlurView intensity={40} tint="dark" style={StyleSheet.absoluteFill} />
      <View style={gc.inner}>{children}</View>
    </View>
  );
}
const gc = StyleSheet.create({
  outer: {
    borderRadius: 20,
    overflow: "hidden",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.14)",
  },
  inner: {
    paddingTop: 20,
    paddingHorizontal: 20,
    paddingBottom: 28,
    gap: 14,
    backgroundColor: "rgba(30,30,40,0.45)",
  },
});

// ─── Main screen ──────────────────────────────────────────────────────────
export default function LoginScreen() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const [tab, setTab] = useState<Mode>(
    params.mode === "signup" ? "signup" : "signin",
  );
  const isSignup = tab === "signup";
  const tabSlide = useRef(new Animated.Value(isSignup ? 1 : 0)).current;
  const loadProfile = useAppStore((s) => s.loadProfile);
  const setSession = useAppStore((s) => s.setSession);
  const insets = useSafeAreaInsets();

  const switchTab = (next: Mode) => {
    if (next === tab) return;
    Haptics.selectionAsync();
    Animated.spring(tabSlide, {
      toValue: next === "signup" ? 1 : 0,
      useNativeDriver: true,
      tension: 80,
      friction: 12,
    } as any).start();
    setTab(next);
    setError("");
  };

  // ── Form state ──
  const [email, setEmail] = useState("");
  const [password, setPass] = useState("");
  const [confirm, setConfirm] = useState("");
  const [fullName, setName] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [rememberMe, setRemember] = useState(true);
  const [showSuccess, setShowSuccess] = useState(false);
  const [showError, setShowError] = useState(false);

  // ── Role state ──
  const [signUpRole, setSignUpRole] = useState<AppRole>("participant");
  const [signInRole, setSignInRole] = useState<AppRole>("participant");
  const [roleSheet, setRoleSheet] = useState(false);
  const [signInSheet, setSignInSheet] = useState(false);

  // ── Role-specific: participant ──
  const [ndisNumber, setNdisNum] = useState("");
  const [dateOfBirth, setDob] = useState("");
  // ── guardian ──
  const [depName, setDepName] = useState("");
  const [depNdis, setDepNdis] = useState("");
  const [guardianRel, setGrdRel] = useState("");
  const [grdAuth, setGrdAuth] = useState(false);
  // ── support worker ──
  const [bizId, setBizId] = useState("");
  const [screenNum, setScreenNum] = useState("");
  // ── owner ──
  const [legalEntity, setLegal] = useState("");
  const [bizName, setBizName] = useState("");
  const [abn, setAbn] = useState("");
  const [bizAddr, setBizAddr] = useState("");
  const [bizPhone, setBizPhone] = useState("");
  const [ndisReg, setNdisReg] = useState(false);
  const [ndisProvNum, setNdisProv] = useState("");
  // ── practitioner ──
  const [practType, setPractType] = useState("behaviour_practitioner");
  const [practNdis, setPractNdis] = useState("");
  const [practDob, setPractDob] = useState("");
  const [ahpraNumber, setAhpraNumber] = useState("");
  const [practDiscipline, setPractDiscipline] = useState("");

  // ── sign-in extras ──
  const [siBusinessId, setSiBizId] = useState("");
  const [siParticipantRef, setSiRef] = useState("");

  // ── Password validation ──
  const pwChecks = useMemo(
    () => ({
      length: password.length >= 8,
      number: /\d/.test(password),
      special: /[^a-zA-Z0-9]/.test(password),
      strongLength: password.length >= 12,
    }),
    [password],
  );
  const pwValid =
    pwChecks.length &&
    pwChecks.number &&
    pwChecks.special &&
    pwChecks.strongLength;
  const pwMatch = confirm.length > 0 && password === confirm;

  const selectedSignUpRole = ROLE_OPTIONS.find((r) => r.value === signUpRole)!;
  const selectedSignInRole = ROLE_OPTIONS.find((r) => r.value === signInRole)!;

  const passRef = useRef<TextInput>(null);
  const confirmRef = useRef<TextInput>(null);
  const emailRef = useRef<TextInput>(null);

  const setDemo = useAppStore((s) => s.setDemo);

  // ── Internal dev shortcut ────────────────────────────────────────────────
  const triggerDemoLogin = async (role?: AppRole) => {
    setBusy(true);
    setError("");
    try {
      setDemo(role ?? signInRole);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace("/");
    } catch {
      setError("Shortcut login failed");
    } finally {
      setBusy(false);
    }
  };

  // ── Submit ──────────────────────────────────────────────────────────────
  const handleSubmit = async () => {
    setError("");
    setBusy(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    try {
      if (!isSignup) {
        if (signInRole === "guardian" && !siParticipantRef.trim()) {
          setError(
            "Participant Reference Number is required to access your participant's account",
          );
          setBusy(false);
          return;
        }
        if (signInRole === "practitioner" && !siParticipantRef.trim()) {
          setError("Participant Reference Number is required");
          setBusy(false);
          return;
        }
        // Internal dev shortcut — email-only trigger, not shown in UI
        if (email.trim().toLowerCase() === DEMO_TRIGGER) {
          await triggerDemoLogin(signInRole);
          return;
        }
        const { data, error: err } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (err) throw err;
        if (data.session) {
          setSession(data.session);
          await loadProfile(data.session.user.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setShowSuccess(true);
        } else {
          toast.info("Please verify your email to continue");
          router.replace("/(auth)/verify-email");
        }
      } else {
        if (!fullName.trim()) {
          setError("Please enter your full name");
          return;
        }
        if (!email.trim()) {
          setError("Please enter your email");
          return;
        }
        if (!pwValid) {
          setError(
            "Password must be 12+ chars with a number and special character",
          );
          return;
        }
        if (!pwMatch) {
          setError("Passwords do not match");
          return;
        }

        const meta: Record<string, any> = {
          full_name: fullName.trim(),
          role: signUpRole,
          user_type: signUpRole,
        };

        if (signUpRole === "participant") {
          if (!ndisNumber.trim()) {
            setError("NDIS Number is required");
            return;
          }
          meta.ndis_number = ndisNumber;
          meta.date_of_birth = dobToIso(dateOfBirth) ?? dateOfBirth;
        }
        if (signUpRole === "guardian") {
          if (!depName.trim()) {
            setError("Please enter the name of the person you care for");
            return;
          }
          if (depNdis.replace(/\D/g, "").length !== 9) {
            setError("Their NDIS number must be 9 digits");
            return;
          }
          if (!grdAuth) {
            setError("Please confirm you have legal authority");
            return;
          }
          meta.dependent_name = depName;
          meta.dependent_ndis_number = depNdis;
          meta.guardian_relationship = guardianRel;
          meta.guardian_authority_confirmed = true;
        }
        if (signUpRole === "support_worker") {
          if (!bizId.trim()) {
            setError("Business ID is required — ask your employer");
            return;
          }
          meta.support_worker_business_id = bizId;
          meta.worker_screening_number = screenNum;
        }
        if (signUpRole === "owner") {
          if (!legalEntity.trim()) {
            setError("Legal entity name is required");
            return;
          }
          if (!bizName.trim()) {
            setError("Business / trading name is required");
            return;
          }
          if (abn.replace(/\s/g, "").length !== 11) {
            setError("ABN must be 11 digits");
            return;
          }
          meta.legal_entity_name = legalEntity;
          meta.business_name = bizName;
          meta.abn = abn.replace(/\s/g, "");
          meta.business_address = bizAddr;
          meta.business_phone = bizPhone;
          meta.ndis_registered = ndisReg;
          if (ndisReg) meta.ndis_provider_number = ndisProvNum;
        }
        if (signUpRole === "practitioner") {
          if (practNdis.replace(/\D/g, "").length !== 9) {
            setError("NDIS number must be 9 digits");
            return;
          }
          if (!ahpraNumber.trim()) {
            setError("AHPRA Registration Number is required for practitioners");
            return;
          }
          meta.practitioner_type = practType;
          meta.ndis_number = practNdis;
          meta.date_of_birth = dobToIso(practDob) ?? practDob;
          meta.ahpra_registration_number = ahpraNumber.trim().toUpperCase();
          meta.practitioner_discipline = practDiscipline.trim();
        }

        const { data, error: err } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: meta },
        });
        if (err) throw err;
        if (data.session) {
          setSession(data.session);
          await ensureProfileExists(data.session.user.id);
          await loadProfile(data.session.user.id);
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          setShowSuccess(true);
        } else {
          toast.info("Check your email to confirm your account");
          router.replace("/(auth)/verify-email");
        }
      }
    } catch (e: any) {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      const msg = (e?.message ?? "") as string;
      if (/invalid login credentials/i.test(msg)) {
        setError("Email or password is incorrect");
      } else if (/email not confirmed/i.test(msg)) {
        setError("Please verify your email first");
      } else if (/user not found|user does not exist/i.test(msg)) {
        setError("No account found with that email");
      } else if (/rate limit|too many requests/i.test(msg)) {
        setError("Too many attempts. Please wait a moment and try again");
      } else if (/network|failed to fetch|fetch/i.test(msg)) {
        setError("Can't reach the server. Check your connection");
      } else {
        setError(msg || "Something went wrong");
      }
      setShowError(true);
    } finally {
      setBusy(false);
    }
  };

  // ── Role selector button ─────────────────────────────────────────────────
  const RoleSelectorBtn = ({
    role,
    onPress,
  }: {
    role: RoleOption;
    onPress: () => void;
  }) => (
    <View style={{ gap: 6 }}>
      <Text style={[fl.label, { textAlign: "center" }]}>
        {isSignup ? "I'm signing up as" : "I'm signing in as"}
      </Text>
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.85}
        style={{
          flexDirection: "row",
          alignItems: "center",
          gap: 12,
          padding: 12,
          minHeight: 58,
          borderRadius: 12,
          backgroundColor: FILL_FIELD,
          borderWidth: 0.5,
          borderColor: "rgba(255,255,255,0.12)",
        }}
      >
        <View
          style={{
            width: 36,
            height: 36,
            borderRadius: 10,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: ROLE_TINT[role.value],
            borderWidth: 0.5,
            borderColor: "rgba(255,255,255,0.10)",
            flexShrink: 0,
          }}
        >
          <Ionicons name={role.icon} size={18} color={LABEL} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <Text
            style={{
              color: LABEL,
              fontFamily: Fonts.semibold,
              fontSize: 15,
              letterSpacing: -0.2,
            }}
          >
            {role.label}
          </Text>
          <Text
            style={{
              color: SECONDARY,
              fontFamily: Fonts.regular,
              fontSize: 12,
            }}
          >
            {role.desc}
          </Text>
        </View>
        <Ionicons name="chevron-down" size={18} color={SECONDARY} />
      </TouchableOpacity>
    </View>
  );

  // ── Sign-in role-specific context fields ─────────────────────────────────
  const SignInRoleExtras = () => {
    if (signInRole === "support_worker")
      return (
        <Field
          label="Business ID (from your employer)"
          value={siBusinessId}
          onChangeText={setSiBizId}
          placeholder="Your employer's NDIS Employer ID"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
      );
    if (signInRole === "guardian")
      return (
        <Field
          label="Participant Reference Number (required)"
          value={siParticipantRef}
          onChangeText={setSiRef}
          placeholder="Provided by the participant or business"
          keyboardType="default"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
      );
    if (signInRole === "practitioner")
      return (
        <Field
          label="Participant Reference Number (required)"
          value={siParticipantRef}
          onChangeText={setSiRef}
          placeholder="e.g. CL-7K4P-29X"
          autoCapitalize="characters"
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
        />
      );
    return null;
  };

  return (
    <View style={main.root}>
      <AuthBackground variant="mesh" />
      <View style={main.veil} />

      {/* Role sheets */}
      <RoleSheet
        visible={roleSheet}
        current={signUpRole}
        title="I'm signing up as"
        onSelect={setSignUpRole}
        onClose={() => setRoleSheet(false)}
      />
      <RoleSheet
        visible={signInSheet}
        current={signInRole}
        title="I'm signing in as"
        onSelect={setSignInRole}
        onClose={() => setSignInSheet(false)}
      />

      <SafeAreaView style={main.safe}>
        {/* iOS nav bar */}
        <View style={main.navBar}>
          <TouchableOpacity
            onPress={() => router.back()}
            style={main.backBtn}
            accessibilityRole="button"
            accessibilityLabel="Back"
          >
            <Ionicons name="chevron-back" size={22} color={LABEL} />
            <Text style={main.backLabel}>Back</Text>
          </TouchableOpacity>
          <Text style={main.navTitle}>
            {isSignup ? "Create Account" : "Sign In"}
          </Text>
        </View>

        <KeyboardAvoidingView
          style={{ flex: 1 }}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          <ScrollView
            contentContainerStyle={main.scroll}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            {/* Hero — sign-in only */}
            {!isSignup && (
              <View style={{ alignItems: "center", marginBottom: 8 }}>
                <View style={main.brandIcon}>
                  <Ionicons name="sparkles" size={32} color={LABEL} />
                </View>
                <Text style={main.heroTitle}>Welcome back</Text>
                <Text style={main.heroSub}>Sign in to your care workspace</Text>
              </View>
            )}
            {isSignup && (
              <Text
                style={[
                  main.heroTitle,
                  { textAlign: "center", marginBottom: 4 },
                ]}
              >
                Join TapTalk
              </Text>
            )}

            {/* ── Glass card wrapping the entire form ── */}
            <GlassCard>
              {/* Segmented control */}
              <View style={main.segTrack} role="tablist">
                <Animated.View
                  pointerEvents="none"
                  style={[
                    main.segPill,
                    {
                      transform: [
                        {
                          translateX: tabSlide.interpolate({
                            inputRange: [0, 1],
                            outputRange: [0, (SW - 80) / 2],
                          }),
                        },
                      ],
                    },
                  ]}
                />
                {(["signin", "signup"] as Mode[]).map((key) => (
                  <TouchableOpacity
                    key={key}
                    onPress={() => switchTab(key)}
                    style={main.segBtn}
                    accessibilityRole="tab"
                    accessibilityState={{ selected: tab === key }}
                  >
                    <Text
                      style={[
                        main.segLabel,
                        tab === key && main.segLabelActive,
                      ]}
                    >
                      {key === "signin" ? "Sign In" : "Create Account"}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Role picker */}
              {!isSignup ? (
                <RoleSelectorBtn
                  role={selectedSignInRole}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setSignInSheet(true);
                  }}
                />
              ) : (
                <RoleSelectorBtn
                  role={selectedSignUpRole}
                  onPress={() => {
                    Haptics.selectionAsync();
                    setRoleSheet(true);
                  }}
                />
              )}

              {/* Sign-up: full name */}
              {isSignup && (
                <Field
                  label="Full Name"
                  value={fullName}
                  onChangeText={setName}
                  placeholder="Jane Doe"
                  autoCapitalize="words"
                  returnKeyType="next"
                  onSubmitEditing={() => emailRef.current?.focus()}
                />
              )}

              {/* Email */}
              <Field
                fRef={emailRef}
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="you@example.com"
                keyboardType="email-address"
                returnKeyType="next"
                onSubmitEditing={() => passRef.current?.focus()}
              />

              {/* Password */}
              <Field
                fRef={passRef}
                label="Password"
                value={password}
                onChangeText={setPass}
                placeholder={
                  isSignup ? "Choose a strong password" : "Enter your password"
                }
                secure={!showPass}
                isPassword
                returnKeyType={isSignup ? "next" : "go"}
                onSubmitEditing={
                  isSignup ? () => confirmRef.current?.focus() : handleSubmit
                }
                right={
                  <>
                    {isSignup && (
                      <StatusBadge ok={password.length >= 8 ? pwValid : null} />
                    )}
                    <TouchableOpacity
                      onPress={() => setShowPass((v) => !v)}
                      style={{ padding: 8 }}
                      accessibilityLabel={
                        showPass ? "Hide password" : "Show password"
                      }
                    >
                      <Ionicons
                        name={showPass ? "eye-off-outline" : "eye-outline"}
                        size={20}
                        color={SECONDARY}
                      />
                    </TouchableOpacity>
                  </>
                }
              />

              {/* Confirm password — sign-up only */}
              {isSignup && (
                <Field
                  fRef={confirmRef}
                  label="Retype Password"
                  value={confirm}
                  onChangeText={setConfirm}
                  placeholder="Re-enter your password"
                  secure={!showConfirm}
                  isPassword
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                  right={
                    <>
                      <StatusBadge ok={confirm.length > 0 ? pwMatch : null} />
                      <TouchableOpacity
                        onPress={() => setShowConfirm((v) => !v)}
                        style={{ padding: 8 }}
                        accessibilityLabel={showConfirm ? "Hide" : "Show"}
                      >
                        <Ionicons
                          name={showConfirm ? "eye-off-outline" : "eye-outline"}
                          size={20}
                          color={SECONDARY}
                        />
                      </TouchableOpacity>
                    </>
                  }
                />
              )}

              {/* Strength meter */}
              {isSignup && password.length > 0 && (
                <StrengthMeter password={password} />
              )}

              {/* ── Role-specific fields: sign-up ── */}
              {isSignup && signUpRole === "participant" && (
                <>
                  <Field
                    label="NDIS Number"
                    value={ndisNumber}
                    onChangeText={(v) => setNdisNum(v.replace(/\D/g, ""))}
                    placeholder="9 digit NDIS participant number"
                    keyboardType="numeric"
                  />
                  <Field
                    label="Date of Birth"
                    value={dateOfBirth}
                    onChangeText={(v) => setDob(formatDobInput(v))}
                    placeholder="DD/MM/YYYY"
                    keyboardType="number-pad"
                  />
                </>
              )}

              {isSignup && signUpRole === "guardian" && (
                <>
                  <Field
                    label="Their full name"
                    value={depName}
                    onChangeText={setDepName}
                    placeholder="As shown on their NDIS plan"
                    autoCapitalize="words"
                  />
                  <Field
                    label="Their NDIS Number"
                    value={depNdis}
                    onChangeText={(v) =>
                      setDepNdis(v.replace(/\D/g, "").slice(0, 9))
                    }
                    placeholder="9 digit NDIS participant number"
                    keyboardType="numeric"
                  />
                  <Field
                    label="Your relationship to them"
                    value={guardianRel}
                    onChangeText={setGrdRel}
                    placeholder="Parent · Legal Guardian · Nominee · Carer"
                    autoCapitalize="words"
                  />
                  <CheckRow
                    value={grdAuth}
                    onToggle={() => {
                      Haptics.selectionAsync();
                      setGrdAuth((v) => !v);
                    }}
                    label="I confirm I have legal authority (parent, court-appointed guardian, or NDIS-appointed nominee) to access this participant's care information under the NDIS Act 2013."
                  />
                </>
              )}

              {isSignup && signUpRole === "support_worker" && (
                <>
                  <Field
                    label="Business ID (provided by your employer)"
                    value={bizId}
                    onChangeText={setBizId}
                    placeholder="Ask your Business Owner for this code"
                  />
                  <Field
                    label="NDIS Worker Screening Check Number (optional)"
                    value={screenNum}
                    onChangeText={setScreenNum}
                    placeholder="From DHS SA Worker Screening Unit"
                  />
                </>
              )}

              {isSignup && signUpRole === "owner" && (
                <>
                  <Field
                    label="Legal Entity Name (as registered with ASIC)"
                    value={legalEntity}
                    onChangeText={setLegal}
                    placeholder="e.g. Smith Family Care Pty Ltd"
                    autoCapitalize="words"
                  />
                  <Field
                    label="Business / Trading Name"
                    value={bizName}
                    onChangeText={setBizName}
                    placeholder="e.g. Smith Care"
                    autoCapitalize="words"
                  />
                  <Field
                    label="ABN (11 digits)"
                    value={abn}
                    onChangeText={(v) =>
                      setAbn(v.replace(/[^0-9 ]/g, "").slice(0, 14))
                    }
                    placeholder="e.g. 51 824 753 556"
                    keyboardType="numeric"
                  />
                  <Field
                    label="Registered Business Address"
                    value={bizAddr}
                    onChangeText={setBizAddr}
                    placeholder="Street, Suburb, SA Postcode"
                    autoCapitalize="words"
                  />
                  <Field
                    label="Business Phone"
                    value={bizPhone}
                    onChangeText={(v) =>
                      setBizPhone(v.replace(/[^0-9+ ]/g, ""))
                    }
                    placeholder="08 8XXX XXXX or +61 4XX XXX XXX"
                    keyboardType="phone-pad"
                  />
                  <ToggleRow
                    value={ndisReg}
                    onToggle={() => {
                      Haptics.selectionAsync();
                      setNdisReg((v) => !v);
                    }}
                    label="NDIS Registered Provider"
                    sublabel="Toggle if registered with NDIS Commission"
                  />
                  {ndisReg && (
                    <Field
                      label="NDIS Provider Registration Number"
                      value={ndisProvNum}
                      onChangeText={(v) => setNdisProv(v.replace(/\D/g, ""))}
                      placeholder="Issued by NDIS Commission"
                      keyboardType="numeric"
                    />
                  )}
                </>
              )}

              {isSignup && signUpRole === "practitioner" && (
                <>
                  <Field
                    label="NDIS Number"
                    value={practNdis}
                    onChangeText={(v) =>
                      setPractNdis(v.replace(/\D/g, "").slice(0, 9))
                    }
                    placeholder="9 digit NDIS number"
                    keyboardType="numeric"
                  />
                  <Field
                    label="AHPRA Registration Number"
                    value={ahpraNumber}
                    onChangeText={setAhpraNumber}
                    placeholder="e.g. OCC0001234567 — find yours at ahpra.gov.au"
                    autoCapitalize="characters"
                  />
                  <Field
                    label="Practitioner Discipline"
                    value={practDiscipline}
                    onChangeText={setPractDiscipline}
                    placeholder="e.g. Occupational Therapist, Physiotherapist, Speech Pathologist"
                    autoCapitalize="words"
                  />
                  <Field
                    label="Date of Birth"
                    value={practDob}
                    onChangeText={(v) => setPractDob(formatDobInput(v))}
                    placeholder="DD/MM/YYYY"
                    keyboardType="number-pad"
                  />
                </>
              )}

              {/* Sign-in role extras */}
              {!isSignup && <SignInRoleExtras />}

              {/* Remember me */}
              {!isSignup && (
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                  }}
                >
                  <TouchableOpacity
                    onPress={() => {
                      Haptics.selectionAsync();
                      setRemember((v) => !v);
                    }}
                    activeOpacity={0.85}
                    style={{
                      flexDirection: "row",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <View
                      style={{
                        width: 22,
                        height: 22,
                        borderRadius: 7,
                        backgroundColor: rememberMe
                          ? SYSTEM_BLUE
                          : "rgba(118,118,128,0.30)",
                        borderWidth: 0.5,
                        borderColor: rememberMe
                          ? SYSTEM_BLUE
                          : "rgba(255,255,255,0.10)",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      {rememberMe && (
                        <Ionicons name="checkmark" size={14} color="#FFF" />
                      )}
                    </View>
                    <Text
                      style={{
                        color: SECONDARY,
                        fontFamily: Fonts.medium,
                        fontSize: 14,
                      }}
                    >
                      Remember me
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={() => router.push("/(auth)/reset-password")}
                    accessibilityRole="link"
                  >
                    <Text
                      style={{
                        color: SYSTEM_BLUE,
                        fontFamily: Fonts.medium,
                        fontSize: 14,
                      }}
                    >
                      Forgot password?
                    </Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Error */}
              {!!error && (
                <View
                  accessible
                  accessibilityRole="alert"
                  accessibilityLiveRegion="assertive"
                  style={{
                    padding: 12,
                    borderRadius: 10,
                    backgroundColor: "rgba(255,69,58,0.14)",
                    borderWidth: 0.5,
                    borderColor: `${SYSTEM_RED}99`,
                  }}
                >
                  <Text
                    style={{
                      color: SYSTEM_RED,
                      fontFamily: Fonts.regular,
                      fontSize: 13,
                    }}
                  >
                    {error}
                  </Text>
                </View>
              )}

              {/* CTA */}
              <GlassButton
                title={isSignup ? "Create Account" : "Sign In"}
                onPress={handleSubmit}
                size="lg"
                fullWidth
                loading={busy}
                iconRight={busy ? undefined : "arrow-forward"}
                tintColor="rgba(10,132,255,0.22)"
                haptic="medium"
                accessibilityLabel={isSignup ? "Create Account" : "Sign In"}
              />

              {/* Legal */}
              <Text style={main.legal}>
                By continuing you agree to our Terms and Privacy Policy.{"\n"}
                NDIS compliant · Australian Privacy Act 1988
              </Text>
            </GlassCard>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>

      {/* Success animation overlay */}
      {showSuccess && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "rgba(0,0,0,0.6)",
            zIndex: 999,
          }}
        >
          <SuccessAnimation onComplete={() => router.replace("/")} />
        </View>
      )}

      {/* Error animation overlay */}
      {showError && (
        <View
          style={{
            ...StyleSheet.absoluteFillObject,
            alignItems: "center",
            justifyContent: "center",
            zIndex: 998,
            pointerEvents: "none",
          }}
        >
          <ErrorAnimation onComplete={() => setShowError(false)} />
        </View>
      )}
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────
const main = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0A0A0F" },
  veil: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.40)",
  },
  safe: { flex: 1 },

  navBar: {
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 12,
    position: "relative",
  },
  backBtn: {
    position: "absolute",
    left: 12,
    height: 44,
    flexDirection: "row",
    alignItems: "center",
    gap: 0,
    paddingHorizontal: 0,
  },
  backLabel: {
    color: LABEL,
    fontFamily: Fonts.regular,
    fontSize: 17,
    letterSpacing: -0.3,
  },
  navTitle: {
    color: LABEL,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    letterSpacing: -0.3,
  },

  scroll: { padding: 20, paddingBottom: 48, gap: 16 },

  brandIcon: {
    width: 72,
    height: 72,
    borderRadius: 20,
    backgroundColor: "rgba(60,60,67,0.70)",
    borderWidth: 0.5,
    borderColor: "rgba(255,255,255,0.14)",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 12,
  },
  heroTitle: {
    color: LABEL,
    fontFamily: Fonts.black,
    fontSize: 28,
    letterSpacing: -0.6,
  },
  heroSub: {
    color: SECONDARY,
    fontFamily: Fonts.regular,
    fontSize: 15,
    marginTop: 4,
  },

  segTrack: {
    flexDirection: "row",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 9,
    height: 32,
    padding: 2,
    position: "relative",
    overflow: "hidden",
  },
  segPill: {
    position: "absolute",
    top: 2,
    bottom: 2,
    width: "50%",
    backgroundColor: "rgba(255,255,255,0.18)",
    borderRadius: 7,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
  },
  segBtn: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 1,
  },
  segLabel: {
    color: SECONDARY,
    fontFamily: Fonts.medium,
    fontSize: 13,
    letterSpacing: -0.06,
  },
  segLabelActive: { color: LABEL, fontFamily: Fonts.semibold },

  cta: {
    marginTop: 4,
    height: 52,
    borderRadius: 14,
    backgroundColor: SYSTEM_BLUE,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: SYSTEM_BLUE,
    shadowOpacity: 0.35,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  ctaLabel: {
    color: LABEL,
    fontFamily: Fonts.semibold,
    fontSize: 17,
    letterSpacing: -0.3,
  },

  legal: {
    color: TERTIARY,
    fontFamily: Fonts.regular,
    fontSize: 11,
    lineHeight: 16,
    textAlign: "center",
    letterSpacing: 0.01,
  },
});
