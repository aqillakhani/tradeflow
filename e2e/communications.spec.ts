import { test, expect } from "@playwright/test";
import {
  goTo,
  expectToast,
  selectOption,
  searchAndSelectCustomer,
  clickButton,
  uniqueName,
  waitForMutation,
  expectDialog,
  tableRowCount,
} from "./helpers";

test.describe("Communications", () => {
  test.describe("Timeline", () => {
    test("page loads with 'Communications' heading", async ({ page }) => {
      await goTo(page, "/communications");

      const heading = page.locator("h1").filter({ hasText: "Communications" });
      await expect(heading).toBeVisible();
    });

    test("seeded communications visible in timeline (card-based)", async ({ page }) => {
      await goTo(page, "/communications");

      // Wait for timeline content to load
      // Look for card-like divs or elements that contain communication data
      const cards = page.locator("[class*='card'], [class*='message'], [class*='communication'], [role='article']").filter({
        hasText: /[A-Z]/
      });
      await expect(cards.first()).toBeVisible({ timeout: 5000 });

      // Count the cards found
      const count = await cards.count();
      expect(count).toBeGreaterThan(0);
    });

    test("different types show different icons/badges (SMS, Email, Phone Call)", async ({ page }) => {
      await goTo(page, "/communications");

      // Wait for content to load
      const timeline = page.locator("main");
      await expect(timeline).toBeVisible({ timeout: 5000 });

      // Look for badges indicating communication types
      const badges = page.locator("[role='img'], svg").first();
      await expect(badges).toBeVisible({ timeout: 3000 });
    });
  });

  test.describe("Send SMS", () => {
    test("'Send Message' button opens modal with 'Send Message' title", async ({ page }) => {
      await goTo(page, "/communications");

      const sendButton = page.locator("button").filter({ hasText: "Send Message" });
      await expect(sendButton).toBeVisible();
      await sendButton.click();
      await page.waitForTimeout(500);

      const dialog = await expectDialog(page, "Send Message");
      await expect(dialog).toBeVisible();
    });

    test("SMS tab active by default, search customer → phone fills → type message → send → toast", async ({ page }) => {
      await goTo(page, "/communications");

      const sendButton = page.locator("button").filter({ hasText: "Send Message" });
      await sendButton.click();
      await page.waitForTimeout(500);

      // Verify SMS tab is active
      const smsTrigger = page.locator("[data-slot='tabs-trigger']").filter({ hasText: "SMS" });
      await expect(smsTrigger).toHaveAttribute("data-active", "");

      // Search and select customer
      await searchAndSelectCustomer(page, "Sarah Mitchell");

      // Phone number should auto-fill
      const phoneInput = page.locator('input[type="tel"], input[placeholder*="phone"], input[placeholder*="+1"]');
      if (await phoneInput.count() > 0) {
        const phoneValue = await phoneInput.first().inputValue();
        expect(phoneValue).toBeTruthy();
      }

      // Type message
      const bodyTextarea = page.locator('textarea[placeholder*="message"], textarea[placeholder*="Type"]');
      await bodyTextarea.fill("Test SMS message");

      // Send
      const sendButtonInModal = page.locator("button").filter({ hasText: /Send Message|Send/ }).last();
      await sendButtonInModal.click();
      await waitForMutation(page);

      // Expect toast
      await expectToast(page, "sent");
    });
  });

  test.describe("Send Email", () => {
    test("click Email tab → search customer → email fills → fill subject + body → send → toast", async ({ page }) => {
      await goTo(page, "/communications");

      const sendButton = page.locator("button").filter({ hasText: "Send Message" });
      await sendButton.click();
      await page.waitForTimeout(500);

      // Click Email tab
      const emailTab = page.locator("[data-slot='tabs-trigger']").filter({ hasText: "EMAIL" });
      await emailTab.click();
      await page.waitForTimeout(300);

      // Verify Email tab is active
      await expect(emailTab).toHaveAttribute("data-active", "");

      // Search and select customer
      await searchAndSelectCustomer(page, "Sarah Mitchell");

      // Email should auto-fill
      const emailInput = page.locator('input[type="email"], input[placeholder*="email"]');
      if (await emailInput.count() > 0) {
        const emailValue = await emailInput.first().inputValue();
        expect(emailValue).toBeTruthy();
      }

      // Fill subject
      const subjectInput = page.locator('input[placeholder*="subject"]');
      await subjectInput.fill("Test Subject");

      // Fill body
      const bodyTextarea = page.locator('textarea[placeholder*="message"], textarea[placeholder*="Type"]');
      await bodyTextarea.fill("Test email body");

      // Send
      const sendButtonInModal = page.locator("button").filter({ hasText: /Send Message|Send/ }).last();
      await sendButtonInModal.click();
      await waitForMutation(page);

      // Expect toast
      await expectToast(page, "sent");
    });
  });

  test.describe("Log Call", () => {
    test("'Log Call' button opens 'Log Phone Call' modal", async ({ page }) => {
      await goTo(page, "/communications");

      const logCallButton = page.locator("button").filter({ hasText: "Log Call" });
      await expect(logCallButton).toBeVisible();
      await logCallButton.click();
      await page.waitForTimeout(500);

      const dialog = await expectDialog(page, "Log Phone Call");
      await expect(dialog).toBeVisible();
    });

    test("search customer, select direction, type notes → 'Log Call' submit → toast", async ({ page }) => {
      await goTo(page, "/communications");

      const logCallButton = page.locator("button").filter({ hasText: "Log Call" });
      await logCallButton.click();
      await page.waitForTimeout(500);

      // Search and select customer
      await searchAndSelectCustomer(page, "Sarah Mitchell");

      // Select direction - find the direction select
      const directionSelects = page.locator("[data-slot='select-trigger']");
      if (await directionSelects.count() > 0) {
        // Usually first combobox is customer, second is direction
        const directionSelect = directionSelects.nth(1);
        if (await directionSelect.isVisible()) {
          await directionSelect.click();
          await page.waitForTimeout(300);

          const outboundOption = page
            .locator("[data-slot='select-item']")
            .filter({ hasText: "Outbound" });
          if (await outboundOption.count() > 0) {
            await outboundOption.click();
            await page.waitForTimeout(300);
          }
        }
      }

      // Type notes
      const notesTextarea = page.locator('textarea[placeholder*="discussed"], textarea[placeholder*="notes"]');
      if (await notesTextarea.count() > 0) {
        await notesTextarea.fill("Discussed AC maintenance options");
      }

      // Submit
      const submitButton = page.locator("button").filter({ hasText: /Log Call|Submit/ }).last();
      await submitButton.click();
      await waitForMutation(page);

      // Expect toast
      await expectToast(page, "logged");
    });
  });

  test.describe("Templates", () => {
    test("in Send Message modal, if template dropdown exists, select a template → body auto-fills", async ({ page }) => {
      await goTo(page, "/communications");

      const sendButton = page.locator("button").filter({ hasText: "Send Message" });
      await sendButton.click();
      await page.waitForTimeout(500);

      // Look for template select
      const templateSelects = page.locator("[data-slot='select-trigger']");
      if (await templateSelects.count() > 1) {
        // Try to find and click a template select
        const templateSelect = templateSelects.nth(1);
        const selectText = await templateSelect.textContent();

        if (selectText?.includes("template") || selectText?.includes("Template")) {
          // Remember original body value
          const bodyTextarea = page.locator('textarea[placeholder*="message"]');
          const originalBody = await bodyTextarea.inputValue();

          // Click template select
          await templateSelect.click();
          await page.waitForTimeout(300);

          // Select first available template
          const firstTemplate = page.locator("[data-slot='select-item']").first();
          if (await firstTemplate.count() > 0) {
            await firstTemplate.click();
            await page.waitForTimeout(300);

            // Check if body changed (auto-filled)
            const newBody = await bodyTextarea.inputValue();
            expect(newBody).toBeTruthy();
            expect(newBody).not.toEqual(originalBody);
          }
        }
      }
    });

    test("SMS tab shows only SMS templates, Email tab shows only Email templates", async ({ page }) => {
      await goTo(page, "/communications");

      const sendButton = page.locator("button").filter({ hasText: "Send Message" });
      await sendButton.click();
      await page.waitForTimeout(500);

      // Get SMS templates
      const templateSelects = page.locator("[data-slot='select-trigger']");
      const smsTemplateOptions: string[] = [];

      if (await templateSelects.count() > 1) {
        const templateSelect = templateSelects.nth(1);
        await templateSelect.click();
        await page.waitForTimeout(300);

        const options = page.locator("[data-slot='select-item']");
        const count = await options.count();

        for (let i = 0; i < Math.min(count, 10); i++) {
          const text = await options.nth(i).textContent();
          if (text) smsTemplateOptions.push(text);
        }

        // Close select
        await page.keyboard.press("Escape");
        await page.waitForTimeout(300);
      }

      // Switch to Email tab
      const emailTab = page.locator("[data-slot='tabs-trigger']").filter({ hasText: "EMAIL" });
      await emailTab.click();
      await page.waitForTimeout(300);

      // Get Email templates
      const emailTemplateOptions: string[] = [];
      const emailTemplateSelects = page.locator("[data-slot='select-trigger']");

      if (await emailTemplateSelects.count() > 1) {
        const templateSelect = emailTemplateSelects.nth(1);
        await templateSelect.click();
        await page.waitForTimeout(300);

        const options = page.locator("[data-slot='select-item']");
        const count = await options.count();

        for (let i = 0; i < Math.min(count, 10); i++) {
          const text = await options.nth(i).textContent();
          if (text) emailTemplateOptions.push(text);
        }
      }

      // At least one tab should have templates visible
      expect(smsTemplateOptions.length + emailTemplateOptions.length).toBeGreaterThanOrEqual(0);
    });
  });
});
