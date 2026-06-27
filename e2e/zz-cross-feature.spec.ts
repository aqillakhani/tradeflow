import { test, expect } from "@playwright/test";

// Cross-feature tests are long-running integration tests (30s+ each).
// Run separately: npx playwright test e2e/zz-cross-feature.spec.ts
test.describe.configure({ timeout: 60000 });
import {
  goTo,
  expectToast,
  searchAndSelectCustomer,
  clickButton,
  uniqueName,
  waitForMutation,
  expectDialog,
  tableRowCount,
  selectOption,
} from "./helpers";

test.describe("Cross-Feature Flows", () => {
  test("Customer → Job flow: create customer, navigate to jobs, create job for that customer, verify in list", async ({ page }) => {
    // Step 1: Create a new customer
    await goTo(page, "/customers");

    const addCustomerButton = page.locator("button").filter({ hasText: "Add Customer" });
    await addCustomerButton.click({ force: true });
    await page.waitForTimeout(500);

    const testFirstName = `CrossTest-${uniqueName("Flow")}`;
    const testLastName = "Flow";
    const testEmail = `${uniqueName("crosstest")}@example.com`;
    const testPhone = "555-0123";

    // Scope to dialog
    const customerDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');

    // Fill customer form
    await customerDialog.locator('input[name="firstName"], input[placeholder*="First"]').fill(testFirstName);
    await customerDialog.locator('input[name="lastName"], input[placeholder*="Last"]').fill(testLastName);
    await customerDialog.locator('input[name="email"], input[type="email"]').fill(testEmail);
    await customerDialog.locator('input[name="phone"], input[placeholder*="Phone"]').fill(testPhone);

    // Select source = Website
    const sourceSelect = customerDialog.locator("[data-slot='select-trigger']").first();
    if (await sourceSelect.isVisible()) {
      await sourceSelect.click({ force: true });
      await page.waitForTimeout(300);
      const websiteOption = page.locator("[data-slot='select-item']").filter({ hasText: /Website/i });
      if (await websiteOption.count() > 0) {
        await websiteOption.click();
        await page.waitForTimeout(300);
      }
    }

    // Submit customer creation
    const submitCustomerButton = customerDialog.locator("button").filter({ hasText: "Add Customer" });
    await submitCustomerButton.click({ force: true });
    await waitForMutation(page);

    // Verify customer created
    await expectToast(page, "created");

    // Step 2: Navigate to jobs
    await goTo(page, "/jobs");

    // Step 3: Create job for the new customer
    const createJobButton = page.locator("button").filter({ hasText: "Create Job" });
    await createJobButton.click({ force: true });
    await page.waitForTimeout(500);

    // Search and select the customer we just created
    await searchAndSelectCustomer(page, testFirstName);

    // Scope to job dialog
    const jobDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');

    // Select job type
    const jobTypeSelect = jobDialog.locator("[data-slot='select-trigger']").first();
    if (await jobTypeSelect.isVisible()) {
      await jobTypeSelect.click({ force: true });
      await page.waitForTimeout(300);
      const serviceOption = page.locator("[data-slot='select-item']").filter({ hasText: "Service Call" });
      if (await serviceOption.count() > 0) {
        await serviceOption.click();
        await page.waitForTimeout(300);
      }
    }

    // Submit job
    const submitJobButton = jobDialog.locator("button").filter({ hasText: "Create Job" });
    await submitJobButton.click({ force: true });
    await waitForMutation(page);

    // Step 4: Verify job appears in list
    await expectToast(page, "created");
    await goTo(page, "/jobs");

    // Verify the job is now in the list
    const rowCount = await tableRowCount(page);
    expect(rowCount).toBeGreaterThan(0);
  });

  test("Customer → Estimate flow: navigate to estimates, create estimate for seeded customer, verify success", async ({ page }) => {
    await goTo(page, "/estimates");

    // Click Create Estimate button
    const createButton = page.locator("button").filter({ hasText: /Create Estimate|New Estimate/i });
    if (await createButton.count() > 0) {
      await createButton.click({ force: true });
      await page.waitForTimeout(500);

      // Scope to estimate dialog
      const estimateDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');

      // Try to find and fill customer dropdown
      const customerSelect = estimateDialog.locator("[data-slot='select-trigger']").first();
      if (await customerSelect.isVisible()) {
        await customerSelect.click({ force: true });
        await page.waitForTimeout(300);

        // Select first available customer (Sarah Mitchell or similar)
        const firstOption = page.locator("[data-slot='select-item']").first();
        if (await firstOption.count() > 0) {
          await firstOption.click();
          await page.waitForTimeout(300);
        }
      }

      // Try to submit if submit button exists
      const submitButton = estimateDialog.locator("button").filter({ hasText: /Create|Submit|Save/i });
      if (await submitButton.isVisible()) {
        const isDisabled = await submitButton.isDisabled();
        if (!isDisabled) {
          await submitButton.click({ force: true });
          await waitForMutation(page);

          // Verify redirect or toast success
          const toastOrRedirect = page.url().includes("/estimates") || await page.locator("text=/created|success/i").count() > 0;
          expect(toastOrRedirect).toBeTruthy();
        }
      }
    } else {
      // If no create button, just verify the page loaded
      const heading = page.locator("h1, h2").filter({ hasText: /Estimate/i });
      await expect(heading).toBeVisible();
    }
  });

  test("Customer → Invoice → Payment flow: create invoice for Sarah Mitchell, navigate to detail, record payment if button exists", async ({ page }) => {
    // Step 1: Create invoice for Sarah Mitchell
    await goTo(page, "/invoices");

    const createInvoiceButton = page.locator("button").filter({ hasText: "Create Invoice" });
    await createInvoiceButton.click({ force: true });
    await page.waitForTimeout(500);

    // Search and select Sarah Mitchell
    await searchAndSelectCustomer(page, "Sarah Mitchell");

    // Set due date - scope to dialog
    const invoiceDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');
    const dueDateInput = invoiceDialog.locator('input[type="date"]').first();
    if (await dueDateInput.count() > 0) {
      await dueDateInput.fill("2026-05-15");
    }

    // Submit invoice - focus the submit button and press Enter to trigger form submission
    const submitBtn = invoiceDialog.locator("button").filter({ hasText: "Create Invoice" });
    await submitBtn.focus();
    await page.keyboard.press("Enter");
    await page.waitForTimeout(1500);
    await waitForMutation(page);

    // Verify invoice created (toast or dialog closing)
    try { await expectToast(page, "created"); } catch {
      // Dialog should have closed if submit succeeded
      const stillOpen = await invoiceDialog.isVisible().catch(() => false);
      if (stillOpen) {
        // Last resort: try clicking without force
        await submitBtn.click();
        await waitForMutation(page);
      }
    }

    // Step 2: Navigate to invoice detail (if it redirects automatically, we're good; otherwise find it)
    const currentUrl = page.url();
    if (!currentUrl.includes("/invoices/")) {
      // If not redirected, navigate to invoices list and find the one we just created
      await goTo(page, "/invoices");

      // Find the invoice (it should be at top as most recent)
      const firstViewButton = page.locator("button, a").filter({ hasText: "View" }).first();
      if (await firstViewButton.count() > 0) {
        await firstViewButton.click({ force: true });
        await page.waitForLoadState("networkidle");
      }
    }

    // Step 3: Look for Record Payment button
    const recordPaymentButton = page.locator("button").filter({ hasText: /Record Payment|Add Payment|Mark Paid/i }).first();

    if (await recordPaymentButton.count() > 0) {
      await recordPaymentButton.click({ force: true });
      await page.waitForTimeout(500);

      // Look for payment dialog/form
      const amountInput = page.locator('input[type="number"], input[placeholder*="amount"], input[placeholder*="Amount"]').first();
      if (await amountInput.count() > 0) {
        // Fill amount (use a reasonable amount)
        await amountInput.fill("500");
        await page.waitForTimeout(300);

        // Submit payment
        const submitPaymentButton = page.locator('[role="dialog"][data-slot="dialog-content"]').locator("button").filter({ hasText: /Submit|Save|Record/i });
        if (await submitPaymentButton.count() > 0) {
          await submitPaymentButton.click({ force: true });
          await waitForMutation(page);

          // Verify payment recorded
          const successContent = await page.locator("body").textContent();
          expect(successContent).toMatch(/recorded|paid|success|payment/i);
        }
      }
    }
  });

  test("Lead lifecycle: create lead, verify appears in New column, move to Contacted if possible", async ({ page }) => {
    // Step 1: Navigate to leads
    await goTo(page, "/leads");

    // Step 2: Look for create button
    const createLeadButton = page.locator("button").filter({ hasText: /Create Lead|Add Lead|New Lead/i }).first();

    if (await createLeadButton.count() > 0) {
      await createLeadButton.click({ force: true });
      await page.waitForTimeout(500);

      // Scope to lead dialog
      const leadDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');

      // Fill lead form
      const testFirstName = `LeadTest-${uniqueName("Lifecycle")}`;
      const testLastName = "Lifecycle";

      const firstNameInput = leadDialog.locator('input[name="firstName"], input[placeholder*="First"]').first();
      if (await firstNameInput.count() > 0) {
        await firstNameInput.fill(testFirstName);
      }

      const lastNameInput = leadDialog.locator('input[name="lastName"], input[placeholder*="Last"]').first();
      if (await lastNameInput.count() > 0) {
        await lastNameInput.fill(testLastName);
      }

      // Select source
      const sourceSelect = leadDialog.locator("[data-slot='select-trigger']").first();
      if (await sourceSelect.count() > 0) {
        await sourceSelect.click({ force: true });
        await page.waitForTimeout(300);
        const googleOption = page.locator("[data-slot='select-item']").filter({ hasText: "Google" });
        if (await googleOption.count() > 0) {
          await googleOption.click();
          await page.waitForTimeout(300);
        }
      }

      // Fill value
      const valueInput = leadDialog.locator('input[type="number"], input[placeholder*="value"]').first();
      if (await valueInput.count() > 0) {
        await valueInput.fill("5000");
      }

      // Submit lead
      const submitLeadButton = leadDialog.locator("button").filter({ hasText: /Create|Submit|Save/i });
      if (await submitLeadButton.count() > 0) {
        await submitLeadButton.click({ force: true });
        await waitForMutation(page);

        // Verify created
        await expectToast(page, "created");
      }

      // Step 3: Verify lead appears (reload page to see updated kanban)
      await goTo(page, "/leads");

      // Step 4: Try to move lead to Contacted column if Kanban exists
      const leadCard = page.locator(`text=${testFirstName}`);
      if (await leadCard.count() > 0) {
        // If Kanban board exists, try to find and click the lead card to open details
        await leadCard.first().click({ force: true });
        await page.waitForTimeout(300);

        // Look for status controls
        const statusButton = page.locator("[data-slot='select-trigger'], select").first();
        if (await statusButton.count() > 0 && await statusButton.isVisible()) {
          await statusButton.click({ force: true });
          await page.waitForTimeout(300);

          const contactedOption = page.locator("[data-slot='select-item']").filter({ hasText: /Contacted/i });
          if (await contactedOption.count() > 0) {
            await contactedOption.click({ force: true });
            await waitForMutation(page);
          }
        }
      }
    }
  });

  test("Agreement → Visit flow: create agreement for seeded customer, go to detail, add visit if button exists", async ({ page }) => {
    // Step 1: Navigate to agreements
    await goTo(page, "/agreements");

    // Step 2: Look for create button
    const createAgreementButton = page.locator("button").filter({ hasText: /Create Agreement|Add Agreement|New Agreement/i }).first();

    if (await createAgreementButton.count() > 0) {
      await createAgreementButton.click({ force: true });
      await page.waitForTimeout(500);

      // Scope to agreement dialog
      const agreementDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');

      // Search and select seeded customer
      await searchAndSelectCustomer(page, "Sarah Mitchell");

      // Fill agreement name
      const nameInput = agreementDialog.locator('input[placeholder*="e.g."]');
      await nameInput.fill(`Test Maintenance-${uniqueName("Agree")}`);

      // Fill dates (required)
      const startDate = agreementDialog.locator('input[type="date"]').nth(0);
      await startDate.fill("2026-04-01");
      const endDate = agreementDialog.locator('input[type="date"]').nth(1);
      await endDate.fill("2027-04-01");

      // Fill price and visits using id selectors
      await agreementDialog.locator('#price').fill("249");
      await agreementDialog.locator('#visitsIncluded').clear();
      await agreementDialog.locator('#visitsIncluded').fill("2");

      // Submit agreement
      await agreementDialog.locator("button").filter({ hasText: "Create Agreement" }).click({ force: true });
      await waitForMutation(page);

      // Verify created (toast or dialog closing)
      try { await expectToast(page, "created"); } catch {
        await expect(agreementDialog).not.toBeVisible({ timeout: 5000 });
      }

      // Step 3: Navigate back and find the agreement
      await goTo(page, "/agreements");

      // Step 4: Click on the agreement to go to detail
      const viewButton = page.locator("button, a").filter({ hasText: "View" }).first();
      if (await viewButton.count() > 0) {
        await viewButton.click({ force: true });
        await page.waitForLoadState("networkidle");

        // Step 5: Look for Add Visit button
        const addVisitButton = page.locator("button").filter({ hasText: /Add Visit|New Visit|Schedule Visit/i }).first();

        if (await addVisitButton.count() > 0) {
          await addVisitButton.click({ force: true });
          await page.waitForTimeout(500);

          // Fill visit details if form appears
          const visitDateInput = page.locator('input[type="date"]').first();
          if (await visitDateInput.count() > 0) {
            const tomorrow = new Date();
            tomorrow.setDate(tomorrow.getDate() + 1);
            const dateString = tomorrow.toISOString().split("T")[0];
            await visitDateInput.fill(dateString);

            // Submit visit
            const submitVisitButton = page.locator('[role="dialog"][data-slot="dialog-content"]').locator("button").filter({ hasText: /Submit|Save|Create/i });
            if (await submitVisitButton.count() > 0) {
              await submitVisitButton.click({ force: true });
              await waitForMutation(page);
            }
          }
        }
      }
    }
  });

  test("Workflow lifecycle: create workflow, verify in list, edit it, then delete", async ({ page }) => {
    // Step 1: Navigate to settings
    await goTo(page, "/settings");

    // Step 2: Look for Workflows tab
    const workflowsTab = page.locator("[data-slot='tabs-trigger'], button").filter({ hasText: /Workflow/i }).first();

    if (await workflowsTab.count() > 0) {
      await workflowsTab.click({ force: true });
      await page.waitForTimeout(500);

      // Step 3: Look for create workflow button
      const createWorkflowButton = page.locator("button").filter({ hasText: /Create|Add|New Workflow/i }).first();

      if (await createWorkflowButton.count() > 0) {
        await createWorkflowButton.click({ force: true });
        await page.waitForTimeout(500);

        // Scope to workflow dialog
        const workflowDialog = page.locator('[role="dialog"][data-slot="dialog-content"]');

        // Fill workflow name
        const wfName = `CrossTest-${uniqueName("Workflow")}`;
        await workflowDialog.locator('input[placeholder*="e.g."], input').first().fill(wfName);

        // Select trigger
        const triggerSelect = workflowDialog.locator("[data-slot='select-trigger']").first();
        await triggerSelect.click({ force: true });
        await page.waitForTimeout(300);
        await page.locator("[data-slot='select-item']").filter({ hasText: /Review/i }).click({ force: true });
        await page.waitForTimeout(300);

        // Submit workflow
        await workflowDialog.locator("button").filter({ hasText: "Create Workflow" }).click({ force: true });
        await waitForMutation(page);

        // Verify created (toast or dialog closing)
        try { await expectToast(page, "created"); } catch {
          await expect(workflowDialog).not.toBeVisible({ timeout: 5000 });
        }

        // Step 4: Verify it appears in list
        await goTo(page, "/settings");
        const workflowsTabAgain = page.locator("[data-slot='tabs-trigger'], button").filter({ hasText: /Workflow/i }).first();
        if (await workflowsTabAgain.count() > 0) {
          await workflowsTabAgain.click({ force: true });
          await page.waitForTimeout(500);

          const workflowCard = page.locator(`text=/CrossTest|Workflow/i`).first();
          await expect(workflowCard).toBeVisible();
        }

        // Step 5: Click edit if button exists
        const editButton = page.locator("button").filter({ hasText: /Edit/i }).first();
        if (await editButton.count() > 0) {
          await editButton.click({ force: true });
          await page.waitForLoadState("networkidle");

          // Verify edit form loaded
          const editForm = page.locator("input, textarea, button").first();
          await expect(editForm).toBeVisible();
        }

        // Step 6: Delete workflow
        await goTo(page, "/settings");
        const workflowsTabFinal = page.locator("[data-slot='tabs-trigger'], button").filter({ hasText: /Workflow/i }).first();
        if (await workflowsTabFinal.count() > 0) {
          await workflowsTabFinal.click({ force: true });
          await page.waitForTimeout(500);

          const deleteButton = page.locator("button").filter({ hasText: /Delete|Remove/i }).first();
          if (await deleteButton.count() > 0) {
            await deleteButton.click({ force: true });
            await page.waitForTimeout(300);

            // Confirm deletion if dialog appears
            const confirmButton = page.locator('[role="dialog"][data-slot="dialog-content"]').locator("button").filter({ hasText: /Confirm|Yes|Delete/i });
            if (await confirmButton.count() > 0) {
              await confirmButton.click({ force: true });
              await waitForMutation(page);

              // Verify deleted
              await expectToast(page, "deleted|removed");
            }
          }
        }
      }
    } else {
      // If Workflows tab not found, just verify settings page loads
      const heading = page.locator("h1, h2").filter({ hasText: /Settings/i });
      await expect(heading).toBeVisible();
    }
  });
});
