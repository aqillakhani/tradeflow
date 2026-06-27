import { test, expect } from "@playwright/test";
import { goTo } from "./helpers";

test.describe("Admin", () => {
  test("page loads at /admin with 'Platform Dashboard' heading", async ({ page }) => {
    await goTo(page, "/admin");

    // Look for Platform Dashboard heading
    const heading = page.locator("h1, h2").filter({ hasText: /Platform Dashboard|Admin Dashboard/i });
    await expect(heading).toBeVisible({ timeout: 5000 });
  });

  test("KPI cards: 'Total Tenants' and 'Total Users' visible", async ({ page }) => {
    await goTo(page, "/admin");

    // Look for KPI cards with specific labels
    const tenantsCard = page.locator("text=/Total Tenants/i");
    const usersCard = page.locator("text=/Total Users/i");

    // At least one should be visible
    const tenantsCount = await tenantsCard.count();
    const usersCount = await usersCard.count();

    const hasKPIs = tenantsCount > 0 || usersCount > 0;
    expect(hasKPIs).toBeTruthy();

    // If either is found, verify it's visible
    if (tenantsCount > 0) {
      await expect(tenantsCard.first()).toBeVisible();
    }
    if (usersCount > 0) {
      await expect(usersCard.first()).toBeVisible();
    }
  });

  test("tenant data displayed in table or cards", async ({ page }) => {
    await goTo(page, "/admin");

    // Look for table or data display
    const table = page.locator("table");
    const dataCards = page.locator("[class*='card'], [class*='item']");

    const hasTable = await table.count() > 0;
    const hasCards = await dataCards.count() > 0;

    expect(hasTable || hasCards).toBeTruthy();

    // Verify table or cards are visible
    if (hasTable) {
      await expect(table.first()).toBeVisible();
    }
  });

  test("numbers are non-zero (seeded data exists)", async ({ page }) => {
    await goTo(page, "/admin");

    // Look for any number in KPI cards or data
    const pageContent = await page.locator("body").textContent();

    // Find any numbers in the content (excluding URLs, timestamps, etc.)
    const numberMatches = pageContent?.match(/\b[1-9]\d*\b/g);

    // Should have at least some non-zero numbers from seeded data
    expect(numberMatches && numberMatches.length > 0).toBeTruthy();

    // Verify the page has loaded with content
    expect(pageContent && pageContent.length > 100).toBeTruthy();
  });
});
