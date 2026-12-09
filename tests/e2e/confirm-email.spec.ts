import { expect, test } from "@playwright/test";
import { PASSWORD, latestEmailLink, login, uniqueEmail } from "./helpers";

// Hosted Supabase requires email confirmation by default. This test runs only
// when the local stack has confirmations enabled: E2E_EMAIL_CONFIRMATION=1.
test.skip(!process.env.E2E_EMAIL_CONFIRMATION, "email confirmation disabled locally");

test("sign-up with email confirmation: confirm link signs the user in and opens onboarding", async ({ page }) => {
  const email = uniqueEmail("confirm");
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Meera");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByText("Check your inbox")).toBeVisible();

  await login(page, email);
  await expect(page.getByText("Please confirm your email first")).toBeVisible();

  const link = await latestEmailLink(email, "verify");
  await page.goto(link);
  await page.waitForURL("**/onboarding");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("personalise");
});
