import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { newUser } from "./helpers";

const PUBLIC = ["/", "/login", "/signup", "/forgot-password"];
const PRIVATE = ["/dashboard", "/tracker", "/tracker?view=calendar", "/roadmaps", "/roadmaps/data-analyst", "/goals", "/career", "/career?tab=applications", "/ai-hub", "/motivation", "/settings"];

async function scan(page: import("@playwright/test").Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const results = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  const summary = results.violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) e.g. ${v.nodes[0]?.target.join(" ")}`);
  expect(summary, `${path}\n${summary.join("\n")}`).toEqual([]);
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`accessibility (${scheme})`, () => {
    test.use({ colorScheme: scheme });
    test("public pages have no WCAG A/AA violations", async ({ page }) => {
      for (const p of PUBLIC) await scan(page, p);
    });
    test("signed-in pages have no WCAG A/AA violations", async ({ page }) => {
      await newUser(page, `a11y${scheme}`);
      for (const p of PRIVATE) await scan(page, p);
    });
  });
}
