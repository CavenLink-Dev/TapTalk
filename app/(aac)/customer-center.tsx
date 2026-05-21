/**
 * app/(aac)/customer-center.tsx
 *
 * RevenueCat Customer Center — lets subscribers manage their subscription,
 * request refunds (iOS), cancel, and contact support.
 *
 * Rendered as an embedded RevenueCatUI.CustomerCenterView so it integrates
 * with the app's navigation rather than showing a separate modal.
 *
 * This screen is linked from:
 *   - app/(aac)/paywall.tsx  ("Manage Subscription" for premium users)
 *   - app/(aac)/settings/index.tsx  ("Subscription" row)
 */

import React from "react";
import { StyleSheet, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { router } from "expo-router";
import RevenueCatUI from "react-native-purchases-ui";

import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import NavBar from "@/components/NavBar";
import { toast } from "@/lib/toast";
import { ENTITLEMENT_PRO } from "@/lib/revenuecat";

type CustomerCenterInfo = {
  entitlements: { active: Record<string, unknown> };
};

export default function CustomerCenterScreen() {
  const { colors } = useTheme();
  const refreshPremium = useAppStore((s) => s.refreshPremium);

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: colors.background }]} edges={['bottom', 'left', 'right']}>
      <NavBar title="Manage Subscription" onBack={() => router.back()} />
      <View style={styles.container}>
        <RevenueCatUI.CustomerCenterView
          style={styles.view}
          onDismiss={() => router.back()}
          onRestoreCompleted={async ({ customerInfo }: { customerInfo: CustomerCenterInfo }) => {
            await refreshPremium();
            if (customerInfo.entitlements.active[ENTITLEMENT_PRO]) {
              toast.success("Purchases restored", {
                description: "TapTalk Pro is active.",
              });
            }
          }}
          onRestoreFailed={({ error }: { error: Error }) => {
            toast.error("Restore failed", { description: error.message });
          }}
          shouldShowCloseButton={false}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  container: { flex: 1 },
  view: { flex: 1 },
});
