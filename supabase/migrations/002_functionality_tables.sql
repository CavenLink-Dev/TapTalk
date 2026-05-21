-- VocaLink — Functionality commit additive migration.
-- Adds tables that back: clinician share, account deletion (App Store 5.1.1
-- + NDIS Privacy Act), push notifications, and biometric unlock preferences.
-- Safe to re-run.

-- ── clinician_shares ───────────────────────────────────────────────────────
create table if not exists public.clinician_shares (
  id uuid primary key default uuid_generate_v4(),
  owner_id uuid not null references public.profiles on delete cascade,
  clinician_id uuid references public.profiles on delete set null,
  invitee_email text,
  invite_token text unique,
  permissions text[] not null default array[]::text[],
  status text not null default 'pending', -- 'pending' | 'active' | 'revoked' | 'expired'
  expires_at timestamptz,
  created_at timestamptz default now(),
  accepted_at timestamptz,
  revoked_at timestamptz
);

create index if not exists clinician_shares_owner_idx on public.clinician_shares (owner_id);
create index if not exists clinician_shares_clinician_idx on public.clinician_shares (clinician_id);
create index if not exists clinician_shares_invite_token_idx on public.clinician_shares (invite_token);

alter table public.clinician_shares enable row level security;

drop policy if exists "clinician_shares_owner_full" on public.clinician_shares;
create policy "clinician_shares_owner_full" on public.clinician_shares
  for all using (owner_id = public.uid()) with check (owner_id = public.uid());

drop policy if exists "clinician_shares_clinician_read" on public.clinician_shares;
create policy "clinician_shares_clinician_read" on public.clinician_shares
  for select using (clinician_id = public.uid());

-- ── account_deletion_requests ──────────────────────────────────────────────
-- App Store 5.1.1(v) + NDIS Privacy Act 1988: every user must be able to
-- request deletion in-app. We keep a 30-day grace window so they can cancel.
create table if not exists public.account_deletion_requests (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null unique references public.profiles on delete cascade,
  reason text,
  status text not null default 'pending', -- 'pending' | 'cancelled' | 'completed'
  scheduled_for timestamptz not null,
  created_at timestamptz default now(),
  cancelled_at timestamptz,
  completed_at timestamptz
);

create index if not exists account_deletion_requests_status_idx
  on public.account_deletion_requests (status, scheduled_for);

alter table public.account_deletion_requests enable row level security;

drop policy if exists "account_deletion_own" on public.account_deletion_requests;
create policy "account_deletion_own" on public.account_deletion_requests
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── push_tokens ────────────────────────────────────────────────────────────
create table if not exists public.push_tokens (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  token text not null unique,
  platform text not null, -- 'ios' | 'android' | 'web'
  created_at timestamptz default now(),
  last_seen_at timestamptz default now()
);

create index if not exists push_tokens_user_idx on public.push_tokens (user_id);

alter table public.push_tokens enable row level security;

drop policy if exists "push_tokens_own" on public.push_tokens;
create policy "push_tokens_own" on public.push_tokens
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── biometric_settings ─────────────────────────────────────────────────────
-- Per-user preferences for caregiver biometric unlock. Actual auth is local
-- (LocalAuthentication.authenticateAsync); we only persist the preference +
-- audit of last successful unlock so a clinician can see access history.
create table if not exists public.biometric_settings (
  user_id uuid primary key references public.profiles on delete cascade,
  caregiver_unlock_enabled boolean not null default false,
  last_unlock_at timestamptz,
  last_unlock_platform text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

alter table public.biometric_settings enable row level security;

drop policy if exists "biometric_settings_own" on public.biometric_settings;
create policy "biometric_settings_own" on public.biometric_settings
  for all using (user_id = public.uid()) with check (user_id = public.uid());
