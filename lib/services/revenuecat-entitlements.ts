export function selectRevenueCatApiKey(
  platform: "ios" | "android",
  iosKey: string,
  androidKey: string,
): string {
  return platform === "android" ? androidKey : iosKey;
}

export function hasActiveEntitlement(
  activeEntitlements: Record<string, unknown> | undefined,
  entitlementId: string,
): boolean {
  if (!activeEntitlements) return false;
  return Boolean(activeEntitlements[entitlementId]);
}
