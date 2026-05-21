-- VocaLink — additive migration
-- Run in Supabase SQL Editor to create tables that may have been
-- added to schema.sql after the initial project was set up.
-- Safe to run multiple times: all statements use IF NOT EXISTS or
-- DROP IF EXISTS guards.

-- ── support_workers ─────────────────────────────────────────────────────────
create table if not exists public.support_workers (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  name text not null,
  agency text,
  role text,
  phone text,
  email text,
  access_level text default 'view', -- 'view' | 'edit'
  created_at timestamptz default now()
);

alter table public.support_workers enable row level security;

drop policy if exists "support_workers_own" on public.support_workers;
create policy "support_workers_own" on public.support_workers for all using (user_id = public.uid());

-- ── consent_records ──────────────────────────────────────────────────────────
create table if not exists public.consent_records (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  consent_type text not null,
  granted boolean not null default false,
  version text,
  ip_hash text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.consent_records enable row level security;

drop policy if exists "consent_records_own" on public.consent_records;
create policy "consent_records_own" on public.consent_records for all using (user_id = public.uid());
