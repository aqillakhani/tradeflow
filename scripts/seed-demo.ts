/**
 * Seeds video-ready demo data for TradeFlow.
 * Creates realistic customers, technicians, jobs (with today's dispatch),
 * estimates, invoices, 90 days of payment history, leads, agreements, and comms.
 *
 * Usage:
 *   npx tsx scripts/seed-demo.ts          # Seed (skips if data exists)
 *   npx tsx scripts/seed-demo.ts --force  # Clear all demo data and re-seed
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import dotenv from "dotenv";
import { nanoid } from "nanoid";

dotenv.config({ path: ".env.local" });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool as any);
const db = new PrismaClient({ adapter });

const forceMode = process.argv.includes("--force");

// ─── Helpers ────────────────────────────────────────────

function randomDate(daysBack: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - Math.floor(Math.random() * daysBack));
  return d;
}

function pastDate(daysBack: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - daysBack);
  return d;
}

function futureDate(daysAhead: number): Date {
  const d = new Date();
  d.setDate(d.getDate() + Math.floor(Math.random() * daysAhead) + 1);
  return d;
}

/** Create a Date for today at the given hour and minute */
function todayAt(hour: number, minute = 0): Date {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d;
}

/** Create a Date for today + duration in minutes */
function todayAtPlusDuration(hour: number, minute: number, durationMin: number): Date {
  const d = todayAt(hour, minute);
  d.setMinutes(d.getMinutes() + durationMin);
  return d;
}

/** Create a processedAt date N days ago for payment history */
function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(10 + Math.floor(Math.random() * 8), Math.floor(Math.random() * 60), 0, 0);
  return d;
}

async function main() {
  console.log("🎬 Seeding VIDEO-READY demo data for TradeFlow...\n");

  const tenant = await db.tenant.findFirst();
  if (!tenant) {
    console.log("ERROR: No tenant found. Sign in to the app first.");
    process.exit(1);
  }
  const tenantId = tenant.id;

  const ownerUser = await db.user.findFirst({ where: { tenantId, role: "OWNER" } });
  if (!ownerUser) {
    console.log("ERROR: No owner user found.");
    process.exit(1);
  }
  const ownerId = ownerUser.id;

  console.log(`Tenant: ${tenant.name} (${tenantId})`);
  console.log(`Owner:  ${ownerUser.name} (${ownerId})\n`);

  // ─── Force mode: clear existing data ──────────────────
  if (forceMode) {
    console.log("🗑  Force mode: clearing existing demo data...");
    // Delete in dependency order
    await db.payment.deleteMany({ where: { invoice: { tenantId } } });
    await db.invoiceLineItem.deleteMany({ where: { invoice: { tenantId } } });
    await db.invoice.deleteMany({ where: { tenantId } });
    await db.estimateLineItem.deleteMany({ where: { option: { estimate: { tenantId } } } });
    await db.estimateOption.deleteMany({ where: { estimate: { tenantId } } });
    await db.estimate.deleteMany({ where: { tenantId } });
    await db.jobLineItem.deleteMany({ where: { job: { tenantId } } });
    await db.jobNote.deleteMany({ where: { job: { tenantId } } });
    await db.jobTimeEntry.deleteMany({ where: { job: { tenantId } } });
    await db.communication.deleteMany({ where: { tenantId } });
    await db.maintenanceVisit.deleteMany({ where: { agreement: { tenantId } } });
    await db.maintenanceAgreement.deleteMany({ where: { tenantId } });
    await db.lead.deleteMany({ where: { tenantId } });
    await db.workflow.deleteMany({ where: { tenantId } });
    await db.messageTemplate.deleteMany({ where: { tenantId } });
    await db.job.deleteMany({ where: { tenantId } });
    await db.customerEquipment.deleteMany({ where: { tenantId } });
    await db.customer.deleteMany({ where: { tenantId } });
    await db.priceBookItem.deleteMany({ where: { tenantId } });
    // Delete demo technicians (not the owner)
    await db.user.deleteMany({ where: { tenantId, clerkUserId: { startsWith: "demo_tech_" } } });
    console.log("  ✓ Cleared\n");
  } else {
    const existingCustomers = await db.customer.count({ where: { tenantId } });
    if (existingCustomers >= 8) {
      console.log(`Already have ${existingCustomers} customers. Use --force to re-seed.\n`);
      await pool.end();
      return;
    }
  }

  // ═══════════════════════════════════════════════════════
  // 1. TECHNICIANS — 3 demo techs for dispatch board rows
  // ═══════════════════════════════════════════════════════
  console.log("Creating demo technicians...");
  const techData = [
    { name: "Marcus Rivera", email: "marcus@demo.com", phone: "555-0201", color: "#3b82f6", clerkUserId: "demo_tech_marcus" },
    { name: "Jake Patterson", email: "jake@demo.com", phone: "555-0202", color: "#f59e0b", clerkUserId: "demo_tech_jake" },
    { name: "Tommy Nguyen", email: "tommy@demo.com", phone: "555-0203", color: "#10b981", clerkUserId: "demo_tech_tommy" },
  ];
  const techs = await Promise.all(
    techData.map((t) =>
      db.user.create({
        data: {
          tenantId,
          clerkUserId: t.clerkUserId,
          name: t.name,
          email: t.email,
          phone: t.phone,
          role: "TECHNICIAN",
          isActive: true,
          hourlyRate: 45,
          color: t.color,
        },
      })
    )
  );
  // All assignable IDs: owner + 3 techs
  const allTechIds = [ownerId, ...techs.map((t) => t.id)];
  console.log(`  ✓ ${techs.length} technicians created (${techs.map((t) => t.name).join(", ")})`);

  // ═══════════════════════════════════════════════════════
  // 2. CUSTOMERS — 10 realistic customers
  // ═══════════════════════════════════════════════════════
  console.log("Creating customers...");
  const customers = await Promise.all([
    db.customer.create({ data: { tenantId, firstName: "Sarah", lastName: "Mitchell", email: "sarah.mitchell@gmail.com", phone: "512-555-0101", street: "123 Oak Lane", city: "Austin", state: "TX", zip: "78701", source: "GOOGLE", tags: ["residential", "premium"], createdById: ownerId, lifetimeValue: 8750 } }),
    db.customer.create({ data: { tenantId, firstName: "Mike", lastName: "Rodriguez", email: "mike.rodriguez@outlook.com", phone: "512-555-0102", street: "456 Maple Dr", city: "Austin", state: "TX", zip: "78702", source: "REFERRAL", tags: ["commercial"], createdById: ownerId, lifetimeValue: 24500 } }),
    db.customer.create({ data: { tenantId, firstName: "Jennifer", lastName: "Chen", email: "jchen@protonmail.com", phone: "512-555-0103", street: "789 Pine St", city: "Round Rock", state: "TX", zip: "78664", source: "YELP", tags: ["residential"], createdById: ownerId, lifetimeValue: 4200 } }),
    db.customer.create({ data: { tenantId, firstName: "David", lastName: "Thompson", email: "dthompson@austincommercial.com", phone: "512-555-0104", street: "321 Cedar Blvd, Suite 200", city: "Austin", state: "TX", zip: "78703", source: "WEBSITE", tags: ["commercial", "VIP"], createdById: ownerId, lifetimeValue: 52000 } }),
    db.customer.create({ data: { tenantId, firstName: "Lisa", lastName: "Park", email: "lisa.park@gmail.com", phone: "512-555-0105", street: "654 Elm Way", city: "Georgetown", state: "TX", zip: "78626", source: "ANGI", tags: ["residential", "maintenance"], createdById: ownerId, lifetimeValue: 3100 } }),
    db.customer.create({ data: { tenantId, firstName: "Robert", lastName: "Williams", email: "rwilliams@yahoo.com", phone: "512-555-0106", street: "987 Birch Ave", city: "Austin", state: "TX", zip: "78704", source: "PHONE", tags: ["residential"], createdById: ownerId, lifetimeValue: 5600 } }),
    db.customer.create({ data: { tenantId, firstName: "Maria", lastName: "Garcia", email: "maria.garcia@hotmail.com", phone: "512-555-0107", street: "111 Willow Ct", city: "Pflugerville", state: "TX", zip: "78660", source: "WALK_IN", tags: ["residential"], createdById: ownerId, lifetimeValue: 1800 } }),
    db.customer.create({ data: { tenantId, firstName: "James", lastName: "Johnson", email: "james@johnsonproperties.com", phone: "512-555-0108", street: "222 Business Park Dr", city: "Austin", state: "TX", zip: "78705", source: "REPEAT", tags: ["commercial", "priority"], createdById: ownerId, lifetimeValue: 67000 } }),
    db.customer.create({ data: { tenantId, firstName: "Amanda", lastName: "Foster", email: "amanda.foster@icloud.com", phone: "512-555-0109", street: "333 Sunset Ridge", city: "Cedar Park", state: "TX", zip: "78613", source: "GOOGLE", tags: ["residential", "new"], createdById: ownerId, lifetimeValue: 950 } }),
    db.customer.create({ data: { tenantId, firstName: "Kevin", lastName: "Brooks", email: "kbrooks@brooksrestaurants.com", phone: "512-555-0110", street: "444 Congress Ave", city: "Austin", state: "TX", zip: "78701", source: "REFERRAL", tags: ["commercial", "restaurant"], createdById: ownerId, lifetimeValue: 31000 } }),
  ]);
  console.log(`  ✓ ${customers.length} customers created`);

  // ═══════════════════════════════════════════════════════
  // 3. EQUIPMENT
  // ═══════════════════════════════════════════════════════
  console.log("Creating equipment...");
  const equipment = await Promise.all([
    db.customerEquipment.create({ data: { tenantId, customerId: customers[0].id, equipmentType: "AC_UNIT", brand: "Carrier", model: "24ACC636A003", serialNumber: "CAR-2022-4481", installDate: new Date("2022-05-15") } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[0].id, equipmentType: "FURNACE", brand: "Trane", model: "S9V2B080U4PSB", serialNumber: "TRN-2020-1034", installDate: new Date("2020-11-20") } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[1].id, equipmentType: "HEAT_PUMP", brand: "Lennox", model: "XP25-036-230", serialNumber: "LNX-2023-5112", installDate: new Date("2023-03-10") } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[3].id, equipmentType: "MINI_SPLIT", brand: "Mitsubishi", model: "MSZ-FH12NA", serialNumber: "MIT-2024-8045", installDate: new Date("2024-01-15") } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[3].id, equipmentType: "AC_UNIT", brand: "Daikin", model: "DX20VC0361AA", serialNumber: "DAI-2023-2204", installDate: new Date("2023-08-22") } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[4].id, equipmentType: "THERMOSTAT", brand: "Ecobee", model: "SmartThermostat Premium", serialNumber: "ECO-2024-0789" } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[7].id, equipmentType: "AC_UNIT", brand: "York", model: "YXV 18 SEER2", serialNumber: "YRK-2024-3301", installDate: new Date("2024-06-01") } }),
    db.customerEquipment.create({ data: { tenantId, customerId: customers[9].id, equipmentType: "AC_UNIT", brand: "Carrier", model: "38MARBQ36AA3", serialNumber: "CAR-2023-7812", installDate: new Date("2023-04-18") } }),
  ]);
  console.log(`  ✓ ${equipment.length} equipment items created`);

  // ═══════════════════════════════════════════════════════
  // 4. PRICEBOOK
  // ═══════════════════════════════════════════════════════
  console.log("Creating pricebook items...");
  const priceItems = await Promise.all([
    db.priceBookItem.create({ data: { tenantId, name: "AC Diagnostic & Tune-Up", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 149, unitCost: 30, durationMinutes: 60 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Furnace Repair - Standard", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 299, unitCost: 75, durationMinutes: 90 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Refrigerant Recharge (R-410A)", category: "MATERIAL", tradeCategory: "HVAC", unitPrice: 85, unitCost: 25, sku: "REF-R410A" } }),
    db.priceBookItem.create({ data: { tenantId, name: "Smart Thermostat Install", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 249, unitCost: 110, durationMinutes: 45 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Technician Labor (per hour)", category: "LABOR", tradeCategory: "GENERAL", unitPrice: 125, unitCost: 45, durationMinutes: 60 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Air Filter - MERV 13 (16x25x1)", category: "MATERIAL", tradeCategory: "HVAC", unitPrice: 45, unitCost: 12, sku: "FLT-MERV13" } }),
    db.priceBookItem.create({ data: { tenantId, name: "Ductwork Inspection & Cleaning", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 349, unitCost: 80, durationMinutes: 120 } }),
    db.priceBookItem.create({ data: { tenantId, name: "New AC System Install (3-ton)", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 7500, unitCost: 3800, durationMinutes: 480 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Capacitor Replacement", category: "MATERIAL", tradeCategory: "HVAC", unitPrice: 195, unitCost: 30, sku: "CAP-DUAL-45" } }),
    db.priceBookItem.create({ data: { tenantId, name: "Annual Maintenance Plan", category: "BUNDLE", tradeCategory: "HVAC", unitPrice: 299, unitCost: 60 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Compressor Replacement", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 2200, unitCost: 850, durationMinutes: 240 } }),
    db.priceBookItem.create({ data: { tenantId, name: "Drain Line Flush & Treatment", category: "SERVICE", tradeCategory: "HVAC", unitPrice: 129, unitCost: 20, durationMinutes: 30 } }),
  ]);
  console.log(`  ✓ ${priceItems.length} pricebook items created`);

  // ═══════════════════════════════════════════════════════
  // 5. JOBS — 3 categories for video
  //    A) 8 jobs scheduled TODAY (dispatch board)
  //    B) 4 unassigned jobs (drag-drop queue)
  //    C) 18 historical completed/invoiced jobs (reports data)
  // ═══════════════════════════════════════════════════════
  console.log("Creating jobs...");
  const allJobs: Awaited<ReturnType<typeof db.job.create>>[] = [];
  let jobNum = 1001;

  // --- A) TODAY'S DISPATCH BOARD: 8 jobs across 4 techs ---
  const todayJobs = [
    { cust: 0, tech: 0, type: "SERVICE_CALL" as const, status: "IN_PROGRESS" as const, priority: "NORMAL" as const, desc: "AC not cooling — customer reports warm air from vents", startH: 8, startM: 0, duration: 90, equip: 0 },
    { cust: 3, tech: 0, type: "MAINTENANCE" as const, status: "SCHEDULED" as const, priority: "NORMAL" as const, desc: "Quarterly maintenance on rooftop units (3 units)", startH: 10, startM: 30, duration: 180, equip: 4 },
    { cust: 1, tech: 1, type: "SERVICE_CALL" as const, status: "DISPATCHED" as const, priority: "URGENT" as const, desc: "Heat pump making grinding noise — tenant complaint", startH: 7, startM: 30, duration: 120, equip: 2 },
    { cust: 5, tech: 1, type: "INSTALLATION" as const, status: "SCHEDULED" as const, priority: "NORMAL" as const, desc: "New Ecobee smart thermostat install", startH: 11, startM: 0, duration: 60, equip: null },
    { cust: 7, tech: 1, type: "INSPECTION" as const, status: "SCHEDULED" as const, priority: "NORMAL" as const, desc: "Annual HVAC inspection — 3 commercial units", startH: 14, startM: 0, duration: 120, equip: 6 },
    { cust: 2, tech: 2, type: "SERVICE_CALL" as const, status: "EN_ROUTE" as const, priority: "NORMAL" as const, desc: "Furnace won't ignite — no heat reported", startH: 8, startM: 30, duration: 90, equip: null },
    { cust: 4, tech: 2, type: "MAINTENANCE" as const, status: "SCHEDULED" as const, priority: "NORMAL" as const, desc: "Spring tune-up — AC check and filter replacement", startH: 13, startM: 0, duration: 60, equip: 5 },
    { cust: 9, tech: 3, type: "EMERGENCY" as const, status: "DISPATCHED" as const, priority: "EMERGENCY" as const, desc: "Restaurant walk-in cooler down — food safety risk", startH: 9, startM: 0, duration: 120, equip: 7 },
  ];

  for (const j of todayJobs) {
    const job = await db.job.create({
      data: {
        tenantId,
        jobNumber: jobNum++,
        customerId: customers[j.cust].id,
        jobType: j.type,
        status: j.status,
        priority: j.priority,
        description: j.desc,
        scheduledDate: todayAt(0),
        scheduledStartTime: todayAt(j.startH, j.startM),
        scheduledEndTime: todayAtPlusDuration(j.startH, j.startM, j.duration),
        estimatedDurationMin: j.duration,
        address: customers[j.cust].street,
        addressCity: customers[j.cust].city,
        addressState: customers[j.cust].state,
        addressZip: customers[j.cust].zip,
        equipmentId: j.equip !== null ? equipment[j.equip].id : null,
        createdById: ownerId,
        assignedTechIds: [allTechIds[j.tech]],
      },
    });
    allJobs.push(job);
  }
  console.log(`  ✓ ${todayJobs.length} today's dispatch jobs`);

  // --- B) UNASSIGNED QUEUE: 4 jobs for drag-drop demo ---
  const unassigned = [
    { cust: 6, type: "SERVICE_CALL" as const, priority: "URGENT" as const, desc: "AC compressor making loud clicking — intermittent cooling" },
    { cust: 8, type: "INSTALLATION" as const, priority: "NORMAL" as const, desc: "Whole-home air purifier install (Carrier Infinity)" },
    { cust: 5, type: "SERVICE_CALL" as const, priority: "NORMAL" as const, desc: "Ductwork condensation — water stains on ceiling" },
    { cust: 2, type: "MAINTENANCE" as const, priority: "NORMAL" as const, desc: "Pre-summer AC tune-up and refrigerant check" },
  ];

  for (const u of unassigned) {
    const job = await db.job.create({
      data: {
        tenantId,
        jobNumber: jobNum++,
        customerId: customers[u.cust].id,
        jobType: u.type,
        status: "UNSCHEDULED",
        priority: u.priority,
        description: u.desc,
        estimatedDurationMin: 90,
        address: customers[u.cust].street,
        addressCity: customers[u.cust].city,
        addressState: customers[u.cust].state,
        addressZip: customers[u.cust].zip,
        createdById: ownerId,
        assignedTechIds: [],
      },
    });
    allJobs.push(job);
  }
  console.log(`  ✓ ${unassigned.length} unassigned queue jobs`);

  // --- C) HISTORICAL COMPLETED JOBS: 18 jobs over past 90 days (for reports) ---
  const historicalDescs = [
    "AC capacitor replacement — restored cooling",
    "Emergency furnace repair — replaced ignitor",
    "New 3-ton AC system install — Carrier Comfort series",
    "Annual maintenance — 2-unit commercial building",
    "Refrigerant leak repair — found and sealed joint",
    "Smart thermostat install and WiFi setup",
    "Ductwork cleaning — 2400 sq ft home",
    "Compressor replacement — outdoor unit",
    "Drain line flush and algae treatment",
    "Mini-split install — master bedroom addition",
    "Heat pump defrost board replacement",
    "Air handler blower motor swap",
    "Emergency: No AC — replaced contactor",
    "Seasonal tune-up — furnace pre-winter check",
    "New system quote and old unit removal",
    "Warranty repair — evaporator coil replacement",
    "Thermostat wiring repair — wrong wire gauge",
    "Full system diagnostic — intermittent short cycling",
  ];

  const historicalPrices = [195, 450, 7500, 598, 375, 249, 349, 2200, 129, 4500, 325, 550, 285, 149, 7500, 0, 125, 299];

  for (let i = 0; i < 18; i++) {
    const daysBack = Math.floor((i / 18) * 85) + 3; // Spread over 3-88 days ago
    const custIdx = i % customers.length;
    const techIdx = i % allTechIds.length;
    const completedDate = pastDate(daysBack);
    const startTime = new Date(completedDate);
    startTime.setHours(8 + (i % 8), 0, 0, 0);
    const endTime = new Date(startTime);
    endTime.setMinutes(endTime.getMinutes() + 60 + (i % 4) * 30);

    const job = await db.job.create({
      data: {
        tenantId,
        jobNumber: jobNum++,
        customerId: customers[custIdx].id,
        jobType: (["SERVICE_CALL", "INSTALLATION", "MAINTENANCE", "INSPECTION", "EMERGENCY"] as const)[i % 5],
        status: i < 12 ? "INVOICED" : "COMPLETED",
        priority: i === 12 ? "EMERGENCY" : i % 4 === 0 ? "URGENT" : "NORMAL",
        description: historicalDescs[i],
        scheduledDate: completedDate,
        scheduledStartTime: startTime,
        scheduledEndTime: endTime,
        actualStartTime: startTime,
        actualEndTime: endTime,
        estimatedDurationMin: 60 + (i % 4) * 30,
        address: customers[custIdx].street,
        addressCity: customers[custIdx].city,
        addressState: customers[custIdx].state,
        addressZip: customers[custIdx].zip,
        createdById: ownerId,
        assignedTechIds: [allTechIds[techIdx]],
        createdAt: pastDate(daysBack + 1),
      },
    });
    allJobs.push(job);

    // Add line items to all historical jobs
    if (historicalPrices[i] > 0) {
      const priceIdx = i % priceItems.length;
      await db.jobLineItem.create({
        data: {
          jobId: job.id,
          priceBookItemId: priceItems[priceIdx].id,
          description: priceItems[priceIdx].name,
          quantity: historicalPrices[i] > 1000 ? 1 : Math.ceil(historicalPrices[i] / priceItems[priceIdx].unitPrice),
          unitPrice: historicalPrices[i] > 1000 ? historicalPrices[i] : priceItems[priceIdx].unitPrice,
          unitCost: priceItems[priceIdx].unitCost,
        },
      });
    }
  }
  console.log(`  ✓ 18 historical completed jobs`);

  // ═══════════════════════════════════════════════════════
  // 6. ESTIMATES — 8 total, 2 Good-Better-Best
  // ═══════════════════════════════════════════════════════
  console.log("Creating estimates...");
  const estConfigs = [
    { cust: 0, status: "ACCEPTED" as const, gbb: true, prices: [899, 1599, 2999], names: ["Basic AC Repair", "Repair + Full Tune-Up", "New High-Efficiency Unit"], sentDays: 12, signedDays: 10 },
    { cust: 3, status: "SENT" as const, gbb: true, prices: [2500, 4200, 7500], names: ["Patch Ductwork", "Duct Repair + Sealing", "Complete Duct Replacement"], sentDays: 3, signedDays: null },
    { cust: 1, status: "ACCEPTED" as const, gbb: false, prices: [2200], names: ["Compressor Replacement"], sentDays: 8, signedDays: 6 },
    { cust: 5, status: "SENT" as const, gbb: false, prices: [249], names: ["Smart Thermostat Install"], sentDays: 2, signedDays: null },
    { cust: 7, status: "ACCEPTED" as const, gbb: false, prices: [598], names: ["Annual Maintenance Plan (2 visits)"], sentDays: 15, signedDays: 14 },
    { cust: 2, status: "DRAFT" as const, gbb: false, prices: [349], names: ["Ductwork Cleaning"], sentDays: null, signedDays: null },
    { cust: 8, status: "SENT" as const, gbb: false, prices: [4500], names: ["Mini-Split System Install"], sentDays: 1, signedDays: null },
    { cust: 9, status: "DECLINED" as const, gbb: false, prices: [7500], names: ["Full System Replacement"], sentDays: 20, signedDays: null },
  ];

  const estimates: Awaited<ReturnType<typeof db.estimate.create>>[] = [];
  for (let i = 0; i < estConfigs.length; i++) {
    const e = estConfigs[i];
    const token = nanoid(32);
    const mainPrice = e.prices[e.prices.length - 1]; // Use highest tier for totals
    const tax = Math.round(mainPrice * 0.0825 * 100) / 100;

    const estimate = await db.estimate.create({
      data: {
        tenantId,
        estimateNumber: 2001 + i,
        token,
        customerId: customers[e.cust].id,
        jobId: i < allJobs.length ? allJobs[i]?.id : null,
        createdById: ownerId,
        status: e.status,
        isGoodBetterBest: e.gbb,
        subtotal: mainPrice,
        tax,
        total: mainPrice + tax,
        validUntil: futureDate(30),
        sentAt: e.sentDays ? pastDate(e.sentDays) : null,
        signedAt: e.signedDays ? pastDate(e.signedDays) : null,
      },
    });
    estimates.push(estimate);

    if (e.gbb) {
      const tiers = ["GOOD", "BETTER", "BEST"] as const;
      for (let t = 0; t < e.prices.length; t++) {
        const opt = await db.estimateOption.create({
          data: {
            estimateId: estimate.id,
            tier: tiers[t],
            name: e.names[t],
            subtotal: e.prices[t],
            tax: Math.round(e.prices[t] * 0.0825 * 100) / 100,
            total: e.prices[t] + Math.round(e.prices[t] * 0.0825 * 100) / 100,
          },
        });
        await db.estimateLineItem.create({
          data: { optionId: opt.id, description: e.names[t], quantity: 1, unitPrice: e.prices[t] },
        });
      }
    } else {
      const opt = await db.estimateOption.create({
        data: {
          estimateId: estimate.id,
          tier: "SINGLE",
          name: e.names[0],
          subtotal: e.prices[0],
          tax: Math.round(e.prices[0] * 0.0825 * 100) / 100,
          total: e.prices[0] + Math.round(e.prices[0] * 0.0825 * 100) / 100,
        },
      });
      await db.estimateLineItem.create({
        data: {
          optionId: opt.id,
          priceBookItemId: priceItems[i % priceItems.length].id,
          description: e.names[0],
          quantity: 1,
          unitPrice: e.prices[0],
        },
      });
    }
  }
  console.log(`  ✓ ${estimates.length} estimates (${estConfigs.filter((e) => e.gbb).length} Good-Better-Best)`);

  // ═══════════════════════════════════════════════════════
  // 7. INVOICES + PAYMENTS — with 90-day upward-trending revenue
  // ═══════════════════════════════════════════════════════
  console.log("Creating invoices and payment history...");

  // Revenue data: increasing trend over 90 days
  // Each entry: [daysAgo, amount, status, customerIdx]
  const invoiceData: [number, number, "PAID" | "SENT" | "DRAFT" | "OVERDUE" | "PARTIALLY_PAID", number][] = [
    // 80-90 days ago — lower revenue period
    [88, 149, "PAID", 6],
    [85, 299, "PAID", 0],
    [82, 195, "PAID", 5],
    // 60-80 days ago — growing
    [75, 349, "PAID", 2],
    [72, 598, "PAID", 4],
    [68, 125, "PAID", 6],
    [65, 249, "PAID", 0],
    [62, 450, "PAID", 1],
    // 40-60 days ago — strong growth
    [55, 2200, "PAID", 3],
    [52, 299, "PAID", 5],
    [48, 149, "PAID", 8],
    [45, 7500, "PAID", 7],
    [42, 349, "PAID", 2],
    // 20-40 days ago — peak month
    [35, 598, "PAID", 4],
    [32, 4500, "PAID", 9],
    [28, 299, "PAID", 0],
    [25, 2200, "PAID", 3],
    [22, 249, "PAID", 8],
    // Recent — mix of paid and outstanding
    [15, 375, "PAID", 1],
    [12, 129, "PAID", 6],
    [10, 7500, "PARTIALLY_PAID", 7],
    [8, 349, "SENT", 2],
    [5, 598, "SENT", 4],
    [3, 149, "DRAFT", 0],
    [1, 2200, "OVERDUE", 9],
  ];

  const historicalJobs = allJobs.filter((j) => j.status === "INVOICED" || j.status === "COMPLETED");

  for (let i = 0; i < invoiceData.length; i++) {
    const [dBack, amount, status, custIdx] = invoiceData[i];
    const token = nanoid(32);
    const tax = Math.round(amount * 0.0825 * 100) / 100;
    const total = amount + tax;
    const amountPaid = status === "PAID" ? total : status === "PARTIALLY_PAID" ? Math.round(total * 0.6 * 100) / 100 : 0;

    const invoice = await db.invoice.create({
      data: {
        tenantId,
        invoiceNumber: 3001 + i,
        token,
        customerId: customers[custIdx].id,
        jobId: i < historicalJobs.length ? historicalJobs[i]?.id : null,
        createdById: ownerId,
        status,
        subtotal: amount,
        tax,
        total,
        amountPaid,
        amountDue: total - amountPaid,
        dueDate: status === "OVERDUE" ? pastDate(5) : futureDate(30),
        sentAt: status !== "DRAFT" ? pastDate(dBack) : null,
        paidAt: status === "PAID" ? pastDate(dBack - 2) : null,
        createdAt: pastDate(dBack),
      },
    });

    await db.invoiceLineItem.create({
      data: {
        invoiceId: invoice.id,
        priceBookItemId: priceItems[i % priceItems.length].id,
        description: priceItems[i % priceItems.length].name,
        quantity: amount > 1000 ? 1 : Math.max(1, Math.round(amount / priceItems[i % priceItems.length].unitPrice)),
        unitPrice: amount > 1000 ? amount : priceItems[i % priceItems.length].unitPrice,
      },
    });

    // Create payment records with processedAt dates for revenue chart
    if (amountPaid > 0) {
      await db.payment.create({
        data: {
          invoiceId: invoice.id,
          amount: amountPaid,
          paymentMethod: i % 3 === 0 ? "CHECK" : "CARD",
          processedAt: daysAgo(dBack - 2),
        },
      });
    }
  }
  console.log(`  ✓ ${invoiceData.length} invoices (${invoiceData.filter(([, , s]) => s === "PAID").length} paid, trending upward)`);

  // ═══════════════════════════════════════════════════════
  // 8. LEADS — 18 leads with realistic kanban distribution
  // ═══════════════════════════════════════════════════════
  console.log("Creating leads...");
  const leadConfigs = [
    // NEW column (5 leads — largest bucket)
    { first: "John", last: "Smith", source: "GOOGLE" as const, status: "NEW" as const, value: 2500, email: "john.smith@gmail.com", phone: "512-555-0301" },
    { first: "Priya", last: "Patel", source: "WEBSITE" as const, status: "NEW" as const, value: 8500, email: "priya.p@outlook.com", phone: "512-555-0302" },
    { first: "Tom", last: "Davis", source: "ANGI" as const, status: "NEW" as const, value: 1200, email: "tom.davis@yahoo.com", phone: "512-555-0303" },
    { first: "Rachel", last: "Kim", source: "YELP" as const, status: "NEW" as const, value: 3200, email: "rachel.kim@gmail.com", phone: "512-555-0304" },
    { first: "Derek", last: "Washington", source: "PHONE" as const, status: "NEW" as const, value: 950, email: "dwash@icloud.com", phone: "512-555-0305" },
    // CONTACTED column (4 leads)
    { first: "Amy", last: "White", source: "REFERRAL" as const, status: "CONTACTED" as const, value: 4500, email: "amy.white@gmail.com", phone: "512-555-0306" },
    { first: "Carlos", last: "Diaz", source: "GOOGLE" as const, status: "CONTACTED" as const, value: 7200, email: "carlos.d@hotmail.com", phone: "512-555-0307" },
    { first: "Karen", last: "Brown", source: "WEBSITE" as const, status: "CONTACTED" as const, value: 1800, email: "kbrown@proton.com", phone: "512-555-0308" },
    { first: "Steve", last: "Lee", source: "ANGI" as const, status: "CONTACTED" as const, value: 15000, email: "steve.lee@biz.com", phone: "512-555-0309" },
    // ESTIMATE_SENT column (3 leads)
    { first: "Nina", last: "Hernandez", source: "REFERRAL" as const, status: "ESTIMATE_SENT" as const, value: 6500, email: "nina.h@gmail.com", phone: "512-555-0310" },
    { first: "Brad", last: "Wilson", source: "GOOGLE" as const, status: "ESTIMATE_SENT" as const, value: 2200, email: "brad.w@outlook.com", phone: "512-555-0311" },
    { first: "Diana", last: "King", source: "YELP" as const, status: "ESTIMATE_SENT" as const, value: 12000, email: "diana.king@gmail.com", phone: "512-555-0312" },
    // FOLLOW_UP column (2 leads)
    { first: "Omar", last: "Hassan", source: "PHONE" as const, status: "FOLLOW_UP" as const, value: 18000, email: "omar.h@company.com", phone: "512-555-0313" },
    { first: "Sue", last: "Taylor", source: "WALK_IN" as const, status: "FOLLOW_UP" as const, value: 3500, email: "sue.t@gmail.com", phone: "512-555-0314" },
    // WON column (2 leads — converted)
    { first: "Frank", last: "Moore", source: "REFERRAL" as const, status: "WON" as const, value: 7500, email: "frank.m@gmail.com", phone: "512-555-0315" },
    { first: "Helen", last: "Baker", source: "GOOGLE" as const, status: "WON" as const, value: 4200, email: "helen.b@yahoo.com", phone: "512-555-0316" },
    // LOST column (2 leads)
    { first: "Greg", last: "Clark", source: "ANGI" as const, status: "LOST" as const, value: 2800, email: "greg.c@hotmail.com", phone: "512-555-0317" },
    { first: "Wendy", last: "Adams", source: "WEBSITE" as const, status: "LOST" as const, value: 5500, email: "wendy.a@icloud.com", phone: "512-555-0318" },
  ];

  for (const l of leadConfigs) {
    await db.lead.create({
      data: {
        tenantId,
        firstName: l.first,
        lastName: l.last,
        email: l.email,
        phone: l.phone,
        source: l.source,
        status: l.status,
        assignedToId: ownerId,
        estimatedValue: l.value,
        followUpDate: ["CONTACTED", "FOLLOW_UP"].includes(l.status) ? futureDate(7) : null,
        lostReason: l.status === "LOST" ? "Went with competitor — lower price quote" : null,
      },
    });
  }
  console.log(`  ✓ ${leadConfigs.length} leads (5 NEW, 4 CONTACTED, 3 EST_SENT, 2 FOLLOW_UP, 2 WON, 2 LOST)`);

  // ═══════════════════════════════════════════════════════
  // 9. MAINTENANCE AGREEMENTS — 5 total
  // ═══════════════════════════════════════════════════════
  console.log("Creating maintenance agreements...");
  const agreementConfigs = [
    { cust: 0, name: "Silver Protection Plan", status: "ACTIVE" as const, price: 299, billing: "ANNUAL" as const, renewal: "AUTO" as const, visits: 2, used: 1, benefits: "2 annual tune-ups, 15% parts discount, priority scheduling" },
    { cust: 3, name: "Gold All-Inclusive Plan", status: "ACTIVE" as const, price: 149, billing: "MONTHLY" as const, renewal: "AUTO" as const, visits: 4, used: 2, benefits: "4 visits/year, all parts included, 24/7 emergency line, priority scheduling" },
    { cust: 7, name: "Platinum Commercial Plan", status: "ACTIVE" as const, price: 499, billing: "MONTHLY" as const, renewal: "AUTO" as const, visits: 6, used: 3, benefits: "6 visits/year, all labor & parts, same-day emergency, dedicated tech" },
    { cust: 4, name: "Bronze Basic Plan", status: "EXPIRED" as const, price: 149, billing: "ANNUAL" as const, renewal: "MANUAL" as const, visits: 1, used: 1, benefits: "1 annual inspection" },
    { cust: 9, name: "Silver Protection Plan", status: "ACTIVE" as const, price: 299, billing: "ANNUAL" as const, renewal: "AUTO" as const, visits: 2, used: 0, benefits: "2 annual tune-ups, 15% parts discount, priority scheduling" },
  ];

  for (const a of agreementConfigs) {
    const agreement = await db.maintenanceAgreement.create({
      data: {
        tenantId,
        customerId: customers[a.cust].id,
        name: a.name,
        status: a.status,
        startDate: a.status === "EXPIRED" ? new Date("2025-01-01") : new Date("2025-06-01"),
        endDate: a.status === "EXPIRED" ? new Date("2026-01-01") : new Date("2026-06-01"),
        renewalType: a.renewal,
        price: a.price,
        billingFrequency: a.billing,
        visitsIncluded: a.visits,
        visitsUsed: a.used,
        benefits: a.benefits,
      },
    });

    for (let v = 0; v < a.used; v++) {
      await db.maintenanceVisit.create({
        data: {
          agreementId: agreement.id,
          scheduledDate: pastDate(30 + v * 60),
          status: "COMPLETED",
          completedDate: pastDate(30 + v * 60),
        },
      });
    }
    // Add upcoming scheduled visit for active agreements
    if (a.status === "ACTIVE" && a.used < a.visits) {
      await db.maintenanceVisit.create({
        data: {
          agreementId: agreement.id,
          scheduledDate: futureDate(30),
          status: "SCHEDULED",
        },
      });
    }
  }
  console.log(`  ✓ ${agreementConfigs.length} agreements (${agreementConfigs.filter((a) => a.status === "ACTIVE").length} active)`);

  // ═══════════════════════════════════════════════════════
  // 10. COMMUNICATIONS — 12 realistic messages
  // ═══════════════════════════════════════════════════════
  console.log("Creating communications...");
  const comms = [
    { cust: 0, job: 0, type: "SMS" as const, dir: "OUTBOUND" as const, content: "Hi Sarah, your technician Marcus is on the way! ETA 20 minutes. 🔧" },
    { cust: 0, job: 0, type: "SMS" as const, dir: "INBOUND" as const, content: "Great, thank you! The gate code is 4521." },
    { cust: 3, job: 1, type: "EMAIL" as const, dir: "OUTBOUND" as const, content: "Hi David, your quarterly maintenance for the rooftop units is confirmed for today at 10:30 AM. Our tech will check all 3 units. Please ensure roof access is available.", subject: "Maintenance Appointment Confirmed" },
    { cust: 1, job: 2, type: "PHONE_CALL" as const, dir: "INBOUND" as const, content: "Customer called about grinding noise from heat pump. Reported it started yesterday evening. Dispatched Jake for urgent service call." },
    { cust: 7, job: null, type: "EMAIL" as const, dir: "OUTBOUND" as const, content: "Hi James, your Platinum plan renewal is coming up on June 1st. As a valued customer, we'd like to offer you the same rate of $499/mo. Would you like to continue? Reply to confirm.", subject: "Platinum Plan Renewal Notice" },
    { cust: 9, job: 7, type: "SMS" as const, dir: "OUTBOUND" as const, content: "URGENT: We've dispatched a technician to your restaurant immediately. Tommy is en route — ETA 15 minutes." },
    { cust: 9, job: 7, type: "SMS" as const, dir: "INBOUND" as const, content: "Thank you so much! The walk-in is at 42 degrees and rising. We moved everything to the backup cooler for now." },
    { cust: 5, job: null, type: "EMAIL" as const, dir: "OUTBOUND" as const, content: "Hi Robert, just a reminder: your spring AC tune-up is coming up! We recommend scheduling before the summer heat hits. Book online or call us at 512-555-1000.", subject: "Spring Tune-Up Reminder" },
    { cust: 2, job: null, type: "NOTE" as const, dir: "OUTBOUND" as const, content: "Jennifer mentioned interest in a whole-home air purifier. Follow up after furnace repair is complete." },
    { cust: 4, job: null, type: "SMS" as const, dir: "OUTBOUND" as const, content: "Hi Lisa, your maintenance visit is confirmed for this afternoon at 1 PM. See you soon!" },
    { cust: 8, job: null, type: "EMAIL" as const, dir: "OUTBOUND" as const, content: "Hi Amanda, thanks for your interest in the Carrier Infinity air purifier! I've attached an estimate for the installation. Let me know if you have any questions.", subject: "Your Air Purifier Estimate" },
    { cust: 6, job: null, type: "PHONE_CALL" as const, dir: "INBOUND" as const, content: "Maria called about AC clicking. Intermittent issue — works fine for an hour then starts clicking. Added to unassigned queue as urgent." },
  ];

  for (const c of comms) {
    await db.communication.create({
      data: {
        tenantId,
        customerId: customers[c.cust].id,
        jobId: c.job !== null ? allJobs[c.job]?.id : null,
        type: c.type,
        direction: c.dir,
        content: c.content,
        subject: "subject" in c ? (c as { subject: string }).subject : null,
        sentById: ownerId,
        status: "DELIVERED",
      },
    });
  }
  console.log(`  ✓ ${comms.length} communications`);

  // ═══════════════════════════════════════════════════════
  // 11. MESSAGE TEMPLATES — 4 templates
  // ═══════════════════════════════════════════════════════
  console.log("Creating message templates...");
  await Promise.all([
    db.messageTemplate.create({
      data: {
        tenantId, name: "Appointment Reminder", type: "SMS",
        body: "Hi {{customer_name}}, this is a reminder about your appointment tomorrow at {{time}}. Reply CONFIRM to confirm or call us to reschedule.",
      },
    }),
    db.messageTemplate.create({
      data: {
        tenantId, name: "Estimate Follow-Up", type: "EMAIL",
        subject: "Your Estimate from {{company_name}}",
        body: "Hi {{customer_name}},\n\nThank you for the opportunity to quote your project. Your estimate is ready for review — click the link below to view and approve.\n\nIf you have any questions, we're happy to help!\n\nBest regards,\n{{company_name}}",
      },
    }),
    db.messageTemplate.create({
      data: {
        tenantId, name: "Payment Thank You", type: "SMS",
        body: "Thank you for your payment of ${{amount}}, {{customer_name}}! We appreciate your business. Leave us a review: {{review_link}}",
      },
    }),
    db.messageTemplate.create({
      data: {
        tenantId, name: "Tech On The Way", type: "SMS",
        body: "Hi {{customer_name}}, your technician {{tech_name}} is on the way! Estimated arrival: {{eta}}. 🔧",
      },
    }),
  ]);
  console.log(`  ✓ 4 message templates`);

  // ═══════════════════════════════════════════════════════
  // 12. WORKFLOWS — 3 automated workflows
  // ═══════════════════════════════════════════════════════
  console.log("Creating workflows...");
  await Promise.all([
    db.workflow.create({
      data: {
        tenantId, name: "Job Completion Follow-Up", trigger: "JOB_COMPLETED", isActive: true,
        steps: [
          { delayDays: 0, action: "SEND_SMS", note: "Thank you for choosing us! How was your service today?" },
          { delayDays: 1, action: "SEND_EMAIL", note: "We'd love your feedback — please leave us a review!" },
          { delayDays: 7, action: "SEND_EMAIL", note: "Check-in: Is everything still working well after our visit?" },
        ],
      },
    }),
    db.workflow.create({
      data: {
        tenantId, name: "Overdue Invoice Reminder", trigger: "INVOICE_OVERDUE", isActive: true,
        steps: [
          { delayDays: 0, action: "SEND_EMAIL", note: "Friendly reminder: Invoice #{{invoice_number}} is due" },
          { delayDays: 3, action: "SEND_SMS", note: "Reminder: Invoice #{{invoice_number}} is now overdue. Pay online: {{link}}" },
          { delayDays: 7, action: "SEND_EMAIL", note: "Final notice: Invoice #{{invoice_number}} — please contact us" },
        ],
      },
    }),
    db.workflow.create({
      data: {
        tenantId, name: "Maintenance Due Notification", trigger: "MAINTENANCE_DUE", isActive: true,
        steps: [
          { delayDays: 0, action: "SEND_EMAIL", note: "Time for your seasonal maintenance! Book your visit online." },
          { delayDays: 5, action: "SEND_SMS", note: "Don't forget to schedule your maintenance visit before summer!" },
        ],
      },
    }),
  ]);
  console.log(`  ✓ 3 workflows`);

  // ═══════════════════════════════════════════════════════
  // SUMMARY
  // ═══════════════════════════════════════════════════════
  console.log("\n═══════════════════════════════════════════════════════");
  console.log("  🎬 Video-ready demo data seeded successfully!");
  console.log("═══════════════════════════════════════════════════════");
  console.log(`  Technicians:     3 (+ 1 owner = 4 dispatch rows)`);
  console.log(`  Customers:       ${customers.length}`);
  console.log(`  Equipment:       ${equipment.length}`);
  console.log(`  PriceBook Items: ${priceItems.length}`);
  console.log(`  Jobs Total:      ${allJobs.length}`);
  console.log(`    ├─ Today (dispatch): ${todayJobs.length}`);
  console.log(`    ├─ Unassigned (queue): ${unassigned.length}`);
  console.log(`    └─ Historical (reports): 18`);
  console.log(`  Estimates:       ${estimates.length} (${estConfigs.filter((e) => e.gbb).length} Good-Better-Best)`);
  console.log(`  Invoices:        ${invoiceData.length} (90-day revenue history)`);
  console.log(`  Leads:           ${leadConfigs.length} (funnel: 5→4→3→2→2→2)`);
  console.log(`  Agreements:      ${agreementConfigs.length} (${agreementConfigs.filter((a) => a.status === "ACTIVE").length} active)`);
  console.log(`  Communications:  ${comms.length}`);
  console.log(`  Templates:       4`);
  console.log(`  Workflows:       3`);
  console.log("\n  📹 Ready for recording! Run: npm run dev\n");

  await pool.end();
}

main().catch((e) => {
  console.error("Error:", e);
  process.exit(1);
});
