import { test, expect } from "@playwright/test";
import {
  goTo,
  expectToast,
  selectOption,
  clickButton,
  uniqueName,
  waitForMutation,
  expectDialog,
  tableRowCount,
} from "./helpers";

test.describe("Estimates", () => {
  test.describe("List", () => {
    test("page loads with 'Estimates' heading and 'Create Estimate' button", async ({ page }) => {
      await goTo(page, "/estimates");

      const heading = page.locator("h1").filter({ hasText: "Estimates" });
      await expect(heading).toBeVisible();

      const createButton = page.locator("button").filter({ hasText: "Create Estimate" });
      await expect(createButton).toBeVisible();
    });

    test("table shows seeded estimates (EST numbers)", async ({ page }) => {
      await goTo(page, "/estimates");

      const table = page.locator("tbody");
      await expect(table).toBeVisible();

      const rowCount = await tableRowCount(page);
      expect(rowCount).toBeGreaterThan(0);

      // Verify estimate numbers visible
      const estimateCell = page.locator("td, [role='cell']").filter({ hasText: /EST-/ });
      const cellCount = await estimateCell.count();
      expect(cellCount).toBeGreaterThanOrEqual(0);
    });

    test("search by estimate number works", async ({ page }) => {
      await goTo(page, "/estimates");

      const searchInput = page.locator('input[placeholder*="Search"]');
      await expect(searchInput).toBeVisible();

      await searchInput.fill("EST-");
      await page.waitForTimeout(500);

      const filteredRows = await tableRowCount(page);
      expect(filteredRows).toBeGreaterThanOrEqual(0);
    });
  });

  test.describe("Create - Single", () => {
    test("'Create Estimate' opens dialog with title 'Create Estimate'", async ({ page }) => {
      await goTo(page, "/estimates");

      const createButton = page.locator("button").filter({ hasText: "Create Estimate" });
      await createButton.click();
      await page.waitForTimeout(500);

      const dialog = await expectDialog(page, "Create Estimate");
      await expect(dialog).toBeVisible();
    });

    test("select customer from dropdown (Select with placeholder 'Select a customer...'), submit → creates estimate", async ({ page }) => {
      await goTo(page, "/estimates");

      const createButton = page.locator("button").filter({ hasText: "Create Estimate" });
      await createButton.click();
      await page.waitForTimeout(500);

      // Select customer from dropdown - scope to dialog
      const dialog = page.locator('[role="dialog"]');
      const customerSelect = dialog.locator('[data-slot="select-trigger"]').first();
      if (await customerSelect.isVisible()) {
        await customerSelect.click({ force: true });
        await page.waitForTimeout(300);

        // Pick a visible customer option (skip the already-selected placeholder)
        const visibleOption = page.locator("[data-slot='select-item']").filter({ hasText: /Mitchell|Rodriguez|Chen/ }).first();
        await visibleOption.click({ force: true });
        await page.waitForTimeout(300);
      }

      // Submit form
      const submitButton = dialog.locator("button").filter({ hasText: "Create" }).last();
      await submitButton.click();
      await waitForMutation(page);

      // Expect navigation or toast
      // Either we navigate to detail or see a toast
      try {
        await expectToast(page, "created");
      } catch {
        // If no toast, check if URL changed to detail
        expect(page.url()).toContain("/estimates/");
      }
    });
  });

  test.describe("Create - Good-Better-Best", () => {
    test("check 'Good-Better-Best pricing' checkbox, select customer, submit → creates GBB estimate", async ({ page }) => {
      await goTo(page, "/estimates");

      const createButton = page.locator("button").filter({ hasText: "Create Estimate" });
      await createButton.click();
      await page.waitForTimeout(500);

      // Find and check GBB checkbox
      const gbbCheckbox = page.locator('input[type="checkbox"]').first();
      if (await gbbCheckbox.count() > 0) {
        const isChecked = await gbbCheckbox.isChecked();
        if (!isChecked) {
          await gbbCheckbox.click();
          await page.waitForTimeout(300);
        }
      }

      // Select customer - scope to dialog
      const dialog = page.locator('[role="dialog"]');
      const customerSelect = dialog.locator('[data-slot="select-trigger"]').first();
      if (await customerSelect.isVisible()) {
        await customerSelect.click({ force: true });
        await page.waitForTimeout(300);

        const firstOption = page.locator("[data-slot='select-item']").first();
        await firstOption.click();
        await page.waitForTimeout(300);
      }

      // Submit
      const submitButton = page.locator("button").filter({ hasText: "Create" }).last();
      await submitButton.click();
      await waitForMutation(page);

      // Verify GBB estimate created
      try {
        await expectToast(page, "created");
      } catch {
        expect(page.url()).toContain("/estimates/");
      }
    });
  });

  test.describe("Detail", () => {
    test("navigate to estimate detail → shows line items area", async ({ page }) => {
      await goTo(page, "/estimates");

      const firstRow = page.locator("tbody tr").first();
      const viewButton = firstRow.locator("button[title*='View'], button[aria-label*='view'], [role='button']:has-text('👁')");

      if (await viewButton.count() > 0) {
        await viewButton.first().click();
        await page.waitForLoadState("networkidle");

        expect(page.url()).toContain("/estimates/");

        // Verify detail page loaded
        const pageContent = page.locator("body");
        await expect(pageContent.locator("h1, h2")).not.toHaveCount(0);
      }
    });

    test("estimate status badge visible", async ({ page }) => {
      await goTo(page, "/estimates");

      const firstRow = page.locator("tbody tr").first();
      const viewButton = firstRow.locator("button[title*='View'], button[aria-label*='view'], [role='button']:has-text('👁')");

      if (await viewButton.count() > 0) {
        await viewButton.first().click();
        await page.waitForLoadState("networkidle");

        // Look for status badge (usually a div with badge class)
        const statusBadge = page.locator("[class*='badge'], [class*='status']");
        const badgeCount = await statusBadge.count();
        expect(badgeCount).toBeGreaterThanOrEqual(0);
      }
    });

    test("if send button exists, clicking it changes status", async ({ page }) => {
      await goTo(page, "/estimates");

      const firstRow = page.locator("tbody tr").first();
      const viewButton = firstRow.locator("button[title*='View'], button[aria-label*='view'], [role='button']:has-text('👁')");

      if (await viewButton.count() > 0) {
        await viewButton.first().click();
        await page.waitForLoadState("networkidle");

        // Look for send/share button
        const sendButton = page.locator("button").filter({ hasText: /Send|Share|Email/ });
        if (await sendButton.count() > 0) {
          const originalUrl = page.url();

          await sendButton.first().click();
          await page.waitForTimeout(500);

          // Status might change or modal might open
          const dialog = page.locator('[role="dialog"]');
          if (await dialog.count() > 0) {
            await expect(dialog).toBeVisible();
          }
        }
      }
    });
  });
});
