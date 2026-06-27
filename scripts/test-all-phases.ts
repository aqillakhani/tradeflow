/**
 * Comprehensive integration test for all TradeFlow phases.
 * Runs against the live database via Prisma directly.
 * Tests data models, business logic, and relationships.
 *
 * Usage: npx tsx scripts/test-all-phases.ts
 */

import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { Pool } from "pg";

// Load env
import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool as any);
const db = new PrismaClient({ adapter });

let passed = 0;
let failed = 0;
const errors: string[] = [];

function assert(condition: boolean, message: string) {
  if (condition) {
    passed++;
    console.log(`  ✓ ${message}`);
  } else {
    failed++;
    errors.push(message);
    console.log(`  ✗ FAIL: ${message}`);
  }
}

// Track created IDs for cleanup
const cleanup: { model: string; id: string }[] = [];

async function main() {
  console.log("═══════════════════════════════════════════════");
  console.log("  TradeFlow Comprehensive Integration Tests");
  console.log("═══════════════════════════════════════════════\n");

  // Find existing tenant
  const tenant = await db.tenant.findFirst();
  if (!tenant) {
    console.log("ERROR: No tenant found. Create one first via the app.");
    process.exit(1);
  }
  const tenantId = tenant.id;

  const user = await db.user.findFirst({ where: { tenantId } });
  if (!user) {
    console.log("ERROR: No user found.");
    process.exit(1);
  }
  const userId = user.id;

  console.log(`Tenant: ${tenant.name} (${tenantId})`);
  console.log(`User: ${user.name} (${userId})\n`);

  // ═══════════════════════════════════════
  // PHASE 1: Auth, Tenants, Users, Customers, Equipment
  // ═══════════════════════════════════════
  console.log("── PHASE 1: Foundation ──────────────────────\n");

  // Tenant
  assert(!!tenant.id, "Tenant exists with valid ID");
  assert(!!tenant.clerkOrgId, "Tenant has clerkOrgId");
  assert(!!tenant.name, "Tenant has name");
  assert(!!tenant.slug, "Tenant has slug");
  assert(tenant.onboardingStatus === "PENDING" || tenant.onboardingStatus === "COMPLETED", "Tenant has valid onboarding status");

  // User
  assert(!!user.clerkUserId, "User has clerkUserId");
  assert(["OWNER", "OFFICE_MANAGER", "DISPATCHER", "TECHNICIAN"].includes(user.role), "User has valid role");
  assert(user.isActive === true, "User is active");
  assert(user.tenantId === tenantId, "User belongs to correct tenant");

  // Customer CRUD
  console.log("\n  Customer CRUD:");
  const customer = await db.customer.create({
    data: {
      tenantId, firstName: "Test", lastName: "Customer", email: "test@example.com",
      phone: "555-0100", street: "123 Test St", city: "Testville", state: "TX", zip: "75001",
      source: "GOOGLE", tags: ["test", "vip"], createdById: userId,
    },
  });
  cleanup.push({ model: "customer", id: customer.id });
  assert(!!customer.id, "Customer created");
  assert(customer.tenantId === tenantId, "Customer tenant isolation");
  assert(customer.tags.length === 2, "Customer tags saved");

  const foundCustomer = await db.customer.findFirst({ where: { id: customer.id, tenantId } });
  assert(!!foundCustomer, "Customer retrievable by ID + tenantId");

  const updatedCustomer = await db.customer.update({
    where: { id: customer.id },
    data: { firstName: "Updated" },
  });
  assert(updatedCustomer.firstName === "Updated", "Customer updated");

  // Multi-tenant isolation check
  const wrongTenant = await db.customer.findFirst({
    where: { id: customer.id, tenantId: "nonexistent_tenant" },
  });
  assert(!wrongTenant, "Customer NOT accessible with wrong tenantId (isolation)");

  // Equipment
  console.log("\n  Equipment CRUD:");
  const equipment = await db.customerEquipment.create({
    data: {
      tenantId, customerId: customer.id, equipmentType: "FURNACE",
      brand: "Carrier", model: "58STA", serialNumber: "ABC123",
      installDate: new Date("2023-01-15"), warrantyExpiration: new Date("2028-01-15"),
    },
  });
  cleanup.push({ model: "equipment", id: equipment.id });
  assert(!!equipment.id, "Equipment created");
  assert(equipment.equipmentType === "FURNACE", "Equipment type correct");
  assert(equipment.customerId === customer.id, "Equipment linked to customer");

  const custWithEquip = await db.customer.findFirst({
    where: { id: customer.id },
    include: { equipment: true },
  });
  assert(custWithEquip!.equipment.length === 1, "Customer has equipment relation");

  // ═══════════════════════════════════════
  // PHASE 2: PriceBook, Jobs, Dispatch
  // ═══════════════════════════════════════
  console.log("\n── PHASE 2: Jobs & Scheduling ───────────────\n");

  // PriceBook
  console.log("  PriceBook CRUD:");
  const serviceItem = await db.priceBookItem.create({
    data: {
      tenantId, name: "AC Tune-Up", category: "SERVICE", tradeCategory: "HVAC",
      unitPrice: 149.00, unitCost: 45.00, durationMinutes: 60, taxRate: 8.25,
    },
  });
  cleanup.push({ model: "pricebook", id: serviceItem.id });
  assert(!!serviceItem.id, "Service PriceBook item created");
  assert(serviceItem.unitPrice === 149.00, "Service price correct");

  const laborItem = await db.priceBookItem.create({
    data: {
      tenantId, name: "Standard Labor", category: "LABOR", tradeCategory: "GENERAL",
      unitPrice: 95.00, unitCost: 35.00,
    },
  });
  cleanup.push({ model: "pricebook", id: laborItem.id });
  assert(laborItem.category === "LABOR", "Labor item created");

  const materialItem = await db.priceBookItem.create({
    data: {
      tenantId, name: "Capacitor 45/5", category: "MATERIAL", tradeCategory: "HVAC",
      unitPrice: 85.00, unitCost: 28.50, sku: "CAP-455",
    },
  });
  cleanup.push({ model: "pricebook", id: materialItem.id });
  assert(materialItem.sku === "CAP-455", "Material with SKU created");

  // Bundle
  const bundleItem = await db.priceBookItem.create({
    data: {
      tenantId, name: "Winter Package", category: "BUNDLE", tradeCategory: "HVAC",
      unitPrice: 249.00, unitCost: 80.00,
    },
  });
  cleanup.push({ model: "pricebook", id: bundleItem.id });
  await db.priceBookBundleItem.create({
    data: { bundleId: bundleItem.id, itemId: serviceItem.id, quantity: 1 },
  });
  const bundleWithItems = await db.priceBookItem.findFirst({
    where: { id: bundleItem.id },
    include: { bundleChildren: { include: { item: true } } },
  });
  assert(bundleWithItems!.bundleChildren.length === 1, "Bundle contains items");

  // Job CRUD
  console.log("\n  Job Lifecycle:");
  const job = await db.job.create({
    data: {
      tenantId, jobNumber: 9999, customerId: customer.id, jobType: "SERVICE_CALL",
      priority: "NORMAL", description: "Test AC repair", estimatedDurationMin: 90,
      address: "123 Test St", createdById: userId,
    },
  });
  cleanup.push({ model: "job", id: job.id });
  assert(!!job.id, "Job created");
  assert(job.status === "UNSCHEDULED", "Job starts as UNSCHEDULED");
  assert(job.jobNumber === 9999, "Job number assigned");

  // Status transitions
  const scheduled = await db.job.update({ where: { id: job.id }, data: { status: "SCHEDULED", scheduledDate: new Date() } });
  assert(scheduled.status === "SCHEDULED", "Job → SCHEDULED");

  const dispatched = await db.job.update({ where: { id: job.id }, data: { status: "DISPATCHED", assignedTechIds: [userId] } });
  assert(dispatched.status === "DISPATCHED", "Job → DISPATCHED");
  assert(dispatched.assignedTechIds.length === 1, "Job has assigned tech");

  const enRoute = await db.job.update({ where: { id: job.id }, data: { status: "EN_ROUTE" } });
  assert(enRoute.status === "EN_ROUTE", "Job → EN_ROUTE");

  const inProgress = await db.job.update({ where: { id: job.id }, data: { status: "IN_PROGRESS", actualStartTime: new Date() } });
  assert(inProgress.status === "IN_PROGRESS", "Job → IN_PROGRESS");

  const completed = await db.job.update({ where: { id: job.id }, data: { status: "COMPLETED", actualEndTime: new Date() } });
  assert(completed.status === "COMPLETED", "Job → COMPLETED");

  // Job Line Items
  console.log("\n  Job Line Items:");
  const lineItem = await db.jobLineItem.create({
    data: {
      jobId: job.id, priceBookItemId: serviceItem.id,
      description: "AC Tune-Up", quantity: 1, unitPrice: 149.00, unitCost: 45.00, taxRate: 8.25,
    },
  });
  assert(!!lineItem.id, "Job line item created from PriceBook");

  const lineItem2 = await db.jobLineItem.create({
    data: {
      jobId: job.id, description: "Custom repair work", quantity: 2, unitPrice: 95.00,
    },
  });
  assert(!!lineItem2.id, "Custom job line item created");

  const jobWithItems = await db.job.findFirst({
    where: { id: job.id },
    include: { lineItems: true },
  });
  assert(jobWithItems!.lineItems.length === 2, "Job has 2 line items");

  // Job Notes
  const note = await db.jobNote.create({
    data: { jobId: job.id, userId, content: "Test internal note", isInternal: true },
  });
  assert(note.isInternal === true, "Internal note created");

  // Job Time Entry
  const clockIn = new Date(Date.now() - 3600000); // 1 hour ago
  const timeEntry = await db.jobTimeEntry.create({
    data: { jobId: job.id, userId, clockIn, entryType: "ON_SITE" },
  });
  const clockedOut = await db.jobTimeEntry.update({
    where: { id: timeEntry.id },
    data: { clockOut: new Date(), durationMin: 60 },
  });
  assert(clockedOut.durationMin === 60, "Time entry clocked out (60 min)");

  // ═══════════════════════════════════════
  // PHASE 3: Estimates, Invoices, Payments
  // ═══════════════════════════════════════
  console.log("\n── PHASE 3: Estimates & Invoices ────────────\n");

  // Estimate
  console.log("  Estimate Lifecycle:");
  const estimate = await db.estimate.create({
    data: {
      tenantId, estimateNumber: 9999, token: `test_est_${Date.now()}`,
      customerId: customer.id, createdById: userId, isGoodBetterBest: false,
      validUntil: new Date(Date.now() + 30 * 86400000),
    },
  });
  cleanup.push({ model: "estimate", id: estimate.id });
  assert(!!estimate.id, "Estimate created");
  assert(estimate.status === "DRAFT", "Estimate starts as DRAFT");
  assert(!!estimate.token, "Estimate has public token");

  // Estimate Option + Line Items
  const option = await db.estimateOption.create({
    data: { estimateId: estimate.id, tier: "SINGLE", name: "Standard Repair" },
  });
  const estLineItem = await db.estimateLineItem.create({
    data: { optionId: option.id, description: "AC Repair", quantity: 1, unitPrice: 350.00, taxRate: 8.25 },
  });
  assert(!!estLineItem.id, "Estimate line item created");

  // Good-Better-Best
  const gbbEstimate = await db.estimate.create({
    data: {
      tenantId, estimateNumber: 9998, token: `test_gbb_${Date.now()}`,
      customerId: customer.id, createdById: userId, isGoodBetterBest: true,
    },
  });
  cleanup.push({ model: "estimate", id: gbbEstimate.id });
  const goodOpt = await db.estimateOption.create({ data: { estimateId: gbbEstimate.id, tier: "GOOD", name: "Basic" } });
  const betterOpt = await db.estimateOption.create({ data: { estimateId: gbbEstimate.id, tier: "BETTER", name: "Standard" } });
  const bestOpt = await db.estimateOption.create({ data: { estimateId: gbbEstimate.id, tier: "BEST", name: "Premium" } });

  const gbbWithOpts = await db.estimate.findFirst({
    where: { id: gbbEstimate.id },
    include: { options: true },
  });
  assert(gbbWithOpts!.options.length === 3, "GBB estimate has 3 options");
  assert(gbbWithOpts!.isGoodBetterBest === true, "GBB flag set correctly");

  // Estimate status flow
  await db.estimate.update({ where: { id: estimate.id }, data: { status: "SENT", sentAt: new Date() } });
  await db.estimate.update({ where: { id: estimate.id }, data: { status: "VIEWED", viewedAt: new Date() } });
  const accepted = await db.estimate.update({
    where: { id: estimate.id },
    data: { status: "ACCEPTED", signatureUrl: "data:image/png;base64,test", signedAt: new Date() },
  });
  assert(accepted.status === "ACCEPTED", "Estimate → ACCEPTED");
  assert(!!accepted.signatureUrl, "Signature captured");

  // Invoice
  console.log("\n  Invoice Lifecycle:");
  const invoice = await db.invoice.create({
    data: {
      tenantId, invoiceNumber: 9999, token: `test_inv_${Date.now()}`,
      customerId: customer.id, estimateId: estimate.id, createdById: userId,
      subtotal: 350.00, tax: 28.88, total: 378.88, amountDue: 378.88,
      dueDate: new Date(Date.now() + 30 * 86400000),
    },
  });
  cleanup.push({ model: "invoice", id: invoice.id });
  assert(!!invoice.id, "Invoice created");
  assert(invoice.status === "DRAFT", "Invoice starts as DRAFT");
  assert(invoice.amountDue === 378.88, "Invoice amount due correct");

  // Invoice Line Items
  await db.invoiceLineItem.create({
    data: { invoiceId: invoice.id, description: "AC Repair", quantity: 1, unitPrice: 350.00, taxRate: 8.25 },
  });

  // Payment - partial
  const payment1 = await db.payment.create({
    data: { invoiceId: invoice.id, amount: 200.00, paymentMethod: "CARD", stripePaymentId: "pi_mock_test" },
  });
  assert(!!payment1.id, "Partial payment recorded");
  assert(payment1.paymentMethod === "CARD", "Payment method correct");

  // Update invoice after payment
  await db.invoice.update({
    where: { id: invoice.id },
    data: { amountPaid: 200.00, amountDue: 178.88, status: "PARTIALLY_PAID" },
  });

  // Payment - remaining
  await db.payment.create({
    data: { invoiceId: invoice.id, amount: 178.88, paymentMethod: "CASH" },
  });
  const paidInvoice = await db.invoice.update({
    where: { id: invoice.id },
    data: { amountPaid: 378.88, amountDue: 0, status: "PAID", paidAt: new Date() },
  });
  assert(paidInvoice.status === "PAID", "Invoice → PAID after full payment");
  assert(paidInvoice.amountDue === 0, "Amount due is $0");

  const invoicePayments = await db.payment.findMany({ where: { invoiceId: invoice.id } });
  assert(invoicePayments.length === 2, "Invoice has 2 payment records");

  // ═══════════════════════════════════════
  // PHASE 4: Leads, Agreements, Communications, Workflows
  // ═══════════════════════════════════════
  console.log("\n── PHASE 4: Leads, Agreements, Comms ───────\n");

  // Lead Pipeline
  console.log("  Lead Pipeline:");
  const lead = await db.lead.create({
    data: {
      tenantId, firstName: "Jane", lastName: "Prospect", email: "jane@test.com",
      phone: "555-0200", source: "GOOGLE", status: "NEW", estimatedValue: 5000,
      assignedToId: userId, followUpDate: new Date(Date.now() + 7 * 86400000),
    },
  });
  cleanup.push({ model: "lead", id: lead.id });
  assert(lead.status === "NEW", "Lead starts as NEW");

  // Lead status transitions (Kanban)
  await db.lead.update({ where: { id: lead.id }, data: { status: "CONTACTED" } });
  await db.lead.update({ where: { id: lead.id }, data: { status: "ESTIMATE_SENT" } });
  await db.lead.update({ where: { id: lead.id }, data: { status: "FOLLOW_UP" } });
  const wonLead = await db.lead.update({ where: { id: lead.id }, data: { status: "WON" } });
  assert(wonLead.status === "WON", "Lead → WON through full pipeline");

  // Lead Notes
  const leadNote = await db.leadNote.create({
    data: { leadId: lead.id, userId, content: "Spoke with Jane, interested in AC install" },
  });
  assert(!!leadNote.id, "Lead note created");

  // Lost lead
  const lostLead = await db.lead.create({
    data: { tenantId, firstName: "Lost", lastName: "Lead", source: "YELP", status: "LOST", lostReason: "Went with competitor" },
  });
  cleanup.push({ model: "lead", id: lostLead.id });
  assert(lostLead.lostReason === "Went with competitor", "Lost lead has reason");

  // Source stats
  const sourceGroups = await db.lead.groupBy({
    by: ["source"],
    where: { tenantId },
    _count: { id: true },
  });
  assert(sourceGroups.length >= 1, "Lead source grouping works");

  // Maintenance Agreement
  console.log("\n  Maintenance Agreements:");
  const agreement = await db.maintenanceAgreement.create({
    data: {
      tenantId, customerId: customer.id, name: "Annual HVAC Tune-Up Plan",
      status: "ACTIVE", startDate: new Date(), endDate: new Date(Date.now() + 365 * 86400000),
      renewalType: "AUTO", price: 199.00, billingFrequency: "ANNUAL",
      coveredEquipmentIds: [equipment.id], visitsIncluded: 2, benefits: "15% discount on repairs",
    },
  });
  cleanup.push({ model: "agreement", id: agreement.id });
  assert(agreement.status === "ACTIVE", "Agreement active");
  assert(agreement.visitsIncluded === 2, "Agreement includes 2 visits");
  assert(agreement.coveredEquipmentIds.length === 1, "Equipment linked to agreement");

  // Maintenance Visit
  const visit = await db.maintenanceVisit.create({
    data: { agreementId: agreement.id, scheduledDate: new Date(Date.now() + 30 * 86400000) },
  });
  assert(visit.status === "SCHEDULED", "Visit starts as SCHEDULED");

  const completedVisit = await db.maintenanceVisit.update({
    where: { id: visit.id },
    data: { status: "COMPLETED", completedDate: new Date() },
  });
  assert(completedVisit.status === "COMPLETED", "Visit → COMPLETED");

  // Communications
  console.log("\n  Communications:");
  const sms = await db.communication.create({
    data: {
      tenantId, customerId: customer.id, type: "SMS", direction: "OUTBOUND",
      content: "Hi Test, your technician is on the way!", sentById: userId, status: "SENT",
    },
  });
  cleanup.push({ model: "communication", id: sms.id });
  assert(sms.type === "SMS", "SMS communication created");

  const emailComm = await db.communication.create({
    data: {
      tenantId, customerId: customer.id, type: "EMAIL", direction: "OUTBOUND",
      content: "Please find your invoice attached.", subject: "Invoice #9999",
      sentById: userId, status: "SENT",
    },
  });
  cleanup.push({ model: "communication", id: emailComm.id });
  assert(!!emailComm.subject, "Email has subject");

  const phoneCall = await db.communication.create({
    data: {
      tenantId, customerId: customer.id, type: "PHONE_CALL", direction: "INBOUND",
      content: "Customer called about AC making noise", sentById: userId, status: "DELIVERED",
    },
  });
  cleanup.push({ model: "communication", id: phoneCall.id });
  assert(phoneCall.direction === "INBOUND", "Inbound phone call logged");

  // Message Templates
  const template = await db.messageTemplate.create({
    data: {
      tenantId, name: "Appointment Reminder", type: "SMS",
      body: "Hi {{customer_first_name}}, reminder: your appointment is tomorrow at {{job_time}}.",
    },
  });
  cleanup.push({ model: "template", id: template.id });
  assert(template.body.includes("{{customer_first_name}}"), "Template has merge tags");

  // Customer communication timeline
  const custComms = await db.communication.findMany({
    where: { tenantId, customerId: customer.id },
    orderBy: { sentAt: "desc" },
  });
  assert(custComms.length === 3, "Customer has 3 communications (SMS + email + call)");

  // Workflow
  console.log("\n  Workflows:");
  const workflow = await db.workflow.create({
    data: {
      tenantId, name: "Post-Job Review Request", trigger: "JOB_COMPLETED",
      steps: [
        { delayDays: 3, action: "SEND_SMS", templateId: template.id },
        { delayDays: 7, action: "SEND_EMAIL" },
        { delayDays: 14, action: "CREATE_TASK", note: "Follow up manually" },
      ],
      isActive: true,
    },
  });
  cleanup.push({ model: "workflow", id: workflow.id });
  assert(workflow.isActive === true, "Workflow active");
  assert(Array.isArray(workflow.steps), "Workflow steps is JSON array");
  assert((workflow.steps as unknown as any[]).length === 3, "Workflow has 3 steps");

  // Workflow Log
  const wfLog = await db.workflowLog.create({
    data: { workflowId: workflow.id, tenantId, status: "WOULD_FIRE", notes: "Mock: would send SMS" },
  });
  assert(wfLog.status === "WOULD_FIRE", "Workflow log in mock mode");

  // ═══════════════════════════════════════
  // PHASE 5: Reports, Admin, Stripe fields
  // ═══════════════════════════════════════
  console.log("\n── PHASE 5: Reports & Admin ─────────────────\n");

  // Stripe Connect fields on Tenant
  console.log("  Stripe Connect fields:");
  const tenantWithStripe = await db.tenant.update({
    where: { id: tenantId },
    data: { stripeConnectAccountId: "acct_test_123", stripeConnectStatus: "ACTIVE" },
  });
  assert(tenantWithStripe.stripeConnectAccountId === "acct_test_123", "Stripe account ID saved");
  assert(tenantWithStripe.stripeConnectStatus === "ACTIVE", "Stripe status saved");

  // Reset
  await db.tenant.update({
    where: { id: tenantId },
    data: { stripeConnectAccountId: null, stripeConnectStatus: "NOT_STARTED" },
  });

  // Cross-model relationship checks
  console.log("\n  Cross-model relationships:");
  const fullCustomer = await db.customer.findFirst({
    where: { id: customer.id },
    include: {
      equipment: true,
      jobs: true,
      estimates: true,
      invoices: true,
      leads: true,
      agreements: true,
      communications: true,
    },
  });
  assert(fullCustomer!.equipment.length >= 1, "Customer → Equipment relation");
  assert(fullCustomer!.jobs.length >= 1, "Customer → Jobs relation");
  assert(fullCustomer!.estimates.length >= 1, "Customer → Estimates relation");
  assert(fullCustomer!.invoices.length >= 1, "Customer → Invoices relation");
  assert(fullCustomer!.communications.length >= 3, "Customer → Communications relation");

  const fullUser = await db.user.findFirst({
    where: { id: userId },
    include: {
      jobsCreated: true,
      jobNotes: true,
      timeEntries: true,
      estimatesCreated: true,
      invoicesCreated: true,
      leadsAssigned: true,
      leadNotes: true,
      communicationsSent: true,
    },
  });
  assert(fullUser!.jobsCreated.length >= 1, "User → Jobs Created relation");
  assert(fullUser!.estimatesCreated.length >= 1, "User → Estimates Created relation");
  assert(fullUser!.invoicesCreated.length >= 1, "User → Invoices Created relation");
  assert(fullUser!.leadsAssigned.length >= 1, "User → Leads Assigned relation");

  // Multi-tenant isolation final check
  console.log("\n  Multi-tenant isolation:");
  const allCustomers = await db.customer.findMany({ where: { tenantId } });
  const allJobs = await db.job.findMany({ where: { tenantId } });
  const allInvoices = await db.invoice.findMany({ where: { tenantId } });
  assert(allCustomers.every((c) => c.tenantId === tenantId), "All customers belong to tenant");
  assert(allJobs.every((j) => j.tenantId === tenantId), "All jobs belong to tenant");
  assert(allInvoices.every((i) => i.tenantId === tenantId), "All invoices belong to tenant");

  // ═══════════════════════════════════════
  // PHASE 6: Maps, AI, QuickBooks, TechLocation
  // ═══════════════════════════════════════
  console.log("\n── PHASE 6: Integrations ────────────────────\n");

  // Technician Location model
  console.log("  Technician Location (GPS):");
  const techLocation = await db.technicianLocation.upsert({
    where: { userId },
    create: { userId, lat: 32.7767, lng: -96.7970 },
    update: { lat: 32.7767, lng: -96.7970 },
  });
  assert(!!techLocation.id, "TechnicianLocation created/updated");
  assert(techLocation.lat === 32.7767, "Location lat correct");
  assert(techLocation.lng === -96.7970, "Location lng correct");

  const userWithLocation = await db.user.findFirst({
    where: { id: userId },
    include: { location: true },
  });
  assert(!!userWithLocation?.location, "User → TechnicianLocation relation");

  // QuickBooks fields on Customer
  console.log("\n  QuickBooks integration fields:");
  const qbCustomer = await db.customer.update({
    where: { id: customer.id },
    data: { quickbooksCustomerId: "qb_cust_test_123" },
  });
  assert(qbCustomer.quickbooksCustomerId === "qb_cust_test_123", "Customer QB ID saved");

  // QuickBooks fields on Invoice
  const qbInvoice = await db.invoice.update({
    where: { id: invoice.id },
    data: { quickbooksInvoiceId: "qb_inv_test_456" },
  });
  assert(qbInvoice.quickbooksInvoiceId === "qb_inv_test_456", "Invoice QB ID saved");

  // Reset QB fields
  await db.customer.update({ where: { id: customer.id }, data: { quickbooksCustomerId: null } });
  await db.invoice.update({ where: { id: invoice.id }, data: { quickbooksInvoiceId: null } });

  // Mock service layer tests (import and call)
  console.log("\n  Mock service layers:");
  const { geocodeAddress, getDirectionsUrl, getStaticMapUrl } = await import("../src/lib/maps");
  const coords = await geocodeAddress("123 Test St, Dallas, TX");
  assert(typeof coords.lat === "number" && typeof coords.lng === "number", "Maps geocode returns lat/lng");
  const dirUrl = getDirectionsUrl("123 Test St, Dallas, TX");
  assert(dirUrl.includes("google.com/maps"), "Maps directions URL valid");
  const mapUrl = getStaticMapUrl(32.77, -96.79);
  assert(mapUrl.length > 0, "Static map URL generated");

  const { suggestSchedule, generateEstimateDescription, draftCustomerMessage } = await import("../src/lib/ai");
  const suggestion = await suggestSchedule({
    jobType: "SERVICE_CALL", priority: "NORMAL", estimatedDurationMin: 60,
    availableTechs: [{ id: userId, name: user.name }],
  });
  assert(!!suggestion.suggestedTechId, "AI schedule suggestion returns tech");
  assert(!!suggestion.reason, "AI suggestion includes reason");

  const estDesc = await generateEstimateDescription({ equipmentType: "FURNACE", issueDescription: "not heating" });
  assert(estDesc.length > 20, "AI estimate description generated");

  const draftMsg = await draftCustomerMessage({
    context: "review_request", customerFirstName: "Test", companyName: "Johnsons HVAC",
  });
  assert(!!draftMsg.body, "AI draft message generated");

  const { syncCustomer, syncInvoice, getConnectionStatus } = await import("../src/lib/quickbooks");
  const qbSync = await syncCustomer({ id: customer.id, firstName: "Test", lastName: "Customer" });
  assert(qbSync.synced === true, "QuickBooks customer sync returns success");
  const qbInvSync = await syncInvoice({ id: invoice.id, invoiceNumber: 9999, total: 378.88, customerId: customer.id });
  assert(qbInvSync.synced === true, "QuickBooks invoice sync returns success");
  const qbStatus = getConnectionStatus();
  assert(qbStatus === "disconnected", "QuickBooks shows disconnected (mock)");

  // Cleanup tech location
  await db.technicianLocation.delete({ where: { userId } });

  // ═══════════════════════════════════════
  // CLEANUP
  // ═══════════════════════════════════════
  console.log("\n── CLEANUP ─────────────────────────────────\n");

  // Delete in reverse order to respect foreign keys
  for (const item of [...cleanup].reverse()) {
    try {
      switch (item.model) {
        case "workflow": await db.workflow.delete({ where: { id: item.id } }); break;
        case "communication": await db.communication.delete({ where: { id: item.id } }); break;
        case "template": await db.messageTemplate.delete({ where: { id: item.id } }); break;
        case "agreement": await db.maintenanceAgreement.delete({ where: { id: item.id } }); break;
        case "lead": await db.lead.delete({ where: { id: item.id } }); break;
        case "invoice": await db.invoice.delete({ where: { id: item.id } }); break;
        case "estimate": await db.estimate.delete({ where: { id: item.id } }); break;
        case "job": await db.job.delete({ where: { id: item.id } }); break;
        case "pricebook": await db.priceBookItem.delete({ where: { id: item.id } }); break;
        case "equipment": await db.customerEquipment.delete({ where: { id: item.id } }); break;
        case "customer": await db.customer.delete({ where: { id: item.id } }); break;
      }
    } catch (e) {
      // Some may already be cascade-deleted
    }
  }
  console.log("  Cleaned up test data.\n");

  // ═══════════════════════════════════════
  // RESULTS
  // ═══════════════════════════════════════
  console.log("═══════════════════════════════════════════════");
  console.log(`  RESULTS: ${passed} passed, ${failed} failed`);
  console.log("═══════════════════════════════════════════════");

  if (failed > 0) {
    console.log("\nFailed tests:");
    errors.forEach((e) => console.log(`  ✗ ${e}`));
    process.exit(1);
  } else {
    console.log("\n  All tests passed! ✓");
  }

  await db.$disconnect();
  await pool.end();
}

main().catch((err) => {
  console.error("Test runner error:", err);
  process.exit(1);
});
