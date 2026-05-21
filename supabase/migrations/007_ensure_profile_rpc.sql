-- Migration 007: Provide a SECURITY DEFINER RPC for profile self-heal.
--
-- Background
-- ----------
-- public.profiles is FK'd to by many user-owned tables (boards, cells,
-- phrases, etc.). Normally the auth.users insert trigger handle_new_user()
-- creates the row, but on some older accounts or in race conditions the row
-- is missing. RLS policy "profiles_insert_own" then blocks the client's
-- attempt to upsert its own row because public.uid() returns NULL or the
-- request runs before the JWT claims are visible to the policy evaluator.
--
-- This migration adds a SECURITY DEFINER function that runs with the table
-- owner's privileges and unambiguously inserts/updates the row for the
-- calling auth.uid(). The client calls supabase.rpc('ensure_profile') as a
-- bullet-proof fallback to the direct upsert.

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

  insert into public.profiles (id)
  values (v_uid)
  on conflict (id) do nothing;
end;
$$;

revoke all on function public.ensure_profile() from public;
grant execute on function public.ensure_profile() to authenticated;
