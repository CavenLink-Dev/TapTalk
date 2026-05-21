-- My Plan: full routines + routine_steps compatibility (run once in Supabase SQL Editor)
-- Fixes: "Could not find the 'reminder_enabled' column of 'routines' in the schema cache"

-- Core plan fields
alter table public.routines add column if not exists description text;
alter table public.routines add column if not exists icon text;
alter table public.routines add column if not exists color text;

-- Reminder fields (from 004_routine_reminders.sql)
alter table public.routines add column if not exists reminder_enabled boolean not null default false;
alter table public.routines add column if not exists reminder_hour integer check (reminder_hour between 0 and 23);
alter table public.routines add column if not exists reminder_minute integer check (reminder_minute between 0 and 59);
alter table public.routines add column if not exists reminder_weekdays integer[];
alter table public.routines add column if not exists reminder_notification_id text;

-- Steps extras
alter table public.routine_steps add column if not exists title text;
alter table public.routine_steps add column if not exists emoji text;
alter table public.routine_steps add column if not exists duration_minutes integer;
alter table public.routine_steps add column if not exists position integer default 0;
alter table public.routine_steps add column if not exists step_number integer default 0;
alter table public.routine_steps add column if not exists is_done boolean default false;

-- RLS: WITH CHECK so inserts succeed
drop policy if exists "routines_own" on public.routines;
create policy "routines_own" on public.routines
  for all
  using (user_id = public.uid())
  with check (user_id = public.uid());

drop policy if exists "routine_steps_own" on public.routine_steps;
create policy "routine_steps_own" on public.routine_steps
  for all
  using (user_id = public.uid())
  with check (user_id = public.uid());

-- Refresh PostgREST schema cache (Supabase picks this up within ~1 min; reload API if needed)
notify pgrst, 'reload schema';
