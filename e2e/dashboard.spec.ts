import { test, expect } from "@playwright/test";
import { goTo } from "./helpers";

test.describe("Dashboard", () => {
  test("loads with 'Welcome back' heading", async ({ page }) => {
    await goTo(page, "/dashboard");

    const heading = page.locator("h1").filter({ hasText: "Welcome back" });
    await expect(heading).toBeVisible();
  });

  test("stat cards visible (Total Customers, Team Members, Equipment Tracked)", async ({ page }) => {
    await goTo(page, "/dashboard");

    const statLabels = ["Total Customers", "Team Members", "Equipment Tracked"];

    for (const label of statLabels) {
      const statCard = page.locator(`text=${label}`);
      await expect(statCard).toBeVisible();
    }
  });

  test("Quick Actions section present (Add Customer, Manage Team, Company Settings)", async ({ page }) => {
    await goTo(page, "/dashboard");

    const quickActions = ["Add Customer", "Manage Team", "Company Settings"];

    for (const action of quickActions) {
      const button = page.locator(`button, a`).filter({ hasText: action }).first();
      await expect(button).toBeVisible({ timeout: 10000 });
    }
  });

  test("'Add Customer' quick action navigates to /customers", async ({ page }) => {
    await goTo(page, "/dashboard");

    await page.locator('main a').filter({ hasText: "Add Customer" }).first().click();
    await page.waitForURL("**/customers*", { timeout: 10000 });
  });
});
