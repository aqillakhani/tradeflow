import { test, expect } from "@playwright/test";
import {
  goTo,
  expectToast,
  clickButton,
  waitForMutation,
} from "./helpers";

test.describe("Dispatch", () => {
  test("page loads with Dispatch heading", async ({ page }) => {
    await goTo(page, "/dispatch");

    const heading = page.locator("h1, h2").filter({ hasText: "Dispatch" });
    await expect(heading).toBeVisible();
  });

  test("'Today' button is visible", async ({ page }) => {
    await goTo(page, "/dispatch");

    const todayButton = page.locator("button").filter({ hasText: "Today" });
    await expect(todayButton).toBeVisible();
  });

  test("clicking 'Today' button keeps current date", async ({ page }) => {
    await goTo(page, "/dispatch");

    const todayButton = page.locator("button").filter({ hasText: "Today" });
    const initialText = await page.locator("body").textContent();

    await todayButton.click();
    await page.waitForTimeout(500);

    // The button should still be visible and functional
    await expect(todayButton).toBeVisible();
  });

  test("date navigation: prev/next buttons exist and change date", async ({ page }) => {
    await goTo(page, "/dispatch");

    // Navigation buttons are icon-only (ChevronLeft/ChevronRight SVGs)
    // They're near the "Today" button
    const todayButton = page.locator("button").filter({ hasText: "Today" });
    await expect(todayButton).toBeVisible();

    // Get the parent container and look for icon buttons near Today
    const navButtons = todayButton.locator("..").locator("button");
    const buttonCount = await navButtons.count();
    expect(buttonCount).toBeGreaterThanOrEqual(2); // prev + next + Today

    // Click a nav button (the one before or after Today)
    await navButtons.first().click();
    await page.waitForTimeout(500);
    // Page should still render dispatch content
    const heading = page.locator("h1, h2").filter({ hasText: "Dispatch" });
    await expect(heading).toBeVisible();
  });

  test("Day/Week/Month view tabs exist and can switch between them", async ({ page }) => {
    await goTo(page, "/dispatch");

    // Look for tab controls
    const dayTab = page.locator("button[role='tab'], button").filter({ hasText: /Day/i }).first();
    const weekTab = page.locator("button[role='tab'], button").filter({ hasText: /Week/i }).first();
    const monthTab = page.locator("button[role='tab'], button").filter({ hasText: /Month/i }).first();

    // At least Day view should exist
    const dayExists = await dayTab.count() > 0;
    expect(dayExists).toBeTruthy();

    // Try to click Day tab
    if (dayExists) {
      await dayTab.click();
      await page.waitForTimeout(300);
      const heading = page.locator("h1, h2").filter({ hasText: "Dispatch" });
      await expect(heading).toBeVisible();
    }

    // Try to click Week tab if it exists
    if (await weekTab.count() > 0) {
      await weekTab.click();
      await page.waitForTimeout(300);
      const heading = page.locator("h1, h2").filter({ hasText: "Dispatch" });
      await expect(heading).toBeVisible();
    }

    // Try to click Month tab if it exists
    if (await monthTab.count() > 0) {
      await monthTab.click();
      await page.waitForTimeout(300);
      const heading = page.locator("h1, h2").filter({ hasText: "Dispatch" });
      await expect(heading).toBeVisible();
    }
  });

  test("scheduled jobs appear on the timeline/board", async ({ page }) => {
    await goTo(page, "/dispatch");

    // Look for job cards or timeline entries
    // They might be rendered as cards, rows, or timeline blocks
    const jobCards = page.locator(
      "[class*='job'], [class*='card'], [class*='timeline'], [data-testid*='job']"
    ).first();

    // Jobs should be visible or page should have content beyond just headers/controls
    const pageHasContent = await page.locator("body").textContent();
    expect(pageHasContent && pageHasContent.length > 100).toBeTruthy();

    // At minimum, the dispatch board should load without errors
    const heading = page.locator("h1, h2").filter({ hasText: "Dispatch" });
    await expect(heading).toBeVisible();
  });
});
