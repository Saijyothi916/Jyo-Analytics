import { expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";

export const PASSWORD = "Comeback2026";
export const uniqueEmail = (tag: string) => `e2e-${tag}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}@example.com`;

/** Service-role client — used ONLY by tests to promote an admin and clean up. */
export function serviceClient() {
  const url = process.env.API_URL;
  const key = process.env.SECRET_KEY ?? process.env.SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("Run E2E via `npm run test:e2e` so local Supabase keys are loaded.");
  return createClient(url, key, { auth: { persistSession: false } });
}

export async function signUp(page: Page, email: string, name = "Priya Sharma") {
  await page.goto("/signup");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Create password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  // Accounts are created already confirmed (no email) and the person is sent to log in.
  await page.waitForURL("**/login?created=1");
  await expect(page.getByText("Your account has been created. Please log in")).toBeVisible();
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await page.waitForURL("**/onboarding");
}

export async function onboard(page: Page, path = "Data Analyst") {
  await page.getByText("Returning after a career break").click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByText(path, { exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Skills you want to develop").fill("SQL");
  await page.keyboard.press("Enter");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Create my dashboard" }).click();
  await page.waitForURL("**/dashboard**");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Priya");
}

export async function newUser(page: Page, tag = "u") {
  const email = uniqueEmail(tag);
  await signUp(page, email);
  await onboard(page);
  return email;
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Log in" }).click();
}

export async function logout(page: Page) {
  await page.goto("/settings");
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL("**/login**");
}

/** Reads the newest email for an address from the local Mailpit inbox. */
export async function latestEmail(email: string) {
  const base = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${base}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const json = (await res.json()) as { messages?: { ID: string; Subject: string }[] };
    const m = json.messages?.[0];
    if (m) return (await (await fetch(`${base}/api/v1/message/${m.ID}`)).json()) as { Subject: string; HTML: string; Text: string };
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email arrived for ${email}`);
}

export async function latestEmailLink(email: string, contains: string) {
  const base = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
  for (let i = 0; i < 20; i++) {
    const res = await fetch(`${base}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`);
    const json = (await res.json()) as { messages?: { ID: string }[] };
    const id = json.messages?.[0]?.ID;
    if (id) {
      const msg = (await (await fetch(`${base}/api/v1/message/${id}`)).json()) as { HTML: string; Text: string };
      const links = [...(msg.HTML + msg.Text).matchAll(/https?:\/\/[^\s"'<>]+/g)].map((m) => m[0].replace(/&amp;/g, "&"));
      const link = links.find((l) => l.includes(contains));
      if (link) return link;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email with a "${contains}" link arrived for ${email}`);
}
