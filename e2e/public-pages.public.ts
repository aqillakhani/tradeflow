/**
 * Public pages tests — no auth required.
 * Tests the estimate and payment public pages.
 */
import { test, expect } from "@playwright/test";

test.describe("Public Estimate Page", () => {
  test("invalid token shows error", async ({ page }) => {
    await page.goto("/estimate/invalid-token-123");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);

    // Should show "not found" message
    const body = await page.textContent("body");
    expect(body).toMatch(/not found|error|invalid/i);
  });

  test("estimate page renders layout without token data", async ({ page }) => {
    await page.goto("/estimate/test-token");
    await page.waitForLoadState("networkidle");

    // Page should load without crashing
    expect(await page.title()).toBeTruthy();
  });
});

test.describe("Public Payment Page", () => {
  test("invalid token shows error", async ({ page }) => {
    await page.goto("/pay/invalid-token-123");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);

    const body = await page.textContent("body");
    expect(body).toMatch(/not found|error|invalid/i);
  });

  test("payment page renders layout without token data", async ({ page }) => {
    await page.goto("/pay/test-token");
    await page.waitForLoadState("networkidle");

    expect(await page.title()).toBeTruthy();
  });
});

test.describe("Auth Pages", () => {
  test("sign-in page loads", async ({ page }) => {
    await page.goto("/sign-in");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);

    // Clerk sign-in component should render
    expect(await page.title()).toBeTruthy();
  });

  test("sign-up page loads", async ({ page }) => {
    await page.goto("/sign-up");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(2000);

    expect(await page.title()).toBeTruthy();
  });

  test("root page redirects", async ({ page }) => {
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    await page.waitForTimeout(3000);

    // Should redirect to sign-in or dashboard
    const url = page.url();
    expect(url).toMatch(/sign-in|dashboard/);
  });
});
