/**
 * TradeFlow Demo Video Recording Script
 *
 * Uses Playwright to navigate through every feature and record
 * the browser session as video at 1080p. Outputs raw footage
 * you can edit with voiceover in CapCut/DaVinci.
 *
 * Prerequisites:
 *   1. Run seed: npx tsx scripts/seed-demo.ts --force
 *   2. Start dev server: npm run dev
 *   3. Run: npx tsx scripts/record-demo.ts
 *
 * Output: recordings/ directory with .webm video files
 */
import { chromium, type Page, type BrowserContext } from "playwright";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config({ path: ".env.local" });

const BASE_URL = "http://localhost:3000";
const CLERK_USER_ID = process.env.E2E_CLERK_USER_ID ?? "";
const RECORDING_DIR = path.join(process.cwd(), "recordings");
const PAUSE_SHORT = 1500;  // 1.5s — quick glance
const PAUSE_MEDIUM = 3000; // 3s — read the screen
const PAUSE_LONG = 5000;   // 5s — hero shot

// ─── Auth ────────────────────────────────────────────────

async function signInWithClerk(context: BrowserContext): Promise<Page> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) throw new Error("CLERK_SECRET_KEY not found in .env.local");

  // Create sign-in token
  const response = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${secretKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ user_id: CLERK_USER_ID, expires_in_seconds: 600 }),
  });

  if (!response.ok) throw new Error(`Clerk API error: ${await response.text()}`);
  const { token: ticket } = await response.json();
  console.log("  ✓ Clerk sign-in token created");

  const page = await context.newPage();
  await page.goto(`${BASE_URL}/sign-in`, { timeout: 15000 });
  await page.waitForTimeout(3000);
  await page.waitForFunction(() => (window as any).Clerk?.loaded === true, { timeout: 15000 });

  await page.evaluate(async (t: string) => {
    const clerk = (window as any).Clerk;
    const result = await clerk.client.signIn.create({ strategy: "ticket", ticket: t });
    await clerk.setActive({ session: result.createdSessionId });
  }, ticket);

  await page.waitForTimeout(2000);
  console.log("  ✓ Signed in");
  return page;
}

// ─── Helpers ─────────────────────────────────────────────

async function navigateTo(page: Page, path: string, label: string) {
  console.log(`\n📍 ${label}`);
  await page.goto(`${BASE_URL}${path}`, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(PAUSE_SHORT);
}

async function smoothScroll(page: Page, distance = 300) {
  await page.evaluate((d) => window.scrollBy({ top: d, behavior: "smooth" }), distance);
  await page.waitForTimeout(800);
}

async function scrollToTop(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await page.waitForTimeout(600);
}

async function hoverElement(page: Page, selector: string) {
  try {
    const el = page.locator(selector).first();
    if (await el.isVisible({ timeout: 2000 })) {
      await el.hover();
      await page.waitForTimeout(500);
    }
  } catch { /* skip if not found */ }
}

// ─── Recording Scenes ────────────────────────────────────

async function sceneDashboard(page: Page) {
  await navigateTo(page, "/dashboard", "Dashboard — Stat cards & quick actions");
  await page.waitForTimeout(PAUSE_LONG); // Hero shot — let stats load
  await hoverElement(page, "text=Dispatch Board");
  await page.waitForTimeout(PAUSE_SHORT);
}

async function sceneDispatchBoard(page: Page) {
  await navigateTo(page, "/dispatch", "Dispatch Board — Timeline with today's jobs");
  await page.waitForTimeout(PAUSE_LONG); // Let the board render fully

  // Show the populated board with 4 tech rows and color-coded jobs
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Hover over a job block to show tooltip/details
  try {
    const jobBlock = page.locator('[class*="bg-blue-500"], [class*="bg-indigo-500"], [class*="bg-orange-500"], [class*="bg-amber-500"]').first();
    if (await jobBlock.isVisible({ timeout: 3000 })) {
      await jobBlock.hover();
      await page.waitForTimeout(PAUSE_MEDIUM);
    }
  } catch { /* ok */ }

  // Show unassigned queue on the left
  await hoverElement(page, "text=Unassigned");
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Try drag-and-drop: drag first unassigned job to a timeline cell
  try {
    const dragHandle = page.locator('[class*="GripVertical"], [data-testid="drag-handle"]').first();
    if (await dragHandle.isVisible({ timeout: 2000 })) {
      const handleBox = await dragHandle.boundingBox();
      // Find a droppable cell in the timeline
      const dropCell = page.locator('[id^="cell-"]').nth(5);
      const cellBox = await dropCell.boundingBox();

      if (handleBox && cellBox) {
        // Perform slow drag for visual effect
        await page.mouse.move(handleBox.x + 10, handleBox.y + 10);
        await page.waitForTimeout(300);
        await page.mouse.down();
        await page.waitForTimeout(200);

        // Move slowly to the drop target
        const steps = 20;
        for (let i = 1; i <= steps; i++) {
          const x = handleBox.x + ((cellBox.x - handleBox.x) * i) / steps;
          const y = handleBox.y + ((cellBox.y - handleBox.y) * i) / steps;
          await page.mouse.move(x + 10, y + 10);
          await page.waitForTimeout(30);
        }
        await page.waitForTimeout(500);
        await page.mouse.up();
        await page.waitForTimeout(PAUSE_MEDIUM);
        console.log("  ✓ Drag-and-drop performed");
      }
    }
  } catch (e) {
    console.log("  ⚠ Drag-drop skipped (non-critical)");
  }
}

async function sceneJobs(page: Page) {
  await navigateTo(page, "/jobs", "Jobs — List view with status badges");
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Click first job to show detail
  try {
    const jobRow = page.locator("tr").nth(1);
    if (await jobRow.isVisible({ timeout: 3000 })) {
      await jobRow.click();
      await page.waitForTimeout(PAUSE_LONG);
      // Scroll to show line items / notes tabs
      await smoothScroll(page, 400);
      await page.waitForTimeout(PAUSE_MEDIUM);
    }
  } catch { /* ok */ }
}

async function sceneCustomers(page: Page) {
  await navigateTo(page, "/customers", "Customers — CRM list");
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Click first customer to show detail
  try {
    const row = page.locator("tr").nth(1);
    if (await row.isVisible({ timeout: 3000 })) {
      await row.click();
      await page.waitForTimeout(PAUSE_LONG);
      // Show equipment section
      await smoothScroll(page, 300);
      await page.waitForTimeout(PAUSE_MEDIUM);
    }
  } catch { /* ok */ }
}

async function sceneEstimates(page: Page) {
  await navigateTo(page, "/estimates", "Estimates — List with statuses");
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Click the first estimate (Good-Better-Best)
  try {
    const row = page.locator("tr").nth(1);
    if (await row.isVisible({ timeout: 3000 })) {
      await row.click();
      await page.waitForTimeout(PAUSE_LONG);
      // Scroll to show the tiers
      await smoothScroll(page, 300);
      await page.waitForTimeout(PAUSE_MEDIUM);
    }
  } catch { /* ok */ }
}

async function scenePublicEstimate(page: Page, context: BrowserContext) {
  // Open a public estimate page in mobile viewport to simulate phone
  console.log("\n📍 Public Estimate Page — Customer view (mobile)");
  try {
    // Find an estimate token from the page
    const estimatePage = await context.newPage();
    await estimatePage.setViewportSize({ width: 390, height: 844 }); // iPhone 15 size

    // Get estimate token from the DB via the app
    await page.goto(`${BASE_URL}/estimates`, { waitUntil: "networkidle", timeout: 15000 });
    await page.waitForTimeout(1500);

    // Navigate to first estimate detail to find token
    const row = page.locator("tr").nth(1);
    if (await row.isVisible({ timeout: 3000 })) {
      await row.click();
      await page.waitForTimeout(2000);

      // Look for a "View Public" or copy link button, or construct URL
      // For now just show the estimate detail page at length
      await smoothScroll(page, 300);
      await page.waitForTimeout(PAUSE_MEDIUM);
    }

    await estimatePage.close();
  } catch {
    console.log("  ⚠ Public estimate skipped");
  }
}

async function sceneInvoices(page: Page) {
  await navigateTo(page, "/invoices", "Invoices — List with aging badges");
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Click first invoice
  try {
    const row = page.locator("tr").nth(1);
    if (await row.isVisible({ timeout: 3000 })) {
      await row.click();
      await page.waitForTimeout(PAUSE_LONG);
      await smoothScroll(page, 300);
      await page.waitForTimeout(PAUSE_SHORT);
    }
  } catch { /* ok */ }
}

async function sceneLeadsKanban(page: Page) {
  await navigateTo(page, "/leads", "Leads — Kanban pipeline");
  await page.waitForTimeout(PAUSE_LONG); // Hero shot of kanban

  // Try to drag a lead card from NEW to CONTACTED
  try {
    const cards = page.locator('[id^="card-"]');
    const firstCard = cards.first();
    if (await firstCard.isVisible({ timeout: 3000 })) {
      const cardBox = await firstCard.boundingBox();

      // Find the CONTACTED column
      const contactedCol = page.locator('text=CONTACTED').first();
      const colBox = await contactedCol.boundingBox();

      if (cardBox && colBox) {
        await page.mouse.move(cardBox.x + 20, cardBox.y + 20);
        await page.waitForTimeout(300);
        await page.mouse.down();
        await page.waitForTimeout(200);

        const steps = 15;
        for (let i = 1; i <= steps; i++) {
          const x = cardBox.x + ((colBox.x - cardBox.x) * i) / steps;
          const y = cardBox.y + ((colBox.y + 80 - cardBox.y) * i) / steps;
          await page.mouse.move(x + 20, y + 20);
          await page.waitForTimeout(40);
        }
        await page.waitForTimeout(500);
        await page.mouse.up();
        await page.waitForTimeout(PAUSE_MEDIUM);
        console.log("  ✓ Lead drag-and-drop performed");
      }
    }
  } catch {
    console.log("  ⚠ Lead drag skipped");
  }

  await page.waitForTimeout(PAUSE_SHORT);
}

async function sceneAgreements(page: Page) {
  await navigateTo(page, "/agreements", "Agreements — Maintenance plans");
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Click first agreement
  try {
    const row = page.locator("tr").nth(1);
    if (await row.isVisible({ timeout: 3000 })) {
      await row.click();
      await page.waitForTimeout(PAUSE_MEDIUM);
      await smoothScroll(page, 200);
      await page.waitForTimeout(PAUSE_SHORT);
    }
  } catch { /* ok */ }
}

async function sceneCommunications(page: Page) {
  await navigateTo(page, "/communications", "Communications — Messages & calls");
  await page.waitForTimeout(PAUSE_MEDIUM);
  await smoothScroll(page, 200);
  await page.waitForTimeout(PAUSE_SHORT);
}

async function scenePricebook(page: Page) {
  await navigateTo(page, "/pricebook", "PriceBook — Service catalog");
  await page.waitForTimeout(PAUSE_MEDIUM);
  await smoothScroll(page, 200);
  await page.waitForTimeout(PAUSE_SHORT);
}

async function sceneReports(page: Page) {
  await navigateTo(page, "/reports", "Reports — Revenue charts & analytics");
  await page.waitForTimeout(PAUSE_LONG); // Let charts animate in

  // Scroll through each chart section
  await smoothScroll(page, 400);
  await page.waitForTimeout(PAUSE_MEDIUM);
  await smoothScroll(page, 400);
  await page.waitForTimeout(PAUSE_MEDIUM);
  await smoothScroll(page, 400);
  await page.waitForTimeout(PAUSE_MEDIUM);
  await scrollToTop(page);
  await page.waitForTimeout(PAUSE_SHORT);
}

async function sceneTeam(page: Page) {
  await navigateTo(page, "/users", "Team — User management");
  await page.waitForTimeout(PAUSE_MEDIUM);
}

async function sceneSettings(page: Page) {
  await navigateTo(page, "/settings", "Settings — Company configuration");
  await page.waitForTimeout(PAUSE_MEDIUM);
  await smoothScroll(page, 300);
  await page.waitForTimeout(PAUSE_SHORT);
}

async function sceneMobileView(page: Page) {
  console.log("\n📍 Mobile Responsive View");

  // Resize to mobile
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);

  // Show dashboard on mobile
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Open mobile hamburger menu
  try {
    const menuBtn = page.locator('button[aria-label*="menu"], button:has(svg.lucide-menu)').first();
    if (await menuBtn.isVisible({ timeout: 2000 })) {
      await menuBtn.click();
      await page.waitForTimeout(PAUSE_MEDIUM);
      // Close it
      await page.keyboard.press("Escape");
      await page.waitForTimeout(500);
    }
  } catch { /* ok */ }

  // Show jobs list on mobile
  await page.goto(`${BASE_URL}/jobs`, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(PAUSE_MEDIUM);
  await smoothScroll(page, 300);
  await page.waitForTimeout(PAUSE_SHORT);

  // Show dispatch on mobile
  await page.goto(`${BASE_URL}/dispatch`, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Show leads on mobile
  await page.goto(`${BASE_URL}/leads`, { waitUntil: "networkidle", timeout: 15000 });
  await page.waitForTimeout(PAUSE_MEDIUM);

  // Reset to desktop
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(500);
}

// ─── Main ────────────────────────────────────────────────

async function main() {
  console.log("🎬 TradeFlow Demo Recording\n");
  console.log("Recording at 1920x1080 to ./recordings/\n");

  // Ensure recordings directory
  if (!fs.existsSync(RECORDING_DIR)) {
    fs.mkdirSync(RECORDING_DIR, { recursive: true });
  }

  const browser = await chromium.launch({
    headless: false, // Show the browser so you can see it recording
    args: ["--window-size=1920,1080"],
  });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: {
      dir: RECORDING_DIR,
      size: { width: 1920, height: 1080 },
    },
    colorScheme: "light",
    locale: "en-US",
  });

  try {
    // Sign in
    console.log("🔑 Authenticating...");
    const page = await signInWithClerk(context);

    // Navigate to dashboard first
    await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle", timeout: 15000 });
    await page.waitForTimeout(2000);
    console.log("\n🎬 Recording started — navigating all features...\n");

    // ─── Record each scene ───────────────────────────
    await sceneDashboard(page);
    await sceneDispatchBoard(page);
    await sceneJobs(page);
    await sceneCustomers(page);
    await sceneEstimates(page);
    await sceneInvoices(page);
    await sceneLeadsKanban(page);
    await sceneAgreements(page);
    await sceneCommunications(page);
    await scenePricebook(page);
    await sceneReports(page);
    await sceneTeam(page);
    await sceneSettings(page);
    await sceneMobileView(page);

    // Final hero shot — back to dashboard
    await navigateTo(page, "/dashboard", "Final — Dashboard hero shot");
    await page.waitForTimeout(PAUSE_LONG);

    console.log("\n═══════════════════════════════════════════════");
    console.log("  🎬 Recording complete!");
    console.log("═══════════════════════════════════════════════");

    // Close to finalize video
    await page.close();
  } catch (e) {
    console.error("Error during recording:", e);
  }

  await context.close();
  await browser.close();

  // List output files
  const files = fs.readdirSync(RECORDING_DIR).filter((f) => f.endsWith(".webm"));
  if (files.length > 0) {
    console.log(`\n📁 Videos saved to: ${RECORDING_DIR}`);
    for (const f of files) {
      const stat = fs.statSync(path.join(RECORDING_DIR, f));
      console.log(`   ${f} (${(stat.size / 1024 / 1024).toFixed(1)} MB)`);
    }
    console.log("\n💡 Import into CapCut or DaVinci Resolve to:");
    console.log("   1. Add voiceover from the script");
    console.log("   2. Cut to the best takes");
    console.log("   3. Add captions and music");
    console.log("   4. Export at 1080p H.264");
  }
}

main().catch(console.error);
