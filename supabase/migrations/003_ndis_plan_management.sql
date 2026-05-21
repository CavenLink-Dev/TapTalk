-- VocaLink — NDIS plan management additive migration.
-- Adds tables backing: NDIS plan tracking, budget categories, service
-- agreements, behaviour support plans, and appointment scheduling.
-- Safe to re-run.

-- ── ndis_plans ─────────────────────────────────────────────────────────────
-- A participant may hold multiple NDIS plans over time (renewal history).
create table if not exists public.ndis_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  plan_number text,
  start_date date not null,
  end_date date not null,
  total_funding numeric(12,2),
  management_type text, -- 'self' | 'plan_managed' | 'agency_managed' | 'mixed'
  status text not null default 'active', -- 'active' | 'expired' | 'review_pending'
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists ndis_plans_user_idx on public.ndis_plans (user_id);
create index if not exists ndis_plans_status_idx on public.ndis_plans (user_id, status);

alter table public.ndis_plans enable row level security;

drop policy if exists "ndis_plans_own" on public.ndis_plans;
create policy "ndis_plans_own" on public.ndis_plans
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── ndis_budgets ───────────────────────────────────────────────────────────
-- Budget allocation per NDIS support category (Core / Capacity / Capital).
create table if not exists public.ndis_budgets (
  id uuid primary key default uuid_generate_v4(),
  plan_id uuid not null references public.ndis_plans on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  category text not null, -- 'core' | 'capacity_building' | 'capital'
  subcategory text,
  allocated numeric(12,2) not null default 0,
  spent numeric(12,2) not null default 0,
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists ndis_budgets_plan_idx on public.ndis_budgets (plan_id);
create index if not exists ndis_budgets_user_idx on public.ndis_budgets (user_id);

alter table public.ndis_budgets enable row level security;

drop policy if exists "ndis_budgets_own" on public.ndis_budgets;
create policy "ndis_budgets_own" on public.ndis_budgets
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── service_agreements ─────────────────────────────────────────────────────
-- Per-provider service agreement records.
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
  rate_unit text, -- 'hour' | 'session' | 'item' | 'day'
  total_committed numeric(12,2),
  cancellation_terms text,
  document_url text,
  status text not null default 'active', -- 'active' | 'expired' | 'terminated'
  notes text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists service_agreements_user_idx on public.service_agreements (user_id);
create index if not exists service_agreements_plan_idx on public.service_agreements (plan_id);

alter table public.service_agreements enable row level security;

drop policy if exists "service_agreements_own" on public.service_agreements;
create policy "service_agreements_own" on public.service_agreements
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── behaviour_support_plans ────────────────────────────────────────────────
-- Behaviour support plan (BSP) records + restrictive practice tracking.
create table if not exists public.behaviour_support_plans (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  practitioner_name text,
  practitioner_registration text,
  start_date date,
  review_date date,
  triggers text,
  strategies text,
  restrictive_practices text, -- documented authorised practices
  status text not null default 'active', -- 'active' | 'under_review' | 'archived'
  document_url text,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists bsp_user_idx on public.behaviour_support_plans (user_id);

alter table public.behaviour_support_plans enable row level security;

drop policy if exists "bsp_own" on public.behaviour_support_plans;
create policy "bsp_own" on public.behaviour_support_plans
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── appointments ───────────────────────────────────────────────────────────
-- Scheduled appointments with providers / clinicians.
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
  status text not null default 'scheduled', -- 'scheduled' | 'completed' | 'cancelled' | 'no_show'
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create index if not exists appointments_user_idx on public.appointments (user_id);
create index if not exists appointments_when_idx on public.appointments (user_id, scheduled_at);

alter table public.appointments enable row level security;

drop policy if exists "appointments_own" on public.appointments;
create policy "appointments_own" on public.appointments
  for all using (user_id = public.uid()) with check (user_id = public.uid());

-- ── complaints ─────────────────────────────────────────────────────────────
-- NDIS Quality and Safeguards Commission complaint log.
create table if not exists public.complaints (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references public.profiles on delete cascade,
  about_provider text,
  category text, -- 'service_quality' | 'staff_conduct' | 'safety' | 'billing' | 'other'
  description text not null,
  submitted_to text, -- 'ndis_commission' | 'provider' | 'advocate' | 'sacat'
  reference_number text,
  status text not null default 'open', -- 'open' | 'in_progress' | 'resolved' | 'withdrawn'
  outcome text,
  occurred_at timestamptz,
  submitted_at timestamptz default now(),
  resolved_at timestamptz,
  created_at timestamptz default now()
);

create index if not exists complaints_user_idx on public.complaints (user_id);

alter table public.complaints enable row level security;

drop policy if exists "complaints_own" on public.complaints;
create policy "complaints_own" on public.complaints
  for all using (user_id = public.uid()) with check (user_id = public.uid());
