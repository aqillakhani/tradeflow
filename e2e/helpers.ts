import { expect, type Page } from "@playwright/test";

const CLERK_USER_ID = process.env.E2E_CLERK_USER_ID ?? "";

/** Re-authenticate via Clerk sign-in token if session expired */
async function ensureAuth(page: Page) {
  // Check if we got redirected to sign-in
  if (page.url().includes("/sign-in")) {
    const secretKey = process.env.CLERK_SECRET_KEY;
    if (!secretKey) throw new Error("CLERK_SECRET_KEY not set — cannot re-auth");

    const response = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ user_id: CLERK_USER_ID }),
    });
    const data = await response.json();
    const ticket = data.token;

    await page.waitForFunction(() => (window as any).Clerk?.loaded === true, { timeout: 10000 });

    await page.evaluate(async (ticketVal: string) => {
      const clerk = (window as any).Clerk;
      const result = await clerk.client.signIn.create({ strategy: "ticket", ticket: ticketVal });
      await clerk.setActive({ session: result.createdSessionId });
    }, ticket);

    await page.waitForTimeout(1500);
  }
}

/** Navigate to a page and wait for load, re-auth if needed */
export async function goTo(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  // Only re-auth if we got redirected to sign-in
  if (page.url().includes("/sign-in")) {
    await ensureAuth(page);
    await page.goto(path);
    await page.waitForLoadState("networkidle");
  }
}

/** Wait for a toast message to appear */
export async function expectToast(page: Page, text: string) {
  const toast = page.locator(`[data-sonner-toast]`).filter({ hasText: text }).first();
  await expect(toast).toBeVisible({ timeout: 8000 });
}

/** Open a Shadcn Select (Base UI) and pick a value by visible label */
export async function selectOption(page: Page, triggerSelector: string, optionText: string) {
  await page.locator(triggerSelector).click({ force: true });
  await page.waitForTimeout(300);
  await page.locator(`[data-slot="select-item"]`).filter({ hasText: optionText }).click();
  await page.waitForTimeout(200);
}

/** Fill a customer search autocomplete and pick the first match */
export async function searchAndSelectCustomer(page: Page, searchText: string) {
  const input = page.locator('input[placeholder*="Search customers"]');
  // Search by first name only — the API searches firstName/lastName separately via `contains`
  const searchTerm = searchText.split(" ")[0];
  await input.clear();
  await input.fill(searchTerm);
  await page.waitForTimeout(1200);

  // Results are plain <button> elements in a dropdown div
  const resultButton = page.locator("button").filter({ hasText: searchText });
  await resultButton.first().waitFor({ state: "visible", timeout: 8000 });
  await resultButton.first().click();
  await page.waitForTimeout(300);
}

/** Get count of table body rows */
export async function tableRowCount(page: Page): Promise<number> {
  return page.locator("tbody tr").count();
}

/** Click a button by text (force to bypass dialog overlay interception) */
export async function clickButton(page: Page, text: string) {
  await page.locator("button").filter({ hasText: text }).first().click({ force: true });
}

/** Generate a unique name for test data */
export function uniqueName(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}`;
}

/** Wait for page to settle after a mutation */
export async function waitForMutation(page: Page) {
  await page.waitForTimeout(500);
  await page.waitForLoadState("networkidle");
}

/** Expect an app dialog/modal to be visible */
export async function expectDialog(page: Page, title?: string) {
  const dialog = page.locator('[role="dialog"][data-slot="dialog-content"]');
  await expect(dialog).toBeVisible({ timeout: 5000 });
  if (title) {
    await expect(dialog).toContainText(title);
  }
  return dialog;
}

/** Close the currently open dialog */
export async function closeDialog(page: Page) {
  await page.locator('[role="dialog"] button:has-text("Cancel")').click();
  await page.waitForTimeout(300);
}
