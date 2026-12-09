import { expect, test } from "@playwright/test";
import { newUser } from "./helpers";

test("mobile navigation and task completion work on a phone", async ({ page }) => {
  await newUser(page, "mobile");
  const nav = page.getByRole("navigation", { name: "App" });
  await expect(nav.getByRole("link", { name: "Tracker" })).toBeVisible();
  await nav.getByRole("link", { name: "Tracker" }).click();
  await page.waitForURL("**/tracker");
  const item = page.getByTestId("task-item").first();
  await item.getByRole("checkbox").click();
  await expect(item.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");

  await nav.getByRole("button", { name: "More" }).click();
  await page.getByRole("dialog", { name: "More pages" }).getByRole("link", { name: "AI Learning Hub" }).click();
  await page.waitForURL("**/ai-hub");
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1);

  await page.goto("/");
  await page.getByRole("button", { name: "Open menu" }).click();
  await expect(page.getByRole("navigation", { name: "Mobile" }).getByRole("link", { name: "FAQ" })).toBeVisible();
});
