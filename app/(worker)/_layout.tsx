/**
 * TapTalk — Worker Surface Layout
 * Roles: support_worker
 * Stack navigation with bottom tab bar: Home, Shifts, Participants, Docs, More
 */
import { useAppStore } from "@/store/appStore";
import { useTheme } from "@/lib/theme";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { Ionicons } from "@expo/vector-icons";
import { BlurView } from "expo-blur";
import { Redirect, Tabs } from "expo-router";
import {
  Platform,
  StyleSheet,
  TouchableOpacity,
  View,
  Text,
  Animated,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type { BottomTabBarProps } from "@react-navigation/bottom-tabs";
import { Fonts } from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { useRef, useEffect } from "react";
import { Spring, Duration } from "@/constants/motion";

type TabDef = {
  name: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconFilled: keyof typeof Ionicons.glyphMap;
};

const TABS: TabDef[] = [
  { name: "index", label: "Home", icon: "home-outline", iconFilled: "home" },
  {
    name: "shifts",
    label: "Shifts",
    icon: "calendar-outline",
    iconFilled: "calendar",
  },
  {
    name: "participants",
    label: "Clients",
    icon: "people-outline",
    iconFilled: "people",
  },
  {
    name: "docs",
    label: "Docs",
    icon: "document-text-outline",
    iconFilled: "document-text",
  },
  { name: "more", label: "More", icon: "apps-outline", iconFilled: "apps" },
];

const TAB_H = 62;

export default function WorkerLayout() {
  const session = useAppStore((s) => s.session);
  const surface = useAppStore((s) => s.surface);
  const insets = useSafeAreaInsets();

  // #region agent log
  fetch("http://127.0.0.1:7927/ingest/5209b5f3-3aae-4733-a517-aeb1235a5d67", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Debug-Session-Id": "aafa42",
    },
    body: JSON.stringify({
      sessionId: "aafa42",
      runId: "merge-audit-1",
      hypothesisId: "H4",
      location: "app/(worker)/_layout.tsx:42",
      message: "Worker layout guard state",
      data: { hasSession: !!session, surface },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  if (!session) return <Redirect href="/(auth)/welcome" />;
  if (surface === "aac") return <Redirect href="/(aac)/" />;
  if (surface === "business") return <Redirect href="/(business)/" />;
  if (surface === "practitioner") return <Redirect href="/(practitioner)/" />;

  return (
    <Tabs
      tabBar={(props) => <WorkerTabBar {...props} insets={insets} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="shifts" />
      <Tabs.Screen name="participants" />
      <Tabs.Screen name="docs" />
      <Tabs.Screen name="more" />
      <Tabs.Screen name="shift-detail" options={{ href: null }} />
      <Tabs.Screen name="shift-notes" options={{ href: null }} />
      <Tabs.Screen name="participant-detail" options={{ href: null }} />
      <Tabs.Screen name="incidents" options={{ href: null }} />
      <Tabs.Screen name="goals" options={{ href: null }} />
      <Tabs.Screen name="communications" options={{ href: null }} />
    </Tabs>
  );
}

function WorkerTabBar({ state, navigation, insets }: BottomTabBarProps) {
  const reduceTransparency = useReduceTransparency();
  const useBlur = Platform.OS === "ios" && !reduceTransparency;
  const haptics = useAppHaptics();
  const { colors, scheme } = useTheme();
  const safeBottom = Math.max(insets?.bottom ?? 0, 0);

  return (
    <View
      style={[
        {
          width: "100%",
          height: TAB_H + safeBottom,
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
          height: TAB_H,
          alignItems: "stretch",
          paddingHorizontal: 6,
        }}
      >
        {TABS.map((tab, index) => {
          const focused = state.index === index;
          return (
            <WorkerTabItem
              key={tab.name}
              tab={tab}
              focused={focused}
              colors={colors}
              onPress={() => {
                const ev = navigation.emit({
                  type: "tabPress",
                  target: state.routes[index].key,
                  canPreventDefault: true,
                });
                if (!focused && !ev.defaultPrevented) {
                  haptics.select();
                  navigation.navigate(state.routes[index].name);
                }
              }}
            />
          );
        })}
      </View>
      {safeBottom > 0 && <View style={{ height: safeBottom }} />}
    </View>
  );
}

function WorkerTabItem({
  tab,
  focused,
  onPress,
  colors,
}: {
  tab: TabDef;
  focused: boolean;
  onPress: () => void;
  colors: any;
}) {
  const skipAnim = useReduceMotion();
  const scale = useRef(new Animated.Value(focused ? 1.04 : 0.94)).current;
  const labelOp = useRef(new Animated.Value(focused ? 1 : 0.65)).current;
  const barScale = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    if (skipAnim) {
      scale.setValue(focused ? 1.04 : 0.94);
      labelOp.setValue(focused ? 1 : 0.65);
      barScale.setValue(focused ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.04 : 0.94,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
      Animated.timing(labelOp, {
        toValue: focused ? 1 : 0.65,
        duration: Duration.fast,
        useNativeDriver: true,
      }),
      Animated.spring(barScale, {
        toValue: focused ? 1 : 0,
        useNativeDriver: true,
        ...Spring.snappy,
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
      }}
      onPress={onPress}
      activeOpacity={1}
      accessibilityRole="tab"
      accessibilityLabel={tab.label}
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
          opacity: barScale,
          transform: [{ scaleX: barScale }],
        }}
      />
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={focused ? tab.iconFilled : tab.icon}
          size={26}
          color={focused ? colors.primary : colors.textSecondary}
        />
      </Animated.View>
      <Animated.Text
        style={{
          opacity: labelOp,
          marginTop: 3,
          fontSize: 11,
          fontFamily: focused ? Fonts.semibold : Fonts.medium,
          color: focused ? colors.primary : colors.textSecondary,
          letterSpacing: 0.1,
        }}
      >
        {tab.label}
      </Animated.Text>
    </TouchableOpacity>
  );
}
