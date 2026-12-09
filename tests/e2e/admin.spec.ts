import { expect, test } from "@playwright/test";
import { newUser, serviceClient } from "./helpers";

test("normal users cannot open the admin panel", async ({ page }) => {
  await newUser(page, "notadmin");
  await expect(page.getByRole("link", { name: "Admin" })).toHaveCount(0);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByText("only available to administrators")).toBeVisible();
});

test("administrators can review health, users and edit content", async ({ page }) => {
  const email = await newUser(page, "admin");
  const svc = serviceClient();
  // Find this test's own user by its unique email (other workers create users in parallel).
  const { data: list } = await svc.auth.admin.listUsers({ perPage: 1000 });
  const data = { id: list.users.find((u) => u.email === email)!.id };
  await svc.from("profiles").update({ role: "admin" }).eq("id", data.id);

  await page.goto("/admin");
  await expect(page.getByText("Application health")).toBeVisible();
  await expect(page.getByText("Database connection")).toBeVisible();
  await expect(page.getByText(/OK/).first()).toBeVisible();

  await page.getByRole("link", { name: "Users", exact: true }).click();
  await expect(page.getByText(email)).toBeVisible();

  await page.getByRole("link", { name: "Content", exact: true }).click();
  await page.getByRole("button", { name: "Add quote" }).click();
  const quote = `Admin test quote ${Date.now()} for the library.`;
  await page.getByRole("dialog").getByLabel("Quote").fill(quote);
  await page.getByRole("dialog").getByRole("button", { name: "Save quote" }).click();
  await expect(page.getByText("Quote saved")).toBeVisible();
  await page.getByLabel("Search quotes").fill(quote);
  await page.getByRole("button", { name: /^Delete Admin test quote/ }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Delete" }).click();
  await expect(page.getByText("Quote deleted")).toBeVisible();

  await page.getByRole("link", { name: "Career paths", exact: true }).click();
  await page.getByRole("link", { name: /Cloud Engineer/ }).click();
  await expect(page.getByText(/Roadmap topics \(21\)/)).toBeVisible();
  await svc.from("profiles").update({ role: "user" }).eq("id", data.id);
});
