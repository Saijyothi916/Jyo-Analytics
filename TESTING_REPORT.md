# Jyo Analytics — Testing Report

**Date:** 9 December 2026 · **Build:** Next.js 16.5.1 production build · **Database:** local Supabase stack (PostgreSQL 17, GoTrue Auth, PostgREST, Mailpit) started from this repository's migrations.

Every result below was produced by actually running the command shown. Nothing has been tested against a live production deployment yet, because the app has not been deployed (see DEPLOYMENT.md) — the production checklist is in DEPLOYMENT.md § Step 7.

## Summary

| Check | Command | Result |
| --- | --- | --- |
| TypeScript | `npm run typecheck` | ✅ 0 errors |
| ESLint | `npm run lint` | ✅ 0 errors, 0 warnings |
| Unit tests | `npm test` | ✅ 64 / 64 passed |
| Database & RLS tests | `npm run test:db` | ✅ 31 / 31 passed |
| Production build | `npm run build` | ✅ 31 routes, no warnings |
| End-to-end (Playwright) | `npm run test:e2e` | ✅ 28 passed, 1 skipped by design* |
| Accessibility (axe-core, WCAG 2.1 A/AA) | part of E2E | ✅ 0 violations on 15 pages, light and dark |
| Email-confirmation sign-up | `E2E_EMAIL_CONFIRMATION=1 …confirm-email.spec.ts` | ✅ passed (with confirmations enabled) |
| Migrations from scratch | `npm run db:reset` | ✅ all 4 apply cleanly; 200 quotes, 16 roadmaps, 336 topics, 15 AI tools |
| Lighthouse (mobile emulation, local prod build) | `lighthouse` | ✅ Home 96 perf / 100 a11y / 100 best-practices / 100 SEO; Login 99/100/100/100; CLS 0 |
| Dependency audit | `npm audit --omit=dev` | ✅ 0 vulnerabilities |

\* `confirm-email.spec.ts` only runs when email confirmation is switched on locally (`E2E_EMAIL_CONFIRMATION=1`); it was run and passed separately.

The complete pipeline (`npm run test:all`) passed end-to-end (exit code 0) after the final fixes; the E2E suite also passed in a separate run just before it.

## A. Functional testing

Automated with Playwright against the production build, on desktop Chrome (1366×900) and a mobile profile (Pixel 7).

| Area | What is verified | Result |
| --- | --- | --- |
| Registration | sign-up form, validation messages, account creation, profile auto-created | ✅ desktop + mobile |
| Email confirmation | "check your inbox", login blocked until confirmed, confirm link → onboarding | ✅ |
| Login / logout | wrong-password message, successful login, sign-out (POST only), session ends | ✅ desktop + mobile |
| Password reset | request → email delivered (Mailpit) → link → new password → old password rejected → new password works; same message for unknown emails (no account enumeration) | ✅ desktop + mobile |
| Protected routes | signed-out users redirected to `/login?next=…`; signed-in users redirected away from `/login` | ✅ |
| Onboarding | all 4 steps, career-break message, personalised dashboard and seeded starter tasks | ✅ |
| Dashboard | greeting, next step, tasks, completion ring updates after completing a task | ✅ |
| Daily tracker | create, validation, edit (actual minutes), complete, **persists after reload**, delete with confirmation, day/week/month/calendar views | ✅ |
| Roadmaps | topic status persists, "add to today" creates a tracker task, 30-day target activates roadmap, dashboard shows it | ✅ |
| Custom career paths | create with topics, add topic, delete path | ✅ |
| Goal planner | 90-day preset, edit progress → status "In progress", invalid dates rejected, persists, delete | ✅ |
| Career readiness | checklist persists, add application, change status persists, skills-gap entry | ✅ |
| Motivation | 200 quotes, favourite persists, favourites filter, category filter (20 each) | ✅ |
| AI Learning Hub | defaults to user's profession, search, provider filter, verification badge, prompt copy to clipboard | ✅ |
| Settings | profile change persists, dark theme applies | ✅ |
| Admin access | normal user redirected from `/admin`, no Admin nav link; admin sees health checks, user list, can add & delete a quote, open a roadmap editor | ✅ |
| Mobile navigation | bottom bar, "More" sheet, landing mobile menu, task completion on a phone, no horizontal scroll | ✅ |

Manual spot checks (scripted browser runs with screenshots): every signed-in page (20 routes) returned HTTP 200 with **no browser console errors** and **no horizontal overflow** on desktop (1366), tablet (820, dark mode) and phone (iPhone 13).

## B. UI/UX testing

Reviewed from screenshots at desktop, tablet and mobile sizes in light and dark themes: landing page, auth pages, onboarding, dashboard, tracker (all views), roadmaps, goals, career centre, AI hub, motivation, settings, admin. Dialogs render as bottom sheets on phones and centred dialogs on larger screens. Empty states, loading skeletons (`loading.tsx`), friendly error boundary (`error.tsx`), not-found page and toasts were checked.

Charts follow a validated palette: the two-series planned-vs-actual chart colours were run through a colour-vision-deficiency validator and pass in both themes; single-series charts have no legend; every chart has hover tooltips and a screen-reader data table.

## C. Technical testing

- **Unit tests (64)** — streak and completion maths (including month/year boundaries and "today not finished yet"), supportive-message wording never shames, time-zone-correct "today", quote-of-the-day rotation covers all 200 quotes, validation schemas (passwords, URLs, `javascript:` links rejected, open-redirect protection), readiness score, and content integrity: exactly 200 unique quotes (20 per category), all 16 required careers with all 7 phases, AI tools only claim free/paid status when a verification date exists, no prices on unverified tools, https-only links.
- **End-to-end tests (28 + 1)** — see section A.

## D. Database testing (`tests/db/rls.test.ts`, 31 tests)

Run through the public API exactly as the app uses it, with three real users (A, B, admin):

- Profiles auto-created on sign-up; users see only their own profile; cannot edit others; cannot insert/delete profiles.
- **Users cannot grant themselves admin**; nobody can change their own role; admins can promote/demote others.
- Tasks: owner CRUD works; another user cannot read, update, delete or create tasks on the owner's behalf; anonymous visitors cannot read tasks; check constraints reject invalid data.
- Goals, applications, projects, skills, checklist, favourites, topic progress: isolated per user; spoofed inserts rejected (`42501`).
- Templates readable by everyone; custom paths invisible and unmodifiable by others; users cannot create templates or edit template topics; tasks cannot reference another user's private topics.
- Shared content (quotes, AI tools, prompts, resources) is admin-write only; hidden content invisible to users, visible to admins.
- Admin RPCs refuse normal users and anonymous visitors, and work for admins.
- Deleting an account cascades and removes all of that user's rows.

## E. Security checks

| Check | Result |
| --- | --- |
| No secret / service-role keys in the client bundle (`.next/static` scanned for `sb_secret_`, `service_role`, JWT secret) | ✅ none |
| Only `NEXT_PUBLIC_SUPABASE_URL`, `…_PUBLISHABLE_KEY` (or `…_ANON_KEY`) and `NEXT_PUBLIC_SITE_URL` used by the app | ✅ |
| `.env*` git-ignored (except `.env.example`, which contains no real values) | ✅ |
| Protected routes: `/dashboard`, `/admin` → 307 to login; `/api/export` → 401 when signed out | ✅ |
| Sign-out only via POST (GET → 405) | ✅ |
| Admin pages: server-side role check in layout + every admin action + RLS | ✅ |
| Input validation with Zod on every server action, plus database check constraints | ✅ |
| Open-redirect protection on `next` parameters | ✅ (unit tested) |
| No user data logged (`console.log` not used in app code; error boundary logs only the digest) | ✅ |
| Security headers: `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`; `X-Powered-By` removed | ✅ |
| External links use `rel="noopener noreferrer"` | ✅ |

## F. Performance & accessibility

- Lighthouse (mobile emulation, local production server): Home — Performance 96, Accessibility 100, Best Practices 100, SEO 100 (LCP 0.9 s, CLS 0). Login — 99 / 100 / 100 / 100. Results on the real network will differ; re-measure after deployment.
- axe-core WCAG 2.1 A/AA: 0 violations on landing, login, sign-up, forgot-password, dashboard, tracker (day + calendar), roadmaps (list + detail), goals, career (overview + applications), AI hub, motivation, settings — in light **and** dark themes.
- Keyboard: skip-to-content link, visible focus rings, Radix dialogs/menus trap and restore focus, custom checkboxes/radios use proper roles and `aria-checked`.
- Semantic HTML: landmarks (`header`, `nav`, `main`, `aside`, `footer`), one `h1` per page, labelled form fields, `role="progressbar"` with values.
- SEO: titles and descriptions per page, Open Graph tags, `robots.txt` (private areas disallowed), `sitemap.xml`, web app manifest, icons.

## Bug report (found during testing and code review — all fixed)

| # | Severity | Bug | Fix | Verified by |
| --- | --- | --- | --- | --- |
| 1 | **Critical** | A signed-in user could set their own `role` to `admin` through the API. The protection trigger was `SECURITY DEFINER`, so its "is this an API user?" check always saw the function owner and never fired. | Migration `…000400_fix_role_escalation.sql`: trigger runs as `SECURITY INVOKER` and also checks the request's JWT role. | RLS tests "users cannot grant themselves admin", admin role tests |
| 2 | High | Anonymous visitors got permission errors instead of public content, because read policies call `is_admin()`, which anon could not execute. | Migration `…000300`: grant execute on `is_admin()` to anon. | RLS test "anyone can read published templates" |
| 3 | High | Week view on desktop squeezed 7 columns into the content area; task titles wrapped one letter per line. | Responsive 1/2/4-column layout. | Screenshot review |
| 4 | High | Edit/delete dialogs were mounted inside dropdown menus, so they would unmount when the menu closed. | Found in code review before testing. Dialogs made controllable and rendered outside menus (tasks, goals, projects, applications). | E2E edit/delete flows |
| 5 | Medium | Colour contrast below 4.5:1: success text on pale green; "Created by" on the login panel; secondary text on purple quote cards; active filter-chip counts; faded out-of-month calendar days. | Darker success token, full-strength text on brand surfaces, redesigned out-of-month days. | axe-core: 0 violations |
| 6 | Medium | Accessible names did not contain visible text (avatar menu "PS", calendar day numbers) — breaks voice control. | Visible text kept, extra context moved to screen-reader-only text. | axe-core |
| 7 | Low | "Skills practised" showed the last-typed casing ("sql" instead of "SQL"). | Keep the first spelling seen. | Unit test |
| 8 | Low | "New goal" / "Add project" dialogs kept values from the previous entry. | Reset state on every open. | Code review (no automated test) |
| 9 | Low | Dashboard completion box hugged the left on phones. | Full width on mobile. | Screenshot review |

Test-code issues fixed along the way (not app bugs): ambiguous selectors, a parallel-test race when promoting an admin, and the E2E port needing to match the site URL used in email links.

## How to reproduce

```bash
npm run db:start
```

```bash
npm run test:all
```

## Not covered / known limitations

- **Live production**: not yet deployed, so no production URL, production auth emails or real-network performance have been verified.
- **Browser reminders** are shown while the app is open (or installed as a PWA and running); there is no server push when the app is closed. Verified manually in code review only — notifications depend on the user's browser permission and are not automated in tests.
- Browsers tested automatically: Chromium (desktop and Android profile). Safari/Firefox were not run in this environment.
- Visual review was by screenshots; there is no automated visual-regression suite.
