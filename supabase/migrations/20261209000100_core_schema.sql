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
