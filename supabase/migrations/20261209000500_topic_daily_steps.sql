-- Day-by-day learning plans for roadmap topics.
-- Each topic has ordered daily steps; users tick steps, and the topic's status
-- (not started / in progress / completed) is derived from them by the app.

create table public.roadmap_topic_steps (
  id          uuid primary key default gen_random_uuid(),
  topic_id    uuid not null references public.roadmap_topics (id) on delete cascade,
  day         smallint not null check (day between 1 and 60),
  title       text not null check (char_length(title) between 2 and 200),
  created_at  timestamptz not null default now(),
  unique (topic_id, day)
);

-- A row means "this user has completed this step" (delete the row to untick).
create table public.user_step_progress (
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  step_id       uuid not null references public.roadmap_topic_steps (id) on delete cascade,
  completed_at  timestamptz not null default now(),
  primary key (user_id, step_id)
);
create index user_step_progress_step_idx on public.user_step_progress (step_id);

-- A tracker task can represent one day of a topic.
alter table public.tasks add column step_id uuid references public.roadmap_topic_steps (id) on delete set null;
create index tasks_step_idx on public.tasks (step_id);

alter table public.roadmap_topic_steps enable row level security;
alter table public.user_step_progress enable row level security;

create or replace function public.topic_path(topic uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select career_path_id from public.roadmap_topics where id = topic;
$$;

create policy "roadmap_topic_steps: read visible" on public.roadmap_topic_steps
  for select to anon, authenticated using (public.can_view_career_path(public.topic_path(topic_id)));
create policy "roadmap_topic_steps: insert editable" on public.roadmap_topic_steps
  for insert to authenticated with check (public.can_edit_career_path(public.topic_path(topic_id)));
create policy "roadmap_topic_steps: update editable" on public.roadmap_topic_steps
  for update to authenticated
  using (public.can_edit_career_path(public.topic_path(topic_id)))
  with check (public.can_edit_career_path(public.topic_path(topic_id)));
create policy "roadmap_topic_steps: delete editable" on public.roadmap_topic_steps
  for delete to authenticated using (public.can_edit_career_path(public.topic_path(topic_id)));

create policy "user_step_progress: select own" on public.user_step_progress
  for select to authenticated using (user_id = (select auth.uid()));
create policy "user_step_progress: insert own" on public.user_step_progress
  for insert to authenticated
  with check (user_id = (select auth.uid())
              and public.can_view_career_path(public.topic_path(
                (select s.topic_id from public.roadmap_topic_steps s where s.id = step_id))));
create policy "user_step_progress: delete own" on public.user_step_progress
  for delete to authenticated using (user_id = (select auth.uid()));

-- Tasks may only reference steps the user can see.
create policy "tasks: step must be visible" on public.tasks
  as restrictive for all to authenticated
  using (true)
  with check (step_id is null or public.can_view_career_path(public.topic_path(
    (select s.topic_id from public.roadmap_topic_steps s where s.id = step_id))));

revoke all on public.roadmap_topic_steps, public.user_step_progress from anon, authenticated;
revoke execute on function public.topic_path(uuid) from public, anon, authenticated;
grant select on public.roadmap_topic_steps to anon;
grant select, insert, update, delete on public.roadmap_topic_steps to authenticated;
grant select, insert, delete on public.user_step_progress to authenticated;
grant execute on function public.topic_path(uuid) to anon, authenticated;
