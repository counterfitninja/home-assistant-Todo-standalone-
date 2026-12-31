import { expect, test } from "@playwright/test";

test("loads the first task interaction within the performance budget", async ({ page }) => {
  const started = Date.now();
  await page.goto("/");
  await expect(page.getByRole("textbox", { name: "New task" })).toBeVisible();
  expect(Date.now() - started).toBeLessThan(2500);
});
