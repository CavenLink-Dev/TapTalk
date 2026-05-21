declare module 'react-native-purchases' {
  export type CustomerInfo = {
    entitlements: { active: Record<string, unknown>; all?: Record<string, unknown> };
    activeSubscriptions?: string[];
    allPurchasedProductIdentifiers?: string[];
    latestExpirationDate?: string | null;
    originalAppUserId?: string;
    requestDate?: string;
  };

  export type PurchasesPackage = {
    identifier: string;
    packageType?: string;
    product: { priceString?: string; title?: string; description?: string };
  };

  export type PurchasesOffering = {
    identifier: string;
    availablePackages: PurchasesPackage[];
    current?: PurchasesOffering | null;
  };

  export const LOG_LEVEL: {
    DEBUG: string;
    ERROR: string;
    INFO: string;
    VERBOSE: string;
    WARN: string;
  };

  const Purchases: {
    setLogLevel(level: string): void;
    configure(options: { apiKey: string; appUserID?: string | null }): void;
    logIn(appUserID: string): Promise<unknown>;
    logOut(): Promise<unknown>;
    getCustomerInfo(): Promise<CustomerInfo>;
    getOfferings(): Promise<{ current: PurchasesOffering | null; all: Record<string, PurchasesOffering> }>;
    purchasePackage(pkg: PurchasesPackage): Promise<{ customerInfo: CustomerInfo }>;
    restorePurchases(): Promise<CustomerInfo>;
    addCustomerInfoUpdateListener(callback: (info: CustomerInfo) => void): void;
    removeCustomerInfoUpdateListener(callback: (info: CustomerInfo) => void): void;
  };

  export default Purchases;
}

declare module 'react-native-purchases-ui' {
  import type { ComponentType } from 'react';

  export const Offerings: ComponentType<any>;
  export const PurchaseButton: ComponentType<any>;
  export const Paywall: ComponentType<any>;
  export const CustomerCenterView: ComponentType<any>;
  export const PAYWALL_RESULT: Record<string, string>;
  export function presentPaywall(options?: unknown): Promise<string>;
  export function presentPaywallIfNeeded(options?: unknown): Promise<string>;
  export function presentCustomerCenter(options?: unknown): Promise<unknown>;
}
