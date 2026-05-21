-- ============================================================
-- Migration 011 — CavenLink + TapTalk Unified Platform
--
-- Fixes:
--   1. Extend profiles with role/web-app columns
--   2. Create audit_logs table
--   3. Create shifts, workers, business_clients (migrate from exported prototype)
--   4. Create participant_references, practitioner_submissions
--   5. Create participant_worker_links (cross-role RLS bridge)
--   6. Create goals alias view → ndis_goals
--   7. Create communications alias view → communication_logs
--   8. Create support_plans table
--   9. Fix handle_new_user trigger to persist role fields
--  10. Add cross-role RLS policies for worker→participant reads
--  11. Add business owner RLS for their clients/workers
-- ============================================================

-- ─────────────────────────────────────────────────────────────
-- 1. EXTEND PROFILES TABLE
-- ─────────────────────────────────────────────────────────────

-- Canonical role (matches web-app roles)
alter table public.profiles add column if not exists role text
  check (role in ('participant','guardian','support_worker','owner','practitioner'));

-- Legacy / secondary role field (web app checks both)
alter table public.profiles add column if not exists user_role text;

-- Display name (shown instead of full_name in some UIs)
alter table public.profiles add column if not exists display_name text;

-- Organisation / agency for workers
alter table public.profiles add column if not exists organisation text;

-- Business owner fields
alter table public.profiles add column if not exists business_id text;
alter table public.profiles add column if not exists business_name text;
alter table public.profiles add column if not exists legal_entity_name text;
alter table public.profiles add column if not exists abn text;
alter table public.profiles add column if not exists acn text;
alter table public.profiles add column if not exists business_entity_type text;
alter table public.profiles add column if not exists ndis_provider_number text;
alter table public.profiles add column if not exists ndis_registered boolean default false;
alter table public.profiles add column if not exists business_address text;
alter table public.profiles add column if not exists business_phone text;

-- Support worker fields
alter table public.profiles add column if not exists support_worker_business_id text;
alter table public.profiles add column if not exists worker_screening_number text;

-- Guardian fields
alter table public.profiles add column if not exists guardian_relationship text;
alter table public.profiles add column if not exists dependent_name text;
alter table public.profiles add column if not exists dependent_ndis_number text;
alter table public.profiles add column if not exists linked_participant_id uuid references public.profiles(id) on delete set null;
alter table public.profiles add column if not exists guardian_authority_confirmed boolean default false;
alter table public.profiles add column if not exists guardian_dob date;

-- Practitioner fields
alter table public.profiles add column if not exists practitioner_type text;

-- Disability / participant profile extras
alter table public.profiles add column if not exists disability_type text;
alter table public.profiles add column if not exists primary_contact_name text;
alter table public.profiles add column if not exists primary_contact_phone text;
alter table public.profiles add column if not exists primary_contact_relationship text;

-- ─────────────────────────────────────────────────────────────
-- 2. AUDIT LOGS
-- ─────────────────────────────────────────────────────────────

create table if not exists public.audit_logs (
  id            uuid primary key default uuid_generate_v4(),
  action        text not null,
  entity        text,
  entity_id     text,
  participant_id uuid references public.profiles(id) on delete set null,
  carer_id      uuid references public.profiles(id) on delete set null,
  carer_email   text,
  details       jsonb,
  business_id   text,
  created_at    timestamptz default now()
);

create index if not exists audit_logs_participant_idx on public.audit_logs (participant_id);
create index if not exists audit_logs_carer_idx       on public.audit_logs (carer_id);
create index if not exists audit_logs_business_idx    on public.audit_logs (business_id);
create index if not exists audit_logs_created_idx     on public.audit_logs (created_at desc);

alter table public.audit_logs enable row level security;

-- Workers/owners can read logs for their business
create policy "audit_logs_business_read" on public.audit_logs
  for select using (
    business_id is not null
    and business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- Workers can insert their own action logs
create policy "audit_logs_insert_own" on public.audit_logs
  for insert with check (carer_id = auth.uid() or participant_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- 3. SHIFTS (replaces exported prototype Shift entity)
-- ─────────────────────────────────────────────────────────────

create table if not exists public.shifts (
  id                  uuid primary key default uuid_generate_v4(),
  business_id         text,
  participant_id      uuid references public.profiles(id) on delete set null,
  participant_name    text,
  carer_id            uuid references public.profiles(id) on delete set null,
  carer_name          text,
  start_time          timestamptz not null,
  end_time            timestamptz not null,
  clock_in_time       timestamptz,
  clock_out_time      timestamptz,
  location            text,
  service_type        text default 'personal_care'
    check (service_type in ('personal_care','community_access','domestic','transport','respite','therapy','other')),
  status              text default 'scheduled'
    check (status in ('scheduled','in_progress','completed','cancelled')),
  notes               text,
  color               text,
  care_plan           text,
  behaviour_support   text,
  ndis_safety         text,
  description         text,
  allergies           text,
  signature_data      text,
  shift_notes         text,
  km_start            numeric,
  km_end              numeric,
  km_total            numeric,
  km_route            text,
  recurrence_id       uuid,
  recurrence_rule     jsonb,
  is_recurring_master boolean default false,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create index if not exists shifts_business_idx     on public.shifts (business_id);
create index if not exists shifts_carer_idx        on public.shifts (carer_id);
create index if not exists shifts_participant_idx  on public.shifts (participant_id);
create index if not exists shifts_start_idx        on public.shifts (start_time desc);
create index if not exists shifts_recurrence_idx   on public.shifts (recurrence_id);

create or replace trigger shifts_updated_at before update on public.shifts
  for each row execute procedure public.set_updated_at();

alter table public.shifts enable row level security;

-- Business owners see all shifts in their business
create policy "shifts_owner_all" on public.shifts
  for all using (
    business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- Workers see their own assigned shifts
create policy "shifts_carer_own" on public.shifts
  for all using (carer_id = auth.uid());

-- Participants see shifts where they are the participant
create policy "shifts_participant_read" on public.shifts
  for select using (participant_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- 4. WORKERS (replaces exported prototype Worker entity)
-- ─────────────────────────────────────────────────────────────

create table if not exists public.workers (
  id                              uuid primary key default uuid_generate_v4(),
  business_id                     text not null,
  profile_id                      uuid references public.profiles(id) on delete set null,
  full_name                       text not null,
  email                           text,
  phone                           text,
  role_title                      text,
  employment_type                 text default 'casual'
    check (employment_type in ('full_time','part_time','casual','contractor')),
  hourly_rate                     numeric,
  start_date                      date,
  ndis_worker_screening_number    text,
  ndis_worker_screening_expiry    date,
  first_aid_expiry                date,
  cpr_expiry                      date,
  police_check_expiry             date,
  wwcc_number                     text,
  wwcc_expiry                     date,
  drivers_licence                 text,
  vehicle_registration            text,
  qualifications                  text[],
  specialisations                 text[],
  availability                    text,
  availability_weekly             jsonb,
  leave_periods                   jsonb,
  assigned_clients                text[],
  status                          text default 'pending_onboarding'
    check (status in ('invited','active','on_leave','terminated','pending_onboarding')),
  invite_token                    text unique,
  invite_sent_at                  timestamptz,
  emergency_contact_name          text,
  emergency_contact_phone         text,
  notes                           text,
  created_at                      timestamptz default now(),
  updated_at                      timestamptz default now()
);

create index if not exists workers_business_idx  on public.workers (business_id);
create index if not exists workers_profile_idx   on public.workers (profile_id);
create index if not exists workers_status_idx    on public.workers (business_id, status);

create or replace trigger workers_updated_at before update on public.workers
  for each row execute procedure public.set_updated_at();

alter table public.workers enable row level security;

-- Business owners manage their workers
create policy "workers_owner_all" on public.workers
  for all using (
    business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- Workers can read their own record
create policy "workers_self_read" on public.workers
  for select using (profile_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- 5. BUSINESS CLIENTS (replaces exported prototype BusinessClient entity)
-- ─────────────────────────────────────────────────────────────

create table if not exists public.business_clients (
  id                            uuid primary key default uuid_generate_v4(),
  business_id                   text not null,
  participant_profile_id        uuid references public.profiles(id) on delete set null,
  full_name                     text not null,
  preferred_name                text,
  ndis_number                   text not null,
  date_of_birth                 date,
  gender                        text,
  address                       text,
  phone                         text,
  email                         text,
  primary_contact_name          text,
  primary_contact_relationship  text,
  primary_contact_phone         text,
  plan_start_date               date,
  plan_end_date                 date,
  plan_management_type          text default 'plan_managed'
    check (plan_management_type in ('self_managed','plan_managed','agency_managed')),
  plan_manager_name             text,
  plan_manager_email            text,
  total_funding                 numeric,
  funding_used                  numeric default 0,
  support_categories            text[],
  primary_disability            text,
  communication_needs           text,
  allergies                     text,
  medications                   text,
  behaviour_support_plan        boolean default false,
  restrictive_practices         boolean default false,
  notes                         text,
  status                        text default 'active'
    check (status in ('active','on_hold','discharged')),
  assigned_workers              text[],
  documents                     jsonb,
  created_at                    timestamptz default now(),
  updated_at                    timestamptz default now()
);

create index if not exists business_clients_business_idx     on public.business_clients (business_id);
create index if not exists business_clients_participant_idx  on public.business_clients (participant_profile_id);
create index if not exists business_clients_ndis_idx         on public.business_clients (ndis_number);

create or replace trigger business_clients_updated_at before update on public.business_clients
  for each row execute procedure public.set_updated_at();

alter table public.business_clients enable row level security;

-- Business owners manage their clients
create policy "business_clients_owner_all" on public.business_clients
  for all using (
    business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- Workers see clients assigned to their business
create policy "business_clients_worker_read" on public.business_clients
  for select using (
    business_id = (select support_worker_business_id from public.profiles where id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────────
-- 6. PARTICIPANT REFERENCES (replaces exported prototype ParticipantReference)
-- ─────────────────────────────────────────────────────────────

create table if not exists public.participant_references (
  id                          uuid primary key default uuid_generate_v4(),
  code                        text not null unique,
  participant_id              uuid references public.profiles(id) on delete cascade,
  participant_ndis            text,
  participant_name            text,
  issued_by_role              text not null check (issued_by_role in ('participant','guardian')),
  issued_by_email             text,
  business_id                 text,
  support_worker_id           uuid references public.profiles(id) on delete set null,
  expires_at                  timestamptz,
  revoked                     boolean default false,
  claimed_by_practitioner_id  uuid references public.profiles(id) on delete set null,
  claimed_at                  timestamptz,
  notes                       text,
  created_at                  timestamptz default now()
);

create index if not exists participant_refs_participant_idx    on public.participant_references (participant_id);
create index if not exists participant_refs_code_idx           on public.participant_references (code);
create index if not exists participant_refs_practitioner_idx   on public.participant_references (claimed_by_practitioner_id);

alter table public.participant_references enable row level security;

-- Participants and guardians manage their own refs
create policy "participant_refs_owner" on public.participant_references
  for all using (participant_id = auth.uid());

-- Practitioners can read a ref by code (for claim flow — no RLS bypass needed, code is secret)
create policy "participant_refs_practitioner_read" on public.participant_references
  for select using (claimed_by_practitioner_id = auth.uid() or participant_id = auth.uid());

-- ─────────────────────────────────────────────────────────────
-- 7. PRACTITIONER SUBMISSIONS (replaces exported prototype PractitionerSubmission)
-- ─────────────────────────────────────────────────────────────

create table if not exists public.practitioner_submissions (
  id                  uuid primary key default uuid_generate_v4(),
  business_id         text,
  participant_id      uuid references public.profiles(id) on delete set null,
  participant_ndis    text,
  participant_name    text,
  practitioner_id     uuid references public.profiles(id) on delete set null,
  practitioner_name   text,
  practitioner_type   text check (practitioner_type in (
    'behaviour_practitioner','speech_pathologist','occupational_therapist',
    'psychologist','physiotherapist','other'
  )),
  reference_number    text not null,
  submission_type     text not null default 'progress_note' check (submission_type in (
    'progress_note','goal','plan','task','document','incident'
  )),
  title               text,
  content             text,
  file_url            text,
  file_name           text,
  status              text default 'new' check (status in ('new','acknowledged','in_progress','complete','archived')),
  due_date            date,
  visible_to_roles    text[],
  data                jsonb,
  created_at          timestamptz default now(),
  updated_at          timestamptz default now()
);

create index if not exists prac_submissions_participant_idx  on public.practitioner_submissions (participant_id);
create index if not exists prac_submissions_practitioner_idx on public.practitioner_submissions (practitioner_id);
create index if not exists prac_submissions_business_idx     on public.practitioner_submissions (business_id);
create index if not exists prac_submissions_status_idx       on public.practitioner_submissions (participant_id, status);

create or replace trigger practitioner_submissions_updated_at before update on public.practitioner_submissions
  for each row execute procedure public.set_updated_at();

alter table public.practitioner_submissions enable row level security;

-- Practitioners manage their own submissions
create policy "prac_submissions_practitioner_own" on public.practitioner_submissions
  for all using (practitioner_id = auth.uid());

-- Participants read submissions about themselves
create policy "prac_submissions_participant_read" on public.practitioner_submissions
  for select using (participant_id = auth.uid());

-- Business owners read submissions for their business
create policy "prac_submissions_owner_read" on public.practitioner_submissions
  for select using (
    business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- Workers read submissions where they are visible
create policy "prac_submissions_worker_read" on public.practitioner_submissions
  for select using (
    business_id = (select support_worker_business_id from public.profiles where id = auth.uid())
    and (visible_to_roles @> array['support_worker'] or visible_to_roles is null)
  );

-- ─────────────────────────────────────────────────────────────
-- 8. PARTICIPANT–WORKER LINKS  (cross-role RLS bridge)
--    Allows a worker to read a participant's clinical data once linked
-- ─────────────────────────────────────────────────────────────

create table if not exists public.participant_worker_links (
  id              uuid primary key default uuid_generate_v4(),
  participant_id  uuid not null references public.profiles(id) on delete cascade,
  worker_id       uuid not null references public.profiles(id) on delete cascade,
  business_id     text,
  access_level    text not null default 'view' check (access_level in ('view','edit')),
  granted_by      uuid references public.profiles(id) on delete set null,
  granted_at      timestamptz default now(),
  revoked_at      timestamptz,
  unique (participant_id, worker_id)
);

create index if not exists pwl_participant_idx on public.participant_worker_links (participant_id);
create index if not exists pwl_worker_idx      on public.participant_worker_links (worker_id);

alter table public.participant_worker_links enable row level security;

-- Participants manage their own links
create policy "pwl_participant_manage" on public.participant_worker_links
  for all using (participant_id = auth.uid());

-- Workers read links they are part of
create policy "pwl_worker_read" on public.participant_worker_links
  for select using (worker_id = auth.uid());

-- Business owners manage links for their business
create policy "pwl_owner_manage" on public.participant_worker_links
  for all using (
    business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────────
-- 9. SUPPORT PLANS  (web app uses supabase.from('support_plans'))
-- ─────────────────────────────────────────────────────────────

create table if not exists public.support_plans (
  id              uuid primary key default uuid_generate_v4(),
  participant_id  uuid references public.profiles(id) on delete cascade,
  business_id     text,
  title           text not null,
  review_date     date,
  ndis_plan_start date,
  ndis_plan_end   date,
  plan_manager    text,
  key_goals       text,
  status          text default 'active' check (status in ('active','under_review','archived')),
  notes           text,
  created_at      timestamptz default now(),
  updated_at      timestamptz default now()
);

create index if not exists support_plans_participant_idx on public.support_plans (participant_id);
create index if not exists support_plans_business_idx   on public.support_plans (business_id);

create or replace trigger support_plans_updated_at before update on public.support_plans
  for each row execute procedure public.set_updated_at();

alter table public.support_plans enable row level security;

create policy "support_plans_participant_own" on public.support_plans
  for all using (participant_id = auth.uid());

create policy "support_plans_owner_read" on public.support_plans
  for select using (
    business_id = (select business_id from public.profiles where id = auth.uid())
  );

create policy "support_plans_worker_read" on public.support_plans
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = support_plans.participant_id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 10. COMPATIBLE VIEW ALIASES
--     Web app uses 'goals' and 'communications' — provide views
--     so old code keeps working without a rewrite
-- ─────────────────────────────────────────────────────────────

create or replace view public.goals as
  select
    id,
    user_id                   as participant_id,
    user_id,
    title,
    description,
    category,
    target_date,
    progress,
    status,
    null::text                as ndis_support_area,
    created_at,
    updated_at
  from public.ndis_goals;

create or replace view public.communications as
  select
    id,
    user_id,
    utterance,
    input_type,
    timestamp                 as created_at,
    timestamp
  from public.communication_logs;

-- ─────────────────────────────────────────────────────────────
-- 11. CROSS-ROLE RLS — worker reads participant clinical data
--     via participant_worker_links
-- ─────────────────────────────────────────────────────────────

-- Incidents: linked workers can read
create policy "incidents_linked_worker_read" on public.incidents
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = incidents.user_id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- Medications: linked workers can read
create policy "medications_linked_worker_read" on public.medications
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = medications.user_id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- Routines: linked workers can read
create policy "routines_linked_worker_read" on public.routines
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = routines.user_id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- Emergency contacts: linked workers can read
create policy "emergency_contacts_linked_worker_read" on public.emergency_contacts
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = emergency_contacts.user_id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- Behaviour support plans: linked workers can read
create policy "bsp_linked_worker_read" on public.behaviour_support_plans
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = behaviour_support_plans.user_id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- ─────────────────────────────────────────────────────────────
-- 12. FIX handle_new_user TRIGGER
--     Write role fields from auth metadata into profiles
-- ─────────────────────────────────────────────────────────────

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer
set search_path = public
as $$
declare
  v_meta jsonb := coalesce(new.raw_user_meta_data, '{}'::jsonb);
  v_role text  := coalesce(v_meta->>'role', v_meta->>'user_role', 'participant');
begin
  insert into public.profiles (
    id,
    full_name,
    role,
    user_role,
    user_type,
    -- business owner fields
    business_name,
    legal_entity_name,
    abn,
    acn,
    business_entity_type,
    ndis_provider_number,
    ndis_registered,
    business_address,
    business_phone,
    -- support worker fields
    support_worker_business_id,
    worker_screening_number,
    -- participant fields
    ndis_number,
    date_of_birth,
    -- guardian fields
    guardian_relationship,
    dependent_name,
    dependent_ndis_number,
    guardian_authority_confirmed,
    guardian_dob,
    -- practitioner fields
    practitioner_type
  ) values (
    new.id,
    coalesce(v_meta->>'full_name', ''),
    v_role,
    v_role,
    -- map canonical role to legacy user_type
    case v_role
      when 'participant'    then 'participant'
      when 'guardian'       then 'caregiver'
      when 'support_worker' then 'worker'
      when 'owner'          then 'worker'
      when 'practitioner'   then 'worker'
      else 'participant'
    end,
    v_meta->>'business_name',
    v_meta->>'legal_entity_name',
    v_meta->>'abn',
    v_meta->>'acn',
    v_meta->>'business_entity_type',
    v_meta->>'ndis_provider_number',
    (v_meta->>'ndis_registered')::boolean,
    v_meta->>'business_address',
    v_meta->>'business_phone',
    v_meta->>'support_worker_business_id',
    v_meta->>'worker_screening_number',
    v_meta->>'ndis_number',
    (v_meta->>'date_of_birth')::date,
    v_meta->>'guardian_relationship',
    v_meta->>'dependent_name',
    v_meta->>'dependent_ndis_number',
    (v_meta->>'guardian_authority_confirmed')::boolean,
    (v_meta->>'guardian_dob')::date,
    v_meta->>'practitioner_type'
  )
  on conflict (id) do update set
    role                        = excluded.role,
    user_role                   = excluded.user_role,
    full_name                   = coalesce(excluded.full_name, profiles.full_name),
    business_name               = coalesce(excluded.business_name, profiles.business_name),
    legal_entity_name           = coalesce(excluded.legal_entity_name, profiles.legal_entity_name),
    abn                         = coalesce(excluded.abn, profiles.abn),
    support_worker_business_id  = coalesce(excluded.support_worker_business_id, profiles.support_worker_business_id),
    worker_screening_number     = coalesce(excluded.worker_screening_number, profiles.worker_screening_number),
    ndis_number                 = coalesce(excluded.ndis_number, profiles.ndis_number),
    practitioner_type           = coalesce(excluded.practitioner_type, profiles.practitioner_type);

  return new;
end;
$$;

-- Re-register trigger
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ─────────────────────────────────────────────────────────────
-- 13. PROFILES — allow workers/owners to read linked profiles
-- ─────────────────────────────────────────────────────────────

-- Workers can read profiles of participants linked to them
create policy "profiles_linked_worker_read" on public.profiles
  for select using (
    exists (
      select 1 from public.participant_worker_links
      where participant_id = profiles.id
        and worker_id = auth.uid()
        and revoked_at is null
    )
  );

-- Business owners can read profiles of workers in their business
create policy "profiles_owner_read_workers" on public.profiles
  for select using (
    support_worker_business_id = (select business_id from public.profiles where id = auth.uid())
  );

-- ─────────────────────────────────────────────────────────────
-- 14. REALTIME — add new tables
-- ─────────────────────────────────────────────────────────────

alter publication supabase_realtime add table public.shifts;
alter publication supabase_realtime add table public.support_plans;
alter publication supabase_realtime add table public.practitioner_submissions;

notify pgrst, 'reload schema';
