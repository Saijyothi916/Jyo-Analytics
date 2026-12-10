-- Launch hardening.
-- 1. Sign-up throttling: accounts are created server-side (already confirmed),
--    so Supabase's own per-IP sign-up limit does not apply. This table counts
--    recent sign-ups per network (a SHA-256 hash of the IP, never the raw IP)
--    and is only reachable through a function the server calls with the
--    service-role key.
-- 2. Missing index for profiles.career_path_id.

create table if not exists public.signup_attempts (
  id          bigint generated always as identity primary key,
  ip_hash     text not null check (char_length(ip_hash) = 64),
  created_at  timestamptz not null default now()
);
create index if not exists signup_attempts_ip_time_idx on public.signup_attempts (ip_hash, created_at desc);
alter table public.signup_attempts enable row level security;
revoke all on public.signup_attempts from anon, authenticated;

-- Records an attempt and returns true when it is allowed (fewer than p_limit
-- attempts from the same network within p_window). Also prunes old rows.
create or replace function public.register_signup_attempt(p_ip_hash text, p_limit integer default 30, p_window interval default interval '1 hour')
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  recent integer;
begin
  if p_ip_hash is null or char_length(p_ip_hash) <> 64 then
    return true;
  end if;
  -- Serialise attempts from the same network so concurrent requests count correctly.
  perform pg_advisory_xact_lock(hashtext(p_ip_hash));
  delete from public.signup_attempts where created_at < now() - interval '1 day';
  select count(*) into recent from public.signup_attempts
   where ip_hash = p_ip_hash and created_at > now() - p_window;
  if recent >= p_limit then
    return false;
  end if;
  insert into public.signup_attempts (ip_hash) values (p_ip_hash);
  return true;
end;
$$;
revoke all on function public.register_signup_attempt(text, integer, interval) from public, anon, authenticated;
grant execute on function public.register_signup_attempt(text, integer, interval) to service_role;

create index if not exists profiles_career_path_idx on public.profiles (career_path_id);

-- 3. Roadmap progress summary, counted in the database. The roadmap pages used
--    to download every lesson id (about 1,000 rows) on each visit just to work
--    out percentages; this returns one small row per visible career path.
--    Runs as the caller's own user (auth.uid()) and only covers paths that user
--    may see. Topics without a daily plan count as one unit each.
create or replace function public.roadmap_progress_summary(p_path_id uuid default null)
returns table (career_path_id uuid, topics integer, topics_done integer, units integer, units_done integer)
language sql
stable
security definer
set search_path = ''
as $$
  with visible as (
    select c.id from public.career_paths c
    where (p_path_id is null or c.id = p_path_id)
      and ((c.is_template and c.published) or c.owner_id = auth.uid() or public.is_admin())
  ),
  per_topic as (
    select
      rt.career_path_id,
      rt.id,
      coalesce(up.status = 'completed', false) as topic_done,
      (select count(*) from public.roadmap_topic_steps s where s.topic_id = rt.id)::integer as steps,
      (select count(*) from public.roadmap_topic_steps s
         join public.user_step_progress p on p.step_id = s.id and p.user_id = auth.uid()
        where s.topic_id = rt.id)::integer as steps_done
    from public.roadmap_topics rt
    join visible v on v.id = rt.career_path_id
    left join public.user_topic_progress up on up.topic_id = rt.id and up.user_id = auth.uid()
  )
  select
    career_path_id,
    count(*)::integer,
    count(*) filter (where topic_done)::integer,
    sum(case when steps > 0 then steps else 1 end)::integer,
    sum(case when steps > 0 then steps_done when topic_done then 1 else 0 end)::integer
  from per_topic
  group by career_path_id;
$$;
revoke all on function public.roadmap_progress_summary(uuid) from public, anon;
grant execute on function public.roadmap_progress_summary(uuid) to authenticated, service_role;
