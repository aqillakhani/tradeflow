/**
 * Records a full feature demo of TradeFlow — every page with real interactions.
 * Outputs raw footage, then FFmpeg combines with voiceover.
 *
 * Usage:
 *   1. npm run dev
 *   2. npx tsx scripts/record-full-demo.ts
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

// ─── Helpers ─────────────────────────────────────────────

async function smoothMoveTo(page: Page, x: number, y: number, steps = 25) {
  for (let i = 1; i <= steps; i++) {
    const progress = i / steps;
    // Ease-out curve for natural feel
    const eased = 1 - Math.pow(1 - progress, 3);
    const px = 960 + (x - 960) * eased;
    const py = 540 + (y - 540) * eased;
    await page.mouse.move(px, py);
    await page.waitForTimeout(16);
  }
}

async function smoothScroll(page: Page, distance: number) {
  const steps = 20;
  for (let i = 0; i < steps; i++) {
    await page.evaluate((s) => window.scrollBy({ top: s, behavior: "auto" }), distance / steps);
    await page.waitForTimeout(30);
  }
}

async function scrollToTop(page: Page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await page.waitForTimeout(800);
}

async function clickEl(page: Page, selector: string) {
  const el = page.locator(selector).first();
  if (!(await el.isVisible({ timeout: 3000 }).catch(() => false))) return false;
  const box = await el.boundingBox();
  if (!box) return false;
  await smoothMoveTo(page, box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(300);
  await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(800);
  return true;
}

async function nav(page: Page, url: string, waitMs = 2500) {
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

// ─── Full Demo Scenes ────────────────────────────────────

async function main() {
  console.log("Recording full TradeFlow demo...\n");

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

  console.log("  Signing in...");
  await signIn(page);
  await page.goto(`${BASE_URL}/dashboard`, { waitUntil: "networkidle", timeout: 20000 });
  await page.waitForTimeout(2000);
  console.log("  Signed in!\n");

  // ─── Dashboard ─────────────────────────────────────
  console.log("  [1/13] Dashboard");
  await nav(page, "/dashboard", 3000);
  // Hover stat cards left to right
  for (const x of [300, 550, 800, 1050]) {
    await smoothMoveTo(page, x, 250);
    await page.waitForTimeout(800);
  }
  // Click a quick action
  await smoothMoveTo(page, 400, 460);
  await page.waitForTimeout(2000);

  // ─── Dispatch Board ────────────────────────────────
  console.log("  [2/13] Dispatch Board");
  await nav(page, "/dispatch", 5000);
  // Pan across the timeline
  await smoothMoveTo(page, 400, 350);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 800, 350);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 1200, 450);
  await page.waitForTimeout(600);
  await smoothMoveTo(page, 1600, 350);
  await page.waitForTimeout(1000);

  // Drag from queue
  try {
    const grip = page.locator('[class*="GripVertical"]').first();
    if (await grip.isVisible({ timeout: 2000 })) {
      const box = await grip.boundingBox();
      if (box) {
        await smoothMoveTo(page, box.x + 10, box.y + 10);
        await page.waitForTimeout(500);
        await page.mouse.down();
        await page.waitForTimeout(300);
        for (let i = 1; i <= 35; i++) {
          await page.mouse.move(box.x + 10 + (i * 18), box.y + 10 + (i * 2));
          await page.waitForTimeout(25);
        }
        await page.waitForTimeout(600);
        await page.mouse.up();
        await page.waitForTimeout(2000);
      }
    }
  } catch { /* ok */ }
  await page.waitForTimeout(2000);

  // ─── Jobs ──────────────────────────────────────────
  console.log("  [3/13] Jobs");
  await nav(page, "/jobs", 2500);
  await page.waitForTimeout(1500);
  // Click into a job detail
  await clickEl(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);
  // Scroll to show tabs
  await smoothScroll(page, 300);
  await page.waitForTimeout(2000);
  // Click Notes tab if visible
  await clickEl(page, "button:has-text('Notes')");
  await page.waitForTimeout(2000);

  // ─── Customers ─────────────────────────────────────
  console.log("  [4/13] Customers");
  await nav(page, "/customers", 2500);
  await page.waitForTimeout(1500);
  await clickEl(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);
  // Show equipment section
  await smoothScroll(page, 250);
  await page.waitForTimeout(2500);

  // ─── Estimates ─────────────────────────────────────
  console.log("  [5/13] Estimates");
  await nav(page, "/estimates", 2500);
  await page.waitForTimeout(1500);
  // Click Good-Better-Best estimate
  await clickEl(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);
  await smoothScroll(page, 300);
  await page.waitForTimeout(1500);
  // Hover over the tiers
  await smoothMoveTo(page, 400, 500);
  await page.waitForTimeout(800);
  await smoothMoveTo(page, 750, 500);
  await page.waitForTimeout(800);
  await smoothMoveTo(page, 1100, 500);
  await page.waitForTimeout(2000);

  // ─── Invoices ──────────────────────────────────────
  console.log("  [6/13] Invoices");
  await nav(page, "/invoices", 2500);
  await page.waitForTimeout(1500);
  await clickEl(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);
  await smoothScroll(page, 200);
  await page.waitForTimeout(2000);

  // ─── Leads Kanban ──────────────────────────────────
  console.log("  [7/13] Leads");
  await nav(page, "/leads", 3500);
  // Pan across columns
  await smoothMoveTo(page, 200, 400);
  await page.waitForTimeout(500);
  await smoothMoveTo(page, 500, 400);
  await page.waitForTimeout(500);
  await smoothMoveTo(page, 800, 400);
  await page.waitForTimeout(500);
  await smoothMoveTo(page, 1100, 400);
  await page.waitForTimeout(500);
  await smoothMoveTo(page, 1400, 400);
  await page.waitForTimeout(1000);

  // Drag a card
  try {
    const card = page.locator('[id^="card-"]').first();
    if (await card.isVisible({ timeout: 2000 })) {
      const box = await card.boundingBox();
      if (box) {
        await smoothMoveTo(page, box.x + 40, box.y + 25);
        await page.waitForTimeout(400);
        await page.mouse.down();
        await page.waitForTimeout(200);
        for (let i = 1; i <= 25; i++) {
          await page.mouse.move(box.x + 40 + (i * 10), box.y + 25);
          await page.waitForTimeout(30);
        }
        await page.waitForTimeout(500);
        await page.mouse.up();
        await page.waitForTimeout(2000);
      }
    }
  } catch { /* ok */ }
  await page.waitForTimeout(1500);

  // ─── Agreements ────────────────────────────────────
  console.log("  [8/13] Agreements");
  await nav(page, "/agreements", 2500);
  await page.waitForTimeout(1500);
  await clickEl(page, "table tbody tr:first-child");
  await page.waitForTimeout(2500);
  await smoothScroll(page, 200);
  await page.waitForTimeout(1500);

  // ─── Communications ────────────────────────────────
  console.log("  [9/13] Communications");
  await nav(page, "/communications", 2500);
  await page.waitForTimeout(1500);
  await smoothScroll(page, 200);
  await page.waitForTimeout(2000);

  // ─── PriceBook ─────────────────────────────────────
  console.log("  [10/13] PriceBook");
  await nav(page, "/pricebook", 2500);
  await page.waitForTimeout(1500);
  await smoothScroll(page, 200);
  await page.waitForTimeout(2000);

  // ─── Reports ───────────────────────────────────────
  console.log("  [11/13] Reports");
  await nav(page, "/reports", 4000);
  await smoothScroll(page, 350);
  await page.waitForTimeout(2000);
  await smoothScroll(page, 350);
  await page.waitForTimeout(2000);
  await smoothScroll(page, 350);
  await page.waitForTimeout(2000);
  await scrollToTop(page);
  await page.waitForTimeout(1500);

  // ─── Settings ──────────────────────────────────────
  console.log("  [12/13] Settings");
  await nav(page, "/settings", 2500);
  await page.waitForTimeout(1500);

  // ─── Mobile View ───────────────────────────────────
  console.log("  [13/13] Mobile View");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await nav(page, "/dashboard", 2500);
  await page.waitForTimeout(1500);
  await nav(page, "/dispatch", 3000);
  await page.waitForTimeout(1500);
  await nav(page, "/leads", 2500);
  await page.waitForTimeout(1500);

  // Reset and final shot
  await page.setViewportSize({ width: 1920, height: 1080 });
  await page.waitForTimeout(500);
  await nav(page, "/dashboard", 3000);
  await page.waitForTimeout(2000);

  // Save
  const videoPath = await page.video()?.path();
  await page.close();
  await context.close();
  await browser.close();

  if (!videoPath || !fs.existsSync(videoPath)) {
    console.error("No video file!");
    process.exit(1);
  }

  console.log(`\nRaw recording: ${videoPath}`);

  // Combine with voiceover
  const voiceoverPath = path.join(process.cwd(), "video", "public", "audio", "demo-voiceover-timed.mp3");
  const finalPath = path.join(OUT_DIR, "full-demo.mp4");

  if (fs.existsSync(voiceoverPath)) {
    console.log("Combining with voiceover...");

    const vidDuration = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${videoPath}"`
    ).toString().trim();
    console.log(`  Raw duration: ${parseFloat(vidDuration).toFixed(1)}s`);

    const audioDuration = execSync(
      `ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "${voiceoverPath}"`
    ).toString().trim();
    console.log(`  Audio duration: ${parseFloat(audioDuration).toFixed(1)}s`);

    // Speed-match video to audio duration
    const targetDuration = parseFloat(audioDuration) + 10; // 10s buffer for end
    const speed = parseFloat(vidDuration) / targetDuration;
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
    console.log(`\nFull demo: ${finalPath} (${size} MB)`);
  } else {
    const rawFinal = path.join(OUT_DIR, "full-demo-raw.webm");
    fs.copyFileSync(videoPath, rawFinal);
    console.log(`Raw saved: ${rawFinal}`);
  }

  try { fs.unlinkSync(videoPath); } catch { /* ok */ }
}

main().catch((e) => {
  console.error("Error:", e);
  process.exit(1);
});
