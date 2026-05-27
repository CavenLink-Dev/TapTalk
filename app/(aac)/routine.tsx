import AppBackground from "@/components/AppBackground";
import NavBar from "@/components/NavBar";
import { CardRowSkeleton } from "@/components/SkeletonLoader";
import PlanCalendar from "@/components/myplan/PlanCalendar";
import PlanEmptyState from "@/components/myplan/PlanEmptyState";
import PlanItemCard from "@/components/myplan/PlanItemCard";
import PlanOfflineBanner from "@/components/myplan/PlanOfflineBanner";
import { useMinimumVisible } from "@/hooks/useMinimumVisible";
import {
  FontSize,
  Fonts,
  MaxFontScale,
  Radius,
  Spacing,
} from "@/constants/theme";
import { useAppHaptics } from "@/hooks/useAppHaptics";
import { showActionSheet } from "@/lib/actionSheet";
import { getMyPlanCapabilities } from "@/lib/myplan/plan-capabilities";
import {
  getDatesWithPlansInMonth,
  getItemsForDate,
} from "@/lib/myplan/plan-index";
import { partitionCompleted } from "@/lib/myplan/plan-sort";
import { usePlanStore } from "@/lib/myplan/plan-store";
import { useTheme } from "@/lib/theme";
import { useAppStore } from "@/store/appStore";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useEffect, useMemo, useRef } from "react";
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

function parseDateKey(key: string): Date {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function isToday(dateKey: string): boolean {
  return dateKey === toDateKey(new Date());
}

function sectionTitle(dateKey: string): string {
  if (isToday(dateKey)) return "Today's Plan";
  return `Plan for ${parseDateKey(dateKey).toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}`;
}

export default function RoutineScreen() {
  const { colors } = useTheme();
  const router = useRouter();
  const haptics = useAppHaptics();

  const caregiverLocked = useAppStore((s) => s.caregiverLocked);
  const routineTemplates = useAppStore((s) => s.routineTemplates);
  const session = useAppStore((s) => s.session);
  const capabilities = getMyPlanCapabilities(caregiverLocked);

  const index = usePlanStore((s) => s.index);
  const selectedDateKey = usePlanStore((s) => s.selectedDateKey);
  const calendarCollapsed = usePlanStore((s) => s.calendarCollapsed);
  const viewMode = usePlanStore((s) => s.viewMode);
  const isHydrated = usePlanStore((s) => s.isHydrated);
  const isSyncing = usePlanStore((s) => s.isSyncing);
  const isOffline = usePlanStore((s) => s.isOffline);
  const hydrate = usePlanStore((s) => s.hydrate);
  const selectDate = usePlanStore((s) => s.selectDate);
  const setCalendarCollapsed = usePlanStore((s) => s.setCalendarCollapsed);
  const setViewMode = usePlanStore((s) => s.setViewMode);
  const toggleComplete = usePlanStore((s) => s.toggleComplete);
  const skipPlanItem = usePlanStore((s) => s.skipPlanItem);
  const deletePlanItem = usePlanStore((s) => s.deletePlanItem);
  const flushSync = usePlanStore((s) => s.flushSync);

  useEffect(() => {
    if (isHydrated) return;
    hydrate(routineTemplates).catch(() => undefined);
  }, [hydrate, isHydrated, routineTemplates]);

  const selectedDate = useMemo(
    () => parseDateKey(selectedDateKey),
    [selectedDateKey],
  );
  const selectedItems = useMemo(
    () => getItemsForDate(index, selectedDateKey),
    [index, selectedDateKey],
  );
  const { active, completed } = useMemo(
    () => partitionCompleted(selectedItems),
    [selectedItems],
  );
  const rows = [...active, ...completed];
  const showHydrationLoading = useMinimumVisible({
    isLoading: !isHydrated,
    preset: "fetch",
    reduceMotionMinDurationMs: 0,
  });
  const initialSyncRef = useRef(false);

  const monthDots = useMemo(
    () =>
      getDatesWithPlansInMonth(
        index,
        selectedDate.getFullYear(),
        selectedDate.getMonth() + 1,
      ),
    [index, selectedDate],
  );

  useEffect(() => {
    const userId = session?.user?.id;
    if (!userId || !isHydrated || initialSyncRef.current) return;
    initialSyncRef.current = true;
    flushSync(userId, colors.primary).catch(() => undefined);
  }, [colors.primary, flushSync, isHydrated, session?.user?.id]);

  const onMonthShift = (delta: -1 | 1) => {
    const current = parseDateKey(selectedDateKey);
    const day = current.getDate();
    const shifted = new Date(
      current.getFullYear(),
      current.getMonth() + delta,
      1,
    );
    const lastDay = new Date(
      shifted.getFullYear(),
      shifted.getMonth() + 1,
      0,
    ).getDate();
    shifted.setDate(Math.min(day, lastDay));
    selectDate(toDateKey(shifted));
  };

  const onRefresh = () => {
    const userId = session?.user?.id;
    if (!userId) return;
    flushSync(userId, colors.primary).catch(() => undefined);
  };

  const confirmDelete = (id: string) => {
    showActionSheet({
      title: "Delete this plan?",
      message: "This cannot be undone.",
      options: [
        {
          label: "Delete",
          style: "destructive",
          onPress: () => {
            deletePlanItem(id).catch(() => undefined);
          },
        },
        { label: "Cancel", style: "cancel" },
      ],
    });
  };

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: colors.background }}
      edges={["left", "right", "bottom"]}
    >
      <AppBackground />
      <NavBar title="My Plan" />

      <FlatList
        data={rows}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl
            refreshing={isSyncing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
          />
        }
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <PlanCalendar
              selectedDateKey={selectedDateKey}
              viewMode={viewMode}
              datesWithPlans={monthDots}
              collapsed={calendarCollapsed}
              onSelectDate={selectDate}
              onChangeMonth={onMonthShift}
              onToggleView={setViewMode}
              onExpandCalendar={() => setCalendarCollapsed(false)}
            />
            <Text
              style={[styles.sectionTitle, { color: colors.text }]}
              maxFontSizeMultiplier={MaxFontScale.body}
            >
              {sectionTitle(selectedDateKey)}
            </Text>
            {isOffline ? <PlanOfflineBanner /> : null}
            {!showHydrationLoading && rows.length === 0 ? (
              <PlanEmptyState />
            ) : null}
            {completed.length > 0 ? (
              <View
                style={[
                  styles.completedChip,
                  {
                    backgroundColor: colors.surfaceSecondary,
                    borderColor: colors.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.completedText,
                    { color: colors.textSecondary },
                  ]}
                >
                  Completed
                </Text>
              </View>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          showHydrationLoading ? (
            <View style={styles.loadingList}>
              <CardRowSkeleton />
              <CardRowSkeleton />
              <CardRowSkeleton />
            </View>
          ) : null
        }
        renderItem={({ item }) => (
          <PlanItemCard
            item={item}
            canEdit={capabilities.canEdit}
            canDelete={capabilities.canDelete}
            canReorder={capabilities.canReorder}
            onToggleComplete={() =>
              toggleComplete(item.id).catch(() => undefined)
            }
            onSkip={() => skipPlanItem(item.id).catch(() => undefined)}
            onEdit={() => router.push(`/(aac)/plan-edit?id=${item.id}`)}
            onDelete={() => confirmDelete(item.id)}
          />
        )}
        ItemSeparatorComponent={() => <View style={{ height: 10 }} />}
      />

      {capabilities.canCreate ? (
        <Pressable
          onPress={() => {
            haptics.press();
            router.push(`/(aac)/plan-edit?date=${selectedDateKey}`);
          }}
          style={[styles.fab, { backgroundColor: colors.primary }]}
          accessibilityRole="button"
          accessibilityLabel="Add plan item"
        >
          <Ionicons name="add" size={24} color={colors.white} />
        </Pressable>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.md,
    paddingBottom: 160,
  },
  headerWrap: {
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  loadingList: {
    gap: Spacing.sm,
  },
  sectionTitle: {
    fontFamily: Fonts.bold,
    fontSize: FontSize.title3,
  },
  completedChip: {
    minHeight: 32,
    borderRadius: Radius.full,
    borderWidth: 1,
    alignSelf: "flex-start",
    justifyContent: "center",
    paddingHorizontal: Spacing.sm,
  },
  completedText: {
    fontFamily: Fonts.semibold,
    fontSize: FontSize.caption1,
  },
  fab: {
    position: "absolute",
    right: Spacing.md,
    bottom: 92,
    width: 56,
    height: 56,
    borderRadius: Radius.full,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 12,
    elevation: 6,
  },
});
