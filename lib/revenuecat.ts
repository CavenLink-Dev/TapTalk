/**
 * lib/revenuecat.ts
 *
 * RevenueCat integration for VocaLink.
 *
 * Products configured in RevenueCat dashboard:
 *   - monthly   (PACKAGE_TYPE.MONTHLY)
 *   - yearly    (PACKAGE_TYPE.ANNUAL)
 *   - lifetime  (PACKAGE_TYPE.LIFETIME)
 *
 * Entitlement: "VocaLink Pro"
 */

import Purchases, {
  type CustomerInfo,
  type PurchasesPackage,
  LOG_LEVEL,
} from "react-native-purchases";
import {
  hasActiveEntitlement,
  selectRevenueCatApiKey,
} from "@/lib/services/revenuecat-entitlements";
import { Platform } from "react-native";

// ─── Constants ────────────────────────────────────────────────────────────────

/** RevenueCat entitlement identifier — must match the dashboard exactly. */
export const ENTITLEMENT_PRO = "VocaLink Pro";

/** RevenueCat package identifiers — must match the dashboard exactly. */
export const PRODUCT_IDS = {
  monthly: "monthly",
  yearly: "yearly",
  lifetime: "lifetime",
} as const;

// Public RevenueCat API keys (non-secret — safe in the bundle).
// Set in .env / EAS; test keys are the RevenueCat dashboard defaults.
const IOS_KEY =
  process.env.EXPO_PUBLIC_REVENUECAT_IOS_KEY ??
  "test_CqPxWfIsEWWuhwBmAaegiIbKksq";
const ANDROID_KEY =
  process.env.EXPO_PUBLIC_REVENUECAT_ANDROID_KEY ??
  "test_CqPxWfIsEWWuhwBmAaegiIbKksq";

// ─── Initialise ───────────────────────────────────────────────────────────────

/** Guards against calling Purchases.configure() more than once per process. */
let _rcConfigured = false;

/**
 * Call ONCE at app launch (no userId = anonymous).
 * When a user signs in, call again with their userId — it will skip
 * configure() and only call logIn() so the user ID is linked correctly.
 *
 * Flow:
 *   App launch  → configureRevenueCat()           ← anonymous, SDK ready
 *   User log-in → configureRevenueCat(userId)     ← logIn() only, no re-init
 *   User log-out → logOutRevenueCat()             ← reverts to anonymous
 *
 * @param userId  Supabase user UUID — links purchases to the account.
 *                Omit for guest / unauthenticated users.
 */
export async function configureRevenueCat(userId?: string): Promise<void> {
  const apiKey = selectRevenueCatApiKey(
    Platform.OS === "android" ? "android" : "ios",
    IOS_KEY,
    ANDROID_KEY,
  );

  if (!_rcConfigured) {
    Purchases.setLogLevel(__DEV__ ? LOG_LEVEL.DEBUG : LOG_LEVEL.ERROR);
    // Configure with the userId if known immediately; otherwise anonymous (null).
    Purchases.configure({ apiKey, appUserID: userId ?? null });
    _rcConfigured = true;
  }

  // If a userId is now available, link it. This is a no-op if the SDK was
  // already configured with the same user.
  if (userId) {
    try {
      await Purchases.logIn(userId);
    } catch (e) {
      if (__DEV__) console.warn("[RevenueCat] logIn error:", e);
    }
  }
}

// ─── Entitlement helpers ──────────────────────────────────────────────────────

/** Returns true when customerInfo carries an active VocaLink Pro entitlement. */
export function isPremiumFromInfo(info: CustomerInfo): boolean {
  return hasActiveEntitlement(info.entitlements.active, ENTITLEMENT_PRO);
}

/**
 * Fetches fresh CustomerInfo from RevenueCat and returns the premium status.
 * Throws on network / SDK errors — callers should handle gracefully.
 */
export async function checkIsPremium(): Promise<{
  isPremium: boolean;
  customerInfo: CustomerInfo;
}> {
  const customerInfo = await Purchases.getCustomerInfo();
  return { isPremium: isPremiumFromInfo(customerInfo), customerInfo };
}

// ─── Offerings ────────────────────────────────────────────────────────────────

/**
 * Returns the current RevenueCat offering containing monthly / yearly /
 * lifetime packages.  Returns null when the store is unavailable.
 */
export async function fetchCurrentOffering() {
  try {
    const offerings = await Purchases.getOfferings();
    return offerings.current ?? null;
  } catch (e) {
    if (__DEV__) console.warn("[RevenueCat] fetchOffering error:", e);
    return null;
  }
}

/**
 * Find a specific package within the current offering by its identifier.
 */
export async function getPackage(
  packageId: string,
): Promise<PurchasesPackage | null> {
  const offering = await fetchCurrentOffering();
  if (!offering) return null;
  return (
    offering.availablePackages.find((p) => p.identifier === packageId) ?? null
  );
}

// ─── Purchase ─────────────────────────────────────────────────────────────────

export interface PurchaseResult {
  success: boolean;
  isPremium: boolean;
  customerInfo?: CustomerInfo;
  errorMessage?: string;
  /** True when the user dismissed the payment sheet — skip error toast. */
  cancelled?: boolean;
}

/** Purchase a RevenueCat package. Handles user-cancel gracefully. */
export async function purchasePackage(
  pkg: PurchasesPackage,
): Promise<PurchaseResult> {
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return {
      success: true,
      isPremium: isPremiumFromInfo(customerInfo),
      customerInfo,
    };
  } catch (e: unknown) {
    const rcError = e as { userCancelled?: boolean; message?: string };
    if (rcError.userCancelled) {
      return { success: false, isPremium: false, cancelled: true };
    }
    return {
      success: false,
      isPremium: false,
      errorMessage: rcError.message ?? "Purchase failed. Please try again.",
    };
  }
}

// ─── Restore ──────────────────────────────────────────────────────────────────

export interface RestoreResult {
  success: boolean;
  isPremium: boolean;
  customerInfo?: CustomerInfo;
  errorMessage?: string;
}

/** Restore previous purchases. Required by App Store guidelines. */
export async function restorePurchases(): Promise<RestoreResult> {
  try {
    const customerInfo = await Purchases.restorePurchases();
    return {
      success: true,
      isPremium: isPremiumFromInfo(customerInfo),
      customerInfo,
    };
  } catch (e: unknown) {
    const err = e as { message?: string };
    return {
      success: false,
      isPremium: false,
      errorMessage: err.message ?? "Restore failed. Please try again.",
    };
  }
}

// ─── Listener ─────────────────────────────────────────────────────────────────

/**
 * Subscribe to real-time CustomerInfo updates (subscription renewal, dashboard
 * grant, etc.).  Returns an unsubscribe function — call it on unmount.
 */
export function addCustomerInfoListener(
  callback: (info: CustomerInfo) => void,
): () => void {
  Purchases.addCustomerInfoUpdateListener(callback);
  return () => Purchases.removeCustomerInfoUpdateListener(callback);
}

// ─── Sign-out ─────────────────────────────────────────────────────────────────

/**
 * Reset RevenueCat to anonymous ID on sign-out so the next user starts fresh.
 * Does NOT reset _rcConfigured — configure() stays called; only the user
 * identity is reset to anonymous via logOut().
 */
export async function logOutRevenueCat(): Promise<void> {
  try {
    await Purchases.logOut();
  } catch (e) {
    if (__DEV__) console.warn("[RevenueCat] logOut error:", e);
  }
}
