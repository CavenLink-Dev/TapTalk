-- Migration 008: Add reminder fields to medications table
-- Run in Supabase SQL Editor after 007_ensure_profile_rpc.sql

ALTER TABLE public.medications
  ADD COLUMN IF NOT EXISTS reminder_enabled boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS reminder_hour    integer  CHECK (reminder_hour BETWEEN 0 AND 23),
  ADD COLUMN IF NOT EXISTS reminder_minute  integer  CHECK (reminder_minute BETWEEN 0 AND 59),
  ADD COLUMN IF NOT EXISTS notification_id  text;

COMMENT ON COLUMN public.medications.reminder_enabled IS 'Whether a daily local notification is scheduled for this medication.';
COMMENT ON COLUMN public.medications.reminder_hour    IS 'Hour (0-23, local time) for the daily medication reminder.';
COMMENT ON COLUMN public.medications.reminder_minute  IS 'Minute (0-59) for the daily medication reminder.';
COMMENT ON COLUMN public.medications.notification_id  IS 'expo-notifications identifier so the reminder can be cancelled.';
