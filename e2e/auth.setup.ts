import { test as setup, expect } from "@playwright/test";

const CLERK_USER_ID = process.env.E2E_CLERK_USER_ID ?? "";

setup("authenticate via Clerk sign-in token", async ({ page }) => {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) throw new Error("CLERK_SECRET_KEY not found in env");

  // Create sign-in token via Clerk Backend API
  const response = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id: CLERK_USER_ID }),
  });

  if (!response.ok) {
    const err = await response.text();
    throw new Error(`Clerk API error (${response.status}): ${err}`);
  }

  const data = await response.json();
  const ticket = data.token;
  if (!ticket) throw new Error("No token in Clerk response");

  // Navigate to sign-in and wait for Clerk JS to load
  await page.goto("/sign-in", { timeout: 15000 });
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => (window as any).Clerk !== undefined, { timeout: 10000 });
  await page.waitForFunction(() => (window as any).Clerk?.loaded === true, { timeout: 10000 });

  // Sign in with the ticket
  await page.evaluate(async (ticketVal: string) => {
    const clerk = (window as any).Clerk;
    const result = await clerk.client.signIn.create({
      strategy: "ticket",
      ticket: ticketVal,
    });
    await clerk.setActive({ session: result.createdSessionId });
  }, ticket);

  await page.waitForTimeout(2000);

  // Navigate to dashboard to confirm auth
  await page.goto("/dashboard", { timeout: 15000 });
  await page.waitForLoadState("networkidle");
  expect(page.url()).toContain("/dashboard");

  // Save auth state for all tests
  await page.context().storageState({ path: "./e2e/.auth/user.json" });
});
