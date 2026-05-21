// Caregiver biometric unlock via expo-local-authentication.
//
// VocaLink's caregiver / settings area is protected by a numeric PIN today
// (see SecureStore key `caregiver.pin`). For users whose device supports it,
// we offer Face ID / Touch ID / Android biometrics as a faster unlock path,
// while keeping the PIN as the irrevocable fallback when biometrics fail
// repeatedly (a hard NDIS compliance requirement so a clinician with the PIN
// can always regain access).

import * as LocalAuthentication from 'expo-local-authentication';
import { Platform } from 'react-native';

export interface BiometricCapability {
  available: boolean;
  enrolled: boolean;
  types: LocalAuthentication.AuthenticationType[];
  faceId: boolean;
  touchId: boolean;
  iris: boolean;
}

export async function getBiometricCapability(): Promise<BiometricCapability> {
  if (Platform.OS === 'web') {
    return { available: false, enrolled: false, types: [], faceId: false, touchId: false, iris: false };
  }
  const [hasHardware, enrolled, types] = await Promise.all([
    LocalAuthentication.hasHardwareAsync(),
    LocalAuthentication.isEnrolledAsync(),
    LocalAuthentication.supportedAuthenticationTypesAsync(),
  ]);
  return {
    available: hasHardware,
    enrolled,
    types,
    faceId: types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION),
    touchId: types.includes(LocalAuthentication.AuthenticationType.FINGERPRINT),
    iris: types.includes(LocalAuthentication.AuthenticationType.IRIS),
  };
}

export async function authenticateCaregiver(prompt = 'Unlock caregiver settings'): Promise<{
  success: boolean;
  cancelled: boolean;
  error?: string;
}> {
  if (Platform.OS === 'web') {
    return { success: false, cancelled: true };
  }
  const cap = await getBiometricCapability();
  if (!cap.available || !cap.enrolled) {
    return { success: false, cancelled: false, error: 'Biometrics not set up on this device.' };
  }
  const result = await LocalAuthentication.authenticateAsync({
    promptMessage: prompt,
    fallbackLabel: 'Use PIN instead',
    disableDeviceFallback: false,
    cancelLabel: 'Cancel',
  });
  if (result.success) return { success: true, cancelled: false };
  if (result.error === 'user_cancel' || result.error === 'system_cancel') {
    return { success: false, cancelled: true };
  }
  return { success: false, cancelled: false, error: result.error ?? 'Authentication failed' };
}

export function describeBiometric(cap: BiometricCapability): string {
  if (cap.faceId) return Platform.OS === 'ios' ? 'Face ID' : 'Face Unlock';
  if (cap.touchId) return Platform.OS === 'ios' ? 'Touch ID' : 'Fingerprint';
  if (cap.iris) return 'Iris';
  return 'Biometrics';
}
