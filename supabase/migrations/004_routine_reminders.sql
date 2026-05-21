-- Routine reminder compatibility columns for local expo-notifications scheduling.
-- Reminder delivery is local on-device; these fields persist the user's choice
-- so the app can reschedule when the routine is opened. For backend/cron work,
-- keep secrets server-side and do not store push-service credentials in the app.

alter table public.routines add column if not exists reminder_enabled boolean not null default false;
alter table public.routines add column if not exists reminder_hour integer check (reminder_hour between 0 and 23);
alter table public.routines add column if not exists reminder_minute integer check (reminder_minute between 0 and 59);
alter table public.routines add column if not exists reminder_weekdays integer[];
alter table public.routines add column if not exists reminder_notification_id text;
