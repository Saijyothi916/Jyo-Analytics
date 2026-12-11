import { expect, test } from "@playwright/test";
import { newUser } from "./helpers";

test.describe.configure({ mode: "serial" });

test("roadmap: ticking days updates the topic automatically, and tracker tasks tick days", async ({ page }) => {
  await newUser(page, "roadmap");
  await page.goto("/roadmaps/data-analyst");
  const spreadsheet = page.getByTestId("topic-row").filter({ hasText: "Spreadsheet fundamentals" });
  // The current topic opens its plan automatically.
  await expect(spreadsheet.getByText("Day-by-day plan")).toBeVisible();
  await expect(spreadsheet.getByTestId("days-done")).toHaveText("0 of 4 days done");
  const day = (row: typeof spreadsheet, n: number) => row.locator("label").filter({ hasText: `Day ${n}` }).first();
  await day(spreadsheet, 1).click();
  await expect(spreadsheet.getByTestId("days-done")).toHaveText("1 of 4 days done");
  await expect(spreadsheet.getByRole("radio", { name: "In progress" })).toHaveAttribute("aria-checked", "true");
  for (const d of [2, 3, 4]) {
    await day(spreadsheet, d).click();
    await expect(spreadsheet.getByTestId("days-done")).toHaveText(`${d} of 4 days done`);
  }
  await expect(spreadsheet.getByRole("radio", { name: "Completed" })).toHaveAttribute("aria-checked", "true");
  await page.waitForTimeout(800);
  await page.reload();
  const again = page.getByTestId("topic-row").filter({ hasText: "Spreadsheet fundamentals" });
  await expect(again.getByRole("radio", { name: "Completed" })).toHaveAttribute("aria-checked", "true");
  await expect(again.getByTestId("days-done")).toHaveText("4 of 4 days done");
  await expect(page.getByText("1 of 21 topics completed")).toBeVisible();

  // "Add Day N to today" puts the next lesson in the tracker; completing it ticks the day.
  const stats = page.getByTestId("topic-row").filter({ hasText: "Thinking in business metrics" });
  await stats.getByRole("button", { name: "Add Day 1 to today" }).click();
  await expect(page.getByText("Today's lesson added to your tracker")).toBeVisible();
  await page.goto("/tracker");
  const task = page.getByTestId("task-item").filter({ hasText: "Thinking in business metrics · Day 1:" });
  await task.getByRole("checkbox").click();
  await expect(task.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  await page.waitForTimeout(800);
  await page.goto("/roadmaps/data-analyst");
  const statsAfter = page.getByTestId("topic-row").filter({ hasText: "Thinking in business metrics" });
  await expect(statsAfter.getByTestId("days-done")).toHaveText("1 of 3 days done");
  await expect(statsAfter.getByRole("radio", { name: "In progress" })).toHaveAttribute("aria-checked", "true");

  // Choosing a 30-day target makes it the active roadmap.
  await page.getByRole("radio", { name: "30 days" }).click();
  await expect(page.getByText(/Target set to 30 days|is now your active roadmap/)).toBeVisible();
});

test("custom career path can be created, extended and deleted", async ({ page }) => {
  await newUser(page, "custom");
  await page.goto("/roadmaps/new");
  await page.getByLabel("Career path name").fill("QA Engineer");
  await page.getByLabel("Topic 1", { exact: true }).fill("Testing fundamentals");
  await page.getByLabel("Topic 2", { exact: true }).fill("Selenium basics");
  await page.getByRole("button", { name: "Create path" }).click();
  await page.waitForURL(/\/roadmaps\/qa-engineer-/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("QA Engineer");
  await page.getByLabel("Topic", { exact: true }).fill("API testing with Postman");
  await page.getByRole("button", { name: "Add topic" }).click();
  await expect(page.getByTestId("topic-row").filter({ hasText: "API testing with Postman" })).toBeVisible();
  await page.getByRole("button", { name: "Delete custom path" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await page.waitForURL("**/roadmaps");
});

test("goal planner: create, update progress, edit and delete", async ({ page }) => {
  await newUser(page, "goals");
  await page.goto("/goals");
  await page.getByRole("button", { name: /90-day comeback plan/ }).click();
  const d = page.getByRole("dialog");
  await expect(d.getByLabel("Goal")).toHaveValue("90-day career comeback plan");
  await d.getByLabel("Description").fill("Become job-ready as a data analyst");
  await d.getByRole("button", { name: "Create goal" }).click();
  await expect(page.getByText("Goal created")).toBeVisible();
  const card = page.getByTestId("goal-card").filter({ hasText: "90-day career comeback plan" });
  await expect(card).toContainText("89 days left");

  await card.getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByRole("dialog").getByLabel("Progress %").fill("40");
  await page.getByRole("dialog").getByRole("button", { name: "Save goal" }).click();
  await expect(card).toContainText("40%");
  await expect(card).toContainText("In progress");

  // invalid dates are rejected
  await page.getByRole("button", { name: "New goal" }).click();
  const n = page.getByRole("dialog");
  await n.getByLabel("Goal").fill("Bad dates");
  await n.getByLabel("Target date").fill("2020-01-01");
  await n.getByRole("button", { name: "Create goal" }).click();
  await expect(n.getByText("Target date must be on or after the start date")).toBeVisible();
  await page.keyboard.press("Escape");

  await page.reload();
  await expect(page.getByTestId("goal-card").filter({ hasText: "90-day" })).toContainText("40%");
  await card.getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("No active goals")).toBeVisible();
});

test("career readiness: checklist, applications and skills", async ({ page }) => {
  await newUser(page, "career");
  await page.goto("/career?tab=resume");
  await page.getByText("Write a 3–4 line summary").click();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByRole("checkbox", { name: /Write a 3–4 line summary/ })).toBeChecked();

  await page.getByRole("tab", { name: "Applications" }).click();
  await page.getByRole("button", { name: "Add application" }).click();
  const d = page.getByRole("dialog");
  await d.getByLabel("Company").fill("Acme Analytics");
  await d.getByLabel("Job title").fill("Junior Data Analyst");
  await d.getByLabel("Job posting link").fill("https://jobs.example.com/123");
  await d.getByLabel("Interview notes").fill("Recruiter: Meera");
  await d.getByRole("button", { name: "Save application" }).click();
  await expect(page.getByText("Application added")).toBeVisible();
  const row = page.getByTestId("application-row").filter({ hasText: "Acme Analytics" });
  await row.getByLabel(/Status for/).selectOption("interview");
  await expect(page.getByText("Status updated")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("application-row").filter({ hasText: "Acme Analytics" }).getByLabel(/Status for/)).toHaveValue("interview");

  await page.getByRole("tab", { name: "Skills gap" }).click();
  await page.getByLabel("Skill name").fill("Power BI");
  await page.getByRole("button", { name: "Add skill" }).click();
  await expect(page.getByText("Skill added")).toBeVisible();
  await expect(page.getByText("Gap 3")).toBeVisible();

  await page.getByRole("tab", { name: "Overview" }).click();
  await expect(page.getByRole("img", { name: /Career readiness score: \d+%/ })).toBeVisible();
});

test("motivation: favourite a quote, filter favourites and categories", async ({ page }) => {
  await newUser(page, "quotes");
  await page.goto("/motivation");
  await expect(page.getByText("200 original quotes")).toBeVisible();
  const first = page.getByTestId("quote-card").first();
  const text = await first.locator("blockquote").innerText();
  await first.getByRole("button", { name: "Save to favourites" }).click();
  await expect(page.getByText("Saved to favourites")).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: /Favourites/ }).click();
  await expect(page.getByTestId("quote-card")).toHaveCount(1);
  await expect(page.getByTestId("quote-card").first()).toContainText(text.slice(2, 30));
  await page.getByRole("button", { name: /^Rejection and Resilience/ }).click();
  await expect(page.getByTestId("quote-card")).toHaveCount(20);
});

test("AI hub: search, filters and prompt library", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await newUser(page, "aihub");
  await page.goto("/ai-hub");
  await expect(page.getByLabel("Profession")).toHaveValue("Data Analyst");
  await page.getByLabel("Profession").selectOption("");
  await page.getByLabel("Search tools and prompts").fill("copilot");
  await expect(page.getByTestId("ai-tool").first()).toBeVisible();
  for (const card of await page.getByTestId("ai-tool").all()) await expect(card).toContainText(/copilot/i);
  await page.getByLabel("Search tools and prompts").fill("");
  await page.getByLabel("Provider").selectOption("Anthropic");
  await expect(page.getByTestId("ai-tool")).toHaveCount(2);
  await expect(page.getByTestId("ai-tool").first()).toContainText("Verified");
  await page.getByLabel("Provider").selectOption("");
  await page.getByRole("tab", { name: /Prompt library/ }).click();
  await page.getByLabel("Profession").selectOption("Java Developer");
  const prompt = page.getByTestId("ai-prompt").filter({ hasText: "Write JUnit tests" });
  await prompt.getByRole("button", { name: "Copy" }).click();
  await expect(page.getByText("Prompt copied")).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain("JUnit 5");
});

test("AI hub: interview, resume and LinkedIn guidance with role prompts", async ({ page }) => {
  await newUser(page, "career");
  await page.goto("/ai-hub");
  await page.getByRole("tab", { name: /Interview, resume/ }).click();
  for (const id of ["interview", "linkedin", "resume"]) await expect(page.getByTestId(`guide-${id}`)).toBeVisible();
  await expect(page.getByRole("heading", { name: "How your LinkedIn profile should look" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "How your resume should be" })).toBeVisible();
  const interview = page.getByTestId("guide-interview");
  // The user's profession (Data Analyst) gets its own interview practice prompt.
  await expect(interview.getByTestId("ai-prompt").filter({ hasText: "Data analyst interview practice" })).toBeVisible();
  await expect(interview.getByTestId("ai-prompt").filter({ hasText: "Java developer interview practice" })).toHaveCount(0);
  await expect(page.getByTestId("guide-resume").getByTestId("ai-prompt").filter({ hasText: "ATS check" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Linda Raynier/ })).toHaveAttribute("href", "https://www.youtube.com/@LindaRaynier");
});

test("roadmap: YouTube channels and a video search link for each topic", async ({ page }) => {
  await newUser(page, "videos");
  await page.goto("/roadmaps/data-analyst");
  const channels = page.getByTestId("youtube-channels").getByRole("link");
  await expect(channels.first()).toBeVisible();
  expect(await channels.count()).toBeGreaterThanOrEqual(5);
  await expect(page.getByTestId("youtube-channels").getByRole("link", { name: /Alex The Analyst/ })).toHaveAttribute("href", "https://www.youtube.com/@AlexTheAnalyst");
  // Full-length courses chosen by the site owner.
  await expect(page.getByTestId("youtube-channels").getByRole("link", { name: /SQL Course for Beginners/ })).toHaveAttribute("href", "https://www.youtube.com/watch?v=7S_tz1z_5bA");
  await expect(page.getByTestId("youtube-channels").getByRole("link", { name: /Excel for Data Analysis/ })).toBeVisible();
  const topic = page.getByTestId("topic-row").filter({ hasText: "Spreadsheet fundamentals" });
  const href = await topic.getByTestId("topic-videos").getAttribute("href");
  expect(href).toBe("https://www.youtube.com/results?search_query=Spreadsheet%20fundamentals%20Data%20Analyst%20tutorial");
  await expect(topic.getByTestId("topic-videos")).toHaveAttribute("target", "_blank");
});

test("settings: profile changes persist", async ({ page }) => {
  await newUser(page, "settings");
  await page.goto("/settings");
  await page.getByLabel("Target role").fill("Senior Data Analyst");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Target role")).toHaveValue("Senior Data Analyst");
  await page.getByRole("radio", { name: "Dark" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("SEO Specialist and Meta Ads Specialist roadmaps are complete", async ({ page }) => {
  await newUser(page, "marketing");
  await page.goto("/roadmaps");
  for (const name of ["SEO Specialist", "Meta Ads Specialist", "Digital Marketing Analyst"]) await expect(page.getByRole("link", { name: new RegExp(name) }).first()).toBeVisible();
  await page.goto("/roadmaps/seo-specialist");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("SEO Specialist");
  await expect(page.getByTestId("topic-row").filter({ hasText: "Keyword research" })).toBeVisible();
  await expect(page.getByTestId("youtube-channels").getByRole("link", { name: /Moz/ })).toHaveAttribute("href", "https://www.youtube.com/@Moz");
  await page.goto("/roadmaps/meta-ads-specialist");
  const row = page.getByTestId("topic-row").filter({ hasText: "Audience targeting" });
  await expect(row).toBeVisible();
  await row.getByRole("button", { name: "Day-by-day plan" }).click().catch(() => {});
  await expect(page.getByTestId("youtube-channels").getByRole("link", { name: /Ben Heath/ })).toBeVisible();
  await page.goto("/ai-hub");
  await page.getByLabel("Profession").selectOption("Meta Ads Specialist");
  await page.getByRole("tab", { name: /Interview, resume/ }).click();
  await expect(page.getByTestId("guide-interview").getByTestId("ai-prompt").filter({ hasText: "Meta Ads specialist interview practice" })).toBeVisible();
});
