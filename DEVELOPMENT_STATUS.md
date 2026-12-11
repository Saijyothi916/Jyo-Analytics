# Development Status — Jyo Analytics

_Last updated: 9 December 2026_

**Live:** https://jyo-analytics.vercel.app (Vercel, auto-deploys from `main`) · database: Supabase via Vercel's integration · health: `/api/health`

## Overall

All modules in the master brief are implemented, connected to the database, covered by automated tests (see TESTING_REPORT.md) and **deployed**. A full user journey (sign-up → login → onboarding → dashboard → saving a task → all main pages → phone layout → sign-out) was verified on the live site with no browser errors.

## Completed and tested

| Area | Status |
| --- | --- |
| Brand identity (name, tagline, "Created by Saijyothi", logo, favicon, PWA icons, title) | ✅ |
| Premium responsive UI, light & dark themes, empty/loading/error states | ✅ |
| Landing page (hero, offers, previews, motivation, benefits, labelled demo testimonials, FAQ, footer) | ✅ |
| Supabase auth: sign up, login, logout, forgot/reset password, email confirmation, protected routes, persistent sessions | ✅ |
| Onboarding (all requested fields, custom domains, personalised dashboard) | ✅ |
| Universal daily tracker (16 templates + custom, full task CRUD, priorities, targets, planned/actual time, notes, projects/interview/resources categories, day/week/month/calendar views, charts, history, streaks, supportive messages) | ✅ |
| Motivation library (200 original quotes, 10 categories, daily rotation, favourites, share, filters, reminders) | ✅ |
| Career roadmaps (16 × 7 phases, 336 topics, statuses, progress, add-to-tracker, 30/60/90-day targets, resources) | ✅ |
| AI Learning Hub (15 tools across 9 ecosystems, filters, 48 prompts, verified-only pricing, admin-editable) | ✅ |
| Goal planner (daily/weekly/monthly, 30/60-day challenges, 90-day plan, all fields, progress, edit/delete) | ✅ |
| Career readiness centre (resume, portfolio, projects, interview, skills gap, LinkedIn, job applications, score) | ✅ |
| Personalised dashboard (all requested widgets + "next step") | ✅ |
| Admin panel (users & roles, career categories, roadmaps & topics, quotes, AI tools, prompts, resources, health) | ✅ |
| Database: migrations, RLS on every table, admin RPCs, explicit grants | ✅ |
| Security review and fixes (critical role-escalation bug fixed) | ✅ |
| Automated tests: unit (65), database/RLS (31), E2E incl. accessibility (38 + 1) | ✅ |
| Sign-up: create + confirm password, account created instantly (no email), redirect to login | ✅ |
| CI workflow (GitHub Actions), `.env.example`, Vercel config | ✅ |
| Documentation: README, SETUP, DEPLOYMENT, TESTING_REPORT, DATABASE_SCHEMA | ✅ |

- **YouTube references (2026-12-10):** 57 free YouTube channels, each checked on youtube.com, are linked across the 16 roadmaps (115 links, 5–10 per path) in a "Watch on YouTube" section. Every topic also has a "Find videos" YouTube search link. Admins can edit these under Content → Resources.
- **Interview, resume & LinkedIn (2026-12-10):** a new AI Learning Hub tab with step-by-step guides and 35 new prompts: interview practice for each of the 16 professions, plus general interview, LinkedIn and resume prompts. Tested with unit and E2E tests, and verified on the live site.

- **Launch quality check (2026-12-10):**
  - Logins now happen in the member's browser, so Supabase's per-IP login limit is not shared through Vercel's servers.
  - Sign-ups are limited to 100 per network per hour, and a honeypot field catches bots.
  - Roadmap percentages are counted in the database: the Roadmaps page data dropped from 148 KB to 12 KB per visit, and the dashboard from 72 KB to 33 KB.
  - Background link prefetching is off, so each visit makes 1 server request instead of 15.
  - A missing index was added.
  - Capacity notes are in DEPLOYMENT.md.
  - Tested: 75 unit, 38 database and 44 browser tests (1 skipped). A live burst of 400 requests, 50 at a time, all returned 200.

- **SEO Specialist and Meta Ads Specialist (2026-12-11):** two new career paths, bringing the total to 18.
  - Each has 7 phases, 21 topics and 53 day-by-day lessons.
  - Each has 7 verified YouTube channels: Moz, Neil Patel and Nathan Gotch for SEO; Ben Heath, Jon Loomer, Surfside PPC, Dara Denney and Nick Theriot for Meta Ads; plus Google's and marketing channels.
  - Each also has learning resources, 5 AI prompts, an interview-practice prompt and matched AI tools.
  - Added by migration 0900 (idempotent) and verified in production: 18 paths, 378 topics, 1,073 lessons.

## Pending

1. Promote the owner's account to admin (SQL in DEPLOYMENT.md § Step 6).
2. Supabase → Authentication → URL Configuration: set Site URL to the live address so password-reset emails link correctly (sign-up no longer sends emails).
3. Optional: install the branded email templates and custom SMTP for higher email volume.
4. Delete the test accounts created while verifying the live site (Supabase → Authentication → Users; emails starting `jyo.`).

## Known limitations

- Reminders appear while the app is open (browser notification + in-app message). Closed-app push notifications would need a push service and are not implemented.
- AI tool pricing: verified for Claude, GitHub Copilot, Power BI, Hugging Face (PRO price) and Microsoft Copilot (individual price) on 9 Dec 2026. ChatGPT, OpenAI API, Gemini, NotebookLM, Google Colab, Microsoft 365 Copilot, Cursor, Canva and Figma are marked "not verified" because their pricing pages could not be fetched from the build environment. Verify them and update from **Admin → Content → AI tools**.
- Testimonials on the landing page are clearly marked as sample/demo content until real stories are available.
- Automated browser testing covered Chromium only.
- Account deletion is not self-service yet (users can export their data; an admin can delete an account in the Supabase dashboard, which removes all their data).

## Suggested next steps

1. Deploy (above) and run the live checklist.
2. Verify the remaining AI tool pricing pages and update them in the admin panel.
3. Replace demo testimonials with real ones (with permission).
4. Add a self-service "delete my account" flow (server route using a server-only secret key).
5. Consider Web Push for reminders when the app is closed, and weekly progress emails.
6. Add Firefox/WebKit projects to Playwright and a visual-regression suite.
