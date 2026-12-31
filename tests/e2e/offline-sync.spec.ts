import { expect, test } from "@playwright/test";

test("keeps task interaction available offline", async ({ page, context }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "My Day" })).toBeVisible();
  await context.setOffline(true);
  await page.getByRole("textbox", { name: "New task" }).fill("Offline task");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Offline task")).toBeVisible();
  await expect(page.getByText("Offline", { exact: true })).toBeVisible();
  await context.setOffline(false);
});
