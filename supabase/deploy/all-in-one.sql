-- Jyo Analytics: complete database setup in one file.
-- Paste into Supabase → SQL Editor → Run, ONCE, on a new empty project.
-- Generated from supabase/migrations/* (same content, same order).
begin;

-- ===== supabase/migrations/20261209000100_core_schema.sql =====
-- =============================================================================
-- Jyo Analytics — core schema
-- "Always the comeback should be stronger."
--
-- Every user-owned table has Row Level Security enabled and is scoped to
-- auth.uid(). Shared content (quotes, roadmaps, AI tools, resources) is
-- readable by everyone and writable only by administrators.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- Enumerated types
-- ---------------------------------------------------------------------------
create type public.career_status as enum (
  'career_break', 'fresher', 'job_seeker', 'working_professional', 'career_switcher'
);
create type public.experience_level as enum ('beginner', 'intermediate', 'advanced');
create type public.app_role as enum ('user', 'admin');
create type public.task_priority as enum ('low', 'medium', 'high');
create type public.task_category as enum (
  'learning', 'practice', 'project', 'interview', 'resource', 'other'
);
create type public.topic_status as enum ('not_started', 'in_progress', 'completed');
create type public.goal_type as enum (
  'daily', 'weekly', 'monthly', 'challenge_30', 'challenge_60', 'plan_90'
);
create type public.goal_status as enum ('not_started', 'in_progress', 'completed', 'paused');
create type public.application_status as enum (
  'applied', 'assessment', 'interview', 'selected', 'rejected', 'on_hold'
);
create type public.project_status as enum ('idea', 'in_progress', 'completed');
create type public.quote_category as enum (
  'career_comeback', 'women_empowerment', 'confidence', 'career_break',
  'learning_growth', 'consistency', 'job_search', 'resilience',
  'financial_independence', 'new_beginnings'
);
create type public.tool_availability as enum ('free', 'freemium', 'paid', 'unverified');

-- ---------------------------------------------------------------------------
-- Helpers
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- Career paths (templates + user-created custom paths)
-- ---------------------------------------------------------------------------
create table public.career_paths (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  name             text not null check (char_length(name) between 2 and 80),
  summary          text not null default '' check (char_length(summary) <= 400),
  intro            text not null default '' check (char_length(intro) <= 4000),
  foundations      text[] not null default '{}',
  tools            text[] not null default '{}',
  projects         text[] not null default '{}',
  icon             text not null default 'compass' check (char_length(icon) <= 40),
  is_template      boolean not null default false,
  owner_id         uuid references auth.users (id) on delete cascade,
  published        boolean not null default true,
  sort_order       integer not null default 100,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),
  -- a template has no owner; a custom path always has one
  constraint career_paths_owner_chk check (
    (is_template and owner_id is null) or (not is_template and owner_id is not null)
  )
);
create index career_paths_owner_idx on public.career_paths (owner_id);
create trigger career_paths_updated_at before update on public.career_paths
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id                     uuid primary key references auth.users (id) on delete cascade,
  full_name              text not null default '' check (char_length(full_name) <= 100),
  career_status          public.career_status,
  career_domain          text check (char_length(career_domain) <= 80),
  career_path_id         uuid references public.career_paths (id) on delete set null,
  experience_level       public.experience_level,
  target_role            text check (char_length(target_role) <= 100),
  daily_hours            numeric(3, 1) not null default 1 check (daily_hours >= 0 and daily_hours <= 16),
  daily_task_target      integer not null default 3 check (daily_task_target between 1 and 30),
  skills                 text[] not null default '{}' check (cardinality(skills) <= 30),
  career_goals           text not null default '' check (char_length(career_goals) <= 1000),
  reminder_time          time,
  notifications_enabled  boolean not null default false,
  onboarded              boolean not null default false,
  role                   public.app_role not null default 'user',
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now()
);
create trigger profiles_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();

-- Administrator check used by RLS policies. SECURITY DEFINER so policies on
-- profiles itself can call it without recursion.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin'
  );
$$;

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'full_name', ''), 100)
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Normal users must never be able to grant themselves the admin role.
-- API requests run as the `authenticated` role; the SQL editor / migrations
-- run as `postgres`, which is how the first administrator is bootstrapped.
create or replace function public.protect_profile_role()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.role is distinct from old.role
     and current_user in ('authenticated', 'anon')
     and not public.is_admin() then
    raise exception 'Only administrators can change roles'
      using errcode = '42501';
  end if;
  -- an admin cannot demote themselves (prevents locking everyone out)
  if new.role is distinct from old.role
     and old.id = auth.uid()
     and old.role = 'admin' then
    raise exception 'Administrators cannot change their own role'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger profiles_protect_role before update on public.profiles
  for each row execute function public.protect_profile_role();

-- ---------------------------------------------------------------------------
-- Roadmap topics + per-user progress
-- ---------------------------------------------------------------------------
create table public.roadmap_topics (
  id               uuid primary key default gen_random_uuid(),
  career_path_id   uuid not null references public.career_paths (id) on delete cascade,
  phase            smallint not null check (phase between 1 and 7),
  title            text not null check (char_length(title) between 2 and 160),
  description      text not null default '' check (char_length(description) <= 1000),
  estimated_hours  numeric(5, 1) not null default 4 check (estimated_hours >= 0 and estimated_hours <= 500),
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now()
);
create index roadmap_topics_path_idx on public.roadmap_topics (career_path_id, phase, sort_order);

create table public.user_topic_progress (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  topic_id    uuid not null references public.roadmap_topics (id) on delete cascade,
  status      public.topic_status not null default 'not_started',
  updated_at  timestamptz not null default now(),
  primary key (user_id, topic_id)
);
create index user_topic_progress_topic_idx on public.user_topic_progress (topic_id);
create trigger user_topic_progress_updated_at before update on public.user_topic_progress
  for each row execute function public.set_updated_at();

create table public.user_roadmaps (
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  career_path_id   uuid not null references public.career_paths (id) on delete cascade,
  target_days      smallint not null default 90 check (target_days in (30, 60, 90)),
  started_on       date not null default current_date,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  primary key (user_id, career_path_id)
);
create index user_roadmaps_path_idx on public.user_roadmaps (career_path_id);

-- ---------------------------------------------------------------------------
-- Daily tracker tasks
-- ---------------------------------------------------------------------------
create table public.tasks (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title            text not null check (char_length(title) between 1 and 200),
  notes            text not null default '' check (char_length(notes) <= 2000),
  category         public.task_category not null default 'learning',
  priority         public.task_priority not null default 'medium',
  task_date        date not null default current_date,
  planned_minutes  integer not null default 30 check (planned_minutes between 0 and 1440),
  actual_minutes   integer not null default 0 check (actual_minutes between 0 and 1440),
  completed        boolean not null default false,
  completed_at     timestamptz,
  skill            text not null default '' check (char_length(skill) <= 80),
  resource_url     text not null default '' check (char_length(resource_url) <= 500),
  topic_id         uuid references public.roadmap_topics (id) on delete set null,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index tasks_user_date_idx on public.tasks (user_id, task_date);
create index tasks_topic_idx on public.tasks (topic_id);
create trigger tasks_updated_at before update on public.tasks
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Motivation library
-- ---------------------------------------------------------------------------
create table public.quotes (
  id          bigint generated always as identity primary key,
  text        text not null unique check (char_length(text) between 10 and 400),
  category    public.quote_category not null,
  active      boolean not null default true,
  created_at  timestamptz not null default now()
);
create index quotes_category_idx on public.quotes (category);

create table public.favorite_quotes (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  quote_id    bigint not null references public.quotes (id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (user_id, quote_id)
);
create index favorite_quotes_quote_idx on public.favorite_quotes (quote_id);

-- ---------------------------------------------------------------------------
-- AI Learning Hub
-- ---------------------------------------------------------------------------
create table public.ai_tools (
  id             uuid primary key default gen_random_uuid(),
  slug           text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  name           text not null check (char_length(name) between 2 and 80),
  provider       text not null check (char_length(provider) between 2 and 80),
  website        text not null check (website ~ '^https://'),
  pricing_url    text check (pricing_url is null or pricing_url ~ '^https://'),
  description    text not null default '' check (char_length(description) <= 1000),
  category       text not null default 'assistant' check (char_length(category) <= 40),
  features       text[] not null default '{}',
  use_cases      text[] not null default '{}',
  roles          text[] not null default '{}',
  availability   public.tool_availability not null default 'unverified',
  pricing_note   text not null default '' check (char_length(pricing_note) <= 400),
  last_verified  date,
  published      boolean not null default true,
  sort_order     integer not null default 100,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create trigger ai_tools_updated_at before update on public.ai_tools
  for each row execute function public.set_updated_at();

create table public.ai_prompts (
  id          uuid primary key default gen_random_uuid(),
  tool_id     uuid references public.ai_tools (id) on delete set null,
  role        text not null check (char_length(role) between 2 and 80),
  category    text not null check (char_length(category) between 2 and 60),
  title       text not null check (char_length(title) between 2 and 120),
  prompt      text not null check (char_length(prompt) between 10 and 3000),
  published   boolean not null default true,
  sort_order  integer not null default 100,
  created_at  timestamptz not null default now()
);
create index ai_prompts_role_idx on public.ai_prompts (role);
create index ai_prompts_tool_idx on public.ai_prompts (tool_id);

-- ---------------------------------------------------------------------------
-- Learning resources (admin-curated)
-- ---------------------------------------------------------------------------
create table public.learning_resources (
  id              uuid primary key default gen_random_uuid(),
  career_path_id  uuid references public.career_paths (id) on delete cascade,
  title           text not null check (char_length(title) between 2 and 160),
  url             text not null check (url ~ '^https://'),
  resource_type   text not null default 'docs' check (resource_type in ('course', 'docs', 'video', 'article', 'practice', 'community')),
  is_free         boolean not null default true,
  description     text not null default '' check (char_length(description) <= 500),
  published       boolean not null default true,
  created_at      timestamptz not null default now()
);
create index learning_resources_path_idx on public.learning_resources (career_path_id);

-- ---------------------------------------------------------------------------
-- Goal planner
-- ---------------------------------------------------------------------------
create table public.goals (
  id              uuid primary key default gen_random_uuid(),
  user_id         uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title           text not null check (char_length(title) between 1 and 160),
  description     text not null default '' check (char_length(description) <= 2000),
  goal_type       public.goal_type not null default 'weekly',
  start_date      date not null default current_date,
  target_date     date not null,
  priority        public.task_priority not null default 'medium',
  progress        smallint not null default 0 check (progress between 0 and 100),
  status          public.goal_status not null default 'not_started',
  skills          text[] not null default '{}' check (cardinality(skills) <= 20),
  career_path_id  uuid references public.career_paths (id) on delete set null,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),
  constraint goals_dates_chk check (target_date >= start_date)
);
create index goals_user_idx on public.goals (user_id, target_date);
create index goals_path_idx on public.goals (career_path_id);
create trigger goals_updated_at before update on public.goals
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Career readiness centre
-- ---------------------------------------------------------------------------
create table public.job_applications (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  company       text not null check (char_length(company) between 1 and 120),
  job_title     text not null check (char_length(job_title) between 1 and 120),
  job_url       text not null default '' check (char_length(job_url) <= 500),
  applied_on    date not null default current_date,
  status        public.application_status not null default 'applied',
  follow_up_on  date,
  notes         text not null default '' check (char_length(notes) <= 4000),
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index job_applications_user_idx on public.job_applications (user_id, applied_on desc);
create trigger job_applications_updated_at before update on public.job_applications
  for each row execute function public.set_updated_at();

create table public.portfolio_projects (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title        text not null check (char_length(title) between 1 and 120),
  description  text not null default '' check (char_length(description) <= 2000),
  skills       text[] not null default '{}' check (cardinality(skills) <= 20),
  repo_url     text not null default '' check (char_length(repo_url) <= 500),
  live_url     text not null default '' check (char_length(live_url) <= 500),
  status       public.project_status not null default 'idea',
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);
create index portfolio_projects_user_idx on public.portfolio_projects (user_id);
create trigger portfolio_projects_updated_at before update on public.portfolio_projects
  for each row execute function public.set_updated_at();

create table public.readiness_checks (
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_key    text not null check (item_key ~ '^[a-z_]+\.[a-z0-9_]+$'),
  done        boolean not null default false,
  updated_at  timestamptz not null default now(),
  primary key (user_id, item_key)
);
create trigger readiness_checks_updated_at before update on public.readiness_checks
  for each row execute function public.set_updated_at();

create table public.skill_assessments (
  id             uuid primary key default gen_random_uuid(),
  user_id        uuid not null default auth.uid() references auth.users (id) on delete cascade,
  skill          text not null check (char_length(skill) between 1 and 80),
  current_level  smallint not null default 1 check (current_level between 1 and 5),
  target_level   smallint not null default 4 check (target_level between 1 and 5),
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create unique index skill_assessments_user_skill_idx on public.skill_assessments (user_id, lower(skill));
create trigger skill_assessments_updated_at before update on public.skill_assessments
  for each row execute function public.set_updated_at();

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles             enable row level security;
alter table public.career_paths         enable row level security;
alter table public.roadmap_topics       enable row level security;
alter table public.user_topic_progress  enable row level security;
alter table public.user_roadmaps        enable row level security;
alter table public.tasks                enable row level security;
alter table public.quotes               enable row level security;
alter table public.favorite_quotes      enable row level security;
alter table public.ai_tools             enable row level security;
alter table public.ai_prompts           enable row level security;
alter table public.learning_resources   enable row level security;
alter table public.goals                enable row level security;
alter table public.job_applications     enable row level security;
alter table public.portfolio_projects   enable row level security;
alter table public.readiness_checks     enable row level security;
alter table public.skill_assessments    enable row level security;

-- Profiles: a user sees/edits their own row; admins see/edit all.
-- Inserts happen only through the signup trigger; deletes cascade from auth.users.
create policy "profiles: read own or admin" on public.profiles
  for select to authenticated using (id = (select auth.uid()) or (select public.is_admin()));
create policy "profiles: update own or admin" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) or (select public.is_admin()))
  with check (id = (select auth.uid()) or (select public.is_admin()));

-- Career paths: published templates are public; custom paths belong to their owner.
create or replace function public.can_view_career_path(path_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.career_paths c
    where c.id = path_id
      and ((c.is_template and c.published) or c.owner_id = auth.uid() or public.is_admin())
  );
$$;

create or replace function public.can_edit_career_path(path_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.career_paths c
    where c.id = path_id
      and ((not c.is_template and c.owner_id = auth.uid()) or public.is_admin())
  );
$$;

create policy "career_paths: read published, own, or admin" on public.career_paths
  for select to anon, authenticated
  using ((is_template and published) or owner_id = (select auth.uid()) or (select public.is_admin()));
create policy "career_paths: create own custom or admin" on public.career_paths
  for insert to authenticated
  with check ((not is_template and owner_id = (select auth.uid())) or (select public.is_admin()));
create policy "career_paths: update own custom or admin" on public.career_paths
  for update to authenticated
  using ((not is_template and owner_id = (select auth.uid())) or (select public.is_admin()))
  with check ((not is_template and owner_id = (select auth.uid())) or (select public.is_admin()));
create policy "career_paths: delete own custom or admin" on public.career_paths
  for delete to authenticated
  using ((not is_template and owner_id = (select auth.uid())) or (select public.is_admin()));

create policy "roadmap_topics: read visible" on public.roadmap_topics
  for select to anon, authenticated using (public.can_view_career_path(career_path_id));
create policy "roadmap_topics: insert editable" on public.roadmap_topics
  for insert to authenticated with check (public.can_edit_career_path(career_path_id));
create policy "roadmap_topics: update editable" on public.roadmap_topics
  for update to authenticated
  using (public.can_edit_career_path(career_path_id))
  with check (public.can_edit_career_path(career_path_id));
create policy "roadmap_topics: delete editable" on public.roadmap_topics
  for delete to authenticated using (public.can_edit_career_path(career_path_id));

-- Strictly user-owned tables: one policy per command, all scoped to auth.uid().
do $$
declare
  t text;
begin
  foreach t in array array[
    'user_topic_progress', 'user_roadmaps', 'tasks', 'favorite_quotes', 'goals',
    'job_applications', 'portfolio_projects', 'readiness_checks', 'skill_assessments'
  ]
  loop
    execute format(
      'create policy "%1$s: select own" on public.%1$I for select to authenticated using (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: insert own" on public.%1$I for insert to authenticated with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: update own" on public.%1$I for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
    execute format(
      'create policy "%1$s: delete own" on public.%1$I for delete to authenticated using (user_id = (select auth.uid()))', t);
  end loop;
end;
$$;

-- Tasks may only reference roadmap topics the user is allowed to see.
create policy "tasks: topic must be visible" on public.tasks
  as restrictive for all to authenticated
  using (true)
  with check (topic_id is null or public.can_view_career_path(
    (select rt.career_path_id from public.roadmap_topics rt where rt.id = topic_id)));

-- user_roadmaps may only point at visible paths.
create policy "user_roadmaps: path must be visible" on public.user_roadmaps
  as restrictive for all to authenticated
  using (true)
  with check (public.can_view_career_path(career_path_id));

-- Shared content: everyone reads published rows; only admins write.
create policy "quotes: read active" on public.quotes
  for select to anon, authenticated using (active or (select public.is_admin()));
create policy "ai_tools: read published" on public.ai_tools
  for select to anon, authenticated using (published or (select public.is_admin()));
create policy "ai_prompts: read published" on public.ai_prompts
  for select to anon, authenticated using (published or (select public.is_admin()));
create policy "learning_resources: read published" on public.learning_resources
  for select to anon, authenticated using (published or (select public.is_admin()));

do $$
declare
  t text;
begin
  foreach t in array array['quotes', 'ai_tools', 'ai_prompts', 'learning_resources']
  loop
    execute format(
      'create policy "%1$s: admin insert" on public.%1$I for insert to authenticated with check ((select public.is_admin()))', t);
    execute format(
      'create policy "%1$s: admin update" on public.%1$I for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()))', t);
    execute format(
      'create policy "%1$s: admin delete" on public.%1$I for delete to authenticated using ((select public.is_admin()))', t);
  end loop;
end;
$$;

-- =============================================================================
-- Admin-only RPCs (emails live in auth.users, which the API cannot read)
-- =============================================================================
create or replace function public.admin_list_users()
returns table (
  id uuid,
  email text,
  full_name text,
  role public.app_role,
  career_status public.career_status,
  career_domain text,
  onboarded boolean,
  created_at timestamptz,
  last_sign_in_at timestamptz,
  task_count bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return query
    select p.id, u.email::text, p.full_name, p.role, p.career_status, p.career_domain,
           p.onboarded, u.created_at, u.last_sign_in_at,
           (select count(*) from public.tasks t where t.user_id = p.id)
    from public.profiles p
    join auth.users u on u.id = p.id
    order by u.created_at desc;
end;
$$;

create or replace function public.admin_set_role(target uuid, new_role public.app_role)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  if target = auth.uid() then
    raise exception 'Administrators cannot change their own role' using errcode = '42501';
  end if;
  update public.profiles set role = new_role where id = target;
end;
$$;

create or replace function public.admin_stats()
returns json
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Administrator access required' using errcode = '42501';
  end if;
  return json_build_object(
    'users', (select count(*) from public.profiles),
    'onboarded_users', (select count(*) from public.profiles where onboarded),
    'admins', (select count(*) from public.profiles where role = 'admin'),
    'active_last_7_days', (select count(distinct user_id) from public.tasks where updated_at > now() - interval '7 days'),
    'tasks', (select count(*) from public.tasks),
    'completed_tasks', (select count(*) from public.tasks where completed),
    'goals', (select count(*) from public.goals),
    'applications', (select count(*) from public.job_applications),
    'quotes', (select count(*) from public.quotes),
    'active_quotes', (select count(*) from public.quotes where active),
    'career_templates', (select count(*) from public.career_paths where is_template),
    'custom_paths', (select count(*) from public.career_paths where not is_template),
    'roadmap_topics', (select count(*) from public.roadmap_topics),
    'ai_tools', (select count(*) from public.ai_tools),
    'ai_prompts', (select count(*) from public.ai_prompts),
    'resources', (select count(*) from public.learning_resources)
  );
end;
$$;

-- =============================================================================
-- Grants (explicit, so the schema works whether or not the project
-- auto-exposes new tables to the Data API)
-- =============================================================================
revoke all on all tables in schema public from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

grant usage on schema public to anon, authenticated;

grant select on public.career_paths, public.roadmap_topics, public.quotes,
  public.ai_tools, public.ai_prompts, public.learning_resources to anon;

grant select, insert, update, delete on
  public.career_paths, public.roadmap_topics, public.user_topic_progress,
  public.user_roadmaps, public.tasks, public.quotes, public.favorite_quotes,
  public.ai_tools, public.ai_prompts, public.learning_resources, public.goals,
  public.job_applications, public.portfolio_projects, public.readiness_checks,
  public.skill_assessments
  to authenticated;

-- profiles: no client inserts/deletes (trigger + cascade handle those)
grant select, update on public.profiles to authenticated;

grant execute on function public.is_admin() to authenticated;
grant execute on function public.can_view_career_path(uuid) to anon, authenticated;
grant execute on function public.can_edit_career_path(uuid) to authenticated;
grant execute on function public.admin_list_users() to authenticated;
grant execute on function public.admin_set_role(uuid, public.app_role) to authenticated;
grant execute on function public.admin_stats() to authenticated;

-- ===== supabase/migrations/20261209000200_seed_content.sql =====
-- Generated by scripts/generate-content-sql.ts — do not edit by hand.
-- Shared content: quotes, career path templates, roadmap topics, AI tools,
-- prompts and learning resources. Idempotent.

insert into public.quotes (text, category) values
  ('Always the comeback should be stronger.', 'career_comeback'),
  ('You are not starting from zero. You are starting with experience.', 'career_comeback'),
  ('Your next opportunity deserves the stronger version of you.', 'career_comeback'),
  ('A comeback is not about returning to who you were. It is about arriving as who you have become.', 'career_comeback'),
  ('The pause gave you perspective. Now let your effort give you momentum.', 'career_comeback'),
  ('Every expert you admire once had to begin again at something.', 'career_comeback'),
  ('Your comeback does not need an audience. It needs a plan and a little courage each day.', 'career_comeback'),
  ('Rebuilding is still building. Lay one brick today.', 'career_comeback'),
  ('The road back is rarely straight, but it always moves forward when you do.', 'career_comeback'),
  ('Returning takes more courage than continuing. Give yourself credit for that.', 'career_comeback'),
  ('You have already survived the hardest part: deciding to try again.', 'career_comeback'),
  ('Your story did not end at the break. It simply changed direction.', 'career_comeback'),
  ('A strong comeback is built quietly, one practice session at a time.', 'career_comeback'),
  ('What you learned while you were away still counts. Bring all of it with you.', 'career_comeback'),
  ('Do not measure your comeback against anyone else''s timeline.', 'career_comeback'),
  ('Momentum is made, not found. Make a little of it today.', 'career_comeback'),
  ('The version of you that returns will be wiser, steadier, and more certain of what matters.', 'career_comeback'),
  ('Comebacks are written in ordinary days of showing up.', 'career_comeback'),
  ('Restarting is not falling behind. It is choosing to move again.', 'career_comeback'),
  ('Your career has room for a second act, and it can be your best one.', 'career_comeback'),
  ('Your ambition is not too much. It is exactly enough for the life you want.', 'women_empowerment'),
  ('You can be caring and ambitious at the same time. You do not have to choose.', 'women_empowerment'),
  ('Take up space in the room. Your ideas were invited the moment you walked in.', 'women_empowerment'),
  ('Strong women are not born fearless. They decide to act while still afraid.', 'women_empowerment'),
  ('Your voice in the meeting matters. Say the idea out loud.', 'women_empowerment'),
  ('Lift as you climb. The woman beside you is not your competition.', 'women_empowerment'),
  ('You are allowed to want more for yourself without apology.', 'women_empowerment'),
  ('Your worth was never tied to a job title. Your growth is something you are choosing.', 'women_empowerment'),
  ('Balance looks different for every woman. Define yours without guilt.', 'women_empowerment'),
  ('The skills you built managing a home and family are real leadership skills.', 'women_empowerment'),
  ('A woman who keeps learning keeps her options open.', 'women_empowerment'),
  ('Ask for the role, the raise, and the respect. Asking is a skill too.', 'women_empowerment'),
  ('You do not need permission to rebuild your professional life.', 'women_empowerment'),
  ('Every woman who returns to work makes the path a little clearer for the next one.', 'women_empowerment'),
  ('Confidence grows when you stop waiting to feel completely ready.', 'women_empowerment'),
  ('Your perspective is an asset that a team cannot get from anyone else.', 'women_empowerment'),
  ('Being a mother and building a career are both worthy work.', 'women_empowerment'),
  ('Set boundaries that protect your energy and goals that stretch your potential.', 'women_empowerment'),
  ('Your dreams did not expire. They have been waiting for you.', 'women_empowerment'),
  ('Speak about your achievements as clearly as you would speak about a friend''s.', 'women_empowerment'),
  ('Confidence is built by keeping small promises to yourself.', 'confidence'),
  ('You do not have to know everything. You only need to be willing to learn the next thing.', 'confidence'),
  ('Doubt will visit. You do not have to let it stay.', 'confidence'),
  ('Act on the first step before your mind finishes listing reasons to wait.', 'confidence'),
  ('Your past wins are proof that you can learn hard things again.', 'confidence'),
  ('Feeling nervous means you care. It does not mean you are unprepared.', 'confidence'),
  ('Speak about your skills plainly. Clarity sounds confident.', 'confidence'),
  ('Imposter feelings are common among capable people. Keep going anyway.', 'confidence'),
  ('Every question you ask makes you stronger, not weaker.', 'confidence'),
  ('Trust the effort you have already put in.', 'confidence'),
  ('You are more ready than your fear suggests.', 'confidence'),
  ('Confidence is not loud. Sometimes it is simply showing up again.', 'confidence'),
  ('Stand by your work. Then keep improving it.', 'confidence'),
  ('The more you practise, the quieter self-doubt becomes.', 'confidence'),
  ('Your experience gives you judgment that tutorials cannot teach.', 'confidence'),
  ('Celebrate what you finished today, however small it seems.', 'confidence'),
  ('Be as patient with your own learning as you are with others.', 'confidence'),
  ('One solved problem today is evidence for tomorrow''s confidence.', 'confidence'),
  ('You belong in rooms where people are still learning, because everyone is.', 'confidence'),
  ('Believe in your progress, even before others notice it.', 'confidence'),
  ('Your career break is a chapter, not your entire story.', 'career_break'),
  ('The years you spent caring, healing, or growing were not wasted years.', 'career_break'),
  ('A gap on a resume is a pause in employment, not a pause in your value.', 'career_break'),
  ('Life happened. You handled it. That resilience belongs in your career too.', 'career_break'),
  ('The break taught you priorities. Let those priorities guide your return.', 'career_break'),
  ('You can explain a career break honestly and still present yourself with pride.', 'career_break'),
  ('Time away gave you a fresh lens on what kind of work you want.', 'career_break'),
  ('Technology changed while you were away, and you can learn it, step by step.', 'career_break'),
  ('Many professionals have stepped away and returned. You are in good company.', 'career_break'),
  ('Your break may have been unplanned. Your return can be intentional.', 'career_break'),
  ('The world did not move on without you. It made room for what you bring next.', 'career_break'),
  ('Start where you are, with the time you have, and the skills you are rebuilding.', 'career_break'),
  ('Rest, recovery, and caregiving are part of a full life, and a full career.', 'career_break'),
  ('There is no expiry date on ambition.', 'career_break'),
  ('The gap does not define you. What you do next will speak louder.', 'career_break'),
  ('Rebuild your routine gently. Consistency matters more than intensity.', 'career_break'),
  ('You are returning with patience, empathy, and problem-solving skills that teams need.', 'career_break'),
  ('One hour of learning today is a real step out of the pause.', 'career_break'),
  ('Do not apologise for the break. Prepare for the return.', 'career_break'),
  ('Take your time, learn your skills, and trust your comeback.', 'career_break'),
  ('Progress matters more than perfection.', 'learning_growth'),
  ('You do not need to learn everything in one day.', 'learning_growth'),
  ('Confusion is the doorway to understanding. Stay in the room a little longer.', 'learning_growth'),
  ('Learn something today that your future self will thank you for.', 'learning_growth'),
  ('Every error message is a teacher with very direct feedback.', 'learning_growth'),
  ('Understanding grows when you build something, even something small.', 'learning_growth'),
  ('Repeat the basics until they feel easy, then build on them.', 'learning_growth'),
  ('Curiosity is the most useful skill you can carry into any career.', 'learning_growth'),
  ('Notes you write in your own words are worth more than pages you copy.', 'learning_growth'),
  ('Learning slowly is still learning. Stopping is the only thing that halts progress.', 'learning_growth'),
  ('Teach what you learned today to someone else, even if it is only your notebook.', 'learning_growth'),
  ('Skills compound like savings. Small deposits add up.', 'learning_growth'),
  ('It is fine to revisit a topic. Experts review fundamentals all the time.', 'learning_growth'),
  ('Build first, polish later. Working is better than perfect.', 'learning_growth'),
  ('A single finished project teaches more than ten half-watched courses.', 'learning_growth'),
  ('Ask why something works, not only how to make it work.', 'learning_growth'),
  ('Growth feels uncomfortable because you are stretching into new capability.', 'learning_growth'),
  ('Your learning path does not have to look like anyone else''s.', 'learning_growth'),
  ('Today''s struggle is tomorrow''s skill.', 'learning_growth'),
  ('Learn with patience, practise with purpose, and review with kindness.', 'learning_growth'),
  ('Small daily improvements create meaningful career growth.', 'consistency'),
  ('Thirty focused minutes today beat a perfect plan for someday.', 'consistency'),
  ('Show up on the hard days with a smaller goal, not no goal.', 'consistency'),
  ('Consistency is the quiet skill behind every visible success.', 'consistency'),
  ('Missed a day? Welcome back. Let''s take one small step today.', 'consistency'),
  ('Make the next step so small that you cannot talk yourself out of it.', 'consistency'),
  ('A routine protects your goals on the days motivation is low.', 'consistency'),
  ('Streaks are helpful, but returning after a break is what really counts.', 'consistency'),
  ('Do the work first, and let the results catch up with you.', 'consistency'),
  ('Discipline is choosing what you want most over what you want now.', 'consistency'),
  ('One page, one exercise, one commit. Repeat tomorrow.', 'consistency'),
  ('Your daily effort is a vote for the professional you are becoming.', 'consistency'),
  ('Steady progress beats occasional bursts of intensity.', 'consistency'),
  ('Plan your learning time like an appointment you respect.', 'consistency'),
  ('You do not need more time. You need a protected little slot each day.', 'consistency'),
  ('A habit gets easier each time you keep it.', 'consistency'),
  ('Fall back to the minimum, never to zero.', 'consistency'),
  ('Today counts, even if it is not perfect.', 'consistency'),
  ('Consistency turns ''I am trying'' into ''I can do this''.', 'consistency'),
  ('Keep the promise you made to yourself this morning.', 'consistency'),
  ('Every application is practice for the one that says yes.', 'job_search'),
  ('Tailor your resume to the role. A focused story is easier to hire.', 'job_search'),
  ('Your network is wider than you think. Reach out to one person today.', 'job_search'),
  ('A job search is a project. Track it, review it, and improve it.', 'job_search'),
  ('Prepare examples from your real experience. Specific stories stand out.', 'job_search'),
  ('Interviews are conversations. You are also deciding if the role fits you.', 'job_search'),
  ('Follow up politely. Persistence is often remembered kindly.', 'job_search'),
  ('Apply to roles you are mostly ready for. Nobody matches every line.', 'job_search'),
  ('Show your work. A portfolio speaks before you do.', 'job_search'),
  ('Rest is part of the search. A clear mind interviews better.', 'job_search'),
  ('Measure your week by effort and learning, not only by replies.', 'job_search'),
  ('Research the company. Curiosity is easy to notice in an interview.', 'job_search'),
  ('Your LinkedIn headline can tell people where you are going, not only where you have been.', 'job_search'),
  ('Practise your introduction until it feels like you, not a script.', 'job_search'),
  ('Silence from one company is not a verdict on your future.', 'job_search'),
  ('Write down what went well after each interview. Build on it next time.', 'job_search'),
  ('Small, steady outreach beats one big burst of applications.', 'job_search'),
  ('The right role values both your skills and the person you are.', 'job_search'),
  ('Keep learning during the search. It keeps your confidence and your skills fresh.', 'job_search'),
  ('Your search is a season, not a permanent state.', 'job_search'),
  ('A rejection is information, not identity.', 'resilience'),
  ('Not this time is not the same as not ever.', 'resilience'),
  ('Feel the disappointment, then ask what you can learn from it.', 'resilience'),
  ('Every ''no'' narrows the path toward the right ''yes''.', 'resilience'),
  ('Resilience is getting up a little wiser than you fell.', 'resilience'),
  ('Some doors close so you stop knocking on the wrong ones.', 'resilience'),
  ('You have recovered from harder things than one difficult interview.', 'resilience'),
  ('Ask for feedback when you can. Use it without letting it define you.', 'resilience'),
  ('Hard weeks build the patience that good careers need.', 'resilience'),
  ('Bend if you must, but keep your direction.', 'resilience'),
  ('The outcome was out of your control. Your next step is not.', 'resilience'),
  ('Disappointment is a sign you aimed for something meaningful.', 'resilience'),
  ('Strength is not avoiding setbacks. It is continuing after them.', 'resilience'),
  ('Give yourself one evening to reset, then return to the plan.', 'resilience'),
  ('Today''s setback can become tomorrow''s interview story about growth.', 'resilience'),
  ('Your effort was real, even if the result was not what you hoped.', 'resilience'),
  ('Protect your confidence by remembering what you did well.', 'resilience'),
  ('Resilient people are not unbothered. They are simply unwilling to quit.', 'resilience'),
  ('The comeback is always written after the hard chapter.', 'resilience'),
  ('Rejected applications do not erase the skills you are building.', 'resilience'),
  ('Earning your own income is one way to widen your choices.', 'financial_independence'),
  ('Financial independence begins with understanding your own numbers.', 'financial_independence'),
  ('Every new skill is an investment in your future earning potential.', 'financial_independence'),
  ('Your financial goals are valid, whatever size they are.', 'financial_independence'),
  ('Learn to negotiate. Your skills deserve fair value.', 'financial_independence'),
  ('Building savings, like building skills, starts with small regular steps.', 'financial_independence'),
  ('Independence is not about doing everything alone. It is about having options.', 'financial_independence'),
  ('Plan your career with your long-term security in mind.', 'financial_independence'),
  ('Know your worth in the market, and research salaries before you negotiate.', 'financial_independence'),
  ('A steady income can bring peace of mind to your whole household.', 'financial_independence'),
  ('Financial confidence grows when you stop avoiding the conversation.', 'financial_independence'),
  ('Invest time in skills that are in demand and that you genuinely enjoy.', 'financial_independence'),
  ('Your contribution, at home or at work, has real value.', 'financial_independence'),
  ('Set one money goal alongside your career goal this month.', 'financial_independence'),
  ('Freelance work, part-time roles, and full-time jobs are all valid paths to income.', 'financial_independence'),
  ('Learning in-demand skills is one of the few investments only you control.', 'financial_independence'),
  ('Security is built by combining patience, planning, and skill.', 'financial_independence'),
  ('It is never too late to start building your own financial foundation.', 'financial_independence'),
  ('Choose growth that strengthens both your confidence and your independence.', 'financial_independence'),
  ('Your financial future is worth planning for today.', 'financial_independence'),
  ('Starting again is a strength.', 'new_beginnings'),
  ('Every new beginning starts with a single decision to try.', 'new_beginnings'),
  ('Today is a good day to open a new chapter.', 'new_beginnings'),
  ('You are allowed to change direction when your goals change.', 'new_beginnings'),
  ('Fresh starts do not erase your past. They build on it.', 'new_beginnings'),
  ('Begin before you feel ready. Readiness grows with action.', 'new_beginnings'),
  ('A new career path is a door, not a cliff.', 'new_beginnings'),
  ('First steps are clumsy for everyone. Take yours anyway.', 'new_beginnings'),
  ('Let your new beginning be gentle and determined at the same time.', 'new_beginnings'),
  ('Change feels uncertain because it is full of possibility.', 'new_beginnings'),
  ('The first day is the hardest. The second is already easier.', 'new_beginnings'),
  ('Begin with what you know, then reach for what you want to learn.', 'new_beginnings'),
  ('A beginner''s mind is open, curious, and ready to grow.', 'new_beginnings'),
  ('Your future does not need your past to approve it.', 'new_beginnings'),
  ('Choose a direction today. You can adjust the route as you go.', 'new_beginnings'),
  ('New beginnings reward people who are patient with themselves.', 'new_beginnings'),
  ('You have started over before. You know how to do it.', 'new_beginnings'),
  ('Starting late is still starting, and starting is what matters.', 'new_beginnings'),
  ('Write the first line of your next chapter today.', 'new_beginnings'),
  ('Every great career has more than one beginning.', 'new_beginnings')
on conflict (text) do update set category = excluded.category;

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('data-analyst', 'Data Analyst', 'Turn raw data into clear answers using SQL, spreadsheets, BI dashboards and Python.', 'Data analysts help teams make decisions by cleaning data, finding patterns, and communicating results through dashboards and short reports. It is a popular comeback path because it rewards structured thinking and business sense, both of which many returners already have.', array['Spreadsheet basics', 'Descriptive statistics', 'Business questions and KPIs', 'Data types and tables']::text[], array['Excel / Google Sheets', 'SQL (PostgreSQL or MySQL)', 'Power BI or Tableau', 'Python with pandas', 'Git and GitHub']::text[], array['Sales performance dashboard', 'Customer churn analysis', 'HR attrition report', 'Public dataset exploratory analysis']::text[], 'bar-chart-3', true, true, 10)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Spreadsheet fundamentals', 'Formulas, references, sorting, filtering and data validation.', 8, 0),
  (1, 'Descriptive statistics', 'Mean, median, spread, distributions and outliers.', 6, 1),
  (1, 'Thinking in business metrics', 'KPIs, funnels, cohorts and asking a sharp question.', 4, 2),
  (2, 'SQL querying', 'SELECT, WHERE, GROUP BY, JOINs and ordering results.', 15, 0),
  (2, 'Pivot tables and lookups', 'Summaries, XLOOKUP/VLOOKUP and conditional aggregation.', 6, 1),
  (2, 'Data cleaning', 'Handling missing values, duplicates, types and inconsistent text.', 8, 2),
  (3, 'Build a BI dashboard', 'Model data in Power BI or Tableau and design a one-page dashboard.', 12, 0),
  (3, 'Analyse a public dataset end to end', 'Question, clean, analyse and summarise findings.', 10, 1),
  (3, 'Write a short insight report', 'One page: context, findings, recommendation, next steps.', 4, 2),
  (4, 'Advanced SQL', 'CTEs, window functions, subqueries and query performance basics.', 12, 0),
  (4, 'Python for analysis', 'pandas, groupby, merging and charts with matplotlib/seaborn.', 15, 1),
  (4, 'DAX and data modelling', 'Star schemas, relationships and core DAX measures.', 10, 2),
  (5, 'Portfolio project: sales dashboard', 'Publish a dashboard with a written walkthrough.', 12, 0),
  (5, 'Portfolio project: SQL case study', 'Solve 8–10 business questions with documented queries.', 10, 1),
  (5, 'Publish projects on GitHub', 'README with problem, approach, results and screenshots.', 4, 2),
  (6, 'Practise SQL interview questions', 'Timed practice on joins, aggregations and window functions.', 10, 0),
  (6, 'Case-study walkthroughs', 'Explain how you would investigate a metric that dropped.', 6, 1),
  (6, 'Behavioural stories (STAR)', 'Prepare 6 stories, including how you handled your career break.', 4, 2),
  (7, 'Tailor your resume for data analyst roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'data-analyst' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('data-scientist', 'Data Scientist', 'Use statistics and machine learning to predict, explain and experiment.', 'Data scientists combine statistics, programming and domain knowledge to build models and run experiments. The path is longer than analytics, so steady weekly progress matters more than speed.', array['Python programming', 'Probability and statistics', 'Linear algebra basics', 'SQL']::text[], array['Python, NumPy, pandas', 'scikit-learn', 'Jupyter notebooks', 'SQL', 'Git and GitHub']::text[], array['Customer churn prediction', 'Price prediction with regression', 'A/B test analysis', 'Text classification']::text[], 'flask-conical', true, true, 20)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Python fundamentals', 'Data types, functions, loops, comprehensions and modules.', 15, 0),
  (1, 'Probability and statistics', 'Distributions, sampling, confidence intervals and hypothesis tests.', 15, 1),
  (1, 'Linear algebra and calculus refresher', 'Vectors, matrices and gradients at an intuitive level.', 8, 2),
  (2, 'Data wrangling with pandas', 'Cleaning, reshaping, joining and feature preparation.', 12, 0),
  (2, 'Exploratory data analysis', 'Visualise distributions, relationships and data quality issues.', 8, 1),
  (2, 'SQL for data science', 'Extract and aggregate data for modelling.', 8, 2),
  (3, 'Supervised learning with scikit-learn', 'Regression, classification, train/test splits and pipelines.', 15, 0),
  (3, 'Model evaluation', 'Cross-validation, precision/recall, ROC-AUC and error analysis.', 8, 1),
  (3, 'Feature engineering', 'Encoding, scaling, interaction features and leakage avoidance.', 8, 2),
  (4, 'Unsupervised learning', 'Clustering and dimensionality reduction.', 8, 0),
  (4, 'Experimentation and A/B testing', 'Design, power, and interpreting results honestly.', 8, 1),
  (4, 'Intro to deep learning', 'Neural network basics with a modern framework.', 12, 2),
  (5, 'Portfolio project: prediction model', 'End-to-end notebook with a clear business framing.', 15, 0),
  (5, 'Portfolio project: experiment analysis', 'Analyse an A/B test and present a recommendation.', 8, 1),
  (5, 'Share a model demo', 'Simple web demo or well-documented repository.', 6, 2),
  (6, 'Statistics interview practice', 'Explain p-values, bias/variance and common pitfalls.', 6, 0),
  (6, 'ML system and case questions', 'Walk through framing, data, model and evaluation.', 6, 1),
  (6, 'Coding practice in Python and SQL', 'Timed problems on data manipulation.', 8, 2),
  (7, 'Tailor your resume for data scientist roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'data-scientist' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('data-engineer', 'Data Engineer', 'Build reliable pipelines that move and model data at scale.', 'Data engineers design the pipelines and warehouses that analysts and scientists depend on. Strong SQL, Python and an understanding of data modelling are the core of the role.', array['SQL', 'Python', 'Linux command line', 'Relational database concepts']::text[], array['PostgreSQL', 'Python', 'Apache Airflow', 'dbt', 'A cloud data warehouse', 'Docker']::text[], array['Batch ETL pipeline', 'Warehouse with dimensional model', 'Orchestrated daily pipeline', 'Streaming demo']::text[], 'database', true, true, 30)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'SQL and relational modelling', 'Normalisation, keys, constraints and indexes.', 12, 0),
  (1, 'Python for data processing', 'Files, APIs, error handling and virtual environments.', 12, 1),
  (1, 'Linux and shell basics', 'Navigation, permissions, pipes and scripting.', 6, 2),
  (2, 'ETL and ELT patterns', 'Extraction, transformation, loading and idempotency.', 8, 0),
  (2, 'Dimensional modelling', 'Facts, dimensions, slowly changing dimensions.', 8, 1),
  (2, 'Version control with Git', 'Branches, pull requests and code review etiquette.', 4, 2),
  (3, 'Build a batch pipeline', 'Pull from an API, transform, and load into PostgreSQL.', 12, 0),
  (3, 'Transform with dbt', 'Models, tests, documentation and lineage.', 10, 1),
  (3, 'Containerise with Docker', 'Package a pipeline so it runs anywhere.', 6, 2),
  (4, 'Orchestration with Airflow', 'DAGs, scheduling, retries and monitoring.', 10, 0),
  (4, 'Cloud data warehouses', 'Storage, compute, partitioning and cost awareness.', 10, 1),
  (4, 'Streaming fundamentals', 'Events, topics, consumers and when streaming is worth it.', 8, 2),
  (5, 'Portfolio project: end-to-end pipeline', 'Ingest, model, test and schedule a dataset.', 15, 0),
  (5, 'Data quality checks', 'Add tests and alerting to your pipeline.', 6, 1),
  (5, 'Document architecture', 'Diagram and README explaining design choices.', 4, 2),
  (6, 'SQL and modelling interviews', 'Design a schema for a business scenario.', 8, 0),
  (6, 'Pipeline design questions', 'Discuss failures, backfills and scaling trade-offs.', 6, 1),
  (6, 'Python coding practice', 'Data-structure and file-processing exercises.', 8, 2),
  (7, 'Tailor your resume for data engineer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'data-engineer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('java-developer', 'Java Developer', 'Build robust backend services with Java and Spring Boot.', 'Java remains widely used for enterprise and backend systems. The path focuses on solid object-oriented foundations, then Spring Boot services, testing and databases.', array['Programming basics', 'Object-oriented design', 'Data structures', 'Git']::text[], array['JDK and an IDE (IntelliJ IDEA)', 'Maven or Gradle', 'Spring Boot', 'JUnit', 'PostgreSQL', 'Docker']::text[], array['REST API for a library system', 'Expense tracker service', 'Authentication service', 'Microservice demo']::text[], 'coffee', true, true, 40)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Java syntax and tooling', 'Types, control flow, methods and running programs.', 10, 0),
  (1, 'Object-oriented programming', 'Classes, interfaces, inheritance and composition.', 10, 1),
  (1, 'Collections and generics', 'Lists, maps, sets and choosing the right structure.', 8, 2),
  (2, 'Exceptions and I/O', 'Checked vs unchecked exceptions and file handling.', 6, 0),
  (2, 'Streams and lambdas', 'Functional style for data processing.', 6, 1),
  (2, 'Build tools', 'Maven or Gradle projects, dependencies and builds.', 4, 2),
  (3, 'Spring Boot REST APIs', 'Controllers, services, repositories and validation.', 15, 0),
  (3, 'Databases with JPA', 'Entities, relationships and queries.', 10, 1),
  (3, 'Unit testing with JUnit', 'Test structure, mocking and coverage.', 8, 2),
  (4, 'Security with Spring Security', 'Authentication, authorisation and JWTs.', 10, 0),
  (4, 'Concurrency basics', 'Threads, executors and common pitfalls.', 8, 1),
  (4, 'Microservices and Docker', 'Service boundaries, containers and configuration.', 10, 2),
  (5, 'Portfolio project: REST API', 'Documented API with tests and a database.', 15, 0),
  (5, 'Deploy a service', 'Containerise and deploy to a cloud platform.', 6, 1),
  (5, 'Write clean README and API docs', 'Setup steps, endpoints and design notes.', 3, 2),
  (6, 'Core Java interview questions', 'OOP, collections, memory and exceptions.', 8, 0),
  (6, 'Data structures and algorithms practice', 'Arrays, strings, hash maps and trees.', 15, 1),
  (6, 'Spring and system design basics', 'Explain layers, transactions and scaling.', 6, 2),
  (7, 'Tailor your resume for Java developer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'java-developer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('python-developer', 'Python Developer', 'Write clean Python for web backends, automation and data tooling.', 'Python developers build web services, automation scripts and internal tools. Python is beginner friendly, which makes it a good first language for career switchers.', array['Programming basics', 'Problem decomposition', 'Command line', 'Git']::text[], array['Python 3', 'pip / virtual environments', 'FastAPI or Django', 'pytest', 'PostgreSQL', 'Docker']::text[], array['Automation script toolkit', 'REST API with FastAPI', 'Web scraper with scheduling', 'CLI application']::text[], 'code-2', true, true, 50)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Python syntax and data types', 'Variables, strings, lists, dictionaries and loops.', 10, 0),
  (1, 'Functions and modules', 'Parameters, return values, imports and packages.', 6, 1),
  (1, 'Command line and Git', 'Running scripts and versioning your work.', 4, 2),
  (2, 'Object-oriented Python', 'Classes, dataclasses and composition.', 8, 0),
  (2, 'Files, errors and logging', 'Reading and writing data robustly.', 6, 1),
  (2, 'Virtual environments and packaging', 'Dependencies and reproducible setups.', 3, 2),
  (3, 'Automate a real task', 'Rename files, process spreadsheets or send reports.', 8, 0),
  (3, 'Work with APIs', 'HTTP requests, JSON and authentication.', 6, 1),
  (3, 'Testing with pytest', 'Fixtures, parametrised tests and test-driven habits.', 8, 2),
  (4, 'Web APIs with FastAPI or Django', 'Routing, validation, databases and auth.', 15, 0),
  (4, 'Async Python', 'async/await and when it helps.', 6, 1),
  (4, 'Databases and ORMs', 'SQL, migrations and query patterns.', 8, 2),
  (5, 'Portfolio project: web API', 'Tested API with documentation and deployment.', 15, 0),
  (5, 'Portfolio project: automation tool', 'Solve a real problem and describe the time saved.', 8, 1),
  (5, 'Code quality', 'Type hints, linting and formatting in your repositories.', 3, 2),
  (6, 'Python interview questions', 'Data model, generators, decorators and scoping.', 6, 0),
  (6, 'Coding practice', 'Common algorithm problems in Python.', 15, 1),
  (6, 'Explain your projects', 'Walk through design choices and trade-offs.', 3, 2),
  (7, 'Tailor your resume for Python developer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'python-developer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('full-stack-developer', 'Full Stack Developer', 'Build complete web apps, from interface to database.', 'Full stack developers work across the frontend, backend and database. Focus on one modern stack deeply rather than many shallowly.', array['HTML and CSS', 'JavaScript', 'HTTP and the web', 'Git']::text[], array['TypeScript', 'React and Next.js', 'Node.js', 'PostgreSQL', 'Tailwind CSS', 'Vercel or similar hosting']::text[], array['Task manager with auth', 'E-commerce storefront', 'Booking app', 'Real-time chat']::text[], 'layers', true, true, 60)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'HTML and semantic markup', 'Structure, forms and accessibility basics.', 6, 0),
  (1, 'CSS layout', 'Flexbox, grid and responsive design.', 8, 1),
  (1, 'JavaScript fundamentals', 'Variables, functions, arrays, objects and the DOM.', 15, 2),
  (2, 'TypeScript', 'Types, interfaces and safer refactoring.', 8, 0),
  (2, 'React', 'Components, props, state, effects and forms.', 15, 1),
  (2, 'Node.js and APIs', 'Building REST endpoints and handling errors.', 10, 2),
  (3, 'Databases and SQL', 'Schema design, queries and migrations.', 10, 0),
  (3, 'Authentication', 'Sessions, tokens, password resets and protected routes.', 8, 1),
  (3, 'Build a CRUD app', 'Create, read, update and delete with validation.', 12, 2),
  (4, 'Next.js full stack patterns', 'Server rendering, server actions and data fetching.', 12, 0),
  (4, 'Testing', 'Unit, integration and end-to-end tests.', 8, 1),
  (4, 'Performance and security', 'Caching, images, input validation and secrets.', 6, 2),
  (5, 'Portfolio project: full stack app', 'Auth, database, deployment and a polished UI.', 20, 0),
  (5, 'Deploy and monitor', 'Hosting, environment variables and error logging.', 4, 1),
  (5, 'Case-study write-up', 'Problem, architecture, challenges and results.', 3, 2),
  (6, 'JavaScript and React interview questions', 'Closures, async, rendering and hooks.', 8, 0),
  (6, 'System design basics', 'Explain how your app scales and stores data.', 6, 1),
  (6, 'Live coding practice', 'Build small features under time pressure.', 8, 2),
  (7, 'Tailor your resume for full stack developer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'full-stack-developer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('frontend-developer', 'Frontend Developer', 'Craft accessible, responsive interfaces people enjoy using.', 'Frontend developers turn designs into fast, accessible user interfaces. Attention to detail and empathy for users matter as much as code.', array['HTML', 'CSS', 'JavaScript', 'Design basics']::text[], array['React', 'TypeScript', 'Tailwind CSS', 'Figma (reading designs)', 'Browser DevTools', 'Playwright or Testing Library']::text[], array['Responsive portfolio site', 'Dashboard UI', 'Accessible form wizard', 'Component library']::text[], 'monitor-smartphone', true, true, 70)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Semantic HTML', 'Landmarks, headings, forms and accessible structure.', 6, 0),
  (1, 'Modern CSS', 'Flexbox, grid, custom properties and responsive units.', 10, 1),
  (1, 'JavaScript and the DOM', 'Events, fetch and manipulating the page.', 12, 2),
  (2, 'React fundamentals', 'Components, state, effects and lists.', 15, 0),
  (2, 'TypeScript for UI', 'Typing props, events and API responses.', 6, 1),
  (2, 'Styling systems', 'Tailwind CSS or CSS modules and design tokens.', 6, 2),
  (3, 'Implement a design from Figma', 'Spacing, typography and pixel care.', 10, 0),
  (3, 'Forms and validation', 'Accessible errors, loading and success states.', 6, 1),
  (3, 'Fetching and caching data', 'Loading skeletons, errors and empty states.', 6, 2),
  (4, 'Accessibility in depth', 'Keyboard navigation, ARIA and contrast.', 8, 0),
  (4, 'Performance', 'Core Web Vitals, images and code splitting.', 6, 1),
  (4, 'Testing UI', 'Component and end-to-end tests.', 8, 2),
  (5, 'Portfolio project: dashboard UI', 'Responsive, accessible and well tested.', 15, 0),
  (5, 'Portfolio site', 'Present your projects with case studies.', 8, 1),
  (5, 'Contribute a UI fix to open source', 'Learn real-world review workflows.', 6, 2),
  (6, 'Frontend interview questions', 'Browser rendering, CSS specificity and React.', 8, 0),
  (6, 'UI coding challenges', 'Build a component live with accessibility in mind.', 8, 1),
  (6, 'Explain design decisions', 'Communicate trade-offs with designers.', 3, 2),
  (7, 'Tailor your resume for frontend developer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'frontend-developer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('backend-developer', 'Backend Developer', 'Design APIs, databases and services that stay reliable.', 'Backend developers build the services, APIs and data storage behind applications. Clear thinking about data, failure and security is central to the role.', array['One programming language well', 'HTTP', 'SQL', 'Git']::text[], array['Node.js, Python, Java or Go', 'PostgreSQL', 'Redis', 'Docker', 'API testing tools']::text[], array['REST API with auth', 'Job queue service', 'Rate-limited public API', 'Event-driven notification service']::text[], 'server', true, true, 80)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Programming fundamentals in your chosen language', 'Syntax, data structures and modules.', 15, 0),
  (1, 'How the web works', 'HTTP methods, status codes, headers and cookies.', 4, 1),
  (1, 'SQL basics', 'Queries, joins and constraints.', 8, 2),
  (2, 'Designing REST APIs', 'Resources, versioning, pagination and errors.', 8, 0),
  (2, 'Authentication and authorisation', 'Sessions, JWTs, roles and permissions.', 8, 1),
  (2, 'Database design', 'Normalisation, indexes and migrations.', 8, 2),
  (3, 'Build an API with tests', 'Validation, error handling and integration tests.', 15, 0),
  (3, 'Caching with Redis', 'Cache patterns and invalidation.', 5, 1),
  (3, 'Background jobs', 'Queues, retries and idempotency.', 6, 2),
  (4, 'Security practices', 'OWASP Top 10, input validation and secrets management.', 6, 0),
  (4, 'Observability', 'Logging, metrics and tracing.', 5, 1),
  (4, 'Scalability', 'Horizontal scaling, connection pools and load balancing.', 6, 2),
  (5, 'Portfolio project: production-style API', 'Auth, tests, docs, Docker and deployment.', 20, 0),
  (5, 'API documentation', 'OpenAPI spec and example requests.', 3, 1),
  (5, 'Load test and document results', 'Measure and explain bottlenecks.', 4, 2),
  (6, 'Backend interview questions', 'Databases, concurrency and HTTP.', 8, 0),
  (6, 'System design practice', 'Design a URL shortener or notification system.', 8, 1),
  (6, 'Coding practice', 'Algorithms commonly asked for backend roles.', 12, 2),
  (7, 'Tailor your resume for backend developer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'backend-developer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('app-developer', 'App Developer', 'Build mobile apps for Android and iOS.', 'App developers create mobile experiences. Cross-platform frameworks let you reach both Android and iOS with one codebase, which suits focused learners.', array['Programming basics', 'UI fundamentals', 'APIs and JSON', 'Git']::text[], array['Flutter (Dart) or React Native', 'Android Studio / Xcode', 'Firebase or Supabase', 'Figma (reading designs)']::text[], array['Habit tracker app', 'Recipe browser using an API', 'Expense app with offline storage', 'Chat app']::text[], 'smartphone', true, true, 90)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Choose a stack and learn the language', 'Dart for Flutter or JavaScript/TypeScript for React Native.', 12, 0),
  (1, 'Mobile UI basics', 'Layouts, navigation patterns and touch targets.', 6, 1),
  (1, 'Set up emulators and devices', 'Run and debug apps locally.', 3, 2),
  (2, 'Widgets / components and state', 'Build screens and manage state.', 12, 0),
  (2, 'Navigation', 'Stacks, tabs and deep links.', 5, 1),
  (2, 'Networking', 'Fetch data from APIs and handle errors.', 6, 2),
  (3, 'Local storage and offline support', 'Persist data on device.', 6, 0),
  (3, 'Authentication with a backend service', 'Sign up, login and secure storage.', 6, 1),
  (3, 'Build a complete small app', 'Three to five screens with real data.', 15, 2),
  (4, 'Device features', 'Camera, notifications and permissions.', 6, 0),
  (4, 'Testing mobile apps', 'Unit, widget and integration tests.', 6, 1),
  (4, 'Performance and accessibility', 'Smooth lists, image handling and screen readers.', 5, 2),
  (5, 'Portfolio project: polished app', 'Store-ready quality with screenshots.', 20, 0),
  (5, 'Publish or prepare for publishing', 'Store listing, icons and privacy notes.', 5, 1),
  (5, 'Demo video', 'Short screen recording walkthrough.', 2, 2),
  (6, 'Mobile interview questions', 'Lifecycle, state management and performance.', 6, 0),
  (6, 'Live coding a screen', 'Build UI from a description.', 6, 1),
  (6, 'Discuss app architecture', 'Explain data flow in your project.', 3, 2),
  (7, 'Tailor your resume for app developer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'app-developer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('ai-engineer', 'AI Engineer', 'Build products on top of large language models and AI APIs.', 'AI engineers integrate language models into real applications: prompts, retrieval, tool use, evaluation and safety. Strong software fundamentals are still the foundation.', array['Python or TypeScript', 'APIs and JSON', 'Basic ML concepts', 'Git']::text[], array['An LLM provider API', 'Python or TypeScript SDKs', 'A vector database', 'Evaluation tooling', 'Docker']::text[], array['Document Q&A with retrieval', 'Support assistant with tool calling', 'Evaluation harness for prompts', 'Meeting-notes summariser']::text[], 'sparkles', true, true, 100)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Programming in Python or TypeScript', 'Solid fundamentals and async code.', 12, 0),
  (1, 'How language models work (intuition)', 'Tokens, context windows and sampling.', 4, 1),
  (1, 'Calling an LLM API', 'Authentication, requests, streaming and errors.', 4, 2),
  (2, 'Prompt design', 'Clear instructions, examples and structured output.', 6, 0),
  (2, 'Embeddings and retrieval', 'Chunking, vector search and grounding answers.', 8, 1),
  (2, 'Tool use / function calling', 'Let a model call your functions safely.', 6, 2),
  (3, 'Build a retrieval app', 'Q&A over your own documents with citations.', 12, 0),
  (3, 'Evaluate outputs', 'Test sets, graders and regression tracking.', 6, 1),
  (3, 'Handle cost and latency', 'Caching, batching and model selection.', 4, 2),
  (4, 'Agents and workflows', 'Multi-step reasoning with guardrails.', 8, 0),
  (4, 'Safety and privacy', 'Prompt injection, PII handling and human review.', 5, 1),
  (4, 'Fine-tuning concepts', 'When it helps compared with prompting and retrieval.', 4, 2),
  (5, 'Portfolio project: AI assistant', 'Deployed app with evaluation results.', 20, 0),
  (5, 'Write an evaluation report', 'Metrics, failure cases and improvements.', 4, 1),
  (5, 'Demo and documentation', 'Architecture diagram and short video.', 3, 2),
  (6, 'AI engineering interview topics', 'Retrieval, evaluation, latency and safety.', 6, 0),
  (6, 'System design for LLM apps', 'Design a support bot or search assistant.', 6, 1),
  (6, 'Coding practice', 'API integration and data processing tasks.', 8, 2),
  (7, 'Tailor your resume for AI engineer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'ai-engineer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('machine-learning-engineer', 'Machine Learning Engineer', 'Train, deploy and maintain machine learning models in production.', 'Machine learning engineers bridge data science and software engineering: they make models reliable, reproducible and fast in production.', array['Python', 'Statistics', 'Linear algebra', 'Software engineering basics']::text[], array['scikit-learn', 'PyTorch', 'MLflow or similar', 'Docker', 'A cloud ML platform']::text[], array['Model served behind an API', 'Training pipeline with tracking', 'Image classifier', 'Model monitoring dashboard']::text[], 'brain-circuit', true, true, 110)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Python and NumPy', 'Arrays, vectorisation and clean code.', 10, 0),
  (1, 'Statistics and probability', 'Distributions, estimation and testing.', 10, 1),
  (1, 'Linear algebra for ML', 'Vectors, matrices and gradients.', 8, 2),
  (2, 'Classical machine learning', 'Regression, trees, ensembles and evaluation.', 15, 0),
  (2, 'Deep learning with PyTorch', 'Tensors, training loops and optimisers.', 15, 1),
  (2, 'Data pipelines for ML', 'Feature preparation and dataset versioning.', 6, 2),
  (3, 'Train and evaluate a model end to end', 'From raw data to tuned model.', 12, 0),
  (3, 'Experiment tracking', 'Log parameters, metrics and artefacts.', 4, 1),
  (3, 'Serve a model via an API', 'Wrap inference in a web service.', 6, 2),
  (4, 'MLOps', 'CI/CD for models, reproducibility and containers.', 10, 0),
  (4, 'Monitoring and drift', 'Track performance and data changes in production.', 5, 1),
  (4, 'Optimisation', 'Batching, quantisation and hardware awareness.', 6, 2),
  (5, 'Portfolio project: deployed model', 'Training pipeline, API and monitoring.', 20, 0),
  (5, 'Model card', 'Document data, limitations and intended use.', 3, 1),
  (5, 'Technical blog post', 'Explain one hard problem you solved.', 4, 2),
  (6, 'ML fundamentals interview', 'Bias/variance, regularisation and metrics.', 8, 0),
  (6, 'ML system design', 'Design a recommendation or fraud system.', 8, 1),
  (6, 'Coding practice', 'Python algorithms and data manipulation.', 10, 2),
  (7, 'Tailor your resume for machine learning engineer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'machine-learning-engineer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('cloud-engineer', 'Cloud Engineer', 'Run reliable infrastructure on AWS, Azure or Google Cloud.', 'Cloud engineers design, automate and operate infrastructure. Pick one major cloud provider first; the concepts transfer to others.', array['Linux', 'Networking basics', 'Scripting', 'Security fundamentals']::text[], array['One cloud provider (AWS, Azure or Google Cloud)', 'Terraform', 'Docker', 'Kubernetes basics', 'CI/CD pipelines']::text[], array['Static site with CDN', 'Three-tier app with IaC', 'CI/CD pipeline', 'Monitoring and alerting setup']::text[], 'cloud', true, true, 120)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Linux administration', 'Files, processes, users, permissions and services.', 10, 0),
  (1, 'Networking fundamentals', 'IP, DNS, subnets, ports and load balancing.', 8, 1),
  (1, 'Scripting with Bash or Python', 'Automate routine tasks.', 6, 2),
  (2, 'Core cloud services', 'Compute, storage, networking and identity.', 15, 0),
  (2, 'Identity and access management', 'Least privilege and roles.', 5, 1),
  (2, 'Cloud cost basics', 'Pricing models and budgets.', 3, 2),
  (3, 'Deploy a web application', 'Virtual machines or managed services.', 8, 0),
  (3, 'Infrastructure as code with Terraform', 'Modules, state and plans.', 10, 1),
  (3, 'Containers with Docker', 'Images, registries and compose.', 6, 2),
  (4, 'Kubernetes fundamentals', 'Pods, deployments, services and ingress.', 12, 0),
  (4, 'CI/CD', 'Automated build, test and deploy pipelines.', 6, 1),
  (4, 'Observability and incident response', 'Logs, metrics, alerts and runbooks.', 6, 2),
  (5, 'Portfolio project: infrastructure as code', 'Reproducible environment in a public repo.', 15, 0),
  (5, 'Architecture diagram and cost estimate', 'Document design trade-offs.', 3, 1),
  (5, 'Consider an associate-level certification', 'Structured revision of core services.', 20, 2),
  (6, 'Cloud interview scenarios', 'Troubleshoot outages and design for availability.', 6, 0),
  (6, 'Hands-on lab practice', 'Timed setup tasks.', 8, 1),
  (6, 'Explain security choices', 'Networking, IAM and encryption decisions.', 3, 2),
  (7, 'Tailor your resume for cloud engineer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'cloud-engineer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('cybersecurity-analyst', 'Cybersecurity Analyst', 'Detect, investigate and respond to security threats.', 'Cybersecurity analysts monitor systems, investigate alerts and help organisations reduce risk. Curiosity and careful documentation are key strengths.', array['Networking', 'Operating systems', 'Security principles', 'Scripting basics']::text[], array['Wireshark', 'A SIEM platform', 'Linux and Windows logs', 'Nmap', 'Python']::text[], array['Home lab with log monitoring', 'Phishing analysis report', 'Vulnerability scan and remediation plan', 'Incident response write-up']::text[], 'shield-check', true, true, 130)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Networking for security', 'TCP/IP, DNS, HTTP and common ports.', 10, 0),
  (1, 'Operating systems', 'Linux and Windows internals, users and logs.', 10, 1),
  (1, 'Security principles', 'CIA triad, least privilege and defence in depth.', 4, 2),
  (2, 'Threats and attacks', 'Malware, phishing, social engineering and common exploits.', 6, 0),
  (2, 'Log analysis', 'Reading system, firewall and authentication logs.', 8, 1),
  (2, 'Identity and access management', 'MFA, password policy and access reviews.', 4, 2),
  (3, 'Build a home lab', 'Virtual machines, logging and traffic capture.', 10, 0),
  (3, 'SIEM basics', 'Ingest logs, write searches and triage alerts.', 10, 1),
  (3, 'Vulnerability scanning', 'Scan, prioritise and recommend fixes.', 6, 2),
  (4, 'Incident response', 'Preparation, detection, containment and recovery.', 8, 0),
  (4, 'Threat intelligence and frameworks', 'MITRE ATT&CK and NIST concepts.', 6, 1),
  (4, 'Scripting for automation', 'Parse logs and enrich alerts with Python.', 8, 2),
  (5, 'Portfolio: incident investigation report', 'Professional write-up of a lab scenario.', 8, 0),
  (5, 'Portfolio: hardening guide', 'Secure a system and document each step.', 6, 1),
  (5, 'Consider an entry-level security certification', 'Structured study plan.', 30, 2),
  (6, 'Security interview questions', 'Protocols, attacks and defensive controls.', 6, 0),
  (6, 'Scenario walkthroughs', 'How you would respond to a suspicious login.', 4, 1),
  (6, 'Hands-on challenge practice', 'Capture-the-flag style exercises.', 10, 2),
  (7, 'Tailor your resume for cybersecurity analyst roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'cybersecurity-analyst' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('business-analyst', 'Business Analyst', 'Translate business needs into clear requirements and better processes.', 'Business analysts connect stakeholders and delivery teams. Communication, structured thinking and domain knowledge from earlier roles transfer especially well.', array['Business processes', 'Stakeholder communication', 'Spreadsheets', 'Basic SQL']::text[], array['Excel', 'Process mapping (BPMN)', 'Jira or similar', 'Power BI', 'Documentation tools']::text[], array['Process improvement case study', 'Requirements document for an app', 'KPI dashboard', 'User story backlog']::text[], 'briefcase', true, true, 140)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Role of a business analyst', 'Responsibilities, deliverables and the delivery lifecycle.', 3, 0),
  (1, 'Business process fundamentals', 'Inputs, outputs, owners and pain points.', 4, 1),
  (1, 'Spreadsheet skills', 'Formulas, pivots and charts.', 6, 2),
  (2, 'Requirements elicitation', 'Interviews, workshops and observation.', 6, 0),
  (2, 'Writing requirements and user stories', 'Acceptance criteria and prioritisation.', 6, 1),
  (2, 'Process mapping', 'As-is and to-be diagrams with BPMN.', 6, 2),
  (3, 'Analyse a real process', 'Find bottlenecks and estimate impact.', 8, 0),
  (3, 'Agile ways of working', 'Scrum events, backlogs and refinement.', 4, 1),
  (3, 'SQL for business analysts', 'Query data to validate assumptions.', 8, 2),
  (4, 'Data storytelling', 'Turn analysis into decisions with dashboards.', 6, 0),
  (4, 'Stakeholder management', 'Influence, negotiation and conflict resolution.', 4, 1),
  (4, 'Solution evaluation', 'Measure whether a change delivered value.', 4, 2),
  (5, 'Portfolio: requirements pack', 'BRD, user stories and process maps for a sample product.', 10, 0),
  (5, 'Portfolio: improvement case study', 'Problem, analysis, recommendation and impact.', 8, 1),
  (5, 'Present your case study', 'Short slide deck and recording.', 3, 2),
  (6, 'Behavioural interviews', 'Stakeholder and conflict stories using STAR.', 4, 0),
  (6, 'Case exercises', 'Elicit requirements for a scenario live.', 6, 1),
  (6, 'Domain knowledge refresh', 'Learn the industry you are targeting.', 4, 2),
  (7, 'Tailor your resume for business analyst roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'business-analyst' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('digital-marketing-analyst', 'Digital Marketing Analyst', 'Measure and improve marketing performance across channels.', 'Digital marketing analysts track campaigns, audiences and conversions, then recommend where to invest. It blends creativity with numbers.', array['Marketing funnel', 'Spreadsheets', 'Web analytics concepts', 'Customer segmentation']::text[], array['Google Analytics', 'Google Search Console', 'Ads platforms', 'Spreadsheets', 'Looker Studio or Power BI']::text[], array['Campaign performance report', 'SEO audit', 'Customer segmentation analysis', 'Marketing dashboard']::text[], 'megaphone', true, true, 150)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Marketing fundamentals', 'Funnel, channels, positioning and audiences.', 4, 0),
  (1, 'Spreadsheets for marketers', 'Formulas, pivots and charts.', 6, 1),
  (1, 'Metrics that matter', 'CTR, CPC, CAC, ROAS, conversion rate and LTV.', 4, 2),
  (2, 'Web analytics', 'Events, conversions, attribution and reports.', 8, 0),
  (2, 'SEO fundamentals', 'Keywords, on-page, technical SEO and content.', 8, 1),
  (2, 'Paid advertising basics', 'Campaign structure, bidding and targeting.', 6, 2),
  (3, 'Analyse a campaign', 'Compare channels and recommend budget shifts.', 6, 0),
  (3, 'Build a marketing dashboard', 'Weekly KPIs in Looker Studio or Power BI.', 8, 1),
  (3, 'A/B testing for marketing', 'Test design and interpretation.', 4, 2),
  (4, 'Customer segmentation', 'Cohorts, RFM and personas.', 6, 0),
  (4, 'Marketing automation and email', 'Journeys, segmentation and metrics.', 4, 1),
  (4, 'SQL for marketing data', 'Query campaign and customer data.', 8, 2),
  (5, 'Portfolio: SEO audit', 'Audit a real site with prioritised fixes.', 8, 0),
  (5, 'Portfolio: campaign analysis', 'Present insights and recommendations.', 8, 1),
  (5, 'Write case studies on LinkedIn', 'Share learning publicly.', 3, 2),
  (6, 'Marketing analytics interview questions', 'Attribution, metrics and experiments.', 4, 0),
  (6, 'Case exercise', 'Diagnose a drop in conversions.', 4, 1),
  (6, 'Tool demonstrations', 'Walk through your dashboard confidently.', 2, 2),
  (7, 'Tailor your resume for digital marketing analyst roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'digital-marketing-analyst' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.career_paths (slug, name, summary, intro, foundations, tools, projects, icon, is_template, published, sort_order) values ('ui-ux-designer', 'UI/UX Designer', 'Design useful, usable and beautiful digital products.', 'UI/UX designers research user needs and design interfaces that solve real problems. Empathy and clear communication, often strengthened during career breaks, are central skills.', array['Design principles', 'User-centred thinking', 'Typography and colour', 'Accessibility']::text[], array['Figma', 'FigJam or Miro', 'Prototyping', 'Usability testing tools']::text[], array['App redesign case study', 'Design system starter', 'Usability study report', 'Responsive website design']::text[], 'palette', true, true, 160)
on conflict (slug) do update set name = excluded.name, summary = excluded.summary, intro = excluded.intro, foundations = excluded.foundations, tools = excluded.tools, projects = excluded.projects, icon = excluded.icon, sort_order = excluded.sort_order;
insert into public.roadmap_topics (career_path_id, phase, title, description, estimated_hours, sort_order)
select c.id, v.phase, v.title, v.description, v.hours, v.sort_order
from public.career_paths c, (values
  (1, 'Design principles', 'Hierarchy, contrast, alignment, spacing and consistency.', 6, 0),
  (1, 'Typography and colour', 'Type scales, pairing and accessible palettes.', 5, 1),
  (1, 'UX fundamentals', 'User needs, mental models and usability heuristics.', 5, 2),
  (2, 'Figma essentials', 'Frames, auto layout, components and variants.', 10, 0),
  (2, 'User research', 'Interviews, surveys and synthesis.', 6, 1),
  (2, 'Information architecture', 'Navigation, sitemaps and card sorting.', 4, 2),
  (3, 'Wireframes to high fidelity', 'Iterate a flow from sketch to polished UI.', 10, 0),
  (3, 'Prototyping', 'Interactive prototypes for testing.', 5, 1),
  (3, 'Usability testing', 'Plan, run and report a small test.', 6, 2),
  (4, 'Design systems', 'Tokens, components and documentation.', 8, 0),
  (4, 'Accessibility in depth', 'WCAG basics, contrast, focus and screen readers.', 5, 1),
  (4, 'Designer–developer handoff', 'Specs, states and responsive behaviour.', 4, 2),
  (5, 'Case study 1: redesign', 'Problem, research, iterations and outcome.', 15, 0),
  (5, 'Case study 2: new feature', 'End-to-end process with testing.', 15, 1),
  (5, 'Portfolio website', 'Present case studies clearly and briefly.', 6, 2),
  (6, 'Portfolio presentation practice', 'Tell the story of one case study in 10 minutes.', 4, 0),
  (6, 'Design challenge practice', 'Timed whiteboard or take-home exercise.', 6, 1),
  (6, 'Critique and feedback', 'Give and receive design feedback professionally.', 2, 2),
  (7, 'Tailor your resume for UI/UX designer roles', 'Lead with skills and projects; explain any career break briefly and positively.', 4, 0),
  (7, 'Optimise LinkedIn and portfolio links', 'Headline, About section, featured projects and a clear "open to work" target.', 3, 1),
  (7, 'Build a weekly application routine', 'Shortlist roles, apply with tailored notes, track follow-ups in the Job Application Tracker.', 3, 2)
) as v(phase, title, description, hours, sort_order)
where c.slug = 'ui-ux-designer' and not exists (select 1 from public.roadmap_topics rt where rt.career_path_id = c.id);

insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('chatgpt', 'ChatGPT', 'OpenAI', 'https://chatgpt.com', 'https://openai.com/chatgpt/pricing/', 'Assistant', 'General-purpose conversational AI assistant for writing, explaining concepts, brainstorming, coding help and analysing files you upload.', array['Conversational Q&A', 'Writing and editing', 'Code explanation', 'File and data analysis']::text[], array['Explain a concept simply', 'Draft cover letters', 'Debug code', 'Practise interview answers']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst', 'Business Analyst', 'Digital Marketing Analyst', 'UI/UX Designer']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 10)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('openai-api-platform', 'OpenAI API Platform', 'OpenAI', 'https://platform.openai.com', 'https://openai.com/api/pricing/', 'Developer API', 'Developer platform for building applications on OpenAI models through an API, with documentation and SDKs.', array['Model API access', 'SDKs', 'Developer documentation', 'Usage dashboard']::text[], array['Build an AI feature into an app', 'Prototype a chatbot', 'Automate text processing']::text[], array['AI Engineer', 'Machine Learning Engineer', 'Full Stack Developer', 'Backend Developer', 'Python Developer', 'Data Scientist']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 20)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('claude', 'Claude', 'Anthropic', 'https://claude.ai', 'https://claude.com/pricing', 'Assistant', 'AI assistant from Anthropic for writing, analysis, research and coding, including working with long documents you share.', array['Long-document analysis', 'Writing and editing', 'Coding help', 'Projects for organising work']::text[], array['Summarise a long report', 'Review your resume', 'Explain code', 'Plan a learning schedule']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst', 'Business Analyst', 'Digital Marketing Analyst', 'UI/UX Designer']::text[], 'freemium', 'Free plan available. Pro: $20/month billed monthly, or $17/month billed annually. Higher tiers (Max, Ultra) are also listed. Source: official pricing page.', '2026-12-09'::date, 30)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('claude-code', 'Claude Code', 'Anthropic', 'https://claude.com/product/claude-code', 'https://claude.com/pricing', 'Coding Agent', 'Agentic coding tool from Anthropic that can read a codebase, edit files, run commands and help with debugging and refactoring.', array['Codebase understanding', 'Multi-file edits', 'Runs tests and commands', 'Git workflows']::text[], array['Fix a failing test', 'Refactor a module', 'Write documentation', 'Explore an unfamiliar repository']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 40)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('gemini', 'Gemini', 'Google', 'https://gemini.google.com', 'https://gemini.google/subscriptions/', 'Assistant', 'Google''s AI assistant for writing, research, planning and coding, with integrations across Google services.', array['Conversational assistant', 'Writing help', 'Coding help', 'Google ecosystem integration']::text[], array['Research a company before an interview', 'Draft emails', 'Explain technical topics']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst', 'Business Analyst', 'Digital Marketing Analyst', 'UI/UX Designer']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 50)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('notebooklm', 'NotebookLM', 'Google', 'https://notebooklm.google', null, 'Research', 'AI research and note-taking tool that answers questions grounded in the sources you upload, such as PDFs, notes and documents.', array['Source-grounded answers', 'Summaries', 'Study guides', 'Citations to your sources']::text[], array['Study course notes', 'Summarise documentation', 'Prepare for interviews from job descriptions']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst', 'Business Analyst', 'Digital Marketing Analyst', 'UI/UX Designer']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 60)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('google-colab', 'Google Colab', 'Google', 'https://colab.research.google.com', 'https://colab.research.google.com/signup', 'Notebook', 'Hosted Jupyter notebook environment in the browser for Python, data analysis and machine learning, with built-in AI coding assistance.', array['Browser-based Python notebooks', 'No local setup', 'AI code assistance', 'Easy sharing']::text[], array['Practise pandas', 'Train a small model', 'Share an analysis notebook']::text[], array['Data Analyst', 'Data Scientist', 'Machine Learning Engineer', 'AI Engineer', 'Python Developer']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 70)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('microsoft-copilot', 'Microsoft Copilot', 'Microsoft', 'https://copilot.microsoft.com', 'https://www.microsoft.com/en-us/microsoft-copilot/', 'Assistant', 'Microsoft''s AI assistant for everyday questions, writing, summarising and planning.', array['Conversational assistant', 'Writing and summarising', 'Web-grounded answers']::text[], array['Summarise an article', 'Draft a LinkedIn post', 'Plan a study week']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst', 'Business Analyst', 'Digital Marketing Analyst', 'UI/UX Designer']::text[], 'unverified', 'The official page lists an individual plan starting from $6.99/month (shown as a reduced price). Free availability was not stated on that page.', '2026-12-09'::date, 80)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('microsoft-365-copilot', 'Microsoft 365 Copilot', 'Microsoft', 'https://www.microsoft.com/en-us/microsoft-365/copilot', 'https://www.microsoft.com/en-us/microsoft-365/copilot', 'Productivity', 'AI assistance inside Microsoft 365 apps such as Word, Excel, PowerPoint, Outlook and Teams.', array['Drafting in Word', 'Formula and analysis help in Excel', 'Slide creation in PowerPoint', 'Meeting summaries']::text[], array['Automate Excel analysis', 'Draft reports', 'Summarise meetings']::text[], array['Data Analyst', 'Business Analyst', 'Digital Marketing Analyst']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 90)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('power-bi-copilot', 'Power BI (with Copilot)', 'Microsoft', 'https://www.microsoft.com/en-us/power-platform/products/power-bi', 'https://www.microsoft.com/en-us/power-platform/products/power-bi/pricing', 'Analytics', 'Business intelligence platform for data modelling and dashboards. Copilot features can help write DAX, build report pages and summarise data, subject to licensing.', array['Interactive dashboards', 'Data modelling', 'DAX assistance with Copilot', 'Report summaries']::text[], array['Generate a DAX measure', 'Draft a report page', 'Explain a dashboard to stakeholders']::text[], array['Data Analyst', 'Business Analyst', 'Digital Marketing Analyst', 'Data Engineer']::text[], 'freemium', 'Power BI: free account available; Power BI Pro $14.00 per user/month (paid yearly). Copilot is listed as included only with Fabric/Premium-level plans; Copilot pricing itself not verified.', '2026-12-09'::date, 100)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('github-copilot', 'GitHub Copilot', 'GitHub', 'https://github.com/features/copilot', 'https://github.com/features/copilot/plans', 'Coding Assistant', 'AI pair programmer inside your editor and on GitHub: code completions, chat, explanations and help with tests and reviews.', array['Inline code completions', 'Chat in the editor', 'Test generation help', 'Pull request assistance']::text[], array['Write unit tests', 'Explain unfamiliar code', 'Generate boilerplate', 'Review a pull request']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst']::text[], 'freemium', 'Free plan available (2,000 completions/month). Pro: $10/month. Pro+ and Max tiers are also listed. Source: official plans page.', '2026-12-09'::date, 110)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('cursor', 'Cursor', 'Anysphere', 'https://cursor.com', 'https://cursor.com/pricing', 'AI Code Editor', 'AI-first code editor that can answer questions about your codebase and make multi-file edits from natural-language instructions.', array['Codebase-aware chat', 'Multi-file edits', 'AI completions', 'Familiar editor experience']::text[], array['Prototype an app', 'Refactor code', 'Understand a new project']::text[], array['Data Analyst', 'Data Scientist', 'Data Engineer', 'Java Developer', 'Python Developer', 'Full Stack Developer', 'Frontend Developer', 'Backend Developer', 'App Developer', 'AI Engineer', 'Machine Learning Engineer', 'Cloud Engineer', 'Cybersecurity Analyst']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 120)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('hugging-face', 'Hugging Face Hub', 'Hugging Face', 'https://huggingface.co', 'https://huggingface.co/pricing', 'Models & Datasets', 'Community platform hosting open models, datasets and demo apps (Spaces), plus learning courses and libraries such as Transformers.', array['Open model hub', 'Datasets', 'Spaces for demos', 'Free courses']::text[], array['Try an open-source model', 'Find a dataset for a project', 'Publish a portfolio demo']::text[], array['AI Engineer', 'Machine Learning Engineer', 'Data Scientist', 'Python Developer']::text[], 'unverified', 'PRO account: $9/month. Free CPU Basic and ZeroGPU Spaces hardware are listed. A free account plan was not explicitly stated on the pricing page.', '2026-12-09'::date, 130)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('canva-ai', 'Canva (Magic Studio)', 'Canva', 'https://www.canva.com', 'https://www.canva.com/pricing/', 'Design', 'Online design platform with AI features for generating and editing images, text and layouts for social posts, presentations and resumes.', array['AI image and text generation', 'Templates', 'Presentation design', 'Brand kits']::text[], array['Design a resume', 'Create social media posts', 'Build a portfolio presentation']::text[], array['Digital Marketing Analyst', 'UI/UX Designer', 'Business Analyst']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 140)
on conflict (slug) do nothing;
insert into public.ai_tools (slug, name, provider, website, pricing_url, category, description, features, use_cases, roles, availability, pricing_note, last_verified, sort_order) values ('figma-ai', 'Figma AI', 'Figma', 'https://www.figma.com', 'https://www.figma.com/pricing/', 'Design', 'AI features inside Figma for generating and editing designs and prototypes, renaming layers, and speeding up repetitive design work.', array['Design generation', 'Prototype assistance', 'Layer and content automation', 'Collaboration']::text[], array['Explore layout ideas', 'Prototype an app screen', 'Speed up design handoff']::text[], array['UI/UX Designer', 'Frontend Developer', 'App Developer']::text[], 'unverified', 'Pricing not yet verified by Jyo Analytics. Please check the official pricing page before subscribing.', null, 150)
on conflict (slug) do nothing;

do $$
begin
  if not exists (select 1 from public.ai_prompts) then
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Analyst', 'SQL', 'Write a SQL query from a question', 'You are a senior data analyst. I have these tables: [paste table names and columns]. Write a PostgreSQL query that answers: [business question]. Explain each step in plain English and mention any assumptions.', 10);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values ((select id from public.ai_tools where slug = 'microsoft-365-copilot'), 'Data Analyst', 'Excel', 'Automate an Excel task', 'I have an Excel sheet with columns [list columns]. I need to [describe the task, e.g. flag late orders and summarise by region]. Give me the formulas step by step, and suggest a pivot table layout for the summary.', 20);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values ((select id from public.ai_tools where slug = 'power-bi-copilot'), 'Data Analyst', 'Power BI', 'Create a DAX measure', 'In Power BI I have a Sales table with [columns] and a Date table marked as a date table. Write a DAX measure for [metric, e.g. year-over-year revenue growth %]. Explain how it works and how to format it.', 30);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Analyst', 'Python', 'pandas data cleaning plan', 'Here is a sample of my dataset: [paste 10 rows]. Write pandas code to clean it: fix data types, handle missing values sensibly, remove duplicates, and standardise text columns. Comment each step.', 40);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Analyst', 'Storytelling', 'Turn findings into a dashboard story', 'These are my analysis findings: [paste findings]. My audience is [audience]. Suggest a one-page dashboard layout, the 3 most important charts, a headline for each, and a short recommendation.', 50);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Analyst', 'Data Cleaning', 'Find data quality issues', 'Review this data profile: [paste column names, types, null counts and example values]. List likely data quality issues, how to check each one, and how to fix it.', 60);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Scientist', 'EDA', 'Exploratory data analysis checklist', 'I am starting EDA on a dataset about [topic] with columns [columns]. My target is [target]. Give me an EDA plan with specific plots and statistics to check, and the questions each answers.', 70);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Scientist', 'Feature Engineering', 'Brainstorm features', 'For a [classification/regression] model predicting [target] from [describe data], suggest 15 candidate features, explain why each might help, and flag any that risk data leakage.', 80);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Scientist', 'Model Evaluation', 'Choose evaluation metrics', 'My model predicts [target]; the classes are [balanced/imbalanced: ratio]. The business cost of a false positive is [x] and of a false negative is [y]. Which metrics should I use, and how should I pick a decision threshold?', 90);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Scientist', 'Research', 'Summarise a research paper', 'Summarise this paper for a practitioner: [paste abstract or text]. Include the problem, method, key results, limitations, and how I could try the idea on a small dataset.', 100);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Scientist', 'Machine Learning', 'Debug an underperforming model', 'My [model type] gets [train score] on training and [validation score] on validation. Here is my pipeline: [paste code]. Diagnose likely causes and suggest experiments in priority order.', 110);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Engineer', 'Pipelines', 'Design an ETL pipeline', 'Design a daily pipeline that ingests [source] into [warehouse]. Cover extraction, idempotent loading, schema changes, data quality tests, and failure handling. Present it as steps plus a simple diagram in text.', 120);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Data Engineer', 'SQL', 'Optimise a slow query', 'This PostgreSQL query is slow: [paste query]. Here is the EXPLAIN ANALYZE output: [paste]. Explain the bottleneck and propose indexes or rewrites, with trade-offs.', 130);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values ((select id from public.ai_tools where slug = 'github-copilot'), 'Java Developer', 'Code Generation', 'Generate a Spring Boot endpoint', 'Create a Spring Boot REST controller, service and JPA repository for a [entity] with fields [fields]. Include validation, proper HTTP status codes and a global exception handler.', 140);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Java Developer', 'Debugging', 'Explain a stack trace', 'Here is a Java stack trace and the related code: [paste]. Explain the root cause in simple terms, suggest a fix, and tell me how to prevent this class of bug.', 150);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Java Developer', 'Unit Testing', 'Write JUnit tests', 'Write JUnit 5 tests with Mockito for this class: [paste class]. Cover normal cases, edge cases and error paths. Use descriptive test names.', 160);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Java Developer', 'Documentation', 'Write Javadoc and README', 'Write clear Javadoc comments for this code and a short README section explaining how to use it: [paste code].', 170);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Java Developer', 'Code Review', 'Review my Java code', 'Act as a senior Java reviewer. Review this code for correctness, readability, performance and security: [paste code]. Prioritise the issues and show improved code for the top three.', 180);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Python Developer', 'Code Generation', 'Build a FastAPI endpoint', 'Create a FastAPI endpoint for [feature] with Pydantic models, input validation, error handling and a pytest test. Explain the structure briefly.', 190);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Python Developer', 'Automation', 'Automate a repetitive task', 'Write a Python script that [describe task, e.g. renames files in a folder by date and logs changes]. Make it safe to re-run, add a dry-run option, and explain how to schedule it.', 200);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Full Stack Developer', 'Architecture', 'Plan a full stack feature', 'I am building [app] with [stack]. Plan the feature [feature]: database changes, API/server actions, UI components, validation, and tests. List the steps in implementation order.', 210);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Frontend Developer', 'Accessibility', 'Accessibility review of a component', 'Review this React component for accessibility: [paste code]. Check keyboard navigation, labels, focus management, ARIA usage and colour contrast, then show the corrected code.', 220);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Frontend Developer', 'UI', 'Implement a responsive layout', 'Build a responsive [component, e.g. pricing section] with React and Tailwind CSS. Mobile first, accessible, with hover and focus states. Explain the breakpoints you chose.', 230);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Backend Developer', 'API Design', 'Design a REST API', 'Design a REST API for [domain]. List resources, endpoints, request/response examples, status codes, pagination, and authentication. Point out security considerations.', 240);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Backend Developer', 'Security', 'Security review of an endpoint', 'Review this endpoint for security issues (injection, authorisation, validation, rate limiting, secrets): [paste code]. Rank the issues by severity and suggest fixes.', 250);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Digital Marketing Analyst', 'SEO', 'Keyword research starter', 'I run [business] targeting [audience] in [location]. Suggest 20 keyword ideas grouped by search intent, with a content idea for each group. Note which ideas I should validate with real search data.', 260);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Digital Marketing Analyst', 'Content', 'Content calendar', 'Create a 4-week content calendar for [brand] on [channels]. Goal: [goal]. Include post themes, formats, hooks and calls to action. Keep the tone [tone].', 270);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Digital Marketing Analyst', 'Campaigns', 'Plan a marketing campaign', 'Plan a [budget] campaign to [goal] for [product]. Include audience, channels, messaging, timeline, KPIs, and how I will measure success.', 280);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Digital Marketing Analyst', 'Advertising', 'Analyse ad performance', 'Here is my ad performance data: [paste table with impressions, clicks, CTR, CPC, conversions, spend]. Identify what is working, what is not, and three specific optimisations to test.', 290);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Digital Marketing Analyst', 'Segmentation', 'Customer segmentation', 'Using these customer attributes [list attributes], propose 4–6 customer segments, how to calculate them (e.g. RFM), and a tailored message for each segment.', 300);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'App Developer', 'Prototyping', 'Prototype an app idea', 'Turn this app idea into an MVP plan: [idea]. List the core screens, the data model, navigation flow, and which features to postpone. Suggest a cross-platform stack.', 310);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'App Developer', 'API Integration', 'Integrate a REST API', 'Show me how to call [API] from a [Flutter/React Native] app with loading, error and empty states, and how to cache results for offline use.', 320);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'App Developer', 'Testing', 'Write mobile app tests', 'Write unit and widget/component tests for this screen: [paste code]. Cover loading, success, error and empty states.', 330);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'App Developer', 'Debugging', 'Fix a crash', 'My app crashes with this log: [paste]. Here is the relevant code: [paste]. Explain the cause and give a fix.', 340);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'AI Engineer', 'Evaluation', 'Build an evaluation set', 'I am building an AI feature that [describe]. Help me create an evaluation set: 20 representative test cases, including edge cases and adversarial inputs, plus grading criteria for each.', 350);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'AI Engineer', 'Retrieval', 'Design a retrieval pipeline', 'Design a retrieval-augmented Q&A system over [documents]. Cover chunking, embeddings, search, prompt structure, citation of sources, and how I will evaluate answer quality.', 360);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Machine Learning Engineer', 'MLOps', 'Productionise a model', 'I have a trained [model] in a notebook. Give me a step-by-step plan to turn it into a production service: packaging, API, tests, monitoring, and retraining.', 370);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Cloud Engineer', 'Infrastructure as Code', 'Write Terraform', 'Write Terraform for [infrastructure, e.g. a static website with CDN and HTTPS] on [cloud provider]. Use variables and outputs, follow least privilege, and explain each resource.', 380);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Cybersecurity Analyst', 'Log Analysis', 'Investigate suspicious logs', 'Here are log entries: [paste sanitised logs]. Identify suspicious activity, map it to likely MITRE ATT&CK techniques, and suggest containment steps. Do not include real personal data.', 390);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Business Analyst', 'Requirements', 'Write user stories', 'Turn this requirement into user stories with acceptance criteria in Given/When/Then format: [paste requirement]. Flag any ambiguities I should clarify with stakeholders.', 400);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'Business Analyst', 'Process', 'Map an as-is process', 'Here is how a process works today: [describe]. Produce an as-is process outline with steps, owners and pain points, then propose a to-be process with expected benefits.', 410);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'UI/UX Designer', 'Research', 'Plan user interviews', 'I am designing [product] for [users]. Write a 30-minute user interview guide: goals, warm-up, 10 open-ended questions, and how to synthesise the findings.', 420);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values ((select id from public.ai_tools where slug = 'figma-ai'), 'UI/UX Designer', 'Critique', 'Critique a screen', 'Critique this screen description/screenshot: [paste]. Evaluate hierarchy, spacing, typography, contrast, accessibility and clarity of the main action. Suggest specific improvements.', 430);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'All Roles', 'Career Comeback', 'Explain a career break confidently', 'I took a career break from [year] to [year] because of [reason you are comfortable sharing]. During that time I [skills, volunteering, learning]. Help me write a short, confident, honest explanation for interviews and for my resume summary.', 440);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'All Roles', 'Resume', 'Tailor my resume to a job', 'Here is my resume: [paste]. Here is the job description: [paste]. Suggest specific edits so my resume matches the role honestly, rewrite my summary, and list keywords I am missing.', 450);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'All Roles', 'Interview', 'Mock interview', 'Act as an interviewer for a [role] position. Ask me one question at a time, wait for my answer, then give feedback on structure, clarity and content before asking the next question.', 460);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'All Roles', 'Learning', 'Create a weekly study plan', 'I want to become a [role]. I can study [hours] hours per day on [days]. My current level is [level]. Create a 4-week study plan with daily tasks, small projects, and review days.', 470);
    insert into public.ai_prompts (tool_id, role, category, title, prompt, sort_order) values (null, 'All Roles', 'LinkedIn', 'Write my LinkedIn headline and About section', 'I am returning to work as a [target role]. My strengths are [strengths] and my recent learning includes [skills/projects]. Write 3 headline options and an About section of about 150 words in a warm, confident tone.', 480);
  end if;
end;
$$;

do $$
begin
  if not exists (select 1 from public.learning_resources) then
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values (null, 'Git documentation', 'https://git-scm.com/doc', 'docs', true, 'Official Git reference and the free Pro Git book.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values (null, 'GitHub Skills', 'https://skills.github.com/', 'course', true, 'Short interactive courses for Git and GitHub workflows.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'freeCodeCamp', 'https://www.freecodecamp.org/learn', 'course', true, 'Free interactive curriculum covering web development, Python and data.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'freeCodeCamp', 'https://www.freecodecamp.org/learn', 'course', true, 'Free interactive curriculum covering web development, Python and data.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'python-developer'), 'freeCodeCamp', 'https://www.freecodecamp.org/learn', 'course', true, 'Free interactive curriculum covering web development, Python and data.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-analyst'), 'freeCodeCamp', 'https://www.freecodecamp.org/learn', 'course', true, 'Free interactive curriculum covering web development, Python and data.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-analyst'), 'Kaggle Learn', 'https://www.kaggle.com/learn', 'course', true, 'Short hands-on courses in Python, pandas, SQL and machine learning.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'Kaggle Learn', 'https://www.kaggle.com/learn', 'course', true, 'Short hands-on courses in Python, pandas, SQL and machine learning.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'machine-learning-engineer'), 'Kaggle Learn', 'https://www.kaggle.com/learn', 'course', true, 'Short hands-on courses in Python, pandas, SQL and machine learning.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-analyst'), 'PostgreSQL documentation', 'https://www.postgresql.org/docs/', 'docs', true, 'Official PostgreSQL manual including a SQL tutorial.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-engineer'), 'PostgreSQL documentation', 'https://www.postgresql.org/docs/', 'docs', true, 'Official PostgreSQL manual including a SQL tutorial.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'backend-developer'), 'PostgreSQL documentation', 'https://www.postgresql.org/docs/', 'docs', true, 'Official PostgreSQL manual including a SQL tutorial.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'PostgreSQL documentation', 'https://www.postgresql.org/docs/', 'docs', true, 'Official PostgreSQL manual including a SQL tutorial.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'python-developer'), 'Python tutorial', 'https://docs.python.org/3/tutorial/', 'docs', true, 'The official Python tutorial from python.org.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'Python tutorial', 'https://docs.python.org/3/tutorial/', 'docs', true, 'The official Python tutorial from python.org.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-analyst'), 'Python tutorial', 'https://docs.python.org/3/tutorial/', 'docs', true, 'The official Python tutorial from python.org.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-engineer'), 'Python tutorial', 'https://docs.python.org/3/tutorial/', 'docs', true, 'The official Python tutorial from python.org.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ai-engineer'), 'Python tutorial', 'https://docs.python.org/3/tutorial/', 'docs', true, 'The official Python tutorial from python.org.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'machine-learning-engineer'), 'Python tutorial', 'https://docs.python.org/3/tutorial/', 'docs', true, 'The official Python tutorial from python.org.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-analyst'), 'pandas getting started', 'https://pandas.pydata.org/docs/getting_started/index.html', 'docs', true, 'Official introduction to pandas for data analysis.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'pandas getting started', 'https://pandas.pydata.org/docs/getting_started/index.html', 'docs', true, 'Official introduction to pandas for data analysis.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-engineer'), 'pandas getting started', 'https://pandas.pydata.org/docs/getting_started/index.html', 'docs', true, 'Official introduction to pandas for data analysis.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-analyst'), 'Power BI training on Microsoft Learn', 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi', 'course', true, 'Microsoft''s learning paths for Power BI.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'business-analyst'), 'Power BI training on Microsoft Learn', 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi', 'course', true, 'Microsoft''s learning paths for Power BI.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'digital-marketing-analyst'), 'Power BI training on Microsoft Learn', 'https://learn.microsoft.com/en-us/training/powerplatform/power-bi', 'course', true, 'Microsoft''s learning paths for Power BI.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'scikit-learn user guide', 'https://scikit-learn.org/stable/user_guide.html', 'docs', true, 'Official guide to classical machine learning with scikit-learn.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'machine-learning-engineer'), 'scikit-learn user guide', 'https://scikit-learn.org/stable/user_guide.html', 'docs', true, 'Official guide to classical machine learning with scikit-learn.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'machine-learning-engineer'), 'PyTorch tutorials', 'https://pytorch.org/tutorials/', 'docs', true, 'Official PyTorch tutorials from basics to advanced topics.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'PyTorch tutorials', 'https://pytorch.org/tutorials/', 'docs', true, 'Official PyTorch tutorials from basics to advanced topics.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ai-engineer'), 'PyTorch tutorials', 'https://pytorch.org/tutorials/', 'docs', true, 'Official PyTorch tutorials from basics to advanced topics.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ai-engineer'), 'Hugging Face Learn', 'https://huggingface.co/learn', 'course', true, 'Free courses on NLP, LLMs, agents and more.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'machine-learning-engineer'), 'Hugging Face Learn', 'https://huggingface.co/learn', 'course', true, 'Free courses on NLP, LLMs, agents and more.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-scientist'), 'Hugging Face Learn', 'https://huggingface.co/learn', 'course', true, 'Free courses on NLP, LLMs, agents and more.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-engineer'), 'dbt documentation', 'https://docs.getdbt.com/', 'docs', true, 'Official docs for transforming data with dbt.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-engineer'), 'Apache Airflow documentation', 'https://airflow.apache.org/docs/', 'docs', true, 'Official docs for orchestrating pipelines with Airflow.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'java-developer'), 'Dev.java learning', 'https://dev.java/learn/', 'docs', true, 'Official Java learning resources from the Java team.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'java-developer'), 'Spring guides', 'https://spring.io/guides', 'docs', true, 'Official step-by-step Spring and Spring Boot guides.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'backend-developer'), 'Spring guides', 'https://spring.io/guides', 'docs', true, 'Official step-by-step Spring and Spring Boot guides.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'MDN Web Docs', 'https://developer.mozilla.org/', 'docs', true, 'The reference for HTML, CSS and JavaScript.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'MDN Web Docs', 'https://developer.mozilla.org/', 'docs', true, 'The reference for HTML, CSS and JavaScript.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'backend-developer'), 'MDN Web Docs', 'https://developer.mozilla.org/', 'docs', true, 'The reference for HTML, CSS and JavaScript.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'web.dev Learn', 'https://web.dev/learn', 'course', true, 'Courses on CSS, accessibility, performance and more.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'web.dev Learn', 'https://web.dev/learn', 'course', true, 'Courses on CSS, accessibility, performance and more.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'React documentation', 'https://react.dev/learn', 'docs', true, 'Official React docs with interactive examples.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'React documentation', 'https://react.dev/learn', 'docs', true, 'Official React docs with interactive examples.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'app-developer'), 'React documentation', 'https://react.dev/learn', 'docs', true, 'Official React docs with interactive examples.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'TypeScript handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'docs', true, 'Official TypeScript handbook.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'TypeScript handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'docs', true, 'Official TypeScript handbook.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'backend-developer'), 'TypeScript handbook', 'https://www.typescriptlang.org/docs/handbook/intro.html', 'docs', true, 'Official TypeScript handbook.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'Next.js documentation', 'https://nextjs.org/docs', 'docs', true, 'Official Next.js docs for full stack React apps.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'Next.js documentation', 'https://nextjs.org/docs', 'docs', true, 'Official Next.js docs for full stack React apps.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'app-developer'), 'Flutter documentation', 'https://docs.flutter.dev/', 'docs', true, 'Official docs for building cross-platform apps with Flutter.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'app-developer'), 'React Native documentation', 'https://reactnative.dev/docs/getting-started', 'docs', true, 'Official React Native docs.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'app-developer'), 'Android Developers courses', 'https://developer.android.com/courses', 'course', true, 'Official Android training courses.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'cloud-engineer'), 'Docker getting started', 'https://docs.docker.com/get-started/', 'docs', true, 'Official Docker introduction.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'backend-developer'), 'Docker getting started', 'https://docs.docker.com/get-started/', 'docs', true, 'Official Docker introduction.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'data-engineer'), 'Docker getting started', 'https://docs.docker.com/get-started/', 'docs', true, 'Official Docker introduction.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'machine-learning-engineer'), 'Docker getting started', 'https://docs.docker.com/get-started/', 'docs', true, 'Official Docker introduction.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'cloud-engineer'), 'Kubernetes documentation', 'https://kubernetes.io/docs/home/', 'docs', true, 'Official Kubernetes docs and tutorials.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'cloud-engineer'), 'Terraform tutorials', 'https://developer.hashicorp.com/terraform/tutorials', 'course', true, 'Official HashiCorp tutorials for infrastructure as code.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'cloud-engineer'), 'Azure training on Microsoft Learn', 'https://learn.microsoft.com/en-us/training/azure/', 'course', true, 'Microsoft''s Azure learning paths.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'cybersecurity-analyst'), 'OWASP Top 10', 'https://owasp.org/www-project-top-ten/', 'docs', true, 'The most critical web application security risks.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'backend-developer'), 'OWASP Top 10', 'https://owasp.org/www-project-top-ten/', 'docs', true, 'The most critical web application security risks.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'full-stack-developer'), 'OWASP Top 10', 'https://owasp.org/www-project-top-ten/', 'docs', true, 'The most critical web application security risks.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'cybersecurity-analyst'), 'MITRE ATT&CK', 'https://attack.mitre.org/', 'docs', true, 'Knowledge base of adversary tactics and techniques.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'digital-marketing-analyst'), 'SEO Starter Guide', 'https://developers.google.com/search/docs/fundamentals/seo-starter-guide', 'docs', true, 'Google Search Central''s guide to SEO basics.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'digital-marketing-analyst'), 'Google Analytics Help', 'https://support.google.com/analytics', 'docs', true, 'Official help centre for Google Analytics.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ui-ux-designer'), 'WCAG 2.2 quick reference', 'https://www.w3.org/WAI/WCAG22/quickref/', 'docs', true, 'How to meet the Web Content Accessibility Guidelines.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'frontend-developer'), 'WCAG 2.2 quick reference', 'https://www.w3.org/WAI/WCAG22/quickref/', 'docs', true, 'How to meet the Web Content Accessibility Guidelines.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ui-ux-designer'), 'Figma Help Center', 'https://help.figma.com/', 'docs', true, 'Official Figma guides and tutorials.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ai-engineer'), 'Claude documentation', 'https://docs.claude.com/', 'docs', true, 'Anthropic''s developer documentation for building with Claude.');
    insert into public.learning_resources (career_path_id, title, url, resource_type, is_free, description) values ((select id from public.career_paths where slug = 'ai-engineer'), 'OpenAI platform documentation', 'https://platform.openai.com/docs', 'docs', true, 'OpenAI''s developer documentation.');
  end if;
end;
$$;

-- ===== supabase/migrations/20261209000300_fix_anon_policy_function.sql =====
-- Public read policies (career paths, topics, quotes, AI tools, prompts,
-- resources) call public.is_admin(). Anonymous visitors need EXECUTE on it,
-- otherwise their reads fail instead of returning published content.
-- is_admin() returns false for anonymous callers (auth.uid() is null).
grant execute on function public.is_admin() to anon;

-- ===== supabase/migrations/20261209000400_fix_role_escalation.sql =====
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

commit;
