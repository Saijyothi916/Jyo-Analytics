-- SECURITY FIX: protect_profile_role() was SECURITY DEFINER, so inside it
-- current_user was always the function owner and the "API caller" check never
-- matched — a signed-in user could set their own role to 'admin'.
-- The trigger now runs with the caller's privileges (SECURITY INVOKER) and also
-- checks the request's JWT role, which PostgREST sets for every API request.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
declare
  api_role text := coalesce(nullif(current_setting('request.jwt.claims', true), '')::json ->> 'role', '');
begin
  if new.role is distinct from old.role then
    -- Requests from the public API (anon / authenticated) may only change roles
    -- through admin_set_role(), which runs as the function owner after its own
    -- is_admin() check. Direct table updates by API users are always refused.
    if (current_user in ('authenticated', 'anon') or api_role in ('authenticated', 'anon'))
       and current_user not in ('postgres', 'supabase_admin') then
      raise exception 'Only administrators can change roles' using errcode = '42501';
    end if;
    -- Nobody can change their own role (prevents an admin locking everyone out).
    if old.id = auth.uid() then
      raise exception 'Administrators cannot change their own role' using errcode = '42501';
    end if;
  end if;
  return new;
end;
$$;
