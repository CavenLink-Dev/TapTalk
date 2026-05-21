/**
 * TapTalk — Business Owner Surface Layout
 */
import { useAppStore } from "@/store/appStore";
import { useTheme } from "@/lib/theme";
import { useReduceTransparency } from "@/hooks/useReduceTransparency";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { useReduceMotion } from "@/hooks/useReduceMotion";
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
import { useRef, useEffect } from "react";
import { Spring, Duration } from "@/constants/motion";

const TABS = [
  {
    name: "index",
    label: "Overview",
    icon: "grid-outline" as const,
    iconFilled: "grid" as const,
  },
  {
    name: "roster",
    label: "Roster",
    icon: "calendar-outline" as const,
    iconFilled: "calendar" as const,
  },
  {
    name: "clients",
    label: "Clients",
    icon: "people-outline" as const,
    iconFilled: "people" as const,
  },
  {
    name: "workers",
    label: "Workers",
    icon: "person-add-outline" as const,
    iconFilled: "person-add" as const,
  },
  {
    name: "compliance",
    label: "Compliance",
    icon: "shield-checkmark-outline" as const,
    iconFilled: "shield-checkmark" as const,
  },
];
const TAB_H = 62;

export default function BusinessLayout() {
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
      location: "app/(business)/_layout.tsx:33",
      message: "Business layout guard state",
      data: { hasSession: !!session, surface },
      timestamp: Date.now(),
    }),
  }).catch(() => {});
  // #endregion

  if (!session) return <Redirect href="/(auth)/welcome" />;
  if (surface === "aac") return <Redirect href="/(aac)/" />;
  if (surface === "worker") return <Redirect href="/(worker)/" />;
  if (surface === "practitioner") return <Redirect href="/(practitioner)/" />;

  return (
    <Tabs
      tabBar={(props) => <BizTabBar {...props} insets={insets} />}
      screenOptions={{ headerShown: false }}
    >
      <Tabs.Screen name="index" />
      <Tabs.Screen name="roster" />
      <Tabs.Screen name="clients" />
      <Tabs.Screen name="workers" />
      <Tabs.Screen name="compliance" />
      <Tabs.Screen name="client-detail" options={{ href: null }} />
      <Tabs.Screen name="worker-detail" options={{ href: null }} />
      <Tabs.Screen name="documentations" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="profiles" options={{ href: null }} />
      <Tabs.Screen name="therapist-submissions" options={{ href: null }} />
    </Tabs>
  );
}

function BizTabBar({ state, navigation, insets }: BottomTabBarProps) {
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
            <BizTabItem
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

function BizTabItem({
  tab,
  focused,
  onPress,
  colors,
}: {
  tab: any;
  focused: boolean;
  onPress: () => void;
  colors: any;
}) {
  const skip = useReduceMotion();
  const scale = useRef(new Animated.Value(focused ? 1.04 : 0.94)).current;
  const lop = useRef(new Animated.Value(focused ? 1 : 0.65)).current;
  const bar = useRef(new Animated.Value(focused ? 1 : 0)).current;
  useEffect(() => {
    if (skip) {
      scale.setValue(focused ? 1.04 : 0.94);
      lop.setValue(focused ? 1 : 0.65);
      bar.setValue(focused ? 1 : 0);
      return;
    }
    Animated.parallel([
      Animated.spring(scale, {
        toValue: focused ? 1.04 : 0.94,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
      Animated.timing(lop, {
        toValue: focused ? 1 : 0.65,
        duration: Duration.fast,
        useNativeDriver: true,
      }),
      Animated.spring(bar, {
        toValue: focused ? 1 : 0,
        useNativeDriver: true,
        ...Spring.snappy,
      }),
    ]).start();
  }, [focused, skip]);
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
          opacity: bar,
          transform: [{ scaleX: bar }],
        }}
      />
      <Animated.View style={{ transform: [{ scale }] }}>
        <Ionicons
          name={focused ? tab.iconFilled : tab.icon}
          size={24}
          color={focused ? colors.primary : colors.textSecondary}
        />
      </Animated.View>
      <Animated.Text
        style={{
          opacity: lop,
          marginTop: 3,
          fontSize: 10,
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
