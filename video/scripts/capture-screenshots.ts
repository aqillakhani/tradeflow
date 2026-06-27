import { chromium } from "playwright";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config({ path: path.join(__dirname, "../../.env.local") });

const BASE_URL = "http://localhost:3000";
const CLERK_USER_ID = process.env.E2E_CLERK_USER_ID ?? "";
const secretKey = process.env.CLERK_SECRET_KEY;
const SCREENSHOTS_DIR = path.join(__dirname, "../public/screenshots");

// Ensure screenshots directory exists
if (!fs.existsSync(SCREENSHOTS_DIR)) {
  fs.mkdirSync(SCREENSHOTS_DIR, { recursive: true });
}

interface ScreenshotTask {
  name: string;
  filename: string;
  viewport: { width: number; height: number };
  setup: (page: any) => Promise<void>;
}

const tasks: ScreenshotTask[] = [
  {
    name: "Dashboard",
    filename: "dashboard.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
      await page.waitForTimeout(3000);
    },
  },
  {
    name: "Dispatch",
    filename: "dispatch.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/dispatch`, { waitUntil: "networkidle" });
      await page.waitForTimeout(5000);
    },
  },
  {
    name: "Jobs",
    filename: "jobs.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/jobs`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Job Detail",
    filename: "job-detail.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/jobs`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
      // Click first table row
      const firstRow = await page.$("table tbody tr");
      if (firstRow) {
        await firstRow.click();
        await page.waitForTimeout(2000);
      }
    },
  },
  {
    name: "Customers",
    filename: "customers.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/customers`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Customer Detail",
    filename: "customer-detail.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/customers`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
      // Click first row
      const firstRow = await page.$("table tbody tr");
      if (firstRow) {
        await firstRow.click();
        await page.waitForTimeout(2000);
      }
    },
  },
  {
    name: "Estimates",
    filename: "estimates.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/estimates`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Estimate Detail",
    filename: "estimate-detail.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/estimates`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
      // Click first row
      const firstRow = await page.$("table tbody tr");
      if (firstRow) {
        await firstRow.click();
        await page.waitForTimeout(2000);
        // Scroll down slightly to show tiers
        await page.evaluate(() => {
          window.scrollBy(0, 200);
        });
        await page.waitForTimeout(500);
      }
    },
  },
  {
    name: "Invoices",
    filename: "invoices.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/invoices`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Invoice Detail",
    filename: "invoice-detail.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/invoices`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
      // Click first row
      const firstRow = await page.$("table tbody tr");
      if (firstRow) {
        await firstRow.click();
        await page.waitForTimeout(2000);
      }
    },
  },
  {
    name: "Leads",
    filename: "leads.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/leads`, { waitUntil: "networkidle" });
      await page.waitForTimeout(3000);
    },
  },
  {
    name: "Agreements",
    filename: "agreements.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/agreements`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Communications",
    filename: "communications.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/communications`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Pricebook",
    filename: "pricebook.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/pricebook`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Reports",
    filename: "reports.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/reports`, { waitUntil: "networkidle" });
      await page.waitForTimeout(4000);
    },
  },
  {
    name: "Reports Scrolled",
    filename: "reports-scrolled.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/reports`, { waitUntil: "networkidle" });
      await page.waitForTimeout(4000);
      // Scroll down to show more charts
      await page.evaluate(() => {
        window.scrollBy(0, 400);
      });
      await page.waitForTimeout(500);
    },
  },
  {
    name: "Settings",
    filename: "settings.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/settings`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Users",
    filename: "users.png",
    viewport: { width: 1920, height: 1080 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/users`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Mobile Dashboard",
    filename: "mobile-dashboard.png",
    viewport: { width: 390, height: 844 },
    setup: async (page) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
  {
    name: "Mobile Dispatch",
    filename: "mobile-dispatch.png",
    viewport: { width: 390, height: 844 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/dispatch`, { waitUntil: "networkidle" });
      await page.waitForTimeout(3000);
    },
  },
  {
    name: "Mobile Leads",
    filename: "mobile-leads.png",
    viewport: { width: 390, height: 844 },
    setup: async (page) => {
      await page.goto(`${BASE_URL}/leads`, { waitUntil: "networkidle" });
      await page.waitForTimeout(2000);
    },
  },
];

async function authenticateWithClerk(context: any): Promise<any> {
  // Create sign-in token
  const response = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id: CLERK_USER_ID, expires_in_seconds: 600 }),
  });

  if (!response.ok) {
    throw new Error(`Failed to create sign-in token: ${response.statusText}`);
  }

  const { token: ticket } = await response.json();
  console.log("  Token created, loading Clerk JS...");

  const page = await context.newPage();

  // Navigate to sign-in page
  await page.goto(`${BASE_URL}/sign-in`, { timeout: 30000 });
  await page.waitForTimeout(5000);

  // Wait for Clerk to load with extended timeout and polling
  let clerkLoaded = false;
  for (let attempt = 0; attempt < 10; attempt++) {
    try {
      clerkLoaded = await page.evaluate(() => !!(window as any).Clerk?.loaded);
      if (clerkLoaded) break;
    } catch { /* ignore */ }
    await page.waitForTimeout(2000);
  }

  if (!clerkLoaded) {
    throw new Error("Clerk JS failed to load after 20 seconds");
  }
  console.log("  Clerk JS loaded, signing in...");

  // Sign in with ticket
  await page.evaluate(async (t: string) => {
    const clerk = (window as any).Clerk;
    const result = await clerk.client.signIn.create({ strategy: "ticket", ticket: t });
    await clerk.setActive({ session: result.createdSessionId });
  }, ticket);

  await page.waitForTimeout(3000);

  // Navigate to dashboard to verify
  await page.goto(`${BASE_URL}/dashboard`, { timeout: 30000 });
  await page.waitForTimeout(3000);

  return page;
}

async function captureScreenshots(): Promise<void> {
  // Use headed mode for Clerk JS compatibility
  const browser = await chromium.launch({ headless: false, args: ["--window-position=-2000,-2000"] });
  const context = await browser.newContext({ viewport: { width: 1920, height: 1080 } });

  console.log("TradeFlow HVAC CRM Screenshot Capture");
  console.log("=====================================\n");

  // Authenticate once
  console.log("Authenticating with Clerk...");
  const page = await authenticateWithClerk(context);
  console.log("Authentication successful!\n");

  const results = {
    captured: [] as string[],
    failed: [] as { name: string; error: string }[],
  };

  for (let i = 0; i < tasks.length; i++) {
    const task = tasks[i];
    try {
      console.log(`[${i + 1}/${tasks.length}] Capturing: ${task.name}...`);

      // Set viewport for this task
      await page.setViewportSize(task.viewport);

      // Run setup and capture
      await task.setup(page);

      const screenshotPath = path.join(SCREENSHOTS_DIR, task.filename);
      await page.screenshot({ path: screenshotPath });

      results.captured.push(task.filename);
      console.log(`  ✓ Saved: ${task.filename}`);
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      results.failed.push({ name: task.name, error: errorMsg });
      console.log(
        `  ✗ Failed: ${task.name} - ${errorMsg}`
      );
    }
  }

  // Reset viewport
  await page.setViewportSize({ width: 1920, height: 1080 });

  // Close browser
  await context.close();
  await browser.close();

  // Print summary
  console.log("\n=====================================");
  console.log("Capture Summary");
  console.log("=====================================");
  console.log(`Total tasks: ${tasks.length}`);
  console.log(`Captured: ${results.captured.length}`);
  console.log(`Failed: ${results.failed.length}`);

  if (results.failed.length > 0) {
    console.log("\nFailed captures:");
    results.failed.forEach((item) => {
      console.log(`  - ${item.name}: ${item.error}`);
    });
  }

  if (results.captured.length === tasks.length) {
    console.log("\n✓ All screenshots captured successfully!");
    process.exit(0);
  } else {
    console.log(`\n⚠ ${results.failed.length} capture(s) failed.`);
    process.exit(1);
  }
}

// Run the script
captureScreenshots().catch((error) => {
  console.error("Fatal error:", error);
  process.exit(1);
});
