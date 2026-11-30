import { test, expect } from "@playwright/test";
import { goTo } from "./helpers";

test.describe("Navigation & Layout", () => {
  test("sidebar shows all 13 navigation items for OWNER", async ({ page }) => {
    await goTo(page, "/dashboard");

    // Verify all navigation items are present
    const navItems = [
      "Dashboard",
      "Jobs",
      "Dispatch",
      "Estimates",
      "Invoices",
      "Leads",
      "Customers",
      "Agreements",
      "PriceBook",
      "Messages",
      "Reports",
      "Team",
      "Settings",
    ];

    for (const item of navItems) {
      const navItem = page.locator(`nav a, nav button`).filter({ hasText: item });
      await expect(navItem).toBeVisible();
    }
  });

  test("every sidebar link navigates to the correct URL", async ({ page }) => {
    test.setTimeout(60000);
    await goTo(page, "/dashboard");

    const navigationMap: Record<string, string> = {
      Jobs: "/jobs",
      Dispatch: "/dispatch",
      Estimates: "/estimates",
      Invoices: "/invoices",
      Leads: "/leads",
      Customers: "/customers",
      Agreements: "/agreements",
      PriceBook: "/pricebook",
      Messages: "/communications",
      Reports: "/reports",
      Team: "/users",
      Settings: "/settings",
    };

    for (const [label, expectedPath] of Object.entries(navigationMap)) {
      await page.locator(`aside a`).filter({ hasText: label }).click();
      await page.waitForURL(`**${expectedPath}`, { timeout: 10000 });
    }
  });

  test("TradeFlow branding visible in sidebar", async ({ page }) => {
    await goTo(page, "/dashboard");

    const branding = page.locator("sidebar, nav, aside").filter({ hasText: "TradeFlow" });
    await expect(branding).toBeVisible();
  });

  test("top bar is visible", async ({ page }) => {
    await goTo(page, "/dashboard");

    // Look for common top bar indicators (header with user menu, notifications, etc.)
    const topBar = page.locator("header, [role='banner']").first();
    await expect(topBar).toBeVisible();
  });
});
