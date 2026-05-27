import * as Notifications from "expo-notifications";
import type { PlanItem } from "./plan-types";

export async function schedulePlanNotification(item: PlanItem): Promise<string | null> {
  if (item.reminderOffset === -1 || !item.startTime) return null;
  const [h, m] = item.startTime.split(":").map(Number);
  const trigger = new Date(
    `${item.date}T${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:00`,
  );
  trigger.setMinutes(trigger.getMinutes() - (item.reminderOffset === 0 ? 0 : item.reminderOffset));
  return Notifications.scheduleNotificationAsync({
    identifier: `plan-${item.id}`,
    content: {
      title: item.title,
      body: "Your plan is starting soon.",
      data: { planItemId: item.id, date: item.date },
    },
    trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: trigger },
  });
}

export async function cancelPlanNotification(planItemId: string): Promise<void> {
  await Notifications.cancelScheduledNotificationAsync(`plan-${planItemId}`).catch(() => undefined);
}
