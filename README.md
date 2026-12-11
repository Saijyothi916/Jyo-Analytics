# Jyo Analytics

**YOUR ONE-PATH GATEWAY TO A STRONGER CAREER**
*Created by Saijyothi*

Jyo Analytics is a career comeback, skill development, motivation and productivity platform. It helps women returning after career breaks, mothers restarting their professional journeys, freshers, job seekers, career switchers and working professionals rebuild confidence, learn job-ready skills and take one meaningful step every day.

## Features

| Module | What it does |
| --- | --- |
| **Landing page** | Conversion-focused homepage: hero, audiences, features, tracker / roadmap / AI-hub previews, motivation, benefits, clearly labelled *sample* testimonials, FAQ, founder credit. |
| **Authentication** | Sign up, log in, log out, forgot password, password reset, email confirmation, persistent sessions, protected routes (Supabase Auth). |
| **Onboarding** | 4 steps: name, career status, career domain (16 templates or a custom domain), experience, target role, daily hours, skills, goals, reminder time. Seeds a personalised first day. |
| **Dashboard** | Greeting, a single clear "next step", today's tasks, daily completion ring, streak, weekly hours and completion, quote of the day, active roadmap, goals, matched AI tools, career readiness score. |
| **Daily tracker** | Add / edit / delete / complete tasks with priority, category, planned vs actual minutes, notes, skill, resource link. Day, week, month and calendar views, charts, history, streaks. Supportive, never punishing. |
| **Motivation library** | 200 original quotes in 10 categories, daily rotation, favourites, sharing, search, filters, optional daily reminders. |
| **Career roadmaps** | 18 career templates × 7 phases (Foundation → Job Readiness), 378 topics, per-topic status, "add to today", 30/60/90-day targets with pace guidance, learning resources, custom career paths. |
| **AI Learning Hub** | 15 tools from OpenAI, Anthropic, Google, Microsoft, GitHub, Cursor, Hugging Face, Canva and Figma; profession / provider / category / pricing filters; 48 copy-ready prompts. Pricing appears **only** when verified on the official page, with the verification date. |
| **Goal planner** | Daily, weekly, monthly goals, 30/60-day challenges and a 90-day comeback plan with progress, status, priority, skills and linked roadmap. |
| **Career readiness centre** | Resume, portfolio, LinkedIn and interview checklists, project tracker, skills-gap assessment, job application tracker (6 statuses, follow-up reminders), readiness score. |
| **Settings** | Profile, learning preferences, reminders, light / dark / system theme, password change, data export (JSON), sign out. |
| **Admin panel** | Application health checks, statistics, user management (roles), and editing of quotes, AI tools, prompts, learning resources, career categories and roadmap topics. |

Also: responsive layouts for phone / tablet / desktop, light and dark themes, PWA manifest and installable app, SEO metadata, sitemap and robots, security headers, WCAG 2.1 AA checked with axe-core.

## Tech stack

Next.js 16 (App Router, TypeScript, React 19) · Tailwind CSS 4 · Radix UI primitives (shadcn-style components) · Lucide icons · Recharts · Supabase (PostgreSQL, Auth, Row Level Security) · Zod · Vitest · Playwright · Vercel.

## Quick start

```bash
npm install
```

```bash
npm run db:start
```

```bash
cp .env.example .env.local
```

Put the local URL and publishable key printed by `npx supabase status` into `.env.local`, then:

```bash
npm run dev
```

Open http://localhost:3000. Full instructions: **[SETUP.md](SETUP.md)**.

## Documentation

- [SETUP.md](SETUP.md) — local development, environment variables, migrations, tests, updating content
- [DEPLOYMENT.md](DEPLOYMENT.md) — GitHub, Supabase and Vercel production deployment, custom domain, maintenance
- [DATABASE_SCHEMA.md](DATABASE_SCHEMA.md) — tables, relationships, security model
- [TESTING_REPORT.md](TESTING_REPORT.md) — what was tested, results, bugs found and fixed
- [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md) — completed features, known limitations, next steps

## Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` / `npm start` | Production build / server |
| `npm run typecheck` · `npm run lint` | TypeScript and ESLint |
| `npm test` | Unit tests |
| `npm run test:db` | Database & Row Level Security tests (needs local Supabase) |
| `npm run test:e2e` | Playwright end-to-end tests (needs local Supabase and a build) |
| `npm run test:all` | Everything above in order |
| `npm run db:start` · `npm run db:reset` | Start local Supabase · rebuild it from migrations |
| `npm run content:sql` | Regenerate the content migration from `src/content/*` |

---

© Jyo Analytics · Created by Saijyothi
