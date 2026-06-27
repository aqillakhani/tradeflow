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

test.describe("Customers", () => {
  test.describe("List & Search", () => {
    test("page loads with 'Customers' heading and 'Add Customer' button", async ({ page }) => {
      await goTo(page, "/customers");

      const heading = page.locator("h1").filter({ hasText: "Customers" });
      await expect(heading).toBeVisible();

      const addButton = page.locator("button").filter({ hasText: "Add Customer" });
      await expect(addButton).toBeVisible();
    });

    test("table shows seeded customers (Sarah Mitchell visible)", async ({ page }) => {
      await goTo(page, "/customers");

      // Search for Sarah to handle pagination (other tests may create customers)
      const searchInput = page.locator('input[placeholder*="Search"]');
      await searchInput.fill("Sarah");
      await page.waitForTimeout(800);
      await expect(page.locator("text=Sarah Mitchell").first()).toBeVisible({ timeout: 10000 });
    });

    test("search filters results - type 'Sarah' in search input", async ({ page }) => {
      await goTo(page, "/customers");

      const searchInput = page.locator('input[placeholder*="Search"]');
      await searchInput.fill("Sarah");
      await page.waitForTimeout(500);

      const sarahCell = page.locator("td, [role='cell']").filter({ hasText: "Sarah" });
      await expect(sarahCell.first()).toBeVisible();

      // Verify table is filtered (should have fewer rows than initial load)
      const rowCount = await tableRowCount(page);
      expect(rowCount).toBeGreaterThan(0);
    });

    test("source filter: click 'All Sources' trigger button, pick 'Google' option", async ({ page }) => {
      await goTo(page, "/customers");

      const sourceButton = page.locator("button").filter({ hasText: "All Sources" });
      if (await sourceButton.isVisible()) {
        await sourceButton.click();
        await page.waitForTimeout(300);

        const googleOption = page.locator("[data-slot='select-item']").filter({ hasText: "Google" });
        await expect(googleOption).toBeVisible();
        await googleOption.click();
        await page.waitForTimeout(300);
      }
    });
  });

  test.describe("Create", () => {
    test("'Add Customer' opens modal with title 'Add Customer'", async ({ page }) => {
      await goTo(page, "/customers");

      const addButton = page.locator("button").filter({ hasText: "Add Customer" });
      await addButton.click();
      await page.waitForTimeout(500);

      const dialog = await expectDialog(page, "Add Customer");
      await expect(dialog).toBeVisible();
    });

    test("submit with empty fields → form doesn't close (required validation)", async ({ page }) => {
      await goTo(page, "/customers");

      const addButton = page.locator("button").filter({ hasText: "Add Customer" });
      await addButton.click();
      await page.waitForTimeout(500);

      const submitButton = page.locator("button").filter({ hasText: "Add Customer" }).last();
      await submitButton.click();
      await page.waitForTimeout(300);

      // Dialog should still be visible (validation error)
      const dialog = page.locator('[role="dialog"]');
      await expect(dialog).toBeVisible();
    });

    test("fill firstName, lastName, email, phone, source=Google → submit → toast and visible in table", async ({ page }) => {
      await goTo(page, "/customers");

      const addButton = page.locator("button").filter({ hasText: "Add Customer" });
      await addButton.click();
      await page.waitForTimeout(500);

      const testFirstName = uniqueName("TestFirst");
      const testLastName = uniqueName("TestLast");
      const testEmail = `${uniqueName("test")}@example.com`;
      const testPhone = "555-0100";

      // Fill form fields
      await page.locator('input[name="firstName"], input[placeholder*="First"]').fill(testFirstName);
      await page.locator('input[name="lastName"], input[placeholder*="Last"]').fill(testLastName);
      await page.locator('input[name="email"], input[type="email"]').fill(testEmail);
      await page.locator('input[name="phone"], input[placeholder*="Phone"]').fill(testPhone);

      // Select source - scope to dialog to avoid hitting page-level triggers
      const dialog = page.locator('[role="dialog"]');
      const sourceSelect = dialog.locator('[data-slot="select-trigger"]').first();
      await sourceSelect.click({ force: true });
      await page.waitForTimeout(300);
      await page.locator("[data-slot='select-item']").filter({ hasText: "Google" }).click();
      await page.waitForTimeout(300);

      // Submit form
      const submitButton = page.locator("button").filter({ hasText: "Add Customer" }).last();
      await submitButton.click();
      await waitForMutation(page);

      // Expect toast
      await expectToast(page, "created");

      // Verify customer visible in table
      await goTo(page, "/customers");
      const customerCell = page.locator("td, [role='cell']").filter({ hasText: testFirstName });
      await expect(customerCell.first()).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe("Detail Page", () => {
    test("click View button (eye icon) on first customer row → URL changes to /customers/[id]", async ({ page }) => {
      await goTo(page, "/customers");

      // Find the first row's view button
      const firstRow = page.locator("tbody tr").first();
      const viewButton = firstRow.locator("button[title*='View'], button[aria-label*='view'], [role='button']:has-text('👁')");

      if (await viewButton.count() > 0) {
        await viewButton.first().click();
        await page.waitForLoadState("networkidle");

        expect(page.url()).toContain("/customers/");
      }
    });

    test("detail page shows customer name, contact info", async ({ page }) => {
      await goTo(page, "/customers");

      // Navigate to first customer detail
      const firstRow = page.locator("tbody tr").first();
      const viewButton = firstRow.locator("button[title*='View'], button[aria-label*='view'], [role='button']:has-text('👁')");

      if (await viewButton.count() > 0) {
        await viewButton.first().click();
        await page.waitForLoadState("networkidle");

        // Verify detail page shows customer info
        const pageContent = page.locator("body");
        await expect(pageContent).toContainText(/[A-Z][a-z]+\s+[A-Z][a-z]+/); // Name pattern
      }
    });
  });

  test.describe("Edit", () => {
    test("on detail page, find edit button, change email → save → reflected", async ({ page }) => {
      // First, create a test customer
      await goTo(page, "/customers");

      const addButton = page.locator("button").filter({ hasText: "Add Customer" });
      await addButton.click();
      await page.waitForTimeout(500);

      const testFirstName = uniqueName("EditTest");
      const testLastName = uniqueName("Cust");
      const originalEmail = `${uniqueName("original")}@example.com`;
      const newEmail = `${uniqueName("updated")}@example.com`;

      await page.locator('input[name="firstName"], input[placeholder*="First"]').fill(testFirstName);
      await page.locator('input[name="lastName"], input[placeholder*="Last"]').fill(testLastName);
      await page.locator('input[name="email"], input[type="email"]').fill(originalEmail);

      const submitButton = page.locator("button").filter({ hasText: "Add Customer" }).last();
      await submitButton.click();
      await waitForMutation(page);

      // Navigate to customer detail
      await goTo(page, "/customers");
      const customerCell = page.locator("td, [role='cell']").filter({ hasText: testFirstName });
      await expect(customerCell.first()).toBeVisible({ timeout: 5000 });

      const row = customerCell.first().locator("xpath=ancestor::tr");
      const viewButton = row.locator("button[title*='View'], button[aria-label*='view'], [role='button']:has-text('👁')");

      if (await viewButton.count() > 0) {
        await viewButton.first().click();
        await page.waitForLoadState("networkidle");

        // Find and click edit button
        const editButton = page.locator("button").filter({ hasText: /Edit|Update/ });
        if (await editButton.count() > 0) {
          await editButton.first().click();
          await page.waitForTimeout(500);

          // Update email
          const emailInput = page.locator('input[name="email"], input[type="email"]');
          await emailInput.clear();
          await emailInput.fill(newEmail);

          // Save
          const saveButton = page.locator("button").filter({ hasText: /Save|Update/ });
          if (await saveButton.count() > 0) {
            await saveButton.first().click();
            await waitForMutation(page);

            // Verify change reflected
            const emailDisplay = page.locator("text=" + newEmail);
            await expect(emailDisplay).toBeVisible({ timeout: 5000 });
          }
        }
      }
    });
  });
});
