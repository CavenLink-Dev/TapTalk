// Push notifications + routine reminder scheduling.
//
// Two responsibilities live here:
//   1. registerPushToken() — request permission, fetch the Expo push token,
//      and upsert it into `push_tokens` so the backend can fan out reminders.
//   2. scheduleRoutineReminder() / cancelRoutineReminder() — local scheduled
//      notifications used by `app/(app)/routine.tsx` for "do your morning
//      routine" prompts when the app isn't actively running.

import AsyncStorage from "@react-native-async-storage/async-storage";
import Constants from "expo-constants";
import * as Device from "expo-device";
import type * as ExpoNotifications from "expo-notifications";
import { Platform } from "react-native";

import {
  isMedicationReminderForMedication,
  isPlanReviewReminderForDate,
  isRoutineReminderForRoutine,
  medicationReminderId,
  planReviewReminderId,
  routineReminderId,
} from "./services/notification-ids";
import { supabase } from "./supabase";

let cachedToken: string | null = null;
let notificationHandlerReady = false;

const NOTIFICATION_PREFS_KEY = "notificationPrefs";

type NotificationsModule = typeof ExpoNotifications;

export function isExpoGoRuntime(): boolean {
  return Constants.appOwnership === "expo";
}

export function areNotificationsAvailableInCurrentRuntime(): boolean {
  return Platform.OS !== "web" && !isExpoGoRuntime();
}

export function canRegisterPushToken(): boolean {
  return areNotificationsAvailableInCurrentRuntime() && Device.isDevice;
}

async function loadNotifications(): Promise<NotificationsModule | null> {
  if (!areNotificationsAvailableInCurrentRuntime()) return null;
  const Notifications = await import("expo-notifications");
  if (!notificationHandlerReady) {
    Notifications.setNotificationHandler({
      handleNotification: async () => ({
        shouldShowBanner: true,
        shouldShowList: true,
        shouldPlaySound: true,
        shouldSetBadge: false,
      }),
    });
    notificationHandlerReady = true;
  }
  return Notifications;
}

/** Prompt for alert permission when the user enables routine reminders. */
export async function ensureNotificationPermission(): Promise<boolean> {
  const Notifications = await loadNotifications();
  if (!Notifications) return false;
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  const asked = await Notifications.requestPermissionsAsync({
    ios: { allowAlert: true, allowBadge: false, allowSound: true },
  });
  return asked.granted;
}

export async function areRoutineRemindersEnabled(): Promise<boolean> {
  try {
    const stored = await AsyncStorage.getItem(NOTIFICATION_PREFS_KEY);
    if (!stored) return true;
    const prefs = JSON.parse(stored) as { routineReminders?: boolean };
    return prefs.routineReminders !== false;
  } catch {
    return true;
  }
}

export async function registerPushToken(): Promise<string | null> {
  if (!canRegisterPushToken()) return null;
  if (cachedToken) return cachedToken;

  try {
    const Notifications = await loadNotifications();
    if (!Notifications) return null;
    const settings = await Notifications.getPermissionsAsync();
    let granted = settings.granted;
    if (!granted) {
      const ask = await Notifications.requestPermissionsAsync();
      granted = ask.granted;
    }
    if (!granted) return null;

    if (Platform.OS === "android") {
      await Notifications.setNotificationChannelAsync("routine-reminders", {
        name: "Routine reminders",
        importance: Notifications.AndroidImportance.DEFAULT,
        vibrationPattern: [0, 250, 250, 250],
      });
      await Notifications.setNotificationChannelAsync("clinician", {
        name: "Clinician messages",
        importance: Notifications.AndroidImportance.HIGH,
      });
    }

    const projectId =
      (Constants?.expoConfig?.extra as any)?.eas?.projectId ??
      (Constants?.easConfig as any)?.projectId;
    if (!projectId) return null;

    const tokenResp = await Notifications.getExpoPushTokenAsync({ projectId });
    cachedToken = tokenResp.data;

    // Persist locally so the Notifications screen can display it without re-registering.
    await AsyncStorage.setItem("expoPushToken", cachedToken).catch(
      () => undefined,
    );

    // Persist token against the current user so an Edge Function can fan out.
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session?.user?.id) {
      await supabase.from("push_tokens").upsert(
        {
          user_id: session.user.id,
          token: cachedToken,
          platform: Platform.OS,
        },
        { onConflict: "token" },
      );
    }
    return cachedToken;
  } catch {
    return null;
  }
}

export interface RoutineReminderInput {
  routineId: string;
  title: string;
  body?: string;
  hour: number;
  minute: number;
  weekday?: number; // 1 = Sunday, 7 = Saturday — undefined = daily
}

export async function scheduleRoutineReminder(
  input: RoutineReminderInput,
): Promise<string> {
  const Notifications = await loadNotifications();
  if (!Notifications)
    throw new Error(
      "Reminder notifications need a VocaLink development build or installed app, not Expo Go.",
    );
  if (!(await areRoutineRemindersEnabled())) {
    throw new Error("Routine reminders are disabled in notification settings.");
  }
  const permissions = await Notifications.getPermissionsAsync();
  let granted = permissions.granted;
  if (!granted) {
    const asked = await Notifications.requestPermissionsAsync({
      ios: { allowAlert: true, allowBadge: false, allowSound: true },
    });
    granted = asked.granted;
  }
  if (!granted) throw new Error("Notifications are not enabled for VocaLink.");

  await cancelRoutineReminder(input.routineId).catch(() => {});
  const trigger: ExpoNotifications.NotificationTriggerInput = input.weekday
    ? {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        weekday: input.weekday,
        hour: input.hour,
        minute: input.minute,
      }
    : {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: input.hour,
        minute: input.minute,
      };
  return Notifications.scheduleNotificationAsync({
    content: {
      title: input.title,
      body: input.body ?? "Time for your routine — tap to open it.",
      data: { routineId: input.routineId, category: "routine" },
      categoryIdentifier: "routine",
      sound: "default",
    },
    trigger,
    identifier: routineReminderId(input.routineId),
  });
}

export async function cancelRoutineReminder(routineId: string): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.allSettled(
    all
      .filter((n) => isRoutineReminderForRoutine(n.identifier, routineId))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Next fire time for a daily routine reminder (local device clock). */
export function nextDailyReminderDate(
  hour: number,
  minute: number,
  from: Date = new Date(),
): Date {
  const next = new Date(from);
  next.setSeconds(0, 0);
  next.setHours(hour, minute, 0, 0);
  if (next.getTime() <= from.getTime()) {
    next.setDate(next.getDate() + 1);
  }
  return next;
}

export function formatNextReminderLabel(
  hour: number,
  minute: number,
  from: Date = new Date(),
): string {
  const next = nextDailyReminderDate(hour, minute, from);
  const time = next.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
  });
  const today = new Date(from);
  today.setHours(0, 0, 0, 0);
  const nextDay = new Date(next);
  nextDay.setHours(0, 0, 0, 0);
  if (nextDay.getTime() === today.getTime()) return `Next reminder at ${time}`;
  if (nextDay.getTime() === today.getTime() + 86400000) {
    return `Next reminder tomorrow at ${time}`;
  }
  const day = next.toLocaleDateString("en-AU", { weekday: "short" });
  return `Next reminder ${day} at ${time}`;
}

/** Read the OS scheduled notification for this routine, if any. */
export async function getScheduledRoutineReminderLabel(
  routineId: string,
): Promise<string | null> {
  const Notifications = await loadNotifications();
  if (!Notifications) return null;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  const match = all.find((n) =>
    isRoutineReminderForRoutine(n.identifier, routineId),
  );
  if (!match?.trigger) return null;
  const trigger = match.trigger as {
    type?: string;
    hour?: number;
    minute?: number;
    weekday?: number;
  };
  if (trigger.hour != null && trigger.minute != null) {
    return formatNextReminderLabel(trigger.hour, trigger.minute);
  }
  return null;
}

export interface MedicationReminderInput {
  medicationId: string;
  name: string;
  dose?: string;
  hour: number;
  minute: number;
}

export async function scheduleMedicationReminder(
  input: MedicationReminderInput,
): Promise<string> {
  const Notifications = await loadNotifications();
  if (!Notifications)
    throw new Error(
      "Medication reminders need a VocaLink development build or installed app, not Expo Go.",
    );
  const id = medicationReminderId(input.medicationId, input.hour, input.minute);
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "Medication: " + input.name,
      body: input.dose
        ? "Time to take " + input.dose
        : "Time to take your medication.",
      data: { medicationId: input.medicationId, category: "medication" },
      categoryIdentifier: "medication",
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour: input.hour,
      minute: input.minute,
    },
    identifier: id,
  });
}

export async function cancelMedicationReminders(
  medicationId: string,
): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.allSettled(
    all
      .filter((n) =>
        isMedicationReminderForMedication(n.identifier, medicationId),
      )
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

/** Schedule plan-review reminders 30, 14 and 7 days before a date. */
export async function schedulePlanReviewReminders(
  planReviewDate: Date,
): Promise<string[]> {
  const Notifications = await loadNotifications();
  if (!Notifications)
    throw new Error(
      "Plan review reminders need a VocaLink development build or installed app, not Expo Go.",
    );
  const ids: string[] = [];
  const now = Date.now();
  for (const days of [30, 14, 7]) {
    const fireAt = new Date(
      planReviewDate.getTime() - days * 24 * 60 * 60 * 1000,
    );
    if (fireAt.getTime() <= now) continue;
    const id = planReviewReminderId(days, planReviewDate);
    await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "NDIS plan review in " + days + " days",
        body: "Review your goals, evidence and notes before the meeting.",
        data: { category: "plan_review", days },
        sound: "default",
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
      },
      identifier: id,
    });
    ids.push(id);
  }
  return ids;
}

export async function cancelPlanReviewReminders(
  planReviewDate: Date,
): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.allSettled(
    all
      .filter((n) => isPlanReviewReminderForDate(n.identifier, planReviewDate))
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
}

export async function scheduleDailyCheckIn(
  hour: number,
  minute: number,
): Promise<string> {
  const Notifications = await loadNotifications();
  if (!Notifications)
    throw new Error(
      "Daily check-in reminders need a VocaLink development build or installed app, not Expo Go.",
    );
  const id = "daily_checkin";
  await Notifications.cancelScheduledNotificationAsync(id).catch(() => {});
  return Notifications.scheduleNotificationAsync({
    content: {
      title: "How are you feeling?",
      body: "Tap to log a quick mood check-in.",
      data: { category: "checkin" },
      sound: "default",
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.DAILY,
      hour,
      minute,
    },
    identifier: id,
  });
}

export async function cancelDailyCheckIn(): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return;
  await Notifications.cancelScheduledNotificationAsync("daily_checkin").catch(
    () => {},
  );
}

/** Register iOS interactive notification categories (Mark as Taken etc.). */
export async function registerNotificationCategories(): Promise<void> {
  const Notifications = await loadNotifications();
  if (!Notifications) return;
  try {
    await Notifications.setNotificationCategoryAsync("medication", [
      {
        identifier: "mark_taken",
        buttonTitle: "Mark as Taken",
        options: { opensAppToForeground: false },
      },
      {
        identifier: "snooze_10",
        buttonTitle: "Snooze 10 min",
        options: { opensAppToForeground: false },
      },
    ]);
    await Notifications.setNotificationCategoryAsync("routine", [
      {
        identifier: "start",
        buttonTitle: "Start",
        options: { opensAppToForeground: true },
      },
      {
        identifier: "snooze_10",
        buttonTitle: "Snooze 10 min",
        options: { opensAppToForeground: true },
      },
    ]);
  } catch {
    // ignore — category registration is best-effort
  }
}

export async function listScheduledReminders() {
  const Notifications = await loadNotifications();
  if (!Notifications) return [];
  return Notifications.getAllScheduledNotificationsAsync();
}
