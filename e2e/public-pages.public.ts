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

/**
 * Request-level access checks. They read status codes and redirect headers only, so they
 * need no browser. A 307 to /sign-in means the proxy treated the route as protected.
 */
test.describe("Public access rules without sign-in", () => {
  const encodeInput = (payload: unknown) => encodeURIComponent(JSON.stringify(payload));

  test("customer estimate and payment pages are served to anonymous visitors", async ({ request }) => {
    for (const path of ["/estimate/not-a-real-token", "/pay/not-a-real-token"]) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(200);
    }
  });

  test("staff pages and PDF routes redirect anonymous visitors to sign-in", async ({ request }) => {
    const protectedPaths = [
      "/dashboard",
      "/estimates",
      "/invoices",
      "/api/pdf/estimate/not-a-real-id",
      "/api/pdf/invoice/not-a-real-id",
    ];
    for (const path of protectedPaths) {
      const response = await request.get(path, { maxRedirects: 0 });
      expect(response.status(), path).toBe(307);
      expect(response.headers()["location"], path).toContain("/sign-in");
    }
  });

  test("staff tRPC procedures redirect, including when batched with public ones", async ({ request }) => {
    const single = await request.get(
      `/api/trpc/invoice.recordPayment?batch=1&input=${encodeInput({ "0": { json: {} } })}`,
      { maxRedirects: 0 }
    );
    expect(single.status()).toBe(307);

    const mixed = await request.get(
      `/api/trpc/estimate.list,estimate.getByToken?batch=1&input=${encodeInput({
        "0": { json: {} },
        "1": { json: { token: "not-a-real-token" } },
      })}`,
      { maxRedirects: 0 }
    );
    expect(mixed.status()).toBe(307);
    expect(mixed.headers()["location"]).toContain("/sign-in");
  });

  test("public token procedures are not redirected", async ({ request }) => {
    const single = await request.get(
      `/api/trpc/estimate.getByToken?input=${encodeInput({ json: { token: "not-a-real-token" } })}`,
      { maxRedirects: 0 }
    );
    expect(single.status()).not.toBe(307);

    const batch = await request.get(
      `/api/trpc/estimate.getByToken,invoice.getByToken?batch=1&input=${encodeInput({
        "0": { json: { token: "not-a-real-token" } },
        "1": { json: { token: "not-a-real-token" } },
      })}`,
      { maxRedirects: 0 }
    );
    expect(batch.status()).not.toBe(307);
  });
});
