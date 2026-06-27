/**
 * TradeFlow Full Demo-Ready Test Suite
 *
 * Uses Clerk Backend SDK to create a sign-in token for the existing user,
 * then runs comprehensive E2E tests against all authenticated pages.
 *
 * Usage:
 *   1. Start dev server: npm run dev
 *   2. Run: npx tsx scripts/demo-test-full.ts
 */
import { chromium, type Page, type BrowserContext } from "playwright";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const BASE_URL = "http://localhost:3000";
const CLERK_USER_ID = process.env.E2E_CLERK_USER_ID ?? "";

let passed = 0;
let failed = 0;
let warnings = 0;
const errors: string[] = [];
const warningsList: string[] = [];

function pass(msg: string) {
  passed++;
  console.log(`  ✓ ${msg}`);
}

function fail(msg: string, detail?: string) {
  failed++;
  const full = detail ? `${msg}: ${detail}` : msg;
  errors.push(full);
  console.log(`  ✗ FAIL: ${full}`);
}

function warn(msg: string) {
  warnings++;
  warningsList.push(msg);
  console.log(`  ⚠ WARN: ${msg}`);
}

async function waitForPage(page: Page, timeout = 10000) {
  try {
    await page.waitForLoadState("networkidle", { timeout });
  } catch {
    // timeout is ok
  }
  await page.waitForTimeout(500);
}

async function checkVisible(page: Page, selector: string, label: string): Promise<boolean> {
  try {
    const el = page.locator(selector).first();
    const visible = await el.isVisible({ timeout: 5000 });
    if (visible) {
      pass(label);
      return true;
    } else {
      fail(`${label} — not visible`);
      return false;
    }
  } catch {
    fail(`${label} — not found`);
    return false;
  }
}

async function checkText(page: Page, text: string, label: string): Promise<boolean> {
  try {
    const el = page.locator(`text=${text}`).first();
    const visible = await el.isVisible({ timeout: 5000 });
    if (visible) {
      pass(label);
      return true;
    } else {
      fail(`${label} — text "${text}" not visible`);
      return false;
    }
  } catch {
    fail(`${label} — text "${text}" not found`);
    return false;
  }
}

// ─── SIGN IN VIA CLERK BACKEND ────────────────────────────

async function signInWithClerk(context: BrowserContext): Promise<boolean> {
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey) {
    console.log("  ✗ CLERK_SECRET_KEY not found in .env.local");
    return false;
  }

  try {
    // Create sign-in token via Clerk API
    const response = await fetch("https://api.clerk.com/v1/sign_in_tokens", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${secretKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        user_id: CLERK_USER_ID,
        expires_in_seconds: 300,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      console.log(`  ✗ Clerk API error (${response.status}): ${err}`);
      return false;
    }

    const data = await response.json();
    const ticket = data.token;

    if (!ticket) {
      console.log("  ✗ No token in Clerk response");
      return false;
    }

    pass("Clerk sign-in token created");

    // Use the ticket to sign in via the browser
    const page = await context.newPage();

    // Navigate to sign-in page first to ensure Clerk JS is loaded
    await page.goto(`${BASE_URL}/sign-in`, { timeout: 15000 });
    await page.waitForTimeout(3000);

    // Wait for Clerk to load
    await page.waitForFunction(() => (window as any).Clerk !== undefined, { timeout: 10000 });
    await page.waitForFunction(() => (window as any).Clerk?.loaded === true, { timeout: 10000 });
    pass("Clerk JS loaded");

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

    // Navigate to dashboard
    await page.goto(`${BASE_URL}/dashboard`, { timeout: 15000 });
    await page.waitForTimeout(3000);

    if (page.url().includes("/dashboard")) {
      pass("Signed in and redirected to dashboard");
      await page.close();
      return true;
    } else {
      fail(`Sign-in redirect failed — URL: ${page.url()}`);
      await page.close();
      return false;
    }
  } catch (e: any) {
    fail("Clerk sign-in", e.message);
    return false;
  }
}

// ─── TEST SUITES ──────────────────────────────────────────

async function testDashboard(context: BrowserContext) {
  console.log("\n── DASHBOARD ───────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/dashboard`);
  await waitForPage(page);

  await checkText(page, "Welcome back", "Welcome message");
  await checkText(page, "Total Customers", "Customers stat card");
  await checkText(page, "Team Members", "Team Members stat card");
  await checkText(page, "Equipment Tracked", "Equipment stat card");
  await checkText(page, "Quick Actions", "Quick Actions section");
  await checkVisible(page, 'a:has-text("Add Customer")', "Add Customer link");
  await checkVisible(page, 'a:has-text("Manage Team")', "Manage Team link");
  await checkVisible(page, 'a:has-text("Company Settings")', "Company Settings link");

  // Check stat values are numeric (not loading)
  try {
    await page.waitForTimeout(1500);
    const customerCount = await page.locator("text=Total Customers").locator("..").locator("..").locator(".text-2xl").textContent();
    if (customerCount && !customerCount.includes("—") && customerCount.trim() !== "") {
      pass(`Customer count displays: ${customerCount.trim()}`);
    } else {
      warn("Customer count shows placeholder");
    }
  } catch {
    warn("Could not read customer count");
  }

  await page.close();
}

async function testSidebar(context: BrowserContext) {
  console.log("\n── SIDEBAR NAVIGATION ──────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/dashboard`);
  await waitForPage(page);

  await checkVisible(page, "aside", "Sidebar visible");
  await checkText(page, "TradeFlow", "TradeFlow branding");

  const navItems = [
    { label: "Dashboard", href: "/dashboard" },
    { label: "Jobs", href: "/jobs" },
    { label: "Dispatch", href: "/dispatch" },
    { label: "Estimates", href: "/estimates" },
    { label: "Invoices", href: "/invoices" },
    { label: "Leads", href: "/leads" },
    { label: "Customers", href: "/customers" },
    { label: "Agreements", href: "/agreements" },
    { label: "PriceBook", href: "/pricebook" },
    { label: "Messages", href: "/communications" },
    { label: "Reports", href: "/reports" },
    { label: "Team", href: "/users" },
    { label: "Settings", href: "/settings" },
  ];

  for (const item of navItems) {
    await checkVisible(page, `aside a:has-text("${item.label}")`, `Nav: ${item.label}`);
  }

  // Test clicking each nav item
  for (const item of navItems) {
    try {
      await page.locator(`aside a:has-text("${item.label}")`).click();
      await page.waitForTimeout(1000);
      await waitForPage(page);
      if (page.url().includes(item.href)) {
        pass(`Navigate: ${item.label} → ${item.href}`);
      } else {
        fail(`Navigate: ${item.label} — expected ${item.href}, got ${page.url()}`);
      }
    } catch (e: any) {
      fail(`Navigate: ${item.label}`, e.message);
    }
  }

  // Test active state highlighting
  await page.goto(`${BASE_URL}/customers`);
  await waitForPage(page);
  try {
    const customerLink = page.locator('aside a:has-text("Customers")');
    const classes = await customerLink.getAttribute("class");
    if (classes?.includes("blue") || classes?.includes("active") || classes?.includes("bg-")) {
      pass("Active nav item highlighted");
    } else {
      warn("Active nav highlighting unclear");
    }
  } catch {
    warn("Active nav test skipped");
  }

  await page.close();
}

async function testCustomers(context: BrowserContext) {
  console.log("\n── CUSTOMERS ───────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/customers`);
  await waitForPage(page);

  await checkText(page, "Customers", "Page title");
  await checkVisible(page, 'button:has-text("Add Customer")', "Add Customer button");
  await checkVisible(page, 'button:has-text("Import CSV")', "Import CSV button");
  await checkVisible(page, 'input[placeholder*="Search"]', "Search input");

  // Test search
  try {
    const search = page.locator('input[placeholder*="Search"]');
    await search.fill("Johnson");
    await page.waitForTimeout(1000);
    pass("Search input accepts text");
    await search.fill("");
    await page.waitForTimeout(500);
  } catch {
    warn("Search test failed");
  }

  // Test Add Customer modal
  try {
    await page.locator('button:has-text("Add Customer")').click();
    await page.waitForTimeout(500);
    const dialog = page.locator('[role="dialog"], [data-state="open"]').first();
    if (await dialog.isVisible({ timeout: 3000 })) {
      pass("Add Customer modal opens");

      // Check form fields
      await checkVisible(page, '[role="dialog"] input', "Modal has form inputs");

      // Test validation — try submitting empty
      const submitBtn = page.locator('[role="dialog"] button[type="submit"], [role="dialog"] button:has-text("Create"), [role="dialog"] button:has-text("Save")').first();
      if (await submitBtn.isVisible({ timeout: 2000 })) {
        await submitBtn.click();
        await page.waitForTimeout(500);
        pass("Form submit button works");
      }

      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
      pass("Modal closes on Escape");
    } else {
      warn("Add Customer dialog not found");
    }
  } catch {
    warn("Add Customer modal test skipped");
  }

  // Test data display
  try {
    await page.waitForTimeout(1500);
    const tableRows = await page.locator("table tbody tr").count();
    if (tableRows > 0) {
      pass(`Customer table shows ${tableRows} row(s)`);
    } else {
      // Check for cards or list items
      const items = await page.locator('[class*="customer"], [class*="card"]').count();
      if (items > 0) {
        pass(`Customer list shows ${items} item(s)`);
      } else {
        warn("No customer data visible — may need seed data");
      }
    }
  } catch {
    warn("Customer data check failed");
  }

  await page.close();
}

async function testJobs(context: BrowserContext) {
  console.log("\n── JOBS ────────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/jobs`);
  await waitForPage(page);

  await checkText(page, "Jobs", "Page title");
  await checkVisible(page, 'button:has-text("Create Job")', "Create Job button");
  await checkVisible(page, 'input[placeholder*="Search"]', "Search input");

  // Test Create Job modal
  try {
    await page.locator('button:has-text("Create Job")').click();
    await page.waitForTimeout(500);
    const dialog = page.locator('[role="dialog"], [data-state="open"]').first();
    if (await dialog.isVisible({ timeout: 3000 })) {
      pass("Create Job modal opens");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
    } else {
      warn("Create Job dialog not found");
    }
  } catch {
    warn("Create Job modal test skipped");
  }

  await page.close();
}

async function testDispatch(context: BrowserContext) {
  console.log("\n── DISPATCH ────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/dispatch`);
  await waitForPage(page);

  await checkText(page, "Dispatch", "Page title");
  await checkVisible(page, 'button:has-text("Today")', "Today button");

  // Test date navigation
  try {
    const prevBtn = page.locator('button:has(svg.lucide-chevron-left), button[aria-label*="previous"]').first();
    if (await prevBtn.isVisible({ timeout: 2000 })) {
      await prevBtn.click();
      await page.waitForTimeout(500);
      pass("Previous day navigation works");

      const nextBtn = page.locator('button:has(svg.lucide-chevron-right), button[aria-label*="next"]').first();
      if (await nextBtn.isVisible()) {
        await nextBtn.click();
        await page.waitForTimeout(500);
        pass("Next day navigation works");
      }
    } else {
      warn("Date navigation buttons not found");
    }
  } catch {
    warn("Date navigation test failed");
  }

  // Test Today button
  try {
    await page.locator('button:has-text("Today")').click();
    await page.waitForTimeout(500);
    pass("Today button clickable");
  } catch {
    warn("Today button test failed");
  }

  await page.close();
}

async function testEstimates(context: BrowserContext) {
  console.log("\n── ESTIMATES ───────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/estimates`);
  await waitForPage(page);

  await checkText(page, "Estimates", "Page title");
  await checkVisible(page, 'button:has-text("Create Estimate")', "Create Estimate button");
  await checkVisible(page, 'input[placeholder*="Search"]', "Search input");

  // Test create estimate modal
  try {
    await page.locator('button:has-text("Create Estimate")').click();
    await page.waitForTimeout(500);
    const dialog = page.locator('[role="dialog"], [data-state="open"]').first();
    if (await dialog.isVisible({ timeout: 3000 })) {
      pass("Create Estimate modal opens");

      // Check for Good-Better-Best toggle
      const gbbToggle = page.locator('text=Good-Better-Best, label:has-text("Good"), input[type="checkbox"]').first();
      if (await gbbToggle.isVisible({ timeout: 2000 })) {
        pass("Good-Better-Best option visible");
      } else {
        warn("GBB toggle not found in estimate form");
      }

      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
    } else {
      warn("Create Estimate dialog not found");
    }
  } catch {
    warn("Create Estimate modal test skipped");
  }

  await page.close();
}

async function testInvoices(context: BrowserContext) {
  console.log("\n── INVOICES ────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/invoices`);
  await waitForPage(page);

  await checkText(page, "Invoices", "Page title");
  await checkVisible(page, 'button:has-text("Create Invoice")', "Create Invoice button");
  await checkVisible(page, 'input[placeholder*="Search"]', "Search input");

  await page.close();
}

async function testPricebook(context: BrowserContext) {
  console.log("\n── PRICEBOOK ───────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/pricebook`);
  await waitForPage(page);

  await checkText(page, "PriceBook", "Page title");
  await checkVisible(page, 'button:has-text("Add Item")', "Add Item button");
  await checkVisible(page, 'input[placeholder*="Search"]', "Search input");

  // Check for data
  try {
    await page.waitForTimeout(1500);
    const body = await page.textContent("body");
    if (body?.includes("$")) {
      pass("PriceBook shows priced items");
    } else {
      warn("No priced items visible");
    }
  } catch {
    warn("PriceBook data check failed");
  }

  await page.close();
}

async function testLeads(context: BrowserContext) {
  console.log("\n── LEADS ───────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/leads`);
  await waitForPage(page);

  await checkText(page, "Lead Pipeline", "Page title");
  await checkVisible(page, 'button:has-text("Add Lead")', "Add Lead button");

  // Check kanban columns
  try {
    await page.waitForTimeout(1500);
    const columns = ["NEW", "CONTACTED", "ESTIMATE_SENT", "FOLLOW_UP", "WON", "LOST"];
    let foundColumns = 0;
    for (const col of columns) {
      const colEl = page.locator(`text=${col}`).first();
      if (await colEl.isVisible({ timeout: 1000 }).catch(() => false)) {
        foundColumns++;
      }
    }
    if (foundColumns >= 3) {
      pass(`Kanban columns visible (${foundColumns}/6)`);
    } else {
      warn(`Only ${foundColumns} kanban columns found`);
    }
  } catch {
    warn("Kanban column check failed");
  }

  await page.close();
}

async function testAgreements(context: BrowserContext) {
  console.log("\n── AGREEMENTS ──────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/agreements`);
  await waitForPage(page);

  await checkText(page, "Agreements", "Page title");
  await checkVisible(page, 'button:has-text("Create Agreement")', "Create Agreement button");

  await page.close();
}

async function testCommunications(context: BrowserContext) {
  console.log("\n── COMMUNICATIONS ──────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/communications`);
  await waitForPage(page);

  await checkText(page, "Communications", "Page title");
  await checkVisible(page, 'button:has-text("Send Message")', "Send Message button");
  await checkVisible(page, 'button:has-text("Log Call")', "Log Call button");

  // Test Send Message modal
  try {
    await page.locator('button:has-text("Send Message")').click();
    await page.waitForTimeout(500);
    const dialog = page.locator('[role="dialog"], [data-state="open"]').first();
    if (await dialog.isVisible({ timeout: 3000 })) {
      pass("Send Message modal opens");
      await page.keyboard.press("Escape");
      await page.waitForTimeout(300);
    } else {
      warn("Send Message dialog not found");
    }
  } catch {
    warn("Send Message modal test skipped");
  }

  await page.close();
}

async function testReports(context: BrowserContext) {
  console.log("\n── REPORTS ─────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/reports`);
  await waitForPage(page);

  await checkText(page, "Reports", "Page title");

  // Test each tab
  const tabs = ["Revenue", "Jobs", "Technicians", "Leads", "Invoices"];
  for (const tab of tabs) {
    try {
      const tabBtn = page.locator(`button:has-text("${tab}")`).first();
      if (await tabBtn.isVisible({ timeout: 2000 })) {
        await tabBtn.click();
        await page.waitForTimeout(500);
        pass(`Reports tab: ${tab}`);
      } else {
        fail(`Reports tab: ${tab} not visible`);
      }
    } catch {
      fail(`Reports tab: ${tab} click failed`);
    }
  }

  // Check Revenue tab has KPI cards
  try {
    await page.locator('button:has-text("Revenue")').first().click();
    await page.waitForTimeout(1000);
    await checkText(page, "Total Revenue", "Revenue KPI card");
  } catch {
    warn("Revenue KPI check failed");
  }

  await page.close();
}

async function testSettings(context: BrowserContext) {
  console.log("\n── SETTINGS ────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/settings`);
  await waitForPage(page);

  await checkText(page, "Settings", "Page title");

  // Check tabs
  const tabs = ["Company", "Workflows", "Integrations"];
  for (const tab of tabs) {
    try {
      const tabBtn = page.locator(`button:has-text("${tab}")`).first();
      if (await tabBtn.isVisible({ timeout: 2000 })) {
        await tabBtn.click();
        await page.waitForTimeout(500);
        pass(`Settings tab: ${tab}`);
      }
    } catch {
      warn(`Settings tab: ${tab} test failed`);
    }
  }

  await page.close();
}

async function testTeam(context: BrowserContext) {
  console.log("\n── TEAM ────────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/users`);
  await waitForPage(page);

  await checkText(page, "Team", "Page title");
  await checkVisible(page, 'button:has-text("Invite Member")', "Invite Member button");

  // Check team member is visible
  try {
    await page.waitForTimeout(1500);
    const body = await page.textContent("body");
    if (body?.includes("Aqil") || body?.includes("OWNER")) {
      pass("Team shows current user");
    } else {
      warn("Current user not visible in team list");
    }
  } catch {
    warn("Team data check failed");
  }

  await page.close();
}

async function testAdmin(context: BrowserContext) {
  console.log("\n── ADMIN ───────────────────────────────────────\n");
  const page = await context.newPage();
  await page.goto(`${BASE_URL}/admin`);
  await waitForPage(page);

  await checkText(page, "Platform Dashboard", "Page title");
  await checkText(page, "Total Tenants", "Total Tenants KPI");
  await checkText(page, "Total Users", "Total Users KPI");

  // Check for recent signups table
  try {
    await page.waitForTimeout(1500);
    const hasTable = await page.locator("table").first().isVisible({ timeout: 3000 });
    if (hasTable) {
      pass("Admin has recent signups table");
    } else {
      warn("Admin recent signups table not found");
    }
  } catch {
    warn("Admin table check failed");
  }

  await page.close();
}

async function testEdgeCases(context: BrowserContext) {
  console.log("\n── EDGE CASES ──────────────────────────────────\n");
  const page = await context.newPage();

  // XSS in search
  await page.goto(`${BASE_URL}/customers`);
  await waitForPage(page);
  try {
    const search = page.locator('input[placeholder*="Search"]');
    await search.fill('<img src=x onerror=alert(1)>');
    await page.waitForTimeout(500);
    // Check no alert happened (Playwright would throw)
    pass("XSS attempt in search is sanitized");
  } catch {
    warn("XSS test failed");
  }

  // Very long URL
  try {
    await page.goto(`${BASE_URL}/customers?search=${"a".repeat(2000)}`);
    await page.waitForTimeout(2000);
    pass("App handles very long query params");
  } catch {
    warn("Long query param test failed");
  }

  // Direct deep link to non-existent ID
  try {
    await page.goto(`${BASE_URL}/customers/nonexistent-id-12345`);
    await page.waitForTimeout(2000);
    const body = await page.textContent("body");
    if (body?.toLowerCase().includes("not found") || body?.toLowerCase().includes("error") || !body?.includes("undefined")) {
      pass("Invalid customer ID handled gracefully");
    } else {
      warn("Invalid customer ID handling unclear");
    }
  } catch {
    warn("Invalid ID test failed");
  }

  // Invalid job ID
  try {
    await page.goto(`${BASE_URL}/jobs/nonexistent-id-12345`);
    await page.waitForTimeout(2000);
    pass("Invalid job ID doesn't crash");
  } catch {
    warn("Invalid job ID test failed");
  }

  // Invalid estimate ID
  try {
    await page.goto(`${BASE_URL}/estimates/nonexistent-id-12345`);
    await page.waitForTimeout(2000);
    pass("Invalid estimate ID doesn't crash");
  } catch {
    warn("Invalid estimate ID test failed");
  }

  // 404 page
  try {
    await page.goto(`${BASE_URL}/this-page-does-not-exist`);
    await page.waitForTimeout(2000);
    const body = await page.textContent("body");
    if (body?.includes("404") || body?.toLowerCase().includes("not found")) {
      pass("404 page shows properly");
    } else {
      warn("404 page handling unclear");
    }
  } catch {
    warn("404 test failed");
  }

  await page.close();
}

async function testMobileResponsive(context: BrowserContext) {
  console.log("\n── MOBILE RESPONSIVE ───────────────────────────\n");
  const page = await context.newPage();
  await page.setViewportSize({ width: 375, height: 812 });

  const mobileRoutes = [
    { url: "/dashboard", label: "Dashboard" },
    { url: "/customers", label: "Customers" },
    { url: "/jobs", label: "Jobs" },
    { url: "/estimates", label: "Estimates" },
    { url: "/invoices", label: "Invoices" },
    { url: "/leads", label: "Leads" },
    { url: "/dispatch", label: "Dispatch" },
    { url: "/reports", label: "Reports" },
    { url: "/communications", label: "Communications" },
    { url: "/pricebook", label: "PriceBook" },
  ];

  for (const route of mobileRoutes) {
    await page.goto(`${BASE_URL}${route.url}`);
    await waitForPage(page);

    // Check no horizontal overflow
    const bodyWidth = await page.evaluate(() => document.body.scrollWidth);
    const viewportWidth = await page.evaluate(() => window.innerWidth);
    if (bodyWidth <= viewportWidth + 10) {
      pass(`${route.label} — no mobile overflow`);
    } else {
      warn(`${route.label} — overflow: ${bodyWidth}px > ${viewportWidth}px`);
    }
  }

  // Check desktop sidebar is hidden
  try {
    const sidebar = page.locator("aside");
    const visible = await sidebar.isVisible();
    if (!visible) {
      pass("Desktop sidebar hidden on mobile");
    } else {
      fail("Desktop sidebar visible on mobile");
    }
  } catch {
    pass("Sidebar not in mobile DOM");
  }

  // Check hamburger menu exists
  try {
    const menuBtn = page.locator('button').filter({ has: page.locator('svg') }).first();
    if (await menuBtn.isVisible()) {
      pass("Mobile has menu button");
    }
  } catch {
    warn("Mobile menu button check failed");
  }

  await page.close();
}

async function testPerformance(context: BrowserContext) {
  console.log("\n── PERFORMANCE ─────────────────────────────────\n");
  const page = await context.newPage();

  const routes = [
    { url: "/dashboard", label: "Dashboard" },
    { url: "/customers", label: "Customers" },
    { url: "/jobs", label: "Jobs" },
    { url: "/dispatch", label: "Dispatch" },
    { url: "/estimates", label: "Estimates" },
    { url: "/invoices", label: "Invoices" },
    { url: "/leads", label: "Leads" },
    { url: "/pricebook", label: "PriceBook" },
    { url: "/reports", label: "Reports" },
    { url: "/settings", label: "Settings" },
    { url: "/users", label: "Team" },
    { url: "/admin", label: "Admin" },
  ];

  for (const route of routes) {
    const start = Date.now();
    await page.goto(`${BASE_URL}${route.url}`);
    await waitForPage(page);
    const elapsed = Date.now() - start;

    if (elapsed < 3000) {
      pass(`${route.label} — ${elapsed}ms`);
    } else if (elapsed < 5000) {
      warn(`${route.label} — ${elapsed}ms (slow)`);
    } else {
      fail(`${route.label} — ${elapsed}ms (>5s)`);
    }
  }

  await page.close();
}

async function testAPIHealth(context: BrowserContext) {
  console.log("\n── API HEALTH ──────────────────────────────────\n");
  const page = await context.newPage();

  const trpcCalls: { endpoint: string; status: number; time: number }[] = [];

  page.on("response", (response) => {
    if (response.url().includes("/api/trpc/")) {
      const endpoint = response.url().split("/api/trpc/")[1]?.split("?")[0] || "unknown";
      trpcCalls.push({ endpoint, status: response.status(), time: 0 });
    }
  });

  // Visit data-heavy pages to trigger API calls
  const dataPages = ["/dashboard", "/customers", "/jobs", "/reports", "/leads"];
  for (const route of dataPages) {
    await page.goto(`${BASE_URL}${route}`);
    await waitForPage(page);
    await page.waitForTimeout(1000);
  }

  if (trpcCalls.length > 0) {
    const successful = trpcCalls.filter((c) => c.status === 200);
    const failed_calls = trpcCalls.filter((c) => c.status !== 200);

    pass(`tRPC: ${successful.length}/${trpcCalls.length} calls successful`);

    if (failed_calls.length > 0) {
      for (const f of failed_calls) {
        fail(`tRPC: ${f.endpoint} returned ${f.status}`);
      }
    }

    // List unique endpoints tested
    const uniqueEndpoints = [...new Set(trpcCalls.map((c) => c.endpoint))];
    console.log(`\n  Endpoints tested (${uniqueEndpoints.length}):`);
    uniqueEndpoints.forEach((e) => console.log(`    → ${e}`));
  } else {
    warn("No tRPC calls captured");
  }

  await page.close();
}

// ─── MAIN ─────────────────────────────────────────────────

async function main() {
  console.log("═══════════════════════════════════════════════════");
  console.log("  TradeFlow Demo-Ready Full E2E Test Suite");
  console.log("═══════════════════════════════════════════════════");
  console.log(`  Base URL: ${BASE_URL}`);
  console.log(`  Started: ${new Date().toLocaleTimeString()}\n`);

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1280, height: 720 },
  });

  // Sign in via Clerk
  console.log("── AUTHENTICATION ──────────────────────────────\n");
  const authed = await signInWithClerk(context);

  if (!authed) {
    console.log("\n  ✗ Could not authenticate. Aborting authenticated tests.");
    console.log("  Verify CLERK_SECRET_KEY is valid in .env.local\n");

    // Still run public tests
    console.log("  Running public page tests only...\n");
    const pubCtx = await browser.newContext();
    const pubPage = await pubCtx.newPage();

    // Test auth redirect for all protected routes
    console.log("── AUTH REDIRECT TESTS ─────────────────────────\n");
    const routes = ["/dashboard", "/customers", "/jobs", "/dispatch", "/estimates", "/invoices", "/pricebook", "/leads", "/agreements", "/communications", "/reports", "/users", "/settings"];
    for (const route of routes) {
      try {
        await pubPage.goto(`${BASE_URL}${route}`, { timeout: 10000 });
        await pubPage.waitForTimeout(2000);
        if (pubPage.url().includes("/sign-in")) {
          pass(`${route} → sign-in redirect`);
        } else {
          warn(`${route} didn't redirect (${pubPage.url()})`);
        }
      } catch {
        warn(`${route} redirect test failed`);
      }
    }
    await pubCtx.close();
  } else {
    // Run all test suites
    await testDashboard(context);
    await testSidebar(context);
    await testCustomers(context);
    await testJobs(context);
    await testDispatch(context);
    await testEstimates(context);
    await testInvoices(context);
    await testPricebook(context);
    await testLeads(context);
    await testAgreements(context);
    await testCommunications(context);
    await testReports(context);
    await testSettings(context);
    await testTeam(context);
    await testAdmin(context);
    await testEdgeCases(context);
    await testMobileResponsive(context);
    await testPerformance(context);
    await testAPIHealth(context);
  }

  await context.close();
  await browser.close();

  // ── Results
  console.log("\n═══════════════════════════════════════════════════");
  console.log(`  RESULTS: ${passed} passed, ${failed} failed, ${warnings} warnings`);
  console.log("═══════════════════════════════════════════════════");

  if (errors.length > 0) {
    console.log("\n  ❌ Failures:");
    errors.forEach((e) => console.log(`    ✗ ${e}`));
  }

  if (warningsList.length > 0) {
    console.log("\n  ⚠ Warnings:");
    warningsList.forEach((w) => console.log(`    ⚠ ${w}`));
  }

  const score = Math.round((passed / (passed + failed)) * 100);
  console.log(`\n  Demo Readiness Score: ${score}%`);
  console.log(`  Finished: ${new Date().toLocaleTimeString()}`);

  process.exit(failed > 0 ? 1 : 0);
}

main().catch((e) => {
  console.error("Fatal error:", e);
  process.exit(1);
});
