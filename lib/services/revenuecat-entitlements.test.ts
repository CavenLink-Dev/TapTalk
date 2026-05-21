import { describe, expect, it } from "vitest";

import {
  hasActiveEntitlement,
  selectRevenueCatApiKey,
} from "./revenuecat-entitlements";

describe("revenuecat entitlement helpers", () => {
  it("selects platform-specific API key", () => {
    expect(selectRevenueCatApiKey("ios", "ios_key", "android_key")).toBe(
      "ios_key",
    );
    expect(selectRevenueCatApiKey("android", "ios_key", "android_key")).toBe(
      "android_key",
    );
  });

  it("resolves entitlement activity correctly", () => {
    expect(
      hasActiveEntitlement({ "TapTalk Pro": { id: "ent1" } }, "TapTalk Pro"),
    ).toBe(true);
    expect(
      hasActiveEntitlement({ other: { id: "ent2" } }, "TapTalk Pro"),
    ).toBe(false);
    expect(hasActiveEntitlement(undefined, "TapTalk Pro")).toBe(false);
  });
});
