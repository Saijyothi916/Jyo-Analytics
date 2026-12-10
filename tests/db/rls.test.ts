/**
 * Database security tests — run against a local Supabase stack:
 *   npx supabase start && npm run test:db
 * Uses the public API exactly as the app does. The service key is used ONLY
 * here to create throwaway users and bootstrap an admin.
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { CAREER_PATHS } from "@/content/career-paths";

const URL = process.env.API_URL!;
const ANON = process.env.PUBLISHABLE_KEY ?? process.env.ANON_KEY!;
const SERVICE = process.env.SECRET_KEY ?? process.env.SERVICE_ROLE_KEY!;
const run = Date.now();
const PASSWORD = "Comeback2026";

if (!URL || !ANON || !SERVICE) throw new Error("Run via `npm run test:db` (needs a running local Supabase).");

const admin = createClient(URL, SERVICE, { auth: { persistSession: false, autoRefreshToken: false } });
const anon = createClient(URL, ANON, { auth: { persistSession: false } });

async function makeUser(tag: string) {
  const email = `rls-${tag}-${run}@example.com`;
  const { data, error } = await admin.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: `User ${tag}` } });
  if (error) throw error;
  const client = createClient(URL, ANON, { auth: { persistSession: false } });
  const { error: e2 } = await client.auth.signInWithPassword({ email, password: PASSWORD });
  if (e2) throw e2;
  return { id: data.user.id, email, client };
}

let A: { id: string; client: SupabaseClient };
let B: { id: string; client: SupabaseClient };
let ADM: { id: string; client: SupabaseClient };
let aTaskId: string;
let aPathId: string;
let templateId: string;

beforeAll(async () => {
  A = await makeUser("a");
  B = await makeUser("b");
  ADM = await makeUser("admin");
  // Bootstrap the admin the same way the docs describe (privileged SQL / service role).
  const { error } = await admin.from("profiles").update({ role: "admin" }).eq("id", ADM.id);
  if (error) throw error;
  const { data: tpl } = await anon.from("career_paths").select("id").eq("slug", "data-analyst").single();
  templateId = tpl!.id;
});

afterAll(async () => {
  for (const u of [A, B, ADM]) if (u) await admin.auth.admin.deleteUser(u.id);
});

describe("profiles", () => {
  it("are created automatically on signup with the name from metadata", async () => {
    const { data } = await A.client.from("profiles").select("id, full_name, role, onboarded").single();
    expect(data).toMatchObject({ id: A.id, full_name: "User a", role: "user", onboarded: false });
  });
  it("users only see their own profile", async () => {
    const { data } = await A.client.from("profiles").select("id");
    expect(data!.map((r) => r.id)).toEqual([A.id]);
  });
  it("users cannot grant themselves admin", async () => {
    const { error } = await A.client.from("profiles").update({ role: "admin" }).eq("id", A.id);
    expect(error?.message).toMatch(/Only administrators/);
    const { data } = await admin.from("profiles").select("role").eq("id", A.id).single();
    expect(data!.role).toBe("user");
  });
  it("users cannot edit someone else's profile", async () => {
    const { data } = await A.client.from("profiles").update({ full_name: "hacked" }).eq("id", B.id).select();
    expect(data).toEqual([]);
  });
  it("users cannot insert or delete profiles directly", async () => {
    const ins = await A.client.from("profiles").insert({ id: crypto.randomUUID(), full_name: "x" });
    expect(ins.error).not.toBeNull();
    const del = await A.client.from("profiles").delete().eq("id", A.id);
    expect(del.error).not.toBeNull();
  });
});

describe("tasks are private to their owner", () => {
  it("owner can create, read, update and delete", async () => {
    const { data, error } = await A.client.from("tasks").insert({ user_id: A.id, title: "Learn joins", task_date: "2026-12-09" }).select().single();
    expect(error).toBeNull();
    aTaskId = data!.id;
    const upd = await A.client.from("tasks").update({ completed: true, actual_minutes: 40 }).eq("id", aTaskId).select().single();
    expect(upd.data).toMatchObject({ completed: true, actual_minutes: 40 });
  });
  it("another user cannot read it", async () => {
    const { data } = await B.client.from("tasks").select("id").eq("id", aTaskId);
    expect(data).toEqual([]);
  });
  it("another user cannot update or delete it", async () => {
    const upd = await B.client.from("tasks").update({ title: "pwned" }).eq("id", aTaskId).select();
    expect(upd.data).toEqual([]);
    const del = await B.client.from("tasks").delete().eq("id", aTaskId).select();
    expect(del.data).toEqual([]);
    const { data } = await admin.from("tasks").select("title").eq("id", aTaskId).single();
    expect(data!.title).toBe("Learn joins");
  });
  it("a user cannot create tasks on behalf of someone else", async () => {
    const { error } = await B.client.from("tasks").insert({ user_id: A.id, title: "spoof", task_date: "2026-12-09" });
    expect(error?.code).toBe("42501");
  });
  it("anonymous visitors cannot read any tasks", async () => {
    const { data, error } = await anon.from("tasks").select("id");
    expect(data ?? []).toEqual([]);
    expect(error).not.toBeNull();
  });
  it("check constraints reject invalid data", async () => {
    const { error } = await A.client.from("tasks").insert({ user_id: A.id, title: "", task_date: "2026-12-09" });
    expect(error?.code).toBe("23514");
    const big = await A.client.from("tasks").insert({ user_id: A.id, title: "x", planned_minutes: 99999 });
    expect(big.error?.code).toBe("23514");
  });
});

describe("every other user-owned table is isolated", () => {
  const rows: Record<string, (uid: string) => Record<string, unknown>> = {
    goals: (uid) => ({ user_id: uid, title: "30 days of SQL", target_date: "2027-01-08" }),
    job_applications: (uid) => ({ user_id: uid, company: "Acme", job_title: "Analyst" }),
    portfolio_projects: (uid) => ({ user_id: uid, title: "Dashboard" }),
    skill_assessments: (uid) => ({ user_id: uid, skill: "SQL", current_level: 2, target_level: 4 }),
    readiness_checks: (uid) => ({ user_id: uid, item_key: "resume.summary", done: true }),
  };
  for (const [table, row] of Object.entries(rows)) {
    it(`${table}: owner writes, other user sees nothing and cannot spoof`, async () => {
      const ins = await A.client.from(table).insert(row(A.id)).select();
      expect(ins.error).toBeNull();
      expect(ins.data).toHaveLength(1);
      const other = await B.client.from(table).select("*").eq("user_id", A.id);
      expect(other.data).toEqual([]);
      const spoof = await B.client.from(table).insert(row(A.id));
      expect(spoof.error?.code).toBe("42501");
    });
  }
  it("favourite quotes are private", async () => {
    const { data: q } = await anon.from("quotes").select("id").limit(1).single();
    expect((await A.client.from("favorite_quotes").insert({ user_id: A.id, quote_id: q!.id })).error).toBeNull();
    expect((await B.client.from("favorite_quotes").select("*").eq("user_id", A.id)).data).toEqual([]);
  });
});

describe("career paths and roadmaps", () => {
  it("anyone can read published templates and their topics", async () => {
    const { data } = await anon.from("career_paths").select("slug").eq("is_template", true);
    const slugs = new Set((data ?? []).map((r) => r.slug));
    for (const p of CAREER_PATHS) expect(slugs).toContain(p.slug);
    const topics = await anon.from("roadmap_topics").select("id", { count: "exact", head: true }).eq("career_path_id", templateId);
    expect(topics.count).toBe(21);
  });
  it("a user can create a private custom path and topics", async () => {
    const { data, error } = await A.client.from("career_paths").insert({ slug: `qa-${run}`, name: "QA Engineer", is_template: false, owner_id: A.id }).select().single();
    expect(error).toBeNull();
    aPathId = data!.id;
    expect((await A.client.from("roadmap_topics").insert({ career_path_id: aPathId, phase: 1, title: "Testing basics" })).error).toBeNull();
  });
  it("other users cannot see or modify that custom path", async () => {
    expect((await B.client.from("career_paths").select("id").eq("id", aPathId)).data).toEqual([]);
    expect((await B.client.from("roadmap_topics").select("id").eq("career_path_id", aPathId)).data).toEqual([]);
    expect((await B.client.from("roadmap_topics").insert({ career_path_id: aPathId, phase: 1, title: "Injected" })).error).not.toBeNull();
    expect((await B.client.from("career_paths").delete().eq("id", aPathId).select()).data).toEqual([]);
  });
  it("users cannot create templates or edit template topics", async () => {
    expect((await A.client.from("career_paths").insert({ slug: `fake-${run}`, name: "Fake", is_template: true })).error).not.toBeNull();
    expect((await A.client.from("roadmap_topics").insert({ career_path_id: templateId, phase: 1, title: "Spam" })).error).not.toBeNull();
    expect((await A.client.from("career_paths").update({ name: "Hacked" }).eq("id", templateId).select()).data).toEqual([]);
  });
  it("tasks cannot reference topics from another user's private path", async () => {
    const { data: t } = await admin.from("roadmap_topics").select("id").eq("career_path_id", aPathId).single();
    const { error } = await B.client.from("tasks").insert({ user_id: B.id, title: "x", topic_id: t!.id });
    expect(error).not.toBeNull();
  });
  it("topic progress is private", async () => {
    const { data: t } = await anon.from("roadmap_topics").select("id").eq("career_path_id", templateId).limit(1).single();
    expect((await A.client.from("user_topic_progress").upsert({ user_id: A.id, topic_id: t!.id, status: "completed" })).error).toBeNull();
    expect((await B.client.from("user_topic_progress").select("*").eq("user_id", A.id)).data).toEqual([]);
  });
});

describe("day-by-day steps", () => {
  it("are readable by everyone for templates", async () => {
    const { count } = await anon.from("roadmap_topic_steps").select("id", { count: "exact", head: true });
    expect(count).toBeGreaterThanOrEqual(967);
  });
  it("progress is private and can only be written for oneself", async () => {
    const { data: step } = await anon.from("roadmap_topic_steps").select("id").limit(1).single();
    expect((await A.client.from("user_step_progress").insert({ user_id: A.id, step_id: step!.id })).error).toBeNull();
    expect((await B.client.from("user_step_progress").select("*").eq("user_id", A.id)).data).toEqual([]);
    expect((await B.client.from("user_step_progress").insert({ user_id: A.id, step_id: step!.id })).error?.code).toBe("42501");
    expect((await B.client.from("user_step_progress").delete().eq("user_id", A.id).select()).data).toEqual([]);
  });
  it("users cannot edit template steps, but can add steps to their own custom path", async () => {
    const { data: t } = await anon.from("roadmap_topics").select("id").eq("career_path_id", templateId).limit(1).single();
    expect((await A.client.from("roadmap_topic_steps").insert({ topic_id: t!.id, day: 50, title: "Spam" })).error).not.toBeNull();
    const { data: own } = await A.client.from("roadmap_topics").select("id").eq("career_path_id", aPathId).limit(1).single();
    expect((await A.client.from("roadmap_topic_steps").insert({ topic_id: own!.id, day: 1, title: "Read the testing basics guide" })).error).toBeNull();
    expect((await B.client.from("roadmap_topic_steps").select("id").eq("topic_id", own!.id)).data).toEqual([]);
  });
});

describe("shared content is admin-write only", () => {
  it("normal users cannot write quotes, AI tools, prompts or resources", async () => {
    expect((await A.client.from("quotes").insert({ text: "A user-written quote here", category: "confidence" })).error).not.toBeNull();
    expect((await A.client.from("ai_tools").insert({ slug: `x-${run}`, name: "X tool", provider: "X co", website: "https://x.example" })).error).not.toBeNull();
    expect((await A.client.from("ai_prompts").insert({ role: "All Roles", category: "Test", title: "T", prompt: "A prompt that is long enough" })).error).not.toBeNull();
    expect((await A.client.from("learning_resources").insert({ title: "R", url: "https://r.example" })).error).not.toBeNull();
    expect((await A.client.from("quotes").update({ active: false }).neq("id", 0).select()).data).toEqual([]);
  });
  it("hidden content is invisible to users but visible to admins", async () => {
    const ins = await ADM.client.from("quotes").insert({ text: `Hidden admin test quote ${run}`, category: "confidence", active: false }).select().single();
    expect(ins.error).toBeNull();
    expect((await A.client.from("quotes").select("id").eq("id", ins.data!.id)).data).toEqual([]);
    expect((await ADM.client.from("quotes").select("id").eq("id", ins.data!.id)).data).toHaveLength(1);
    expect((await ADM.client.from("quotes").delete().eq("id", ins.data!.id)).error).toBeNull();
  });
});

describe("admin functions", () => {
  it("are rejected for normal users", async () => {
    for (const fn of ["admin_list_users", "admin_stats"] as const) {
      const { error } = await A.client.rpc(fn);
      expect(error?.message).toMatch(/Administrator access required/);
    }
    const { error } = await A.client.rpc("admin_set_role", { target: A.id, new_role: "admin" });
    expect(error?.message).toMatch(/Administrator access required/);
  });
  it("are rejected for anonymous visitors", async () => {
    const { error } = await anon.rpc("admin_stats");
    expect(error).not.toBeNull();
  });
  it("work for administrators", async () => {
    const list = await ADM.client.rpc("admin_list_users");
    expect(list.error).toBeNull();
    expect((list.data as { email: string }[]).some((u) => u.email.startsWith(`rls-a-${run}`))).toBe(true);
    const stats = await ADM.client.rpc("admin_stats");
    expect((stats.data as Record<string, number>).active_quotes).toBeGreaterThanOrEqual(200);
  });
  it("admins can promote and demote others, but not change their own role", async () => {
    expect((await ADM.client.rpc("admin_set_role", { target: B.id, new_role: "admin" })).error).toBeNull();
    expect((await admin.from("profiles").select("role").eq("id", B.id).single()).data!.role).toBe("admin");
    expect((await ADM.client.rpc("admin_set_role", { target: B.id, new_role: "user" })).error).toBeNull();
    const self = await ADM.client.rpc("admin_set_role", { target: ADM.id, new_role: "user" });
    expect(self.error?.message).toMatch(/cannot change their own role/);
  });
  it("admins can read any profile (for user management)", async () => {
    const { data } = await ADM.client.from("profiles").select("id").in("id", [A.id, B.id]);
    expect(data).toHaveLength(2);
  });
});

describe("account deletion cascades", () => {
  it("removes all of the user's rows", async () => {
    const tmp = await makeUser("tmp");
    await tmp.client.from("tasks").insert({ user_id: tmp.id, title: "temp" });
    await admin.auth.admin.deleteUser(tmp.id);
    const { count } = await admin.from("tasks").select("id", { count: "exact", head: true }).eq("user_id", tmp.id);
    expect(count).toBe(0);
    const p = await admin.from("profiles").select("id").eq("id", tmp.id);
    expect(p.data).toEqual([]);
  });
});

describe("sign-up throttling", () => {
  const hash = (n: number) => `${run}`.padStart(16, "0").repeat(4).slice(0, 63) + String(n);
  it("cannot be used or read by visitors or signed-in users", async () => {
    for (const c of [anon, A.client]) {
      const { error } = await c.rpc("register_signup_attempt", { p_ip_hash: hash(1), p_limit: 5 });
      expect(error).not.toBeNull();
      const { data } = await c.from("signup_attempts").select("id");
      expect(data ?? []).toEqual([]);
    }
  });
  it("allows up to the limit per network, then refuses", async () => {
    const results: boolean[] = [];
    for (let i = 0; i < 4; i++) {
      const { data, error } = await admin.rpc("register_signup_attempt", { p_ip_hash: hash(2), p_limit: 3 });
      expect(error).toBeNull();
      results.push(data as boolean);
    }
    expect(results).toEqual([true, true, true, false]);
    // A different network is unaffected.
    const { data } = await admin.rpc("register_signup_attempt", { p_ip_hash: hash(3), p_limit: 3 });
    expect(data).toBe(true);
  });
  it("counts concurrent attempts correctly", async () => {
    const all = await Promise.all(Array.from({ length: 8 }, () => admin.rpc("register_signup_attempt", { p_ip_hash: hash(4), p_limit: 5 })));
    expect(all.filter((r) => r.data === true)).toHaveLength(5);
  });
});

describe("roadmap progress summary", () => {
  it("counts days done for the signed-in user only, and hides other people's custom paths", async () => {
    const { data: topic } = await A.client.from("roadmap_topics").select("id").eq("career_path_id", templateId).order("phase").order("sort_order").limit(1).single();
    const { data: steps } = await A.client.from("roadmap_topic_steps").select("id").eq("topic_id", topic!.id).order("day");
    await A.client.from("user_step_progress").insert(steps!.slice(0, 2).map((s) => ({ user_id: A.id, step_id: s.id })));

    // Expected values, computed exactly as the pages used to (download everything, count in JS).
    const [{ data: totals }, { data: topicRows }, { data: prog }, { data: done }] = await Promise.all([
      A.client.from("roadmap_topic_steps").select("id, topic_id, roadmap_topics!inner(career_path_id)").eq("roadmap_topics.career_path_id", templateId),
      A.client.from("roadmap_topics").select("id").eq("career_path_id", templateId),
      A.client.from("user_topic_progress").select("topic_id, status").eq("user_id", A.id),
      A.client.from("user_step_progress").select("step_id").eq("user_id", A.id),
    ]);
    const doneSteps = new Set((done ?? []).map((d) => d.step_id));
    const completed = new Set((prog ?? []).filter((p) => p.status === "completed").map((p) => p.topic_id));
    let units = 0, unitsDone = 0, topicsDone = 0;
    for (const t of topicRows ?? []) {
      const ids = (totals ?? []).filter((x) => x.topic_id === t.id).map((x) => x.id);
      if (completed.has(t.id)) topicsDone++;
      if (ids.length) { units += ids.length; unitsDone += ids.filter((i) => doneSteps.has(i)).length; }
      else { units += 1; unitsDone += completed.has(t.id) ? 1 : 0; }
    }

    const { data: a, error } = await A.client.rpc("roadmap_progress_summary", { p_path_id: templateId });
    expect(error).toBeNull();
    expect(a).toEqual([{ career_path_id: templateId, topics: topicRows!.length, topics_done: topicsDone, units, units_done: unitsDone }]);
    expect(unitsDone).toBeGreaterThanOrEqual(2);
    // Another user sees the same totals but none of A's progress.
    const { data: b } = await B.client.rpc("roadmap_progress_summary", { p_path_id: templateId });
    expect(b![0]!.units_done).toBe(0);
    // A's private path is not visible to B.
    const { data: bAll } = await B.client.rpc("roadmap_progress_summary");
    expect((bAll ?? []).some((r: { career_path_id: string }) => r.career_path_id === aPathId)).toBe(false);
    expect((bAll ?? []).length).toBe(CAREER_PATHS.length);
    // Anonymous visitors cannot call it.
    const { error: anonErr } = await anon.rpc("roadmap_progress_summary");
    expect(anonErr).not.toBeNull();
  });
});
