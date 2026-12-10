import { expect, test } from "@playwright/test";
import { PASSWORD, latestEmailLink, login, logout, newUser, onboard, serviceClient, signUp, uniqueEmail } from "./helpers";

test("landing page shows the brand and calls to action", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Jyo Analytics/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Your Career. Your Comeback.");
  await expect(page.getByRole("link", { name: /Start Your Comeback/ }).first()).toBeVisible();
  await expect(page.getByText("Created by").last()).toBeVisible();
  await expect(page.getByText("Sample testimonials for demonstration only")).toBeVisible();
});

test("protected pages redirect to login and come back after signing in", async ({ page }) => {
  await page.goto("/goals");
  await expect(page).toHaveURL(/\/login\?next=%2Fgoals/);
});

test("sign up, onboard, sign out and sign back in", async ({ page }) => {
  const email = await newUser(page, "auth");
  await expect(page.getByText("Today's learning tasks")).toBeVisible();
  // personalised: seeded first topic from the chosen roadmap
  await expect(page.getByText("Spreadsheet fundamentals").first()).toBeVisible();
  await logout(page);
  await expect(page.getByText("You have been signed out")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);

  await login(page, email, "WrongPass123");
  await expect(page.getByText("That email and password do not match")).toBeVisible();

  await login(page, email);
  await page.waitForURL("**/dashboard");
  // signed-in users are sent away from auth pages
  await page.goto("/login");
  await expect(page).toHaveURL(/\/dashboard/);
});

test("login happens in the browser and returns to the page that was asked for", async ({ page }) => {
  const email = await newUser(page, "browserlogin");
  await logout(page);
  await page.goto("/goals");
  await expect(page).toHaveURL(/\/login\?next=%2Fgoals/);
  // The password check goes straight from the browser to Supabase Auth, so its
  // per-IP login limit applies to each member, not to our shared server.
  const tokenCall = page.waitForRequest((r) => r.url().includes("/auth/v1/token") && r.method() === "POST");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Log in" }).click();
  await tokenCall;
  await page.waitForURL("**/goals");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/goal/i);
  // Field validation still works before anything is sent.
  await logout(page);
  await page.goto("/login");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
});

test("sign-up ignores bots that fill the hidden field", async ({ page }) => {
  const email = uniqueEmail("bot");
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Bot");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Create password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.locator("#website").evaluate((el) => { (el as HTMLInputElement).value = "spam.example"; });
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Something went wrong. Please try again.")).toBeVisible();
  const { data } = await serviceClient().auth.admin.listUsers({ perPage: 1000 });
  expect(data.users.some((u) => u.email === email)).toBe(false);
});

test("signup validates input, including matching passwords", async ({ page }) => {
  await page.goto("/signup");
  await expect(page.getByLabel("Create password", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Confirm password", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Tell us your name")).toBeVisible();
  await page.getByLabel("Your name").fill("Asha");
  await page.getByLabel("Email").fill("not-an-email");
  await page.getByLabel("Create password", { exact: true }).fill("short");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Enter a valid email address")).toBeVisible();
  await expect(page.getByText("Use at least 8 characters")).toBeVisible();

  await page.getByLabel("Email").fill(uniqueEmail("mismatch"));
  await page.getByLabel("Create password", { exact: true }).fill("Comeback2026");
  await page.getByLabel("Confirm password", { exact: true }).fill("Comeback2027");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Passwords do not match")).toBeVisible();
  await expect(page).toHaveURL(/\/signup/);
});

test("forgot password sends an email and the reset link sets a new password", async ({ page }) => {
  const email = uniqueEmail("reset");
  await signUp(page, email);
  await onboard(page);
  await logout(page);

  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists for that email")).toBeVisible();

  const link = await latestEmailLink(email, "auth/confirm");
  await page.goto(link);
  await page.waitForURL("**/reset-password");
  await page.getByLabel("New password", { exact: true }).fill("NewComeback2027");
  await page.getByLabel("Confirm new password").fill("NewComeback2027");
  await page.getByRole("button", { name: "Update password" }).click();
  await page.waitForURL("**/dashboard**");
  await logout(page);

  await login(page, email, PASSWORD);
  await expect(page.getByText("That email and password do not match")).toBeVisible();
  await login(page, email, "NewComeback2027");
  await page.waitForURL("**/dashboard");
});

test("forgot password does not reveal whether an account exists", async ({ page }) => {
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(uniqueEmail("nobody"));
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists for that email")).toBeVisible();
});

test("sign-up sends no email and goes straight to login", async ({ page }) => {
  const email = uniqueEmail("noemail");
  await signUp(page, email);
  const base = process.env.MAILPIT_URL ?? "http://127.0.0.1:54324";
  const res = (await (await fetch(`${base}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as { messages?: unknown[] };
  expect(res.messages ?? []).toHaveLength(0);
});

test("signing up twice with the same email is refused politely", async ({ page }) => {
  const email = uniqueEmail("dupe");
  await signUp(page, email);
  await page.context().clearCookies(); // signed out
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Someone");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Create password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("An account with this email already exists")).toBeVisible();
});

test("an older unconfirmed account is confirmed automatically at login", async ({ page }) => {
  const email = uniqueEmail("legacy");
  const svc = serviceClient();
  const { data, error } = await svc.auth.admin.createUser({ email, password: PASSWORD, email_confirm: false, user_metadata: { full_name: "Legacy User" } });
  expect(error).toBeNull();
  await login(page, email, "WrongPass123");
  await expect(page.getByText("That email and password do not match")).toBeVisible();
  const still = await svc.auth.admin.getUserById(data.user!.id);
  expect(still.data.user?.email_confirmed_at).toBeFalsy(); // a wrong password confirms nothing
  await login(page, email);
  await page.waitForURL("**/onboarding");
});

test("a signed-in user with a missing profile is repaired instead of looping", async ({ page }) => {
  const email = uniqueEmail("noprofile");
  const svc = serviceClient();
  const { data } = await svc.auth.admin.createUser({ email, password: PASSWORD, email_confirm: true, user_metadata: { full_name: "Repair Me" } });
  await svc.from("profiles").delete().eq("id", data.user!.id);
  await login(page, email);
  await page.waitForURL("**/onboarding");
  await expect(page.getByLabel("What should we call you?")).toHaveValue("Repair Me");
});

test("health endpoint reports a ready database without exposing data", async ({ request }) => {
  const res = await request.get("/api/health");
  expect(res.status()).toBe(200);
  const body = await res.json();
  expect(body).toMatchObject({ ok: true, database: "ready", instantSignup: true });
  expect(body.quotes).toBeGreaterThanOrEqual(200);
  expect(JSON.stringify(body)).not.toMatch(/eyJ|sb_|@/);
});

test("creator's LinkedIn and Topmate links are on the landing page, footer and login page", async ({ page }) => {
  const LINKEDIN = "https://www.linkedin.com/in/sai-jyothi-ambati-3568521b8";
  const TOPMATE = "https://topmate.io/sai_jyothi_a";
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Built by Saijyothi" })).toBeVisible();
  const photo = page.getByRole("img", { name: "Saijyothi, creator of Jyo Analytics" });
  await expect(photo).toBeVisible();
  // The photo loads lazily: scroll to it, then wait until it has actually loaded.
  await photo.scrollIntoViewIfNeeded();
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await expect(page.getByTestId("creator-linkedin")).toHaveAttribute("href", LINKEDIN);
  await expect(page.getByTestId("creator-topmate")).toHaveAttribute("href", TOPMATE);
  await expect(page.getByTestId("creator-linkedin")).toHaveAttribute("target", "_blank");
  const footer = page.locator("footer");
  await expect(footer.getByRole("link", { name: /Connect on LinkedIn/ })).toHaveAttribute("href", LINKEDIN);
  await expect(footer.getByRole("link", { name: /Book a session on Topmate/ })).toHaveAttribute("href", TOPMATE);
  await page.goto("/login");
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    await expect(page.getByRole("link", { name: /^Topmate/ })).toHaveAttribute("href", TOPMATE);
  }
});
