import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight, Baby, BookOpen, Bot, Briefcase, CalendarDays, Check, ChevronRight, Clock, Copy,
  Flame, GraduationCap, HeartHandshake, Lightbulb, ListChecks, Quote, Repeat2, Route, Search,
  Sparkles, Sprout, Target, TrendingUp, Trophy, UserRound,
} from "lucide-react";
import { SiteHeader } from "@/components/landing/site-header";
import { CreatorLinks } from "@/components/brand/creator-links";
import { SiteFooter } from "@/components/landing/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ProgressRing } from "@/components/ui/progress";
import { PathIcon } from "@/components/brand/path-icon";
import { CAREER_PATHS, PHASES } from "@/content/career-paths";

const AUDIENCES = [
  { icon: HeartHandshake, title: "Women returning after a break", text: "Rebuild skills and confidence at a pace that respects your life." },
  { icon: Baby, title: "Mothers restarting their journey", text: "Short, focused daily sessions that fit around family responsibilities." },
  { icon: GraduationCap, title: "Freshers", text: "A clear path from first lessons to a portfolio employers can see." },
  { icon: Search, title: "Job seekers", text: "Track applications, prepare for interviews, and stay motivated." },
  { icon: Repeat2, title: "Career switchers", text: "Pick a new direction and follow a structured, phase-by-phase roadmap." },
  { icon: TrendingUp, title: "Working professionals", text: "Upskill steadily for your next role without burning out." },
];

const FEATURES = [
  { icon: ListChecks, title: "Universal daily tracker", text: "Plan tasks for any profession, log time and notes, and see daily, weekly and monthly progress." },
  { icon: Route, title: "18 career roadmaps", text: "Seven phases from Foundation to Job Readiness, with progress you can track topic by topic." },
  { icon: Bot, title: "AI Learning Hub", text: "Learn how AI tools support your profession, with copy-ready prompts and verified pricing notes." },
  { icon: Target, title: "Goal planner", text: "Daily, weekly and monthly goals plus 30, 60 and 90-day comeback challenges." },
  { icon: Briefcase, title: "Career readiness centre", text: "Resume, portfolio, LinkedIn and interview checklists, projects and a job application tracker." },
  { icon: Quote, title: "Daily motivation", text: "200 original quotes written for comebacks, with favourites, sharing and gentle reminders." },
];

const SAMPLE_TASKS = [
  { title: "SQL joins practice — 10 exercises", meta: "Learning · 45 min", done: true },
  { title: "Clean the sales dataset in pandas", meta: "Practice · 40 min", done: true },
  { title: "Update LinkedIn headline", meta: "Career · 15 min", done: false },
];

const DEMO_TESTIMONIALS = [
  { name: "Demo user A", role: "Returning to data analytics after 5 years", text: "The daily tracker made learning feel possible again. Thirty minutes a day added up faster than I expected." },
  { name: "Demo user B", role: "Fresher, aspiring frontend developer", text: "Seeing every roadmap phase laid out stopped me from jumping between random tutorials." },
  { name: "Demo user C", role: "Career switcher into business analysis", text: "The job application tracker and interview checklist kept my search organised and calmer." },
];

const FAQS = [
  { q: "Is Jyo Analytics free to use?", a: "Yes. Creating an account and using the tracker, roadmaps, motivation library, AI Learning Hub, goal planner and career readiness tools is free." },
  { q: "I have been away from work for years. Is this for me?", a: "Absolutely. Jyo Analytics was designed with career returners in mind. Start with small daily steps; the app never punishes missed days, and it welcomes you back whenever you return." },
  { q: "Which careers are supported?", a: "There are 18 ready-made roadmaps, including Data Analyst, Data Scientist, Full Stack Developer, Cloud Engineer, Cybersecurity Analyst, Business Analyst, Digital Marketing, SEO Specialist, Meta Ads Specialist and UI/UX Designer. You can also create your own custom career path." },
  { q: "Does Jyo Analytics guarantee a job?", a: "No platform can honestly guarantee employment. Jyo Analytics helps you build skills, structure your preparation and stay consistent, which are the things within your control." },
  { q: "How is AI tool pricing kept accurate?", a: "Pricing and free-plan details are shown only when they have been checked against the provider's official pricing page, with the date it was verified. Otherwise we link you to the official page." },
  { q: "Is my data private?", a: "Your tasks, goals, notes and applications are private to your account. The database enforces row-level security so other users cannot read your data." },
];

function SectionHeading({ eyebrow, title, text, center }: { eyebrow: string; title: string; text?: string; center?: boolean }) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">{eyebrow}</p>
      <h2 className="mt-3 text-3xl font-bold leading-tight sm:text-4xl">{title}</h2>
      {text && <p className="mt-4 text-base leading-relaxed text-muted-foreground sm:text-lg">{text}</p>}
    </div>
  );
}

function HeroPreview() {
  return (
    <div className="relative mx-auto w-full max-w-lg lg:max-w-none" aria-label="Preview of the Jyo Analytics dashboard" role="img">
      <div aria-hidden className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_60%_at_70%_30%,var(--lavender-strong),transparent_70%),radial-gradient(50%_50%_at_20%_80%,var(--peach),transparent_70%)] opacity-95" />
      <div className="rounded-3xl border bg-surface p-4 shadow-pop sm:p-5" aria-hidden>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">Good morning,</p>
            <p className="font-display text-lg font-semibold">Welcome back, Priya</p>
          </div>
          <Badge tone="peach"><Flame /> 6-day streak</Badge>
        </div>
        <div className="mt-4 grid grid-cols-[auto_1fr] items-center gap-4 rounded-2xl bg-surface-2 p-4">
          <ProgressRing value={67} size={92} stroke={9} label="Today" sublabel="today" />
          <div>
            <p className="text-sm font-semibold">2 of 3 tasks done</p>
            <p className="mt-1 text-xs text-muted-foreground">Data Analyst roadmap · Phase 2 · Core Skills</p>
            <div className="mt-3 flex gap-1.5">
              {[40, 70, 55, 90, 65, 80, 30].map((h, i) => (
                <div key={i} className="flex h-10 w-full items-end rounded bg-lavender">
                  <div className="w-full rounded bg-primary/80" style={{ height: `${h}%` }} />
                </div>
              ))}
            </div>
          </div>
        </div>
        <ul className="mt-4 space-y-2">
          {SAMPLE_TASKS.map((t) => (
            <li key={t.title} className="flex items-center gap-3 rounded-xl border px-3 py-2.5">
              <span className={`grid size-5 shrink-0 place-items-center rounded-full border ${t.done ? "border-primary bg-primary text-primary-foreground" : "border-input"}`}>
                {t.done && <Check className="size-3" />}
              </span>
              <div className="min-w-0">
                <p className={`truncate text-sm ${t.done ? "text-muted-foreground line-through" : "font-medium"}`}>{t.title}</p>
                <p className="text-xs text-muted-foreground">{t.meta}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-4 rounded-2xl bg-lavender p-4 text-lavender-foreground">
          <p className="font-display text-sm font-medium leading-snug">“You are not starting from zero. You are starting with experience.”</p>
        </div>
      </div>
      <p className="mt-3 text-center text-xs text-muted-foreground">Illustrative preview with sample data</p>
    </div>
  );
}

export default function HomePage() {
  const featuredPaths = CAREER_PATHS;
  return (
    <>
      <SiteHeader />
      <main id="main">
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div aria-hidden className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[620px] bg-[radial-gradient(70%_60%_at_50%_0%,var(--lavender),transparent_75%)]" />
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-[1.05fr_1fr] lg:gap-16 lg:pb-24">
            <div className="animate-fade-up">
              <Badge tone="lavender" className="px-3 py-1 text-[13px]">
                <Sparkles /> Your One-Path Gateway to a Stronger Career
              </Badge>
              <h1 className="mt-6 text-[2.5rem] font-extrabold leading-[1.05] sm:text-6xl">
                Your Career. Your Comeback.{" "}
                <span className="bg-[linear-gradient(100deg,var(--primary),#9b6fd6_55%,var(--peach-strong))] bg-clip-text text-transparent">
                  Your Stronger Future.
                </span>
              </h1>
              <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
                Whether you are returning after a career break, starting your first job, or upgrading your skills, Jyo Analytics helps you take one meaningful step every day.
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <Button asChild size="lg">
                  <Link prefetch={false} href="/signup">Start Your Comeback <ArrowRight /></Link>
                </Button>
                <Button asChild size="lg" variant="outline">
                  <a href="#roadmaps">Explore Your Career Roadmap</a>
                </Button>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted-foreground">
                {["Free to start", "18 career roadmaps", "Works on any device"].map((t) => (
                  <li key={t} className="inline-flex items-center gap-1.5"><Check className="size-4 text-success" aria-hidden /> {t}</li>
                ))}
              </ul>
            </div>
            <HeroPreview />
          </div>
        </section>

        {/* Brand introduction / audiences */}
        <section className="border-y bg-surface py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading
              eyebrow="Built for comebacks"
              title="Starting again is a strength."
              text="Your career break does not define your future. Jyo Analytics is a calm, structured place to rebuild confidence, develop technical skills and become job-ready, whichever path brought you here."
            />
            <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {AUDIENCES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="group rounded-2xl border bg-background p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card">
                  <div className="grid size-11 place-items-center rounded-xl bg-peach text-peach-foreground transition-transform group-hover:scale-105">
                    <Icon className="size-5" aria-hidden />
                  </div>
                  <h3 className="mt-4 font-semibold">{title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading center eyebrow="What you get" title="Everything your comeback needs, in one place" text="Small daily improvements create meaningful career growth. These tools help you make them." />
            <div className="mt-12 grid gap-px overflow-hidden rounded-3xl border bg-border sm:grid-cols-2 lg:grid-cols-3">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <div key={title} className="bg-surface p-7">
                  <Icon className="size-6 text-primary" aria-hidden />
                  <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Daily tracker preview */}
        <section id="tracker" className="scroll-mt-20 bg-surface-2/60 py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <div>
              <SectionHeading eyebrow="Daily tracker" title="You do not need to learn everything in one day." text="Plan a few focused tasks, record the time you really spent, and watch your weekly and monthly progress grow. Miss a day? You will be welcomed back, never scolded." />
              <ul className="mt-8 space-y-3">
                {[
                  { icon: CalendarDays, t: "Daily, weekly, monthly and calendar views" },
                  { icon: Clock, t: "Planned vs actual learning time" },
                  { icon: Flame, t: "Gentle streaks that celebrate returning" },
                  { icon: Lightbulb, t: "Career templates for 18 professions, or your own" },
                ].map(({ icon: Icon, t }) => (
                  <li key={t} className="flex items-center gap-3 text-sm">
                    <span className="grid size-8 place-items-center rounded-lg bg-lavender text-lavender-foreground"><Icon className="size-4" aria-hidden /></span>
                    {t}
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border bg-surface p-5 shadow-card sm:p-6" role="img" aria-label="Preview of the weekly progress view with sample data">
              <div className="flex items-center justify-between" aria-hidden>
                <p className="font-display font-semibold">This week</p>
                <Badge tone="success">4.5 hours learned</Badge>
              </div>
              <div className="mt-6 grid grid-cols-7 gap-2" aria-hidden>
                {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => {
                  const v = [100, 66, 100, 0, 50, 100, 33][i]!;
                  return (
                    <div key={d} className="flex flex-col items-center gap-2">
                      <div className="mx-auto flex h-32 w-full max-w-9 items-end overflow-hidden rounded-lg bg-lavender">
                        <div className="w-full rounded-lg bg-primary transition-all" style={{ height: `${Math.max(v, 4)}%` }} />
                      </div>
                      <span className="text-xs text-muted-foreground">{d}</span>
                    </div>
                  );
                })}
              </div>
              <div className="mt-6 rounded-2xl bg-peach p-4 text-sm text-peach-foreground" aria-hidden>
                <strong>Welcome back.</strong> Let&apos;s take one small step today.
              </div>
              <p className="mt-3 text-center text-xs text-muted-foreground">Sample data</p>
            </div>
          </div>
        </section>

        {/* Roadmaps preview */}
        <section id="roadmaps" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading eyebrow="Career roadmaps" title="A clear path, one phase at a time" text="Every roadmap moves through the same seven phases, so you always know where you are and what comes next. Turn any topic into a daily task with one click." />
            <ol className="mt-10 grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
              {PHASES.map((p) => (
                <li key={p.n} className="relative rounded-2xl border bg-surface p-4">
                  <span className="font-display text-xs font-bold text-primary">PHASE {p.n}</span>
                  <p className="mt-1 font-semibold leading-snug">{p.name}</p>
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{p.blurb}</p>
                </li>
              ))}
            </ol>
            <div className="mt-10 flex flex-wrap gap-2">
              {featuredPaths.map((p) => (
                <span key={p.slug} className="inline-flex items-center gap-2 rounded-full border bg-surface px-3.5 py-2 text-sm">
                  <PathIcon name={p.icon} className="size-4 text-primary" />
                  {p.name}
                </span>
              ))}
              <span className="inline-flex items-center gap-2 rounded-full border border-dashed px-3.5 py-2 text-sm text-muted-foreground">
                <Sprout className="size-4" aria-hidden /> Your own custom path
              </span>
            </div>
          </div>
        </section>

        {/* AI hub preview */}
        <section id="ai-hub" className="scroll-mt-20 border-y bg-surface py-20">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
            <div className="order-2 space-y-3 lg:order-1" role="img" aria-label="Preview of an AI prompt card">
              <div className="rounded-2xl border bg-background p-5" aria-hidden>
                <div className="flex items-center justify-between">
                  <Badge tone="lavender">Data Analyst · SQL</Badge>
                  <span className="inline-flex items-center gap-1 text-xs text-muted-foreground"><Copy className="size-3.5" /> Copy prompt</span>
                </div>
                <p className="mt-3 font-semibold">Write a SQL query from a question</p>
                <p className="mt-2 rounded-xl bg-surface-2 p-3 font-mono text-[13px] leading-relaxed text-muted-foreground">
                  You are a senior data analyst. I have these tables: [paste table names and columns]. Write a PostgreSQL query that answers: [business question]…
                </p>
              </div>
              <div className="grid grid-cols-3 gap-3" aria-hidden>
                {["OpenAI", "Anthropic", "Google", "Microsoft", "GitHub", "Hugging Face"].map((p) => (
                  <div key={p} className="rounded-xl border bg-background px-3 py-3 text-center text-sm font-medium">{p}</div>
                ))}
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <SectionHeading eyebrow="AI Learning Hub" title="Learn to use AI in your profession" text="Discover how assistants and coding tools support data analysts, developers, marketers and designers. Every tool shows its official website, use cases and example prompts, and pricing only when it has been verified." />
              <Button asChild variant="secondary" className="mt-8">
                <Link prefetch={false} href="/signup">Open the AI Learning Hub <ChevronRight /></Link>
              </Button>
            </div>
          </div>
        </section>

        {/* Motivation band */}
        <section className="py-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <figure className="relative overflow-hidden rounded-[2rem] bg-primary px-6 py-14 text-center text-primary-foreground sm:px-16">
              <div aria-hidden className="absolute -right-16 -top-16 size-64 rounded-full bg-white/10" />
              <div aria-hidden className="absolute -bottom-20 -left-10 size-56 rounded-full bg-peach-strong/30" />
              <Quote className="mx-auto size-10 opacity-60" aria-hidden />
              <blockquote className="relative mx-auto mt-4 max-w-3xl font-display text-2xl font-semibold leading-snug sm:text-4xl">
                Your career break is a chapter, not your entire story.
              </blockquote>
            </figure>
          </div>
        </section>

        {/* Benefits */}
        <section className="pb-20">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <SectionHeading center eyebrow="Career growth" title="Progress you can feel, and show" />
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {[
                { icon: Trophy, title: "Confidence from evidence", text: "Streaks, hours and completed topics remind you how far you have come." },
                { icon: BookOpen, title: "Skills employers expect", text: "Roadmaps focus on the tools, projects and interview topics for each role." },
                { icon: UserRound, title: "A story you can tell", text: "A portfolio, a tracked job search and practised interview answers, including how to talk about your break." },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border bg-surface p-6 shadow-card">
                  <Icon className="size-6 text-peach-foreground" aria-hidden />
                  <h3 className="mt-4 font-display text-lg font-semibold">{title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Testimonials (demo) */}
        <section className="border-y bg-surface-2/60 py-20" aria-labelledby="testimonials-title">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Stories</p>
              <h2 id="testimonials-title" className="mt-3 text-3xl font-bold sm:text-4xl">What a comeback can feel like</h2>
              <p className="mt-4">
                <Badge tone="warning">Sample testimonials for demonstration only. Real user stories will replace these.</Badge>
              </p>
            </div>
            <div className="mt-12 grid gap-4 md:grid-cols-3">
              {DEMO_TESTIMONIALS.map((t) => (
                <figure key={t.name} className="flex flex-col rounded-2xl border bg-surface p-6">
                  <blockquote className="flex-1 text-[15px] leading-relaxed">“{t.text}”</blockquote>
                  <figcaption className="mt-6 border-t pt-4">
                    <p className="text-sm font-semibold">{t.name} <span className="font-normal text-muted-foreground">(demo)</span></p>
                    <p className="text-xs text-muted-foreground">{t.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>
        </section>

        {/* Meet the creator */}
        <section id="creator" className="scroll-mt-20 py-20" aria-labelledby="creator-title">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <div className="flex flex-col items-center gap-8 rounded-[2rem] border bg-surface p-8 text-center shadow-card sm:p-12 md:flex-row md:items-center md:text-left">
              <div className="shrink-0 rounded-full bg-[linear-gradient(135deg,var(--primary),var(--peach-strong))] p-1 shadow-card">
                {/* Pre-sized file served as-is (no image-optimisation quota used). */}
                <Image
                  src="/images/saijyothi.jpg"
                  alt="Saijyothi, creator of Jyo Analytics"
                  width={168}
                  height={168}
                  unoptimized
                  className="size-36 rounded-full border-4 border-surface object-cover sm:size-40"
                />
              </div>
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.14em] text-primary">Meet the creator</p>
                <h2 id="creator-title" className="mt-2 text-3xl font-bold">Built by Saijyothi</h2>
                <p className="mt-3 leading-relaxed text-muted-foreground">
                  Jyo Analytics was created to give everyone, especially people returning after a career break, one clear path to a stronger career.
                  Connect on LinkedIn, or book a session on Topmate.
                </p>
                <CreatorLinks variant="buttons" className="mt-6 justify-center md:justify-start" />
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="scroll-mt-20 py-20">
          <div className="mx-auto max-w-3xl px-4 sm:px-6">
            <SectionHeading center eyebrow="FAQ" title="Questions, answered" />
            <div className="mt-10 divide-y rounded-2xl border bg-surface">
              {FAQS.map((f) => (
                <details key={f.q} className="group px-5 sm:px-6">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 font-medium [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <ChevronRight className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-90" aria-hidden />
                  </summary>
                  <p className="pb-5 text-sm leading-relaxed text-muted-foreground">{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* Final CTA */}
        <section className="pb-24">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="rounded-[2rem] border bg-[linear-gradient(135deg,var(--lavender),var(--surface)_55%,var(--peach))] px-6 py-14 text-center sm:px-12">
              <h2 className="text-3xl font-bold sm:text-4xl">Take the first small step today.</h2>
              <p className="mx-auto mt-4 max-w-xl text-muted-foreground">
                Progress matters more than perfection. Set up your personalised plan in about two minutes.
              </p>
              <Button asChild size="lg" className="mt-8">
                <Link prefetch={false} href="/signup">Start Your Comeback <ArrowRight /></Link>
              </Button>
              <p className="mt-6 font-display text-xs font-bold uppercase tracking-[0.18em] text-primary">
                Your One-Path Gateway to a Stronger Career
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
