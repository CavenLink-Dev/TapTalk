-- Allow authenticated users to create their own profile row.
--
-- boards.user_id/cells.user_id/phrases.user_id all reference public.profiles(id).
-- The auth trigger normally creates this row, but older accounts or projects
-- created before the trigger can be missing it. The app self-heals by upserting
-- public.profiles(id) before creating the first board; this policy permits only
-- that exact own-row insert.

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles
  for insert
  with check (id = public.uid());
