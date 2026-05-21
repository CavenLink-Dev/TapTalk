-- VocaLink Supabase Schema
-- NDIS SA · Privacy Act 1988 · Data sovereignty: ap-southeast-2 (Sydney)
-- Run in Supabase SQL Editor

-- ============================================================
-- EXTENSIONS
-- ============================================================
create extension if not exists "uuid-ossp";

-- ============================================================
-- STORAGE BUCKETS
-- ============================================================
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('symbols', 'symbols', false) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('mulberry-symbols', 'mulberry-symbols', true) on conflict do nothing;
insert into storage.buckets (id, name, public) values ('routine-images', 'routine-images', false) on conflict do nothing;

-- ============================================================
-- TABLES
-- ============================================================

-- profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  ndis_number text,
  date_of_birth date,
  user_type text default 'participant', -- participant | caregiver | worker
  preferred_input text default 'symbols', -- symbols | keyboard | switch
  font_size text default 'medium',
  theme text default 'default',
  preferred_voice text,
  speech_rate float default 1.0,
  speech_pitch float default 1.0,
  onboarding_complete boolean default false,
  consent_given boolean default false,
  preferred_symbols text default 'arasaac',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- boards
create table if not exists public.boards (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  description text,
  is_default boolean default false,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- cells
create table if not exists public.cells (
  id uuid primary key default uuid_generate_v4(),
  board_id uuid not null references public.boards on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  label text not null,
  symbol_url text,
  emoji text,
  color text,
  category text,
  position integer default 0,
  is_hidden boolean default false,
  sub_board_id uuid references public.boards on delete set null,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- phrases
create table if not exists public.phrases (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  text text not null,
  category text,
  is_favourite boolean default false,
  use_count integer default 0,
  created_at timestamptz default now()
);

-- routines
create table if not exists public.routines (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  description text,
  icon text,
  color text,
  time_of_day text, -- morning | afternoon | evening | night
  reminder_enabled boolean not null default false,
  reminder_hour integer check (reminder_hour between 0 and 23),
  reminder_minute integer check (reminder_minute between 0 and 59),
  reminder_weekdays integer[],
  reminder_notification_id text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- routine_steps
create table if not exists public.routine_steps (
  id uuid primary key default uuid_generate_v4(),
  routine_id uuid not null references public.routines on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  title text,
  instruction text not null,
  symbol_url text,
  image_url text,
  emoji text,
  position integer default 0,
  step_number integer default 0,
  is_done boolean default false,
  duration_minutes integer,
  created_at timestamptz default now()
);

-- emotion_logs
create table if not exists public.emotion_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  emotion text not null,
  intensity integer check (intensity between 1 and 4),
  note text,
  logged_at timestamptz default now()
);

-- venues
create table if not exists public.venues (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles on delete cascade,
  name text not null,
  address text,
  suburb text,
  phone text,
  latitude float,
  longitude float,
  wheelchair_accessible boolean default false,
  hearing_loop boolean default false,
  sensory_friendly boolean default false,
  accessible_parking boolean default false,
  is_seed boolean default false,
  created_at timestamptz default now()
);

-- symbol_library
create table if not exists public.symbol_library (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid references public.profiles on delete cascade,
  label text not null,
  symbol_url text,
  emoji text,
  category text,
  is_public boolean default false,
  created_at timestamptz default now()
);

-- global Mulberry symbol catalogue (shared, public read)
create table if not exists public.symbols (
  id text primary key,
  slug text not null unique,
  name text not null,
  category text not null,
  search_terms text[] not null default array[]::text[],
  svg_path text,
  webp_path text not null,
  png_path text,
  source text not null default 'Mulberry Symbols',
  source_url text not null default 'https://github.com/mulberrysymbols/mulberry-symbols',
  license text not null default 'CC BY-SA 4.0',
  attribution text not null default 'Mulberry Symbols © Cboard OÜ / Steve Lee · CC BY-SA 4.0',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists symbols_active_category_idx on public.symbols (is_active, category);
create index if not exists symbols_name_idx on public.symbols (lower(name));
create index if not exists symbols_search_terms_idx on public.symbols using gin (search_terms);

-- communication_logs
create table if not exists public.communication_logs (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  utterance text not null,
  input_type text not null, -- symbol | keyboard | phrase
  timestamp timestamptz default now()
);

-- ndis_goals
create table if not exists public.ndis_goals (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  title text not null,
  description text,
  category text, -- ndis support category
  target_date date,
  progress integer default 0 check (progress between 0 and 100),
  status text default 'active', -- active | achieved | paused
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- progress_notes
create table if not exists public.progress_notes (
  id uuid primary key default uuid_generate_v4(),
  goal_id uuid not null references public.ndis_goals on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  note text not null,
  created_at timestamptz default now()
);

-- incidents
create table if not exists public.incidents (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  description text not null,
  severity text default 'low', -- low | medium | high | critical
  incident_type text,
  reported_to text,
  location text,
  witnesses text,
  status text default 'open', -- open | under_review | resolved
  reported_to_ndis boolean default false,
  incident_at timestamptz default now(),
  occurred_at timestamptz default now(),
  resolved_at timestamptz,
  created_at timestamptz default now()
);

-- medications
create table if not exists public.medications (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  dosage text,
  frequency text, -- daily | twice_daily | weekly | as_needed
  time_of_day text,
  is_prn boolean default false,
  notes text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- medication_logs
create table if not exists public.medication_logs (
  id uuid primary key default uuid_generate_v4(),
  medication_id uuid not null references public.medications on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  taken boolean default true,
  skipped boolean default false,
  taken_at timestamptz default now(),
  notes text
);

-- emergency_contacts
create table if not exists public.emergency_contacts (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  relationship text,
  phone text not null,
  is_primary boolean default false,
  created_at timestamptz default now()
);

-- support_workers
create table if not exists public.support_workers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  agency text,
  role text,
  phone text,
  email text,
  access_level text default 'view',
  created_at timestamptz default now()
);

-- consent_records
create table if not exists public.consent_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  consent_type text not null, -- data_collection | communication_logging | analytics | worker_sharing
  granted boolean not null,
  version text,
  ip_hash text,
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  unique (user_id, consent_type)
);

-- clinician_shares
create table if not exists public.clinician_shares (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles on delete cascade,
  clinician_id uuid references public.profiles on delete set null,
  invitee_email text,
  invite_token text unique,
  permissions text[] not null default array[]::text[],
  status text not null default 'pending', -- pending | active | revoked | expired
  expires_at timestamptz,
  created_at timestamptz default now(),
  accepted_at timestamptz,
  revoked_at timestamptz
);

create index if not exists clinician_shares_owner_idx on public.clinician_shares (owner_id);
create index if not exists clinician_shares_clinician_idx on public.clinician_shares (clinician_id);
create index if not exists clinician_shares_invite_token_idx on public.clinician_shares (invite_token);

-- account_deletion_requests
create table if not exists public.account_deletion_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.profiles on delete cascade,
  reason text,
  status text not null default 'pending', -- pending | cancelled | completed
  scheduled_for timestamptz not null,
  created_at timestamptz default now(),
  cancelled_at timestamptz,
  completed_at timestamptz
);

create index if not exists account_deletion_requests_status_idx
  on public.account_deletion_requests (status, scheduled_for);

-- push_tokens
create table if not exists public.push_tokens (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  token text not null unique,
  platform text not null,
  created_at timestamptz default now(),
  last_seen_at timestamptz default now()
);

create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

-- biometric_settings
create table if not exists public.biometric_settings (
  user_id uuid primary key references public.profiles on delete cascade,
  caregiver_unlock_enabled boolean not null default false,
  last_unlock_at timestamptz,
  last_unlock_platform text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ndis_plans
create table if not exists public.ndis_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  plan_number text,
  start_date date not null,
  end_date date not null,
  total_funding numeric(12,2),
  management_type text,
  status text not null default 'active',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists ndis_plans_user_idx on public.ndis_plans (user_id);
create index if not exists ndis_plans_status_idx on public.ndis_plans (user_id, status);

-- ndis_budgets
create table if not exists public.ndis_budgets (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid not null references public.ndis_plans on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  category text not null,
  subcategory text,
  allocated numeric(12,2) not null default 0,
  spent numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists ndis_budgets_plan_idx on public.ndis_budgets (plan_id);
create index if not exists ndis_budgets_user_idx on public.ndis_budgets (user_id);

-- service_agreements
create table if not exists public.service_agreements (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  plan_id uuid references public.ndis_plans on delete set null,
  provider_name text not null,
  provider_abn text,
  service_type text,
  start_date date not null,
  end_date date,
  agreed_rate numeric(10,2),
  rate_unit text,
  total_committed numeric(12,2),
  cancellation_terms text,
  document_url text,
  status text not null default 'active',
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists service_agreements_user_idx on public.service_agreements (user_id);
create index if not exists service_agreements_plan_idx on public.service_agreements (plan_id);

-- behaviour_support_plans
create table if not exists public.behaviour_support_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  practitioner_name text,
  practitioner_registration text,
  start_date date,
  review_date date,
  triggers text,
  strategies text,
  restrictive_practices text,
  status text not null default 'active',
  document_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists bsp_user_idx on public.behaviour_support_plans (user_id);

-- appointments
create table if not exists public.appointments (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  provider_name text,
  service_type text,
  scheduled_at timestamptz not null,
  duration_minutes integer default 60,
  location text,
  notes text,
  reminder_minutes integer default 60,
  status text not null default 'scheduled',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists appointments_user_idx on public.appointments (user_id);
create index if not exists appointments_when_idx on public.appointments (user_id, scheduled_at);

-- complaints
create table if not exists public.complaints (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  about_provider text,
  category text,
  description text not null,
  submitted_to text,
  reference_number text,
  status text not null default 'open',
  outcome text,
  occurred_at timestamptz,
  submitted_at timestamptz default now(),
  resolved_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists complaints_user_idx on public.complaints (user_id);

-- support_notes
create table if not exists public.support_notes (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  note_date date not null default current_date,
  shift_start time,
  shift_end time,
  activities text not null,
  mood text,
  incidents text,
  medications_administered text,
  notes text,
  created_at timestamptz default now()
);

create index if not exists support_notes_user_date_idx on public.support_notes (user_id, note_date desc);

-- Idempotent compatibility columns for projects created from earlier schema drafts.
alter table public.profiles add column if not exists consent_given boolean default false;
alter table public.profiles add column if not exists preferred_symbols text default 'arasaac';
alter table public.routine_steps add column if not exists title text;
alter table public.routines add column if not exists reminder_enabled boolean not null default false;
alter table public.routines add column if not exists reminder_hour integer check (reminder_hour between 0 and 23);
alter table public.routines add column if not exists reminder_minute integer check (reminder_minute between 0 and 59);
alter table public.routines add column if not exists reminder_weekdays integer[];
alter table public.routines add column if not exists reminder_notification_id text;
alter table public.routine_steps add column if not exists image_url text;
alter table public.routine_steps add column if not exists step_number integer default 0;
alter table public.routine_steps add column if not exists is_done boolean default false;
alter table public.routine_steps add column if not exists duration_minutes integer;
do $$
begin
  if exists (
    select 1 from information_schema.columns
    where table_schema = 'public'
      and table_name = 'medications'
      and column_name = 'time_of_day'
      and data_type = 'ARRAY'
  ) then
    alter table public.medications alter column time_of_day type text using array_to_string(time_of_day, ', ');
  end if;
end $$;
alter table public.medication_logs add column if not exists taken boolean default true;
alter table public.medication_logs add column if not exists skipped boolean default false;
alter table public.incidents add column if not exists incident_type text;
alter table public.incidents add column if not exists reported_to text;
alter table public.incidents add column if not exists occurred_at timestamptz default now();
alter table public.incidents add column if not exists resolved_at timestamptz;
alter table public.support_workers add column if not exists access_level text default 'view';
alter table public.consent_records add column if not exists version text;
alter table public.consent_records add column if not exists ip_hash text;
create unique index if not exists phrases_user_text_key on public.phrases (user_id, text);

-- ============================================================
-- TRIGGERS
-- ============================================================

-- Auto-create profile on user sign-up
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, new.raw_user_meta_data->>'full_name')
  on conflict do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-update updated_at
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace trigger profiles_updated_at before update on public.profiles
  for each row execute procedure public.set_updated_at();
create or replace trigger boards_updated_at before update on public.boards
  for each row execute procedure public.set_updated_at();
create or replace trigger routines_updated_at before update on public.routines
  for each row execute procedure public.set_updated_at();
create or replace trigger ndis_goals_updated_at before update on public.ndis_goals
  for each row execute procedure public.set_updated_at();
create or replace trigger symbols_updated_at before update on public.symbols
  for each row execute procedure public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- ============================================================

alter table public.profiles enable row level security;
alter table public.boards enable row level security;
alter table public.cells enable row level security;
alter table public.phrases enable row level security;
alter table public.routines enable row level security;
alter table public.routine_steps enable row level security;
alter table public.emotion_logs enable row level security;
alter table public.venues enable row level security;
alter table public.symbol_library enable row level security;
alter table public.symbols enable row level security;
alter table public.communication_logs enable row level security;
alter table public.ndis_goals enable row level security;
alter table public.progress_notes enable row level security;
alter table public.incidents enable row level security;
alter table public.medications enable row level security;
alter table public.medication_logs enable row level security;
alter table public.emergency_contacts enable row level security;
alter table public.support_workers enable row level security;
alter table public.consent_records enable row level security;
alter table public.clinician_shares enable row level security;
alter table public.account_deletion_requests enable row level security;
alter table public.push_tokens enable row level security;
alter table public.biometric_settings enable row level security;
alter table public.ndis_plans enable row level security;
alter table public.ndis_budgets enable row level security;
alter table public.service_agreements enable row level security;
alter table public.behaviour_support_plans enable row level security;
alter table public.appointments enable row level security;
alter table public.complaints enable row level security;
alter table public.support_notes enable row level security;

-- Helper function
create or replace function public.uid() returns uuid as $$
  select auth.uid();
$$ language sql stable;

-- SECURITY DEFINER self-heal RPC: lets a signed-in client guarantee its
-- profiles row exists even if the auth trigger missed it (see migration 007).
create or replace function public.ensure_profile()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'ensure_profile() requires an authenticated session';
  end if;
  insert into public.profiles (id) values (v_uid)
  on conflict (id) do nothing;
end;
$$;
revoke all on function public.ensure_profile() from public;
grant execute on function public.ensure_profile() to authenticated;

-- Profiles: own row only
create policy "profiles_select_own" on public.profiles for select using (id = public.uid());
create policy "profiles_insert_own" on public.profiles for insert with check (id = public.uid());
create policy "profiles_update_own" on public.profiles for update using (id = public.uid());

-- Boards
create policy "boards_own" on public.boards for all using (user_id = public.uid());
-- Cells
create policy "cells_own" on public.cells for all using (user_id = public.uid());
-- Phrases
create policy "phrases_own" on public.phrases for all using (user_id = public.uid());
-- Routines
create policy "routines_own" on public.routines for all using (user_id = public.uid());
-- Routine steps
create policy "routine_steps_own" on public.routine_steps for all using (user_id = public.uid());
-- Emotion logs
create policy "emotion_logs_own" on public.emotion_logs for all using (user_id = public.uid());
-- Venues: own rows or seed rows (public)
create policy "venues_own_or_seed" on public.venues for select using (user_id = public.uid() or is_seed = true);
create policy "venues_insert_own" on public.venues for insert with check (user_id = public.uid());
create policy "venues_update_own" on public.venues for update using (user_id = public.uid());
create policy "venues_delete_own" on public.venues for delete using (user_id = public.uid());
-- Symbol library
create policy "symbol_library_own" on public.symbol_library for all using (user_id = public.uid() or is_public = true);
-- Global Mulberry symbols: public read, service-role writes only
create policy "symbols_public_read_active" on public.symbols for select using (is_active = true);
-- Communication logs
create policy "communication_logs_own" on public.communication_logs for all using (user_id = public.uid());
-- NDIS goals
create policy "ndis_goals_own" on public.ndis_goals for all using (user_id = public.uid());
-- Progress notes
create policy "progress_notes_own" on public.progress_notes for all using (user_id = public.uid());
-- Incidents
create policy "incidents_own" on public.incidents for all using (user_id = public.uid());
-- Medications
create policy "medications_own" on public.medications for all using (user_id = public.uid());
-- Medication logs
create policy "medication_logs_own" on public.medication_logs for all using (user_id = public.uid());
-- Emergency contacts
create policy "emergency_contacts_own" on public.emergency_contacts for all using (user_id = public.uid());
-- Support workers
create policy "support_workers_own" on public.support_workers for all using (user_id = public.uid());
-- Consent records
create policy "consent_records_own" on public.consent_records for all using (user_id = public.uid());
-- Clinician shares
create policy "clinician_shares_owner_full" on public.clinician_shares for all using (owner_id = public.uid()) with check (owner_id = public.uid());
create policy "clinician_shares_clinician_read" on public.clinician_shares for select using (clinician_id = public.uid());
-- Account deletion requests
create policy "account_deletion_own" on public.account_deletion_requests for all using (user_id = public.uid()) with check (user_id = public.uid());
-- Push tokens
create policy "push_tokens_own" on public.push_tokens for all using (user_id = public.uid()) with check (user_id = public.uid());
-- Biometric settings
create policy "biometric_settings_own" on public.biometric_settings for all using (user_id = public.uid()) with check (user_id = public.uid());
-- NDIS plan management
create policy "ndis_plans_own" on public.ndis_plans for all using (user_id = public.uid()) with check (user_id = public.uid());
create policy "ndis_budgets_own" on public.ndis_budgets for all using (user_id = public.uid()) with check (user_id = public.uid());
create policy "service_agreements_own" on public.service_agreements for all using (user_id = public.uid()) with check (user_id = public.uid());
create policy "bsp_own" on public.behaviour_support_plans for all using (user_id = public.uid()) with check (user_id = public.uid());
create policy "appointments_own" on public.appointments for all using (user_id = public.uid()) with check (user_id = public.uid());
create policy "complaints_own" on public.complaints for all using (user_id = public.uid()) with check (user_id = public.uid());
create policy "support_notes_own" on public.support_notes for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ============================================================
-- REALTIME
-- ============================================================
alter publication supabase_realtime add table public.cells;
alter publication supabase_realtime add table public.routines;
alter publication supabase_realtime add table public.routine_steps;
alter publication supabase_realtime add table public.communication_logs;

-- ============================================================
-- STORAGE POLICIES
-- ============================================================

-- Avatars: users manage their own
create policy "avatars_select_own" on storage.objects for select using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "avatars_insert_own" on storage.objects for insert with check (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "avatars_update_own" on storage.objects for update using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "avatars_delete_own" on storage.objects for delete using (bucket_id = 'avatars' and auth.uid()::text = (storage.foldername(name))[1]);

-- Symbols: users manage their own
create policy "symbols_select_own" on storage.objects for select using (bucket_id = 'symbols' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "symbols_insert_own" on storage.objects for insert with check (bucket_id = 'symbols' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "symbols_update_own" on storage.objects for update using (bucket_id = 'symbols' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "symbols_delete_own" on storage.objects for delete using (bucket_id = 'symbols' and auth.uid()::text = (storage.foldername(name))[1]);

-- Mulberry symbols: shared public-read optimized AAC assets
create policy "mulberry_symbols_public_read" on storage.objects for select using (bucket_id = 'mulberry-symbols');

-- Routine images: users manage their own
create policy "routine_images_select_own" on storage.objects for select using (bucket_id = 'routine-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "routine_images_insert_own" on storage.objects for insert with check (bucket_id = 'routine-images' and auth.uid()::text = (storage.foldername(name))[1]);
create policy "routine_images_delete_own" on storage.objects for delete using (bucket_id = 'routine-images' and auth.uid()::text = (storage.foldername(name))[1]);
