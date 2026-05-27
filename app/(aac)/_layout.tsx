/**
 * TapTalk — AAC Surface Layout
 * Shown for roles: participant, guardian
 * iOS native tab bar with 5 tabs.
 */
import EmailVerificationBanner from "@/components/EmailVerificationBanner";
import { Duration, Spring } from "@/constants/motion";
import { Fonts } from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { recordRoute } from "@/lib/navigationHistory";
import { useTheme } from "@/lib/theme";
import { ensureVocabPackReady } from "@/lib/vocab/vocab-pack";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { BlurView } from "expo-blur";
import Constants from "expo-constants";
import { Redirect, Tabs, usePathname } from "expo-router";
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  Animated,
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WhatsNewModal } from "./whatsNew";

type TabDef = {
  name: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
  accessLabel: string;
};

const BASE_TABS: TabDef[] = [
  {
    name: "index",
    label: "Talk",
    icon: "chatbubble-outline",
    iconFilled: "chatbubble",
    accessLabel: "Talk board",
  },
  {
    name: "keyboard",
    label: "Type",
    icon: "keypad-outline",
    iconFilled: "keypad",
    accessLabel: "Type words",
  },
  {
    name: "phrases",
    label: "My Words",
    icon: "star-outline",
    iconFilled: "star",
    accessLabel: "My saved phrases",
  },
  {
    name: "routine",
    label: "My Plan",
    icon: "calendar-outline",
    iconFilled: "calendar",
    accessLabel: "My daily plan",
  },
  {
    name: "more",
    label: "More",
    icon: "apps-outline",
    iconFilled: "apps",
    accessLabel: "More features",
  },
];
const PRACTITIONER_CARE_TAB: TabDef = {
  name: "care",
  label: "Care",
  icon: "briefcase-outline",
  iconFilled: "briefcase",
  accessLabel: "Practitioner care tools",
};

const TAB_INNER_H = 62;

export default function AACLayout() {
  const session = useAppStore((s) => s.session);
  const isDemo = useAppStore((s) => s.isDemo);
  const surface = useAppStore((s) => s.surface);
  const role = useAppStore((s) => s.role);
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const insets = useSafeAreaInsets();
  const pathname = usePathname();
  const [showWhatsNew, setShowWhatsNew] = useState(false);
  const tabs = useMemo(
    () =>
      role === "practitioner"
        ? [...BASE_TABS, PRACTITIONER_CARE_TAB]
        : BASE_TABS,
    [role],
  );

  useEffect(() => {
    if (!caregiverLocked) return;
    const allowWhileLocked = [
      "/(aac)/",
      "/(aac)/index",
      "/(aac)/keyboard",
      "/(aac)/phrases",
      "/(aac)/routine",
      "/(aac)/more",
      "/(aac)/settings/caregiver",
      "/(aac)/settings/passcode-verify",
      "/(aac)/settings/passcode-set",
      "/(aac)/settings/passcode-forgot",
      "/(aac)/settings/passcode-otp",
      "/(aac)/settings/passcode-reset",
    ];
    const blocked =
      pathname.startsWith("/(aac)/cell-edit") ||
      pathname.startsWith("/(aac)/routine-edit") ||
      pathname.startsWith("/(aac)/plan-edit") ||
      pathname.startsWith("/(aac)/symbol-picker") ||
      pathname.startsWith("/(aac)/settings/");
    const allowed = allowWhileLocked.includes(pathname);
    // #region agent log
    fetch("http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Debug-Session-Id": "2d91c2",
      },
      body: JSON.stringify({
        sessionId: "2d91c2",
        runId: "pre-fix",
        hypothesisId: "C",
        location: "app/(aac)/_layout.tsx:lock-guard",
        message: "caregiver lock guard evaluated",
        data: {
          pathname,
          blocked,
          allowed,
          wouldRedirect: blocked && !allowed,
        },
        timestamp: Date.now(),
      }),
    }).catch(() => {});
    // #endregion
  }, [caregiverLocked, pathname]);

  if (!session && !isDemo) return <Redirect href="/(auth)/welcome" />;
  if (surface === "worker") return <Redirect href="/(worker)/" />;
  if (surface === "business") return <Redirect href="/(business)/" />;
  if (surface === "practitioner") return <Redirect href="/(practitioner)/" />;
  if (caregiverLocked) {
    const allowWhileLocked = [
      "/(aac)/",
      "/(aac)/index",
      "/(aac)/keyboard",
      "/(aac)/phrases",
      "/(aac)/routine",
      "/(aac)/more",
      "/(aac)/settings/caregiver",
      "/(aac)/settings/passcode-verify",
      "/(aac)/settings/passcode-set",
      "/(aac)/settings/passcode-forgot",
      "/(aac)/settings/passcode-otp",
      "/(aac)/settings/passcode-reset",
    ];
    const blocked =
      pathname.startsWith("/(aac)/cell-edit") ||
      pathname.startsWith("/(aac)/routine-edit") ||
      pathname.startsWith("/(aac)/plan-edit") ||
      pathname.startsWith("/(aac)/symbol-picker") ||
      pathname.startsWith("/(aac)/settings/");
    const allowed = allowWhileLocked.includes(pathname);
    if (blocked && !allowed) return <Redirect href="/(aac)/" />;
  }

  useEffect(() => {
    recordRoute(pathname);
  }, [pathname]);

  useEffect(() => {
    const checkVersion = async () => {
      try {
        const v = Constants.expoConfig?.version ?? "0.0.0";
        const seen = await AsyncStorage.getItem("lastSeenVersion");
        if (seen !== v) setShowWhatsNew(true);
      } catch {
        /* non-fatal */
      }
    };
    if (session) checkVersion();
  }, [session]);

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId) return;
    void ensureVocabPackReady({ userId });
  }, [session?.user?.id]);

  const handleWhatsNewDismiss = useCallback(async () => {
    try {
      await AsyncStorage.setItem(
        "lastSeenVersion",
        Constants.expoConfig?.version ?? "0.0.0",
      );
    } catch {
      /* non-fatal */
    }
    setShowWhatsNew(false);
  }, []);

  return (
    <View style={{ flex: 1 }}>
      <Tabs
        tabBar={(props) => <IOSTabBar {...props} insets={insets} tabs={tabs} />}
        screenOptions={{ headerShown: false }}
      >
        <Tabs.Screen name="index" />
        <Tabs.Screen name="keyboard" />
        <Tabs.Screen name="phrases" />
        <Tabs.Screen name="routine" />
        <Tabs.Screen name="more" />
        <Tabs.Screen
          name="care"
          options={{ href: role === "practitioner" ? "/(aac)/care" : null }}
        />
        <Tabs.Screen name="routine-edit" options={{ href: null }} />
        <Tabs.Screen name="plan-edit" options={{ href: null }} />
        <Tabs.Screen name="emotions" options={{ href: null }} />
        <Tabs.Screen name="emergency" options={{ href: null }} />
        <Tabs.Screen name="cell-edit" options={{ href: null }} />
        <Tabs.Screen name="symbol-picker" options={{ href: null }} />
        <Tabs.Screen name="ndis" options={{ href: null }} />
        <Tabs.Screen name="plan-management" options={{ href: null }} />
        <Tabs.Screen name="ndis-rights" options={{ href: null }} />
        <Tabs.Screen name="goal-builder" options={{ href: null }} />
        <Tabs.Screen name="support-network" options={{ href: null }} />
        <Tabs.Screen name="incidents" options={{ href: null }} />
        <Tabs.Screen name="medications" options={{ href: null }} />
        <Tabs.Screen name="venues" options={{ href: null }} />
        <Tabs.Screen name="providers" options={{ href: null }} />
        <Tabs.Screen name="reader" options={{ href: null }} />
        <Tabs.Screen name="history" options={{ href: null }} />
        <Tabs.Screen name="settings" options={{ href: null }} />
        <Tabs.Screen name="settings/boards" options={{ href: null }} />
        <Tabs.Screen name="settings/caregiver" options={{ href: null }} />
        <Tabs.Screen name="settings/display" options={{ href: null }} />
        <Tabs.Screen name="settings/privacy" options={{ href: null }} />
        <Tabs.Screen name="settings/voice" options={{ href: null }} />
        <Tabs.Screen name="settings/language" options={{ href: null }} />
        <Tabs.Screen name="settings/theme" options={{ href: null }} />
        <Tabs.Screen name="settings/data-privacy" options={{ href: null }} />
        <Tabs.Screen name="settings/passcode-set" options={{ href: null }} />
        <Tabs.Screen name="settings/passcode-verify" options={{ href: null }} />
        <Tabs.Screen name="settings/passcode-forgot" options={{ href: null }} />
        <Tabs.Screen name="settings/passcode-otp" options={{ href: null }} />
        <Tabs.Screen name="settings/passcode-reset" options={{ href: null }} />
        <Tabs.Screen name="help" options={{ href: null }} />
        <Tabs.Screen name="export" options={{ href: null }} />
        <Tabs.Screen name="paywall" options={{ href: null }} />
        <Tabs.Screen name="customer-center" options={{ href: null }} />
        <Tabs.Screen name="whatsNew" options={{ href: null }} />
        <Tabs.Screen name="notifications" options={{ href: null }} />
        <Tabs.Screen name="checkin" options={{ href: null }} />
        <Tabs.Screen name="wellbeing" options={{ href: null }} />
        <Tabs.Screen name="first-then" options={{ href: null }} />
        <Tabs.Screen name="symbol-match" options={{ href: null }} />
        <Tabs.Screen name="appointments" options={{ href: null }} />
        <Tabs.Screen name="evidence" options={{ href: null }} />
        <Tabs.Screen name="share" options={{ href: null }} />
        <Tabs.Screen name="behaviour-support" options={{ href: null }} />
        <Tabs.Screen name="complaints" options={{ href: null }} />
        <Tabs.Screen name="ndis-pricing" options={{ href: null }} />
        <Tabs.Screen name="sda" options={{ href: null }} />
        <Tabs.Screen name="service-agreements" options={{ href: null }} />
        <Tabs.Screen name="support-notes" options={{ href: null }} />
        <Tabs.Screen name="transport" options={{ href: null }} />
        <Tabs.Screen name="terms" options={{ href: null }} />
        <Tabs.Screen name="privacy-policy" options={{ href: null }} />
      </Tabs>

      <View
        style={{
          position: "absolute",
          top: insets.top + 8,
          left: 0,
          right: 0,
          zIndex: 50,
        }}
        pointerEvents="box-none"
      >
        <EmailVerificationBanner />
      </View>
      <WhatsNewModal visible={showWhatsNew} onDismiss={handleWhatsNewDismiss} />
    </View>
  );
}

function IOSTabBar({
  state,
  navigation,
  insets,
  tabs,
}: BottomTabBarProps & { tabs: TabDef[] }) {
  const reduceTransparency = useReduceTransparency();
  const useBlur = Platform.OS === "ios" && !reduceTransparency;
  const haptics = useAppHaptics();
  const { colors, scheme } = useTheme();
  const setCaregiverLocked = useAppStore((s) => s.setCaregiverLocked);
  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const safeBottom = Math.max(insets?.bottom ?? 0, 0);
  const totalH = TAB_INNER_H + safeBottom;
  const activeRouteName = state.routes[state.index]?.name;

  // Helper 11: Quick-lock via long-press on More tab
  const handleMoreLongPress = useCallback(() => {
    const next = !caregiverLocked;
    setCaregiverLocked(next);
    haptics.press();
    const { toast: toastLib } = require("@/lib/toast");
    toastLib.success(next ? "Board locked" : "Board unlocked", {
      description: next ? "Edit controls hidden" : "Edit controls restored",
    });
  }, [caregiverLocked, setCaregiverLocked, haptics]);

  return (
    <View
      style={[
        {
          width: "100%",
          height: totalH,
          backgroundColor: useBlur ? "transparent" : colors.tabBarGlass,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderTopColor: colors.separator,
        },
        Platform.OS === "ios"
          ? {
              shadowColor: "#000",
              shadowOffset: { width: 0, height: -1 },
              shadowOpacity: scheme === "dark" ? 0.45 : 0.1,
              shadowRadius: 8,
            }
          : { elevation: 16 },
      ]}
    >
      {useBlur && (
        <BlurView
          intensity={90}
          tint={
            scheme === "dark"
              ? "systemChromeMaterialDark"
              : "systemChromeMaterial"
          }
          style={StyleSheet.absoluteFill}
        />
      )}
      <View
        pointerEvents="none"
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: colors.tabBarGlass, opacity: useBlur ? 0.55 : 0 },
        ]}
      />
      <View
        style={{
          flexDirection: "row",
          height: TAB_INNER_H,
          alignItems: "stretch",
          paddingHorizontal: 6,
        }}
      >
        {tabs.map((tab) => {
          const route = state.routes.find((r) => r.name === tab.name);
          const focused =
            activeRouteName === tab.name ||
            (tab.name === "routine" &&
              (activeRouteName === "routine-edit" || activeRouteName === "plan-edit"));
          const onPress = () => {
            if (!route) return;
            const event = navigation.emit({
              type: "tabPress",
              target: route.key,
              canPreventDefault: true,
            });
            if (!focused && !event.defaultPrevented) {
              haptics.select();
              navigation.navigate(tab.name);
            }
          };
          return (
            <TabItem
              key={tab.name}
              tab={tab}
              focused={focused}
              onPress={onPress}
              onLongPress={
                tab.name === "more" ? handleMoreLongPress : undefined
              }
              colors={colors}
            />
          );
        })}
      </View>
      {safeBottom > 0 && <View style={{ height: safeBottom }} />}
    </View>
  );
}

function TabItem({
  tab,
  focused,
  onPress,
  onLongPress,
  colors,
}: {
  tab: TabDef;
  focused: boolean;
  onPress: () => void;
  onLongPress?: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
}) {
  const skipAnim = useReduceMotion();
  const iconScale = useRef(new Animated.Value(focused ? 1.04 : 0.94)).current;
  const iconLift = useRef(new Animated.Value(focused ? -2 : 0)).current;
  const dotOp = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const indicatorScaleX = useRef(new Animated.Value(focused ? 1 : 0)).current;
  const labelOp = useRef(new Animated.Value(focused ? 1 : 0.65)).current;

  useEffect(() => {
    if (skipAnim) {
      iconScale.setValue(focused ? 1.04 : 0.94);
      iconLift.setValue(focused ? -1 : 0);
      dotOp.setValue(focused ? 1 : 0);
      indicatorScaleX.setValue(focused ? 1 : 0);
      labelOp.setValue(focused ? 1 : 0.65);
      return;
    }
    Animated.parallel([
      Animated.spring(iconScale, {
        toValue: focused ? 1.04 : 0.94,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
      Animated.spring(iconLift, {
        toValue: focused ? -1 : 0,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
      Animated.timing(dotOp, {
        toValue: focused ? 1 : 0,
        duration: Duration.fast,
        useNativeDriver: true,
      }),
      Animated.spring(indicatorScaleX, {
        toValue: focused ? 1 : 0,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
      Animated.timing(labelOp, {
        toValue: focused ? 1 : 0.65,
        duration: Duration.fast,
        useNativeDriver: true,
      }),
    ]).start();
  }, [focused, skipAnim]);

  return (
    <TouchableOpacity
      style={{
        flex: 1,
        alignItems: "center",
        justifyContent: "center",
        paddingTop: 8,
        paddingBottom: 4,
        position: "relative",
      }}
      onPress={onPress}
      onLongPress={onLongPress}
      delayLongPress={600}
      activeOpacity={1}
      accessibilityRole="tab"
      accessibilityLabel={tab.accessLabel}
      accessibilityState={{ selected: focused }}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: "absolute",
          top: 0,
          height: 3,
          width: 28,
          borderRadius: 1.5,
          backgroundColor: colors.primary,
          opacity: dotOp,
          transform: [{ scaleX: indicatorScaleX }],
        }}
      />
      <Animated.View
        style={{ transform: [{ translateY: iconLift }, { scale: iconScale }] }}
      >
        <Ionicons
          name={focused ? tab.iconFilled : tab.icon}
          size={26}
          color={focused ? colors.primary : colors.textSecondary}
        />
      </Animated.View>
      <Animated.Text
        maxFontSizeMultiplier={1.2}
        style={{
          opacity: labelOp,
          marginTop: 3,
          fontSize: 11,
          fontFamily: focused ? Fonts.semibold : Fonts.medium,
          color: focused ? colors.primary : colors.textSecondary,
          letterSpacing: 0.1,
          includeFontPadding: false,
        }}
      >
        {tab.label}
      </Animated.Text>
    </TouchableOpacity>
  );
}
