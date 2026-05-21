-- Goals vs routines + optional goal deadline
alter table public.routines add column if not exists plan_kind text default 'routine';
alter table public.routines add column if not exists deadline_date text;

notify pgrst, 'reload schema';
