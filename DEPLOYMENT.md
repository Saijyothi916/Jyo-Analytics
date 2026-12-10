# Deploying Jyo Analytics

Production architecture: **GitHub** (source) → **Vercel** (hosting, builds on every push) → **Supabase** (hosted PostgreSQL + Auth).

> **Status:** the application is built and tested locally (see TESTING_REPORT.md) and every file needed for deployment is ready. It has **not** been deployed yet, because that needs access to your own GitHub, Supabase and Vercel accounts. The steps below take about 30 minutes. Nothing here requires a paid plan to start.

## What you need

- A GitHub account
- A Supabase account (https://supabase.com)
- A Vercel account (https://vercel.com) — sign in with GitHub
- Node.js 22 and this project folder on your computer

---

## Step 1 — Put the code on GitHub

1. On GitHub, create a new **private** repository named `jyo-analytics` (no README, no .gitignore — the project has them).
2. In the project folder:

```bash
git remote add origin https://github.com/<your-username>/jyo-analytics.git
```

```bash
git push -u origin main
```

`.env.local` is git-ignored, so no credentials are uploaded. The included workflow `.github/workflows/ci.yml` runs type checks, lint, unit tests, the build, the database security tests and the end-to-end tests on every push and pull request.

## Step 2 — Create the Supabase project

1. Supabase dashboard → **New project**. Choose a region close to your users and save the database password in a password manager.
2. When it is ready, open **Project Settings → API** (or **Data API / API Keys**) and note:
   - **Project URL** — `https://<ref>.supabase.co`
   - **Publishable key** — starts with `sb_publishable_` (older projects: the `anon` key)
   - Do **not** copy the secret / service-role key anywhere; this app never needs it.

## Step 3 — Apply the database migrations

From the project folder:

```bash
npx supabase login
```

```bash
npx supabase link --project-ref <your-project-ref>
```

```bash
npx supabase db push
```

This applies all four migrations: schema, Row Level Security, admin functions, the content (200 quotes, 16 roadmaps with 336 topics, 15 AI tools, 48 prompts, learning resources) and the two security fixes.

Check it worked (Supabase → **SQL Editor**):

```sql
select (select count(*) from public.quotes) as quotes,
       (select count(*) from public.career_paths where is_template) as roadmaps,
       (select count(*) from public.roadmap_topics) as topics;
-- expected: 200 | 16 | 336
```

*Alternative without the CLI:* paste each file from `supabase/migrations/` into the SQL Editor and run them in filename order.

## Step 4 — Configure Supabase Auth

Supabase → **Authentication → URL Configuration**:

| Setting | Value |
| --- | --- |
| Site URL | `https://<your-vercel-domain>` (update after Step 5) |
| Redirect URLs | `https://<your-vercel-domain>/**` and, for preview deployments, `https://*-<your-vercel-team>.vercel.app/**` |

**Authentication → Providers → Email:** keep **Confirm email** ON (recommended). The app handles it: new users see "Check your inbox", and the link signs them in and opens onboarding. Minimum password length: 8 (the app also enforces a letter and a number).

**Email sending:** Supabase's built-in email service is for testing only and sends very few emails per hour. Before inviting real users, set up custom SMTP under **Authentication → Emails → SMTP Settings** (e.g. Resend, Postmark, Amazon SES, Brevo). Optionally brand the email templates with "Jyo Analytics — Always the comeback should be stronger." The default templates already work with this app; do not remove `{{ .ConfirmationURL }}`.

## Step 5 — Deploy on Vercel

1. Vercel → **Add New… → Project** → import the `jyo-analytics` GitHub repository.
2. Framework preset: **Next.js** (detected automatically; `vercel.json` sets `npm ci` and `npm run build`).
3. **Environment Variables** (Production, Preview and Development):

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | your Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | your publishable key |
| `NEXT_PUBLIC_SITE_URL` | `https://<your-vercel-domain>` (no trailing slash) |

   Do **not** add any secret or service-role key.
4. Click **Deploy**. When it finishes, copy the production URL, put it into Supabase's **Site URL** and **Redirect URLs** (Step 4) and into `NEXT_PUBLIC_SITE_URL`, then **Redeploy** so the variable takes effect.

## Step 6 — Create the first administrator

Sign up on the live site with your own email, then in Supabase → **SQL Editor**:

```sql
update public.profiles set role = 'admin'
where id = (select id from auth.users where email = 'you@example.com');
```

Log out and back in; **Admin** appears in the menu. The database refuses role changes made from the app by anyone except an existing admin, and nobody can change their own role.

## Step 7 — Verify the live website

Work through this list on a laptop **and** a phone:

- [ ] Home page loads with the Jyo Analytics name, tagline and "Created by Saijyothi"; browser tab shows the Jyo Analytics icon.
- [ ] Sign up → confirmation email arrives → link opens onboarding.
- [ ] Complete onboarding → dashboard shows your name, quote of the day and three starter tasks.
- [ ] Complete a task, refresh the page: it stays completed. Log out, log in: still completed.
- [ ] Forgot password → email arrives → reset → log in with the new password.
- [ ] Visit `/dashboard` in a private window: you are sent to the login page.
- [ ] Roadmaps, Goals, Career Readiness, AI Learning Hub, Motivation and Settings all load and save.
- [ ] Admin → Overview shows all health checks as OK (database, keys, site URL, 200 quotes).
- [ ] A second test account cannot see the first account's tasks.
- [ ] Browser developer console shows no errors.

You can also run the automated end-to-end tests against the live site (tests that need the local Mailpit inbox or a service key will fail by design; the rest should pass):

```bash
E2E_BASE_URL=https://<your-domain> npx playwright test tests/e2e/auth.spec.ts -g "landing|protected|validates|does not reveal"
```

## Optional — custom domain

1. Vercel → Project → **Settings → Domains** → add `jyoanalytics.com` (or your domain) and follow the DNS instructions shown (an `A` record for the apex and/or a `CNAME` for `www`). HTTPS is issued automatically.
2. Update `NEXT_PUBLIC_SITE_URL` in Vercel and the **Site URL / Redirect URLs** in Supabase to the new domain, then redeploy.
3. If you use custom SMTP, verify the domain with your email provider (SPF/DKIM) so emails are not marked as spam.

## Maintenance

| Task | How |
| --- | --- |
| Ship a change | Push to `main` → CI runs → Vercel deploys automatically. Pull requests get preview URLs. |
| Change the database | Add a new file in `supabase/migrations/`, test with `npm run db:reset` and `npm run test:db`, then `npx supabase db push`. Never edit a migration that is already in production. |
| Update quotes, AI tools, prompts, resources, roadmaps | Admin panel (no deployment needed). Re-verify AI pricing regularly and update **Last verified on**. |
| Backups | Supabase → Database → Backups (daily backups on paid plans; download a dump with `npx supabase db dump` on the free plan). |
| Monitor | Vercel → Logs / Analytics; Supabase → Logs and Reports; Admin → Overview health checks. |
| Rotate keys | Supabase → API Keys → create a new publishable key, update Vercel, redeploy, revoke the old key. |
| Dependencies | `npm outdated`, update, then `npm run test:all` before merging. |
| Free-plan pausing | Supabase pauses free projects after a period of inactivity; resume it from the dashboard or upgrade. |

## Rollback

Vercel → **Deployments** → pick the last good deployment → **Promote to Production**. Database changes are not rolled back automatically: write a new migration that reverses the change.

## Branded emails (recommended)

Ready-made production templates are in `supabase/deploy/email-templates/`. Their links point straight at
`https://jyo-analytics.vercel.app/auth/confirm?token_hash=…`, so they work from any device or email app
and do not depend on Supabase's Site URL. Install them in Supabase → **Authentication → Emails**:

| Template | Subject | Body |
| --- | --- | --- |
| Confirm signup | `Your Jyo Analytics account has been created` | contents of `confirmation.html` |
| Reset password | `Reset your Jyo Analytics password` | contents of `recovery.html` |

If you use a different domain, replace `https://jyo-analytics.vercel.app` in both files first.

## Sign-up without confirmation emails

Sign-up creates the account already confirmed and sends the person to the login page — no email is sent.
This uses the server-only variable `SUPABASE_SERVICE_ROLE_KEY` (set automatically by Vercel's Supabase
integration; Supabase → Project Settings → API Keys → service_role / secret key if you add it by hand).
It is read only on the server and is never sent to browsers. Without it, the app falls back to email
confirmation. Accounts created earlier that were never confirmed are confirmed automatically the next time
the person logs in with the correct password.

## Capacity and free-plan limits (checked 2026-12-10)

Limits below are from the official pages (supabase.com/pricing, supabase.com/docs/guides/auth/rate-limits, vercel.com/docs/limits/fair-use-guidelines) on 2026-12-10.

| Limit | Free plan | What Jyo Analytics uses |
| --- | --- | --- |
| Supabase monthly active users | 50,000 | One per member who logs in that month |
| Supabase database size | 500 MB | Shared content is a few MB; each member adds a few KB per month |
| Supabase egress | 5 GB / month | About 10–40 KB of database data per page view (after the launch optimisations) |
| Supabase login limit | 150 per 5 min **per IP address** | Logins now run in each member's browser, so the limit applies to each member separately |
| Supabase inactivity | Free projects pause after 1 week with no activity | Not an issue while members use the site; reopen from the dashboard if it happens |
| Vercel function invocations | 1,000,000 / month | 1 per page view (background link prefetching is switched off) |
| Vercel Active CPU | 4 CPU-hours / month | About 30–70 ms per page (measured on a production build) |
| Vercel data transfer | 100 GB / month | 50–200 KB of HTML per page |

**400 members:** sign-ups and logins are fine. If 400 members each open about 20 pages a day, that is roughly 240,000 page views a month. That is within the 1,000,000 invocations, but it uses about 2–4 of the 4 CPU-hours and 3–8 GB of the 5 GB Supabase egress, depending on how pages are mixed. Watch **Vercel → Usage** and **Supabase → Usage** in the first weeks. If either passes about 70%, upgrade that service to its paid plan. Vercel can pause a Hobby team that goes over its limits.

**Abuse protection:** at most 100 new accounts per network per hour (`SIGNUP_LIMIT_PER_HOUR` overrides this), plus a hidden honeypot field for bots. Raise the limit before an event where many people sign up on the same Wi-Fi.
