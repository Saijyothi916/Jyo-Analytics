import { expect, test } from "@playwright/test";
import { PASSWORD, latestEmail, latestEmailLink, login, uniqueEmail } from "./helpers";

// Hosted Supabase requires email confirmation by default. This test runs only
// when the local stack has confirmations enabled: E2E_EMAIL_CONFIRMATION=1.
test.skip(!process.env.E2E_EMAIL_CONFIRMATION, "email confirmation disabled locally");

test("sign-up with email confirmation: confirm link signs the user in and opens onboarding", async ({ page, browser }) => {
  const email = uniqueEmail("confirm");
  await page.goto("/signup");
  await page.getByLabel("Your name").fill("Meera");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Create password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByTestId("signup-success")).toContainText("Account created");
  await expect(page.getByTestId("signup-success")).toContainText(email);

  const mail = await latestEmail(email);
  expect(mail.Subject).toBe("Your Jyo Analytics account has been created");
  expect(mail.HTML).toContain("Confirm my account");

  // resend works from the success screen
  await page.getByRole("button", { name: /send the email again/i }).click();
  await expect(page.getByText(/new confirmation email is on its way|wait a minute/)).toBeVisible();

  await login(page, email);
  await expect(page.getByText("Please confirm your email first")).toBeVisible();
  await expect(page.getByRole("button", { name: "Resend confirmation email" })).toBeVisible();

  // Open the link in a completely separate browser (like opening the email on a phone).
  const link = await latestEmailLink(email, "auth/confirm");
  const phone = await browser.newContext();
  const other = await phone.newPage();
  await other.goto(link);
  await other.waitForURL("**/onboarding");
  await expect(other.getByRole("heading", { level: 1 })).toContainText("personalise");
  await phone.close();
});
