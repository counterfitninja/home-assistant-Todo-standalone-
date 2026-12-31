import { expect, test } from "@playwright/test";

test("shows permission-aware reminder controls", async ({ page, context }) => {
  await context.grantPermissions(["notifications"]);
  await page.goto("/");
  await page.getByRole("button", { name: "Enable reminders" }).click();
  await expect(page.getByText(/Notifications are enabled|Notifications are disabled|Notifications are unavailable/)).toBeVisible();
  await expect(page.getByRole("heading", { name: "My Day" })).toBeVisible();
});
