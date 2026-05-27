/**
 * app/(aac)/more.tsx - More tab
 *
 * iOS-native accordion design:
 *  • Tapping a section header collapses / expands its rows
 *  • Chevron rotates 90° with a spring
 *  • LayoutAnimation drives the expand/collapse
 *  • Reduce-Motion collapses all animations to instant toggles
 *  • Zero duplicate entries across sections
 */
import AppBackground from "@/components/AppBackground";
import {
  Fonts,
  FontSize,
  MIN_TOUCH_TARGET,
  Radius,
  Shadow,
  Spacing,
  MaxFontScale,
} from "@/constants/theme";
import { useReduceMotion } from "@/hooks/useReduceMotion";
import { confirmDestructive } from "@/lib/actionSheet";
import { signOutAndReset } from "@/lib/auth";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  // removed Alert (using confirmDestructive)
  Animated,
  LayoutAnimation,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  UIManager,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

// Enable LayoutAnimation on Android
if (
  Platform.OS === "android" &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ─── Types ────────────────────────────────────────────────────────────────────
type SectionItem = {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  route: string;
  color: string;
  badge?: string;
  sublabel?: string;
};

type Section = {
  id: string;
  title: string;
  icon: keyof typeof Ionicons.glyphMap;
  iconColor: string;
  items: SectionItem[];
  defaultOpen?: boolean;
};

const APP_ROUTES = {
  settings: "/(aac)/settings",
} as const;

// ─── Section data - zero duplicates ───────────────────────────────────────────
const SECTIONS: Section[] = [
  {
    id: "health",
    title: "Health & Wellbeing",
    icon: "heart",
    iconColor: "#FF375F",
    defaultOpen: true,
    items: [
      {
        icon: "happy",
        label: "How am I Feeling?",
        route: "/(aac)/emotions",
        color: "#BF5AF2",
        sublabel: "Emotion check-in",
      },
      {
        icon: "leaf",
        label: "Wellbeing Toolkit",
        route: "/(aac)/wellbeing",
        color: "#30D158",
        badge: "NEW",
        sublabel: "Relaxation & mindfulness",
      },
      {
        icon: "arrow-forward-circle",
        label: "First -> Then",
        route: "/(aac)/first-then",
        color: "#5E5CE6",
        badge: "NEW",
        sublabel: "Visual task sequencing",
      },
      {
        icon: "checkbox",
        label: "Daily Check-in",
        route: "/(aac)/checkin",
        color: "#5AC8FA",
        sublabel: "Track your day",
      },
      {
        icon: "medkit",
        label: "Medications",
        route: "/(aac)/medications",
        color: "#64D2FF",
        sublabel: "Medicines & reminders",
      },
    ],
  },
  {
    id: "ndis-core",
    title: "NDIS Core",
    icon: "business",
    iconColor: "#007AFF",
    defaultOpen: false,
    items: [
      {
        icon: "business",
        label: "NDIS Dashboard",
        route: "/(aac)/ndis",
        color: "#007AFF",
        sublabel: "Budget & plan overview",
      },
      {
        icon: "document-text",
        label: "Plan Management",
        route: "/(aac)/plan-management",
        color: "#0A84FF",
        badge: "NEW",
        sublabel: "Manage your NDIS plan",
      },
      {
        icon: "people",
        label: "Support Network",
        route: "/(aac)/support-network",
        color: "#BF5AF2",
        sublabel: "Your team & carers",
      },
      {
        icon: "flag",
        label: "Build a SMART Goal",
        route: "/(aac)/goal-builder",
        color: "#FF9F0A",
        badge: "NEW",
        sublabel: "Set and track your goals",
      },
      {
        icon: "warning",
        label: "Incident Reports",
        route: "/(aac)/incidents",
        color: "#FF9F0A",
        sublabel: "Record and submit incidents",
      },
      {
        icon: "briefcase",
        label: "NDIS Providers",
        route: "/(aac)/providers",
        color: "#5E5CE6",
        sublabel: "Find and manage providers",
      },
    ],
  },
  {
    id: "ndis-resources",
    title: "Documents",
    icon: "folder-open",
    iconColor: "#34C759",
    defaultOpen: false,
    items: [
      {
        icon: "shield-checkmark",
        label: "My Rights",
        route: "/(aac)/ndis-rights",
        color: "#34C759",
        badge: "NEW",
        sublabel: "Know your NDIS rights",
      },
      {
        icon: "document-text",
        label: "Service Agreements",
        route: "/(aac)/service-agreements",
        color: "#007AFF",
        badge: "NEW",
        sublabel: "Review agreements",
      },
      {
        icon: "clipboard",
        label: "Support Notes",
        route: "/(aac)/support-notes",
        color: "#5E5CE6",
        badge: "NEW",
        sublabel: "Session notes",
      },
      {
        icon: "shield",
        label: "Behaviour Support Plan",
        route: "/(aac)/behaviour-support",
        color: "#FF9F0A",
        badge: "NEW",
        sublabel: "BSP documentation",
      },
      {
        icon: "cash",
        label: "NDIS Pricing Guide",
        route: "/(aac)/ndis-pricing",
        color: "#34C759",
        badge: "NEW",
        sublabel: "Current price limits",
      },
      {
        icon: "images",
        label: "Evidence Collection",
        route: "/(aac)/evidence",
        color: "#30D158",
        badge: "NEW",
        sublabel: "Photos & records",
      },
      {
        icon: "home",
        label: "SDA Housing Info",
        route: "/(aac)/sda",
        color: "#5E5CE6",
        badge: "NEW",
        sublabel: "Specialist Disability Accommodation",
      },
      {
        icon: "megaphone",
        label: "Make a Complaint",
        route: "/(aac)/complaints",
        color: "#FF453A",
        badge: "NEW",
        sublabel: "Formal feedback & complaints",
      },
    ],
  },
  {
    id: "explore",
    title: "Explore Adelaide",
    icon: "map",
    iconColor: "#30D158",
    defaultOpen: false,
    items: [
      {
        icon: "location",
        label: "Accessible Venues",
        route: "/(aac)/venues",
        color: "#30D158",
        sublabel: "Disability-friendly places",
      },
      {
        icon: "bus",
        label: "Transport & Access",
        route: "/(aac)/transport",
        color: "#0A84FF",
        badge: "NEW",
        sublabel: "Getting around Adelaide",
      },
    ],
  },
  {
    id: "tools",
    title: "Tools & Practice",
    icon: "construct",
    iconColor: "#FF9F0A",
    defaultOpen: false,
    items: [
      {
        icon: "extension-puzzle",
        label: "Symbol Match Game",
        route: "/(aac)/symbol-match",
        color: "#FF375F",
        badge: "NEW",
        sublabel: "Build vocabulary skills",
      },
      {
        icon: "book",
        label: "Plain Language Reader",
        route: "/(aac)/reader",
        color: "#FF9F0A",
        sublabel: "Simplified reading mode",
      },
      {
        icon: "bar-chart",
        label: "Communication History",
        route: "/(aac)/history",
        color: "#8E8E93",
        sublabel: "Past conversations",
      },
      {
        icon: "link",
        label: "Share with Clinician",
        route: "/(aac)/share",
        color: "#7C3AED",
        sublabel: "Export session data",
      },
      {
        icon: "share-social",
        label: "Export Data",
        route: "/(aac)/export",
        color: "#8E8E93",
        sublabel: "Download your data",
      },
      {
        icon: "help-circle",
        label: "Help & Support",
        route: "/(aac)/help",
        color: "#64D2FF",
        sublabel: "Guides and contact",
      },
    ],
  },
  {
    id: "system",
    title: "System",
    icon: "settings",
    iconColor: "#8E8E93",
    defaultOpen: false,
    items: [
      {
        icon: "settings",
        label: "Settings",
        route: APP_ROUTES.settings,
        color: "#8E8E93",
        sublabel: "Voice, display, boards",
      },
      {
        icon: "color-palette",
        label: "Appearance",
        route: "/(aac)/settings/theme",
        color: "#D27BF0",
        sublabel: "Themes and colours",
      },
      {
        icon: "notifications",
        label: "Notifications",
        route: "/(aac)/notifications",
        color: "#007AFF",
        sublabel: "Alert preferences",
      },
      {
        icon: "star",
        label: "What's New",
        route: "/(aac)/whatsNew",
        color: "#BF5AF2",
        sublabel: "Latest updates",
      },
      {
        icon: "diamond",
        label: "Upgrade to Pro",
        route: "/(aac)/paywall",
        color: "#FF9F0A",
        badge: "PRO",
        sublabel: "Unlock all features",
      },
      {
        icon: "document-text",
        label: "Terms of Service",
        route: "/(aac)/terms",
        color: "#8E8E93",
        sublabel: "Legal",
      },
      {
        icon: "lock-closed",
        label: "Privacy Policy",
        route: "/(aac)/privacy-policy",
        color: "#8E8E93",
        sublabel: "Data & privacy",
      },
    ],
  },
];

const PARTICIPANT_COLLAPSED_IDS = new Set([
  "ndis-core",
  "ndis-resources",
  "explore",
]);

function sectionsForRole(
  role: string | null | undefined,
  isPremium: boolean,
): Section[] {
  const isAacPrimary = role === "participant" || role === "guardian";

  const mapped = SECTIONS.map((section) => {
    if (section.id !== "system") return section;
    return {
      ...section,
      items: section.items.map((item) =>
        item.route === "/(aac)/paywall"
          ? isPremium
            ? {
                icon: "diamond" as const,
                label: "Manage Subscription",
                route: "/(aac)/customer-center",
                color: "#FF9F0A",
                badge: "PRO",
                sublabel: "Billing & support",
              }
            : item
          : item,
      ),
    };
  });

  if (!isAacPrimary) {
    return mapped;
  }

  const collapsedItems = mapped
    .filter((section) => PARTICIPANT_COLLAPSED_IDS.has(section.id))
    .flatMap((section) => section.items);

  const primary = mapped.filter(
    (section) => !PARTICIPANT_COLLAPSED_IDS.has(section.id),
  );
  const systemSection = primary.find((section) => section.id === "system");
  const primaryWithoutSystem = primary.filter((section) => section.id !== "system");

  if (collapsedItems.length === 0) return primary;

  return [
    ...primaryWithoutSystem,
    {
      id: "ndis-collapsed",
      title: "Documents",
      icon: "folder-open" as const,
      iconColor: "#34C759",
      defaultOpen: false,
      items: collapsedItems,
    },
    ...(systemSection ? [systemSection] : []),
  ];
}
// ─── Main screen ──────────────────────────────────────────────────────────────
export default function MoreScreen() {
  const profile = useAppStore((s) => s.profile);
  const role = useAppStore((s) => s.role);
  const isPremium = useAppStore((s) => s.isPremium);
  const { colors } = useTheme();

  const sections = React.useMemo(
    () => sectionsForRole(role, isPremium),
    [role, isPremium],
  );
  const reduceMotion = useReduceMotion();

  const handleSignOut = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    confirmDestructive({
      title: "Sign Out",
      message: "Are you sure you want to sign out?",
      destructiveLabel: "Sign Out",
      onConfirm: () => signOutAndReset(),
    });
  }, []);

  const [openSections, setOpenSections] = useState<Set<string>>(() => {
    const defaultId =
      role === "participant" || role === "guardian" ? "tools" : "health";
    const match = sections.find((s) => s.id === defaultId);
    if (match) return new Set([match.id]);
    return new Set(sections.filter((s) => s.defaultOpen).map((s) => s.id));
  });

  const toggle = useCallback(
    (id: string) => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      if (!reduceMotion) {
        LayoutAnimation.configureNext({
          duration: 280,
          create: { type: "easeInEaseOut", property: "opacity" },
          update: { type: "spring", springDamping: 0.78 },
          delete: { type: "easeInEaseOut", property: "opacity", duration: 160 },
        });
      }
      setOpenSections((prev) => {
        const next = new Set(prev);
        if (next.has(id)) next.delete(id);
        else next.add(id);
        return next;
      });
    },
    [reduceMotion],
  );

  return (
    <SafeAreaView
      style={[s.safe, { backgroundColor: colors.background }]}
      edges={["top"]}
    >
      <AppBackground />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={s.scroll}
      >
        {/* Profile Card */}
        <TouchableOpacity
          style={[
            s.profileCard,
            { backgroundColor: colors.surface },
            Shadow.sm,
          ]}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push(APP_ROUTES.settings);
          }}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={`Profile: ${profile?.full_name ?? "My Profile"}. Tap to go to Settings.`}
        >
          <View style={[s.avatar, { backgroundColor: colors.primary }]}>
            <Text
              style={[s.avatarInitial, { color: colors.white }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {profile?.full_name?.charAt(0)?.toUpperCase() ?? "?"}
            </Text>
          </View>
          <View style={s.profileInfo}>
            <Text
              style={[s.profileName, { color: colors.text }]}
              numberOfLines={1}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {profile?.full_name ?? "My Profile"}
            </Text>
            <Text
              style={[
                s.profileSub,
                {
                  color: profile?.ndis_number
                    ? colors.textSecondary
                    : colors.primary,
                },
              ]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {profile?.ndis_number
                ? `NDIS ${profile.ndis_number}`
                : "Tap to edit profile"}
            </Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
        </TouchableOpacity>

        {/* Emergency Banner */}
        <TouchableOpacity
          style={[s.emergency, Shadow.md]}
          onPress={() => {
            Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
            router.push("/(aac)/emergency");
          }}
          activeOpacity={0.88}
          accessibilityRole="button"
          accessibilityLabel="Emergency - open emergency screen"
        >
          <View style={s.emergencyIcon}>
            <Ionicons name="alert-circle" size={24} color="#fff" />
          </View>
          <View style={s.emergencyText}>
            <Text
              style={s.emergencyTitle}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Emergency
            </Text>
            <Text
              style={s.emergencySub}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              Tap for help or SOS
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={16}
            color="rgba(255,255,255,0.7)"
          />
        </TouchableOpacity>

        {/* Accordion Sections */}
        {sections.map((section) => (
          <AccordionSection
            key={section.id}
            section={section}
            open={openSections.has(section.id)}
            onToggle={() => toggle(section.id)}
            colors={colors}
            reduceMotion={reduceMotion}
          />
        ))}

        {/* Sign Out - full-width red, above the footer line */}
        <TouchableOpacity
          style={[s.signOutBtn, Shadow.md]}
          onPress={handleSignOut}
          activeOpacity={0.82}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
          accessibilityHint="Signs you out and returns to the welcome screen"
        >
          <Ionicons name="log-out-outline" size={22} color="#FFFFFF" />
          <Text style={s.signOutText} maxFontSizeMultiplier={MaxFontScale.body}>
            Sign Out
          </Text>
        </TouchableOpacity>

        <Text
          style={[s.footer, { color: colors.textMuted }]}
          maxFontSizeMultiplier={MaxFontScale.body}
        >
          TapTalk · NDIS South Australia{"\n"}Privacy Act 1988 · WCAG 2.1 AA
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}

// ─── AccordionSection ─────────────────────────────────────────────────────────
function AccordionSection({
  section,
  open,
  onToggle,
  colors,
  reduceMotion,
}: {
  section: Section;
  open: boolean;
  onToggle: () => void;
  colors: ReturnType<typeof useTheme>["colors"];
  reduceMotion: boolean;
}) {
  const chevronRot = useRef(new Animated.Value(open ? 1 : 0)).current;
  const headerScale = useRef(new Animated.Value(1)).current;

  const handleToggle = () => {
    Animated.spring(chevronRot, {
      toValue: open ? 0 : 1,
      useNativeDriver: true,
      damping: 14,
      stiffness: 240,
    }).start();
    onToggle();
  };

  const onIn = () => {
    if (reduceMotion) {
      headerScale.setValue(0.98);
      return;
    }
    Animated.spring(headerScale, {
      toValue: 0.98,
      useNativeDriver: true,
      damping: 14,
      stiffness: 320,
    }).start();
  };
  const onOut = () => {
    if (reduceMotion) {
      headerScale.setValue(1);
      return;
    }
    Animated.spring(headerScale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 14,
      stiffness: 320,
    }).start();
  };

  const chevronDeg = chevronRot.interpolate({
    inputRange: [0, 1],
    outputRange: ["0deg", "90deg"],
  });

  return (
    <View style={s.section}>
      {/* Header */}
      <Animated.View style={{ transform: [{ scale: headerScale }] }}>
        <TouchableOpacity
          style={[
            s.sectionHeader,
            { backgroundColor: colors.surface },
            Shadow.sm,
            open && s.sectionHeaderOpen,
            open && { borderBottomColor: colors.separator },
          ]}
          onPress={handleToggle}
          onPressIn={onIn}
          onPressOut={onOut}
          activeOpacity={1}
          accessibilityRole="button"
          accessibilityState={{ expanded: open }}
          accessibilityLabel={`${section.title}, ${open ? "expanded" : "collapsed"}`}
          accessibilityHint="Double-tap to expand or collapse"
        >
          <View
            style={[s.sectionIconWrap, { backgroundColor: section.iconColor }]}
          >
            <Ionicons name={section.icon} size={15} color="#fff" />
          </View>
          <Text
            style={[s.sectionTitle, { color: colors.text }]}
            numberOfLines={1}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {section.title}
          </Text>
          <Text
            style={[s.sectionCount, { color: colors.textMuted }]}
            maxFontSizeMultiplier={MaxFontScale.body}
          >
            {section.items.length}
          </Text>
          <Animated.View style={{ transform: [{ rotate: chevronDeg }] }}>
            <Ionicons
              name="chevron-forward"
              size={15}
              color={colors.textMuted}
            />
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>

      {/* Rows */}
      {open && (
        <View style={[s.sectionCard, { backgroundColor: colors.surface }]}>
          {section.items.map((item, idx) => (
            <MoreRow
              key={item.route + item.label}
              item={item}
              showBorder={idx < section.items.length - 1}
              colors={colors}
              reduceMotion={reduceMotion}
            />
          ))}
        </View>
      )}
    </View>
  );
}

// ─── MoreRow ──────────────────────────────────────────────────────────────────
function MoreRow({
  item,
  showBorder,
  colors,
  reduceMotion,
}: {
  item: SectionItem;
  showBorder: boolean;
  colors: ReturnType<typeof useTheme>["colors"];
  reduceMotion: boolean;
}) {
  const scale = useRef(new Animated.Value(1)).current;
  const bgAnim = useRef(new Animated.Value(0)).current;

  const onIn = () => {
    if (reduceMotion) {
      scale.setValue(0.98);
      bgAnim.setValue(1);
      return;
    }
    Animated.spring(scale, {
      toValue: 0.98,
      useNativeDriver: true,
      damping: 14,
      stiffness: 280,
    }).start();
    Animated.timing(bgAnim, {
      toValue: 1,
      duration: 80,
      useNativeDriver: false,
    }).start();
  };
  const onOut = () => {
    if (reduceMotion) {
      scale.setValue(1);
      bgAnim.setValue(0);
      return;
    }
    Animated.spring(scale, {
      toValue: 1,
      useNativeDriver: true,
      damping: 14,
      stiffness: 280,
    }).start();
    Animated.timing(bgAnim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: false,
    }).start();
  };

  const bgColor = bgAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ["transparent", "rgba(60,60,67,0.06)"],
  });

  const badgeBg =
    item.badge === "PRO"
      ? "#FF9F0A"
      : item.badge === "NEW"
        ? colors.primary
        : colors.accent;

  return (
    <Animated.View style={{ transform: [{ scale }] }}>
      <Animated.View
        style={[
          { backgroundColor: bgColor },
          showBorder && {
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.separator,
          },
        ]}
      >
        <TouchableOpacity
          style={s.row}
          onPress={() => {
            Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
            router.push(item.route as never);
          }}
          onPressIn={onIn}
          onPressOut={onOut}
          activeOpacity={1}
          accessibilityRole="menuitem"
          accessibilityLabel={item.label}
          accessibilityHint={item.sublabel}
        >
          <View style={[s.rowIcon, { backgroundColor: item.color }]}>
            <Ionicons name={item.icon} size={17} color="#fff" />
          </View>
          <View style={s.rowText}>
            <Text
              style={[s.rowLabel, { color: colors.text }]}
              numberOfLines={1}
              maxFontSizeMultiplier={1.5}
            >
              {item.label}
            </Text>
            {item.sublabel && (
              <Text
                style={[s.rowSub, { color: colors.textMuted }]}
                numberOfLines={1}
                maxFontSizeMultiplier={1.3}
              >
                {item.sublabel}
              </Text>
            )}
          </View>
          {item.badge && (
            <View style={[s.badge, { backgroundColor: badgeBg }]}>
              <Text
                style={s.badgeText}
                maxFontSizeMultiplier={MaxFontScale.body}
              >
                {item.badge}
              </Text>
            </View>
          )}
          <Ionicons
            name="chevron-forward"
            size={15}
            color={colors.textMuted}
            style={{ marginLeft: 2 }}
          />
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const s = StyleSheet.create({
  safe: { flex: 1 },
  scroll: { paddingTop: 40, paddingBottom: 30 },

  largeTitle: {
    fontSize: FontSize.display,
    fontFamily: Fonts.bold,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: 10,
  },

  // Profile Card
  profileCard: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.xl,
    marginHorizontal: Spacing.md,
    marginBottom: Spacing.sm,
    padding: Spacing.md,
    gap: 10,
  },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: "center",
    alignItems: "center",
  },
  avatarInitial: { fontSize: FontSize.xl, fontFamily: Fonts.bold },
  profileInfo: { flex: 1 },
  profileName: { fontSize: FontSize.md, fontFamily: Fonts.semibold },
  profileSub: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    marginTop: 2,
  },

  // Emergency
  emergency: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF3B30",
    borderRadius: Radius.xl,
    marginHorizontal: Spacing.md,
    marginBottom: 10,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    gap: Spacing.sm,
  },
  emergencyIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(255,255,255,0.2)",
    justifyContent: "center",
    alignItems: "center",
  },
  emergencyText: { flex: 1 },
  emergencyTitle: {
    fontSize: FontSize.md,
    fontFamily: Fonts.bold,
    color: "#fff",
  },
  emergencySub: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    color: "rgba(255,255,255,0.82)",
    marginTop: 1,
  },

  // Section
  section: { marginHorizontal: Spacing.md, marginBottom: 10 },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    borderRadius: Radius.xl,
    paddingHorizontal: Spacing.md,
    paddingVertical: 12,
    gap: 10,
  },
  sectionHeaderOpen: {
    borderBottomLeftRadius: 0,
    borderBottomRightRadius: 0,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  sectionIconWrap: {
    width: 28,
    height: 28,
    borderRadius: 7,
    justifyContent: "center",
    alignItems: "center",
  },
  sectionTitle: { flex: 1, fontSize: FontSize.md, fontFamily: Fonts.semibold },
  sectionCount: {
    fontSize: FontSize.sm,
    fontFamily: Fonts.regular,
    minWidth: 18,
    textAlign: "right",
  },

  sectionCard: {
    borderBottomLeftRadius: Radius.xl,
    borderBottomRightRadius: Radius.xl,
    overflow: "hidden",
  },

  // Row
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    minHeight: MIN_TOUCH_TARGET,
    gap: 10,
  },
  rowIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    flexShrink: 0,
  },
  rowText: { flex: 1 },
  rowLabel: { fontSize: FontSize.md, fontFamily: Fonts.regular },
  rowSub: { fontSize: 12, fontFamily: Fonts.regular, marginTop: 1 },

  badge: { borderRadius: 20, paddingHorizontal: 7, paddingVertical: 2 },
  badgeText: { fontSize: 10, fontFamily: Fonts.bold, color: "#fff" },

  footer: {
    fontSize: FontSize.xs,
    fontFamily: Fonts.regular,
    textAlign: "center",
    paddingHorizontal: Spacing.xl,
    paddingTop: 15,
    lineHeight: 18,
  },

  signOutBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: Spacing.xs,
    borderRadius: Radius.xl,
    marginHorizontal: Spacing.xl,
    marginTop: Spacing.xs,
    marginBottom: Spacing.xs,
    minHeight: 52,
    paddingVertical: 14,
    backgroundColor: "#FF3B30",
  },
  signOutText: {
    fontSize: 17,
    fontFamily: Fonts.bold,
    color: "#FFFFFF",
    letterSpacing: 0.2,
  },
});
