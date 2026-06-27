/**
 * Records a real 90-second promo video of TradeFlow in action.
 * Captures actual browser interactions — cursor, clicks, drag-drop, scrolling.
 * Outputs raw footage, then FFmpeg combines with voiceover.
 *
 * Usage:
 *   1. npm run dev
 *   2. npx tsx scripts/record-promo.ts
 */
import { chromium, type Page } from "playwright";
import { execSync } from "child_process";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

dotenv.config({ path: ".env.local" });

const BASE_URL = "http://localhost:3000";
const CLERK_USER_ID = process.env.E2E_CLERK_USER_ID ?? "";
const OUT_DIR = path.join(process.cwd(), "video", "out");

if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

// ─── Smooth interaction helpers ──────────────────────────

async function smoothMoveTo(page: Page, x: number, y: number, steps = 25) {
  const current = await page.evaluate(() => ({ x: 960, y: 540 }));
  for (let i = 1; i <= steps; i++) {
    const px = current.x + ((x - current.x) * i) / steps;
    const py = current.y + ((y - current.y) * i) / steps;
    await page.mouse.move(px, py);
    await page.waitForTimeout(20);
  }
}

async function smoothScroll(page: Page, distance: number) {
  const steps = 15;
  const step = distance / steps;
  for (let i = 0; i < steps; i++) {
    await page.evaluate((s) => window.scrollBy(0, s), step);
    await page.waitForTimeout(40);
  }
}

async function clickWithCursor(page: Page, selector: string) {
  const el = page.locator(selector).first();
  if (!(await el.isVisible({ timeout: 3000 }))) return;
  const box = await el.boundingBox();
  if (!box) return;
  await smoothMoveTo(page, box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(500);
}

async function navigateSmooth(page: Page, url: string, waitMs = 2500) {
  await page.goto(`${BASE_URL}${url}`, { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForTimeout(waitMs);
}

// ─── Auth ────────────────────────────────────────────────

async function signIn(page: Page) {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) throw new Error("CLERK_SECRET_KEY not found");

  const res = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
    method: "POST",
    headers: { Authorization: `Bearer ${secretKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ user_id: CLERK_USER_ID, expires_in_seconds: 600 }),
  });
  const { token: ticket } = await res.json();

  await page.goto(`${BASE_URL}/sign-in`, { timeout: 30000 });
  await page.waitForTimeout(3000);

  for (let i = 0; i < 15; i++) {
    const loaded = await page.evaluate(() => !!(window as any).Clerk?.loaded).catch(() => false);
    if (loaded) break;
    await page.waitForTimeout(1500);
  }

  await page.evaluate(async (t: string) => {
    const clerk = (window as any).Clerk;
    const result = await clerk.client.signIn.create({ strategy: "ticket", ticket: t });
    await clerk.setActive({ session: result.createdSessionId });
  }, ticket);
  await page.waitForTimeout(2000);
}

// ─── Promo scenes ────────────────────────────────────────

async function sceneDashboard(page: Page) {
  console.log("  Dashboard...");
  await navigateSmooth(page, "/dashboard", 3000);
  // Hover over stat cards
  await smoothMoveTo(page, 400, 250);
  await page.waitForTimeout(1000);
  await smoothMoveTo(page, 700, 250);
  await page.waitForTimeout(1000);
  await smoothMoveTo(page, 1000, 250);
  await page.waitForTimeout(1000);
  await smoothMoveTo(page, 1300, 250);
  await page.waitForTimeout(2000);
}

async function sceneDispatch(page: Page) {
  console.log("  Dispatch board...");
  await navigateSmooth(page, "/dispatch", 4000);

  // Hover over some job blocks to show them
  await smoothMoveTo(page, 600, 300);
  await page.waitForTimeout(800);
  await smoothMoveTo(page, 900, 400);
  await page.waitForTimeout(800);

  // Try drag-drop from unassigned queue
  try {
    const queueItems = page.locator('[class*="GripVertical"]').first();
    if (await queueItems.isVisible({ timeout: 2000 })) {
      const box = await queueItems.boundingBox();
      if (box) {
        await smoothMoveTo(page, box.x + 10, box.y + 10);
        await page.waitForTimeout(500);
        await page.mouse.down();
        await page.waitForTimeout(300);
        // Drag slowly to timeline
        for (let i = 1; i <= 30; i++) {
          await page.mouse.move(box.x + 10 + (i * 20), box.y + 10 + (i * 3));
          await page.waitForTimeout(25);
        }
        await page.waitForTimeout(500);
        await page.mouse.up();
        await page.waitForTimeout(1500);
      }
    }
  } catch { /* ok */ }

  await page.waitForTimeout(2000);
}

async function sceneEstimates(page: Page) {
  console.log("  Estimates...");
  await navigateSmooth(page, "/estimates", 2500);

  // Click first estimate to show Good-Better-Best
  await clickWithCursor(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);

  // Scroll to show the tiers
  await smoothScroll(page, 300);
  await page.waitForTimeout(2500);

  // Hover over the tier options
  await smoothMoveTo(page, 400, 500);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 800, 500);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 1200, 500);
  await page.waitForTimeout(1500);
}

async function sceneInvoices(page: Page) {
  console.log("  Invoices...");
  await navigateSmooth(page, "/invoices", 2500);
  // Click first invoice
  await clickWithCursor(page, "table tbody tr:first-child");
  await page.waitForTimeout(3000);
  await smoothScroll(page, 200);
  await page.waitForTimeout(1500);
}

async function sceneLeads(page: Page) {
  console.log("  Leads kanban...");
  await navigateSmooth(page, "/leads", 3000);

  // Hover over kanban columns
  await smoothMoveTo(page, 200, 400);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 500, 400);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 800, 400);
  await page.waitForTimeout(600);

  // Try drag a lead card
  try {
    const card = page.locator('[id^="card-"]').first();
    if (await card.isVisible({ timeout: 2000 })) {
      const box = await card.boundingBox();
      if (box) {
        await smoothMoveTo(page, box.x + 30, box.y + 20);
        await page.waitForTimeout(400);
        await page.mouse.down();
        await page.waitForTimeout(200);
        for (let i = 1; i <= 25; i++) {
          await page.mouse.move(box.x + 30 + (i * 12), box.y + 20);
          await page.waitForTimeout(30);
        }
        await page.waitForTimeout(400);
        await page.mouse.up();
        await page.waitForTimeout(1500);
      }
    }
  } catch { /* ok */ }

  await page.waitForTimeout(1500);
}

async function sceneReports(page: Page) {
  console.log("  Reports...");
  await navigateSmooth(page, "/reports", 4000);
  await smoothScroll(page, 300);
  await page.waitForTimeout(2000);
  await smoothScroll(page, 300);
  await page.waitForTimeout(2000);
}

async function sceneCustomers(page: Page) {
  console.log("  Customers...");
  await navigateSmooth(page, "/customers", 2500);
  await clickWithCursor(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);
  await smoothScroll(page, 200);
  await page.waitForTimeout(1500);
}

async function sceneMobile(page: Page) {
  console.log("  Mobile view...");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await navigateSmooth(page, "/dashboard", 2500);
  await smoothScroll(page, 200);
  await page.waitForTimeout(1500);
  await navigateSmooth(page, "/jobs", 2000);
  await page.waitForTimeout(1500);
  // Reset
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(500);
}

// ─── Main ────────────────────────────────────────────────

async function main() {
  console.log("Recording TradeFlow promo video...\n");

  const browser = await chromium.launch({
    headless: false,
    args: ["--disable-gpu"],
  });

  const videoDir = path.join(OUT_DIR, "raw");
  if (!fs.existsSync(videoDir)) fs.mkdirSync(videoDir, { recursive: true });

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    recordVideo: { dir: videoDir, size: { width: 1920, height: 1080 } },
    colorScheme: "light",
  });

  const page = await context.newPage();

  // Sign in
  console.log("  Signing in...");
  await signIn(page);
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForTimeout(2000);
  console.log("  Signed in!\n");

  // Record scenes
  console.log("Recording scenes:");
  await sceneDashboard(page);
  await sceneDispatch(page);
  await sceneEstimates(page);
  await sceneInvoices(page);
  await sceneLeads(page);
  await sceneReports(page);
  await sceneCustomers(page);
  await sceneMobile(page);

  // Final shot — back to dashboard
  console.log("  Final dashboard shot...");
  await navigateSmooth(page, "/dashboard", 3000);

  // Close to save video
  const videoPath = await page.video()?.path();
  await page.close();
  await context.close();
  await browser.close();

  if (!videoPath || !fs.existsSync(videoPath)) {
    console.error("No video file found!");
    process.exit(1);
  }

  console.log(`\nRaw recording: ${videoPath}`);

  // Combine with voiceover using FFmpeg
  const voiceoverPath = path.join(process.cwd(), "video", "public", "audio", "promo-voiceover-timed.mp3");
  const finalPath = path.join(OUT_DIR, "promo-90s.mp4");

  if (fs.existsSync(voiceoverPath)) {
    console.log("Combining with voiceover...");

    // Get video duration
    const vidDuration = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`
    ).toString().trim();
    console.log(`  Raw video duration: ${parseFloat(vidDuration).toFixed(1)}s`);

    // Combine: video (trimmed/sped to ~90s) + voiceover audio
    const speed = parseFloat(vidDuration) / 90;
    const pts = (1 / speed).toFixed(4);

    execSync(
      `ffmpeg -y -i "${videoPath}" -i "${voiceoverPath}" ` +
      `-filter_complex "[0:v]setpts=${pts}*PTS[v]" ` +
      `-map "[v]" -map 1:a ` +
      `-c:v libx264 -preset slow -crf 18 -c:a aac -b:a 192k ` +
      `-shortest -r 30 "${finalPath}"`,
      { stdio: "inherit" }
    );

    const size = (fs.statSync(finalPath).size / 1024 / 1024).toFixed(1);
    console.log(`\nPromo video: ${finalPath} (${size} MB)`);
  } else {
    // Just copy raw video if no voiceover
    const rawFinal = path.join(OUT_DIR, "promo-raw.webm");
    fs.copyFileSync(videoPath, rawFinal);
    console.log(`Raw video saved: ${rawFinal}`);
  }

  // Cleanup raw
  try { fs.unlinkSync(videoPath); } catch { /* ok */ }
}

main().catch((e) => {
  console.error("Error:", e);
  process.exit(1);
});
