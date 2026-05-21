// Local appointment store + reminder scheduling.
// NDIS-aware: tags appointments by type (plan-review, therapy, support-coordinator,
// medical, other) and schedules 1-day-before + 2-hour-before local notifications.
//
// Storage is AsyncStorage-only for now (offline-safe). Supabase sync is deferred
// until the marathon migration ships `appointments` table.

import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';

export type AppointmentType =
  | 'plan-review'
  | 'therapy'
  | 'support-coordinator'
  | 'medical'
  | 'other';

export interface Appointment {
  id: string;
  title: string;
  type: AppointmentType;
  startsAt: string; // ISO
  location?: string;
  prepNotes?: string;
  createdAt: string;
}

const KEY = 'appointments.v1';

export const APPOINTMENT_TYPES: { type: AppointmentType; label: string }[] = [
  { type: 'plan-review', label: 'NDIS Plan Review' },
  { type: 'therapy', label: 'Therapy' },
  { type: 'support-coordinator', label: 'Support Coordinator' },
  { type: 'medical', label: 'Medical' },
  { type: 'other', label: 'Other' },
];

export async function listAppointments(): Promise<Appointment[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw) as Appointment[];
    return arr.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  } catch {
    return [];
  }
}

async function writeAll(items: Appointment[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(items));
}

export async function saveAppointment(appt: Appointment): Promise<void> {
  const all = await listAppointments();
  const next = [...all.filter((a) => a.id !== appt.id), appt];
  await writeAll(next);
  await scheduleAppointmentReminders(appt);
}

export async function deleteAppointment(id: string): Promise<void> {
  const all = await listAppointments();
  await writeAll(all.filter((a) => a.id !== id));
  await cancelAppointmentReminders(id);
}

function reminderIds(id: string): string[] {
  return ['appt_' + id + '_1d', 'appt_' + id + '_2h'];
}

export async function cancelAppointmentReminders(id: string): Promise<void> {
  await Promise.all(
    reminderIds(id).map((n) =>
      Notifications.cancelScheduledNotificationAsync(n).catch(() => {}),
    ),
  );
}

export async function scheduleAppointmentReminders(
  appt: Appointment,
): Promise<string[]> {
  await cancelAppointmentReminders(appt.id);
  const startMs = new Date(appt.startsAt).getTime();
  if (!Number.isFinite(startMs)) return [];
  const now = Date.now();
  const scheduled: string[] = [];
  const slots: { id: string; offsetMs: number; title: string }[] = [
    {
      id: 'appt_' + appt.id + '_1d',
      offsetMs: 24 * 60 * 60 * 1000,
      title: appt.title + ' — tomorrow',
    },
    {
      id: 'appt_' + appt.id + '_2h',
      offsetMs: 2 * 60 * 60 * 1000,
      title: appt.title + ' — in 2 hours',
    },
  ];
  for (const slot of slots) {
    const fireAt = new Date(startMs - slot.offsetMs);
    if (fireAt.getTime() <= now) continue;
    await Notifications.scheduleNotificationAsync({
      content: {
        title: slot.title,
        body: appt.location ? 'Where: ' + appt.location : 'Tap to review prep notes.',
        data: { category: 'appointment', appointmentId: appt.id, type: appt.type },
        sound: 'default',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DATE,
        date: fireAt,
      },
      identifier: slot.id,
    });
    scheduled.push(slot.id);
  }
  return scheduled;
}

export function makeAppointmentId(): string {
  return 'a_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
}
