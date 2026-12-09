# Database schema

PostgreSQL on Supabase. Source of truth: `supabase/migrations/`. All tables live in the `public` schema; users live in Supabase's `auth.users`.

## Entity overview

```
auth.users 1──1 profiles ──► career_paths (active domain)
     │
     ├──< tasks >── roadmap_topics (optional link)
     ├──< user_roadmaps >── career_paths          (active roadmap + 30/60/90 target)
     ├──< user_topic_progress >── roadmap_topics  (not_started / in_progress / completed)
     ├──< goals >── career_paths (optional)
     ├──< job_applications
     ├──< portfolio_projects
     ├──< skill_assessments
     ├──< readiness_checks                        (checklist ticks)
     ├──< favorite_quotes >── quotes
     └──< career_paths (custom, owner_id)  ──< roadmap_topics

career_paths (templates) ──< roadmap_topics
career_paths ──< learning_resources
ai_tools ──< ai_prompts
```

Every user-owned row references `auth.users(id) on delete cascade`, so deleting an account removes all of that person's data (verified by tests).

## Tables

### `profiles` (1:1 with `auth.users`)
| Column | Type | Notes |
| --- | --- | --- |
| id | uuid PK | = `auth.users.id`; created automatically by the `on_auth_user_created` trigger |
| full_name | text ≤100 | from sign-up metadata |
| career_status | enum `career_status` | career_break, fresher, job_seeker, working_professional, career_switcher |
| career_domain | text ≤80 | name of the active career path (template or custom) |
| career_path_id | uuid → career_paths | `on delete set null` |
| experience_level | enum | beginner, intermediate, advanced |
| target_role | text ≤100 | |
| daily_hours | numeric(3,1) 0–16 | |
| daily_task_target | int 1–30 | |
| skills | text[] ≤30 | skills to develop |
| career_goals | text ≤1000 | |
| reminder_time | time | |
| notifications_enabled | bool | |
| onboarded | bool | gate for the app; false → `/onboarding` |
| role | enum `app_role` | user / admin — protected by trigger |
| created_at, updated_at | timestamptz | `updated_at` maintained by trigger |

### `career_paths`
Templates (`is_template = true`, `owner_id null`, admin-managed) and private custom paths (`is_template = false`, `owner_id` = creator). A check constraint enforces exactly one of those shapes. Columns: `slug` (unique, URL-safe), `name`, `summary`, `intro`, `foundations[]`, `tools[]`, `projects[]`, `icon`, `published`, `sort_order`.

### `roadmap_topics`
`career_path_id` (cascade), `phase` 1–7 (Foundation, Core Skills, Practical Application, Advanced Skills, Projects and Portfolio, Interview Preparation, Job Readiness), `title`, `description`, `estimated_hours`, `sort_order`.

### `roadmap_topic_steps` (day-by-day plans)
`topic_id` (cascade), `day` 1–60 (unique per topic), `title`. 967 steps seed every template topic. Readable like their topic; editable by admins (templates) or the path owner (custom paths).

### `user_step_progress`
PK (`user_id`, `step_id`), `completed_at`. A row means the user has done that day. The app derives the topic status from it (none → not started, some → in progress, all → completed). `tasks.step_id` links a tracker task to one day; completing either side updates the other.

### `user_topic_progress`
PK (`user_id`, `topic_id`); `status` enum `topic_status`.

### `user_roadmaps`
PK (`user_id`, `career_path_id`); `target_days` ∈ {30, 60, 90}; `started_on`; `is_active` (the app keeps one active roadmap per user).

### `tasks` (daily tracker)
`title` 1–200, `notes` ≤2000, `category` (learning, practice, project, interview, resource, other), `priority` (low, medium, high), `task_date` (the user's local calendar day), `planned_minutes` / `actual_minutes` 0–1440, `completed`, `completed_at`, `skill`, `resource_url`, `topic_id` (→ roadmap_topics, set null). Index on (`user_id`, `task_date`).

### `quotes` / `favorite_quotes`
`quotes`: `id` identity, `text` unique 10–400, `category` (10 categories), `active`. 200 seeded. `favorite_quotes`: PK (`user_id`, `quote_id`).

### `ai_tools` / `ai_prompts`
`ai_tools`: `slug`, `name`, `provider`, `website` (https), `pricing_url`, `description`, `category`, `features[]`, `use_cases[]`, `roles[]`, `availability` (free, freemium, paid, **unverified**), `pricing_note`, `last_verified` (date the pricing was checked on the official page), `published`.
`ai_prompts`: `role`, `category`, `title`, `prompt` ≤3000, optional `tool_id`, `published`.

### `learning_resources`
Optional `career_path_id` (null = all careers), `title`, `url` (https), `resource_type`, `is_free`, `description`, `published`.

### `goals`
`title`, `description`, `goal_type` (daily, weekly, monthly, challenge_30, challenge_60, plan_90), `start_date`, `target_date` (≥ start, check constraint), `priority`, `progress` 0–100, `status` (not_started, in_progress, completed, paused), `skills[]`, `career_path_id`.

### Career readiness
- `job_applications`: `company`, `job_title`, `job_url`, `applied_on`, `status` (applied, assessment, interview, selected, rejected, on_hold), `follow_up_on`, `notes` (interview notes).
- `portfolio_projects`: `title`, `description`, `skills[]`, `repo_url`, `live_url`, `status` (idea, in_progress, completed).
- `skill_assessments`: `skill` (unique per user, case-insensitive), `current_level` / `target_level` 1–5.
- `readiness_checks`: PK (`user_id`, `item_key`), `done`. Item keys (e.g. `resume.summary`) are defined in `src/lib/readiness.ts`.

## Security model

**Row Level Security is enabled on every table.**

| Data | Read | Write |
| --- | --- | --- |
| User-owned tables (tasks, goals, applications, projects, skills, checks, progress, roadmaps, favourites) | owner only | owner only (`user_id = auth.uid()` on insert and update) |
| `profiles` | owner; admins | owner (except `role`); admins. No client inserts or deletes. |
| `career_paths` templates, `roadmap_topics` of templates | everyone (published) | admins |
| Custom `career_paths` and their topics | owner | owner |
| `quotes`, `ai_tools`, `ai_prompts`, `learning_resources` | everyone (active/published); admins see hidden rows | admins |

Additional restrictive policies: a task can only reference a roadmap topic the user is allowed to see, and `user_roadmaps` can only point at visible paths.

**Role protection:** the `profiles_protect_role` trigger refuses any role change made through the API by a non-admin, and refuses anyone changing their own role. Admins change roles only through `admin_set_role()`.

**Functions** (all `SECURITY DEFINER` with `search_path = ''`, and each checks `is_admin()` itself):

| Function | Purpose |
| --- | --- |
| `is_admin()` | used by policies |
| `can_view_career_path(uuid)`, `can_edit_career_path(uuid)` | used by topic policies |
| `admin_list_users()` | users with emails (from `auth.users`) and task counts |
| `admin_set_role(target, new_role)` | promote/demote (not yourself) |
| `admin_stats()` | counts for the admin health page |

**Grants** are explicit (anon: read public content; authenticated: CRUD subject to RLS), so the schema behaves the same whether or not the project auto-exposes new tables to the Data API.

**Keys:** the app uses only the publishable (anon) key. No service-role key exists in the app or in Vercel.

All of the above is verified by `tests/db/rls.test.ts` (31 tests) — see TESTING_REPORT.md.
