import { expect, test } from "@playwright/test";
import { newUser } from "./helpers";

test("daily tracker: create, edit, complete, persist and delete a task", async ({ page }) => {
  await newUser(page, "tracker");
  await page.goto("/tracker");
  await page.getByRole("button", { name: "Add task" }).first().click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel("Task").fill("Practise window functions");
  await dialog.getByLabel("Priority").selectOption("high");
  await dialog.getByLabel("Planned (min)").fill("45");
  await dialog.getByLabel("Skill practised").fill("SQL");
  await dialog.getByLabel("Notes").fill("Focus on ROW_NUMBER and LAG");
  await dialog.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Task added")).toBeVisible();

  const row = page.getByTestId("task-item").filter({ hasText: "Practise window functions" });
  await expect(row).toContainText("High");
  await expect(row).toContainText("Focus on ROW_NUMBER");

  // validation: empty title
  await page.getByRole("button", { name: "Add task" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Add task" }).click();
  await expect(page.getByRole("dialog").getByText("Give the task a title")).toBeVisible();
  await page.keyboard.press("Escape");

  // edit
  await row.getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await page.getByRole("dialog").getByLabel("Actual (min)").fill("50");
  await page.getByRole("dialog").getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Task updated")).toBeVisible();
  await expect(row).toContainText("50 min of 45 min");

  // complete and confirm it persists after a reload
  await row.getByRole("checkbox").click();
  await expect(row.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  await page.waitForTimeout(500);
  await page.reload();
  const reloaded = page.getByTestId("task-item").filter({ hasText: "Practise window functions" });
  await expect(reloaded.getByRole("checkbox")).toHaveAttribute("aria-checked", "true");
  await expect(page.getByText("Skills practised this week").locator("..").locator("..")).toContainText("SQL");

  // other views render
  for (const view of ["Week", "Month", "Calendar"]) {
    await page.getByRole("link", { name: view, exact: true }).click();
    await expect(page).toHaveURL(new RegExp(`view=${view.toLowerCase()}`));
  }
  await expect(page.getByRole("link", { name: /tasks done/ }).first()).toBeVisible();
  await page.getByRole("link", { name: "Day", exact: true }).click();

  // delete
  await reloaded.getByRole("button", { name: /Actions for/ }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Task deleted")).toBeVisible();
  await expect(page.getByTestId("task-item").filter({ hasText: "Practise window functions" })).toHaveCount(0);
});

test("dashboard reflects completed work", async ({ page }) => {
  await newUser(page, "dash");
  const first = page.getByTestId("task-item").first();
  await first.getByRole("checkbox").click();
  await page.waitForTimeout(500);
  await page.reload();
  await expect(page.getByText("1 of 3 done")).toBeVisible();
  await expect(page.getByRole("img", { name: "Daily completion: 33%" })).toBeVisible();
});
