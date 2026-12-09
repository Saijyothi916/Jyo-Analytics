# Setting up Jyo Analytics locally

This guide assumes no prior experience with the stack. Commands are run in a terminal inside the project folder.

## 1. Install the tools

| Tool | Version | Why |
| --- | --- | --- |
| [Node.js](https://nodejs.org) | 20.9 or newer (22 recommended) | Runs the app |
| [Docker Desktop](https://www.docker.com/products/docker-desktop/) | any recent | Runs a local copy of Supabase |
| Git | any | Version control |

The Supabase CLI is installed with the project's dependencies, so you do not need to install it separately.

## 2. Install dependencies

```bash
npm install
```

## 3. Start a local Supabase

Make sure Docker is running, then:

```bash
npm run db:start
```

The first run downloads Docker images (a few minutes). It then creates the database and **automatically applies every migration** in `supabase/migrations/` — schema, security policies and all content (200 quotes, 16 roadmaps, AI tools, prompts, resources).

Show the local URLs and keys at any time:

```bash
npx supabase status
```

Useful local addresses:

- API: http://127.0.0.1:54321
- Mailpit (catches every email, e.g. password resets): http://127.0.0.1:54324

## 4. Configure environment variables

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<PUBLISHABLE_KEY from `npx supabase status`>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
```

`.env.local` is git-ignored. Never put a *secret* or *service-role* key into any `NEXT_PUBLIC_` variable.

## 5. Run the app

```bash
npm run dev
```

Open http://localhost:3000 and click **Start Your Comeback** to create an account. Locally, email confirmation is switched off so you go straight to onboarding (hosted Supabase has it on by default — see DEPLOYMENT.md).

## 6. Make yourself an administrator

Admins are never created through the app. Promote your account in SQL (locally via Docker's Postgres, or in production via the Supabase SQL editor):

```bash
psql postgresql://postgres:postgres@127.0.0.1:54322/postgres -c "update public.profiles set role = 'admin' where id = (select id from auth.users where email = 'you@example.com');"
```

Refresh the app: an **Admin** item appears in the navigation. After that, admins can promote other users from **Admin → Users**.

## 7. Database migrations

Migrations live in `supabase/migrations/` and run in filename order:

| File | Contents |
| --- | --- |
| `…000100_core_schema.sql` | Tables, enums, triggers, Row Level Security, admin functions, grants |
| `…000200_seed_content.sql` | Generated content (quotes, roadmaps, AI tools, prompts, resources) — idempotent |
| `…000300_fix_anon_policy_function.sql` | Lets anonymous visitors evaluate public read policies |
| `…000400_fix_role_escalation.sql` | Security fix: blocks users from granting themselves admin |

Rebuild the local database from scratch at any time (deletes local data):

```bash
npm run db:reset
```

To change the schema, add a **new** file such as `supabase/migrations/20270101000000_add_feature.sql` rather than editing an applied migration, then run `npm run db:reset` locally.

## 8. Run the tests

```bash
npm run typecheck
```

```bash
npm run lint
```

```bash
npm test
```

Database and Row Level Security tests (local Supabase must be running):

```bash
npm run test:db
```

End-to-end tests run against a production build:

```bash
npm run build
```

```bash
npm run test:e2e
```

Or all of them in order:

```bash
npm run test:all
```

Optional: test the email-confirmation sign-up flow. Set `"enable_confirmations": true` in `supabase/config.jsonc`, restart Supabase (`npx supabase stop` then `npm run db:start`), and run:

```bash
E2E_EMAIL_CONFIRMATION=1 npm run test:e2e -- tests/e2e/confirm-email.spec.ts
```

## 9. Build for production

```bash
npm run build
```

```bash
npm start
```

## 10. Updating content

**Through the app (recommended):** sign in as an admin and open **Admin → Content** (quotes, AI tools, prompts, learning resources) or **Admin → Career paths** (career categories and roadmap topics). Changes are live immediately.

**AI tool pricing rule:** only record prices or free-plan details you have checked on the provider's official pricing page, and set **Last verified on** to that date. Otherwise leave availability as *Unverified*; the hub then links people to the official page.

**Through code (for the initial content set):** edit `src/content/quotes.ts`, `career-paths.ts`, `ai-tools.ts` or `resources.ts`, then regenerate the content migration:

```bash
npm run content:sql
```

The generator refuses to run unless there are exactly 200 unique quotes. Existing databases are updated safely (quotes and career-path details are upserted; topics, prompts and resources are only inserted where none exist, so admin edits are never overwritten).

## Troubleshooting

| Problem | Fix |
| --- | --- |
| "Supabase is not configured" | Check `.env.local` has the URL and publishable key, then restart `npm run dev`. |
| `npm run db:start` fails | Make sure Docker Desktop is running. |
| Password reset email never arrives (local) | Open Mailpit at http://127.0.0.1:54324. |
| Reset/confirmation link goes to the wrong port | `NEXT_PUBLIC_SITE_URL` must match where the app runs, and the URL must be in Supabase's redirect allow-list (`supabase/config.jsonc` → `auth.additional_redirect_urls`). |
| Port 54321/54322 already in use | Stop the other project with `npx supabase stop --project-id <id>`. |
