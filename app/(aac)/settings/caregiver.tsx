import React, { useMemo, useState } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  ScrollView, TextInput, Switch, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as SecureStore from 'expo-secure-store';
import { Spacing, FontSize, Fonts, Radius, MIN_TOUCH_TARGET, MaxFontScale } from '@/constants/theme';
import { Ionicons } from '@expo/vector-icons';
import NavBar from '@/components/NavBar';
import { toast } from '@/lib/toast';
import { useTheme } from '@/lib/theme';
import { authenticateCaregiver, describeBiometric, getBiometricCapability, type BiometricCapability } from '@/lib/biometric';
import { supabase } from '@/lib/supabase';
import { useAppStore } from '@/store/appStore';

// #6 Client Mode Toggle — inline component using PIN auth to lock/unlock
function ClientModeToggle() {
  const { colors } = useTheme();
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const setCaregiverLocked = useAppStore((s) => s.setCaregiverLocked);

  const handleToggle = async (value: boolean) => {
    if (value) {
      // Locking: no auth needed — carer is already authenticated to be in this screen
      setCaregiverLocked(true);
      toast.success('Client Mode enabled', { description: 'Edit controls are now hidden.' });
    } else {
      // Unlocking: require PIN/biometric
      const result = await authenticateCaregiver('Unlock Client Mode');
      if (result.success) {
        setCaregiverLocked(false);
        toast.success('Client Mode disabled', { description: 'Edit controls restored.' });
      } else if (!result.cancelled) {
        toast.error('Authentication failed', { description: result.error ?? 'Try again.' });
      }
    }
  };

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8 }}>
      <Text style={{ fontFamily: Fonts.semibold, fontSize: FontSize.md, color: colors.text }}>
        {caregiverLocked ? 'Client Mode is ON' : 'Client Mode is OFF'}
      </Text>
      <Switch
        value={caregiverLocked}
        onValueChange={handleToggle}
        trackColor={{ false: colors.border, true: colors.primary }}
        thumbColor={colors.white}
        ios_backgroundColor={colors.border}
        accessibilityRole="switch"
        accessibilityLabel="Client mode"
        accessibilityHint={caregiverLocked ? 'Requires PIN to disable' : 'Hides edit controls'}
        accessibilityState={{ checked: caregiverLocked }}
      />
    </View>
  );
}

const CAREGIVER_PIN_KEY = 'vocalink_caregiver_pin';
const CAREGIVER_ENABLED_KEY = 'vocalink_caregiver_enabled';
const CAREGIVER_BIOMETRIC_KEY = 'vocalink_caregiver_biometric';

const getStoredItem = (key: string) => (
  Platform.OS === 'web'
    ? Promise.resolve(globalThis.localStorage?.getItem(key) ?? null)
    : SecureStore.getItemAsync(key)
);

const setStoredItem = (key: string, value: string) => (
  Platform.OS === 'web'
    ? Promise.resolve(globalThis.localStorage?.setItem(key, value))
    : SecureStore.setItemAsync(key, value)
);

const deleteStoredItem = (key: string) => (
  Platform.OS === 'web'
    ? Promise.resolve(globalThis.localStorage?.removeItem(key))
    : SecureStore.deleteItemAsync(key)
);

export default function CaregiverSettingsScreen() {
  const styles = useStyles();

  const { colors } = useTheme();
  const themed = useMemo(() => StyleSheet.create({
    container: { backgroundColor: colors.background },
    title: { color: colors.text },
    statusCard: { backgroundColor: colors.surface, borderColor: colors.border },
    statusTitle: { color: colors.text },
    statusDesc: { color: colors.textSecondary },
    formLabel: { color: colors.textSecondary },
    pinInput: { borderColor: colors.primary, color: colors.text },
    primaryBtn: { backgroundColor: colors.primary },
    primaryBtnText: { color: colors.white },
    secondaryBtn: { borderColor: colors.border },
    secondaryBtnText: { color: colors.textSecondary },
    dangerBtn: { borderColor: colors.emergency },
    dangerBtnText: { color: colors.emergency },
    cancelBtn: { borderColor: colors.border },
    cancelBtnText: { color: colors.textSecondary },
    infoBox: { backgroundColor: colors.primaryLight },
    infoTitle: { color: colors.primaryDark },
    infoText: { color: colors.primaryDark },
  }), [colors]);
  const [enabled, setEnabled] = useState(false);
  const [pin, setPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [currentPin, setCurrentPin] = useState('');
  const [mode, setMode] = useState<'view' | 'set' | 'disable'>('view');
  const [biometricCap, setBiometricCap] = useState<BiometricCapability | null>(null);
  const [biometricEnabled, setBiometricEnabled] = useState(false);
  const session = useAppStore((s) => s.session);

  React.useEffect(() => {
    (async () => {
      const [e, b, cap] = await Promise.all([
        getStoredItem(CAREGIVER_ENABLED_KEY),
        getStoredItem(CAREGIVER_BIOMETRIC_KEY),
        getBiometricCapability(),
      ]);
      setEnabled(e === 'true');
      setBiometricEnabled(b === 'true');
      setBiometricCap(cap);
    })();
  }, []);

  const toggleBiometric = async (value: boolean) => {
    if (value) {
      const result = await authenticateCaregiver('Enable biometric unlock');
      if (!result.success) {
        if (!result.cancelled) toast.error('Biometrics', { description: result.error ?? 'Authentication failed' });
        return;
      }
    }
    await setStoredItem(CAREGIVER_BIOMETRIC_KEY, value ? 'true' : 'false');
    setBiometricEnabled(value);
    if (session?.user.id) {
      await supabase.from('biometric_settings').upsert({
        user_id: session.user.id,
        caregiver_unlock_enabled: value,
        last_unlock_at: value ? new Date().toISOString() : null,
        last_unlock_platform: Platform.OS,
        updated_at: new Date().toISOString(),
      }, { onConflict: 'user_id' });
    }
  };

  const setPinHandler = async () => {
    if (pin.length < 4) {
      toast.error('Too short', { description: 'PIN must be at least 4 digits.' });
      return;
    }
    if (pin !== confirmPin) {
      toast.error('Mismatch', { description: 'PINs do not match. Please try again.' });
      return;
    }
    await setStoredItem(CAREGIVER_PIN_KEY, pin);
    await setStoredItem(CAREGIVER_ENABLED_KEY, 'true');
    setEnabled(true);
    setPin('');
    setConfirmPin('');
    setMode('view');
    toast.success('Caregiver Mode Enabled', { description: 'PIN has been set. Settings are now locked.' });
  };

  const disablePinHandler = async () => {
    const storedPin = await getStoredItem(CAREGIVER_PIN_KEY);
    if (currentPin !== storedPin) {
      toast.error('Incorrect PIN', { description: 'The PIN you entered is incorrect.' });
      setCurrentPin('');
      return;
    }
    await deleteStoredItem(CAREGIVER_PIN_KEY);
    await setStoredItem(CAREGIVER_ENABLED_KEY, 'false');
    setEnabled(false);
    setCurrentPin('');
    setMode('view');
    toast.success('Caregiver Mode Disabled', { description: 'PIN lock has been removed.' });
  };

  return (
    <SafeAreaView style={[styles.container, themed.container]} edges={['bottom', 'left', 'right']}>
      <NavBar title="Caregiver Mode" />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 140 }}>
        <Text style={[styles.title, themed.title]} accessibilityRole="header"
            maxFontSizeMultiplier={MaxFontScale.body}
          >Caregiver Mode</Text>

        {/* Status card */}
        <View style={[styles.statusCard, themed.statusCard]}>
          <Ionicons
            name={enabled ? 'lock-closed' : 'lock-open'}
            size={32}
            color={enabled ? colors.success : colors.warning}
          />
          <View style={styles.statusInfo}>
            <Text style={[styles.statusTitle, themed.statusTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >{enabled ? 'Caregiver Mode is ON' : 'Caregiver Mode is OFF'}</Text>
            <Text style={[styles.statusDesc, themed.statusDesc]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
              {enabled
                ? 'Settings are protected by PIN. Caregivers need the PIN to change settings.'
                : 'Anyone can change settings. Enable to require a PIN.'}
            </Text>
          </View>
        </View>

        {/* Action buttons */}
        {mode === 'view' && (
          <View style={styles.section}>
            {!enabled ? (
              <TouchableOpacity
                style={[styles.primaryBtn, themed.primaryBtn]}
                onPress={() => setMode('set')}
                accessibilityRole="button"
                accessibilityLabel="Set caregiver PIN"
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                  <Ionicons name="lock-closed" size={18} color={colors.white} />
                  <Text style={[styles.primaryBtnText, themed.primaryBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Set PIN & Enable</Text>
                </View>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  style={[styles.secondaryBtn, themed.secondaryBtn]}
                  onPress={() => setMode('set')}
                  accessibilityRole="button"
                  accessibilityLabel="Change PIN"
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <Ionicons name="refresh" size={18} color={colors.primary} />
                    <Text style={[styles.secondaryBtnText, themed.secondaryBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Change PIN</Text>
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.secondaryBtn, themed.secondaryBtn, styles.dangerBtn, themed.dangerBtn]}
                  onPress={() => setMode('disable')}
                  accessibilityRole="button"
                  accessibilityLabel="Disable caregiver mode"
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <Ionicons name="lock-open" size={18} color={colors.danger} />
                    <Text style={[styles.dangerBtnText, themed.dangerBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Disable PIN Lock</Text>
                  </View>
                </TouchableOpacity>

                {biometricCap?.available && biometricCap.enrolled && (
                  <View
                    style={[styles.statusCard, themed.statusCard, { marginTop: Spacing.md, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }]}
                    accessibilityRole="switch"
                    accessibilityState={{ checked: biometricEnabled }}
                  >
                    <View style={{ flex: 1, marginRight: Spacing.md }}>
                      <Text style={[styles.statusTitle, themed.statusTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                        Unlock with {describeBiometric(biometricCap)}
                      </Text>
                      <Text style={[styles.statusDesc, themed.statusDesc]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
                        Use {describeBiometric(biometricCap)} as a faster alternative to the PIN. The PIN remains as a fallback.
                      </Text>
                    </View>
                    <Switch
                      value={biometricEnabled}
                      onValueChange={toggleBiometric}
                      trackColor={{ false: colors.border, true: colors.primary }}
                      thumbColor="#fff"
                      ios_backgroundColor={colors.border}
                    />
                  </View>
                )}
              </>
            )}
          </View>
        )}

        {/* Set PIN form */}
        {mode === 'set' && (
          <View style={styles.section}>
            <Text style={[styles.formLabel, themed.formLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >New PIN (4-8 digits)</Text>
            <TextInput
              style={[styles.pinInput, themed.pinInput]}
              value={pin}
              onChangeText={setPin}
              keyboardType="number-pad"
              maxLength={8}
              secureTextEntry
              placeholder="••••"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Enter new PIN"
            />
            <Text style={[styles.formLabel, themed.formLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Confirm PIN</Text>
            <TextInput
              style={[styles.pinInput, themed.pinInput]}
              value={confirmPin}
              onChangeText={setConfirmPin}
              keyboardType="number-pad"
              maxLength={8}
              secureTextEntry
              placeholder="••••"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Confirm new PIN"
            />
            <View style={styles.formActions}>
              <TouchableOpacity style={[styles.cancelBtn, themed.cancelBtn]} onPress={() => { setPin(''); setConfirmPin(''); setMode('view'); }}>
                <Text style={[styles.cancelBtnText, themed.cancelBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, themed.primaryBtn, { flex: 1 }]} onPress={setPinHandler}>
                <Text style={[styles.primaryBtnText, themed.primaryBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Save PIN</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Disable form */}
        {mode === 'disable' && (
          <View style={styles.section}>
            <Text style={[styles.formLabel, themed.formLabel]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Enter current PIN to disable</Text>
            <TextInput
              style={[styles.pinInput, themed.pinInput]}
              value={currentPin}
              onChangeText={setCurrentPin}
              keyboardType="number-pad"
              maxLength={8}
              secureTextEntry
              placeholder="••••"
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Enter current PIN"
            />
            <View style={styles.formActions}>
              <TouchableOpacity style={[styles.cancelBtn, themed.cancelBtn]} onPress={() => { setCurrentPin(''); setMode('view'); }}>
                <Text style={[styles.cancelBtnText, themed.cancelBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.primaryBtn, themed.primaryBtn, { flex: 1, backgroundColor: colors.emergency }]} onPress={disablePinHandler}>
                <Text style={[styles.primaryBtnText, themed.primaryBtnText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >Disable</Text>
              </TouchableOpacity>
            </View>
          </View>
        )}

        {/* Info */}
        <View style={[styles.infoBox, themed.infoBox]}>
          <View style={styles.infoTitleRow}>
            <Ionicons name="information-circle" size={18} color={colors.primaryDark} />
            <Text style={[styles.infoTitle, themed.infoTitle]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >About Caregiver Mode</Text>
          </View>
          <Text style={[styles.infoText, themed.infoText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Caregiver Mode lets support workers and caregivers protect settings from accidental changes. The PIN is stored securely on this device only.
          </Text>
          <Text style={[styles.infoText, themed.infoText]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            Participants always retain full communication access - the PIN only locks settings.
          </Text>
        </View>

        {/* #6 Client Mode Toggle — hides FAB + edit controls for clean client view */}
        {enabled && (
          <View style={[styles.infoBox, themed.infoBox, { backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border }]}>
            <View style={styles.infoTitleRow}>
              <Ionicons name="shield-checkmark" size={18} color={colors.primary} />
              <Text style={[styles.infoTitle, { color: colors.text }]}
                maxFontSizeMultiplier={MaxFontScale.body}
              >Client Mode</Text>
            </View>
            <Text style={[styles.infoText, { color: colors.textSecondary }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Hides the add / edit buttons so clients see a clean communication board. The carer’s PIN is required to turn this off.
            </Text>
            <ClientModeToggle />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

function useStyles() {
  const { colors } = useTheme();
  return React.useMemo(() => StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  title: { fontSize: FontSize.xxl, fontFamily: Fonts.heavy, color: colors.text, paddingHorizontal: Spacing.md, paddingTop: Spacing.sm, paddingBottom: Spacing.sm },
  statusCard: { flexDirection: 'row', backgroundColor: colors.surface, margin: Spacing.md, borderRadius: Radius.lg, padding: Spacing.md, borderWidth: 1, borderColor: colors.border, gap: Spacing.md, alignItems: 'flex-start' },
  statusIcon: { fontSize: 36 },
  statusInfo: { flex: 1 },
  statusTitle: { fontSize: FontSize.lg, fontFamily: Fonts.bold, color: colors.text, marginBottom: 4 },
  statusDesc: { fontSize: FontSize.sm, color: colors.textSecondary, lineHeight: 20 },
  section: { padding: Spacing.md, gap: Spacing.sm },
  formLabel: { fontSize: FontSize.sm, fontFamily: Fonts.bold, color: colors.textSecondary },
  pinInput: { borderWidth: 2, borderColor: colors.primary, borderRadius: Radius.md, padding: Spacing.md, fontSize: FontSize.xl, letterSpacing: 8, color: colors.text, minHeight: MIN_TOUCH_TARGET + 4, textAlign: 'center' },
  formActions: { flexDirection: 'row', gap: Spacing.sm },
  primaryBtn: { backgroundColor: colors.primary, borderRadius: Radius.lg, minHeight: MIN_TOUCH_TARGET + 4, justifyContent: 'center', alignItems: 'center', paddingHorizontal: Spacing.md },
  primaryBtnText: { color: colors.white, fontFamily: Fonts.bold, fontSize: FontSize.lg },
  secondaryBtn: { borderWidth: 2, borderColor: colors.border, borderRadius: Radius.lg, minHeight: MIN_TOUCH_TARGET + 4, justifyContent: 'center', alignItems: 'center' },
  secondaryBtnText: { fontFamily: Fonts.bold, color: colors.textSecondary, fontSize: FontSize.md },
  dangerBtn: { borderColor: colors.emergency },
  dangerBtnText: { color: colors.emergency, fontFamily: Fonts.bold, fontSize: FontSize.md },
  cancelBtn: { flex: 1, borderWidth: 2, borderColor: colors.border, borderRadius: Radius.lg, minHeight: MIN_TOUCH_TARGET + 4, justifyContent: 'center', alignItems: 'center' },
  cancelBtnText: { fontFamily: Fonts.bold, color: colors.textSecondary },
  infoBox: { backgroundColor: colors.primaryLight, margin: Spacing.md, borderRadius: Radius.lg, padding: Spacing.md, gap: Spacing.sm },
  infoTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  infoTitle: { fontSize: FontSize.md, fontFamily: Fonts.bold, color: colors.primaryDark },
  infoText: { fontSize: FontSize.sm, color: colors.primaryDark, lineHeight: 20 },
}), [colors]);
}
