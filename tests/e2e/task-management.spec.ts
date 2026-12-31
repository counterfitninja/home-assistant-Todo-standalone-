import { expect, test } from "@playwright/test";

test("user can add and complete a task", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "My Day" })).toBeVisible();
  await page.getByRole("textbox", { name: "New task" }).fill("Plan dinner");
  await page.locator("summary").click();
  await page.getByLabel("Due date").fill("2027-01-05");
  await page.getByLabel("Due time").fill("18:30");
  await page.getByLabel("Reminder time").fill("2027-01-05T18:00");
  await page.getByRole("button", { name: "Add task" }).click();
  await expect(page.getByText("Plan dinner")).toBeVisible();
  await expect(page.getByText(/Due .*2027|Due .*Jan/)).toBeVisible();
  await expect(page.getByText(/Reminder .*2027|Reminder .*Jan/)).toBeVisible();
  await page.getByRole("checkbox", { name: "Complete Plan dinner" }).check();
  await expect(page.locator("task-row", { hasText: "Plan dinner" })).toHaveClass(/completed/);
});
