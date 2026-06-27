/**
 * Cleans up test-created data from the database before running E2E tests.
 * Identifies test records by naming patterns (TestFirst-, CrossTest-, LeadTest-, etc.)
 */
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local" });

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
const adapter = new PrismaPg(pool as any);
const db = new PrismaClient({ adapter });

async function cleanup() {
  console.log("Cleaning up test data...");

  const tenant = await db.tenant.findFirst();
  if (!tenant) {
    console.log("  No tenant found, skipping cleanup");
    await pool.end();
    return;
  }

  // Delete test-created workflows (by name pattern)
  const workflows = await db.workflow.deleteMany({
    where: {
      tenantId: tenant.id,
      OR: [
        { name: { startsWith: "Test Workflow" } },
        { name: { startsWith: "CrossTest" } },
      ],
    },
  });
  if (workflows.count > 0) console.log(`  Deleted ${workflows.count} test workflows`);

  // Delete test-created leads (by firstName pattern)
  const leads = await db.lead.deleteMany({
    where: {
      tenantId: tenant.id,
      OR: [
        { firstName: { startsWith: "test-" } },
        { firstName: { startsWith: "LeadTest-" } },
      ],
    },
  });
  if (leads.count > 0) console.log(`  Deleted ${leads.count} test leads`);

  // Delete test-created agreements (by name pattern)
  const agreements = await db.maintenanceAgreement.deleteMany({
    where: {
      tenantId: tenant.id,
      OR: [
        { name: { startsWith: "Test Plan" } },
        { name: { startsWith: "Test Maintenance" } },
        { name: { startsWith: "Plan-" } },
      ],
    },
  });
  if (agreements.count > 0) console.log(`  Deleted ${agreements.count} test agreements`);

  // Delete test-created invoices (find by customer name pattern, then delete)
  const testCustomers = await db.customer.findMany({
    where: {
      tenantId: tenant.id,
      OR: [
        { firstName: { startsWith: "TestFirst" } },
        { firstName: { startsWith: "CrossTest" } },
      ],
    },
    select: { id: true },
  });

  if (testCustomers.length > 0) {
    const customerIds = testCustomers.map((c) => c.id);

    // Delete estimates for test customers (must go before invoices due to FK)
    const estimates = await db.estimate.deleteMany({
      where: { customerId: { in: customerIds } },
    });
    if (estimates.count > 0) console.log(`  Deleted ${estimates.count} test estimates`);

    // Delete invoices for test customers
    const invoices = await db.invoice.deleteMany({
      where: { customerId: { in: customerIds } },
    });
    if (invoices.count > 0) console.log(`  Deleted ${invoices.count} test invoices`);

    // Delete agreements for test customers
    const custAgreements = await db.maintenanceAgreement.deleteMany({
      where: { customerId: { in: customerIds } },
    });
    if (custAgreements.count > 0) console.log(`  Deleted ${custAgreements.count} test customer agreements`);

    // Delete communications for test customers
    const comms = await db.communication.deleteMany({
      where: { customerId: { in: customerIds } },
    });
    if (comms.count > 0) console.log(`  Deleted ${comms.count} test communications`);

    // Delete jobs for test customers
    const jobs = await db.job.deleteMany({
      where: { customerId: { in: customerIds } },
    });
    if (jobs.count > 0) console.log(`  Deleted ${jobs.count} test jobs`);

    // Delete equipment for test customers
    const equipment = await db.customerEquipment.deleteMany({
      where: { customerId: { in: customerIds } },
    });
    if (equipment.count > 0) console.log(`  Deleted ${equipment.count} test equipment`);

    // Delete test customers themselves
    const customers = await db.customer.deleteMany({
      where: { id: { in: customerIds } },
    });
    if (customers.count > 0) console.log(`  Deleted ${customers.count} test customers`);
  }

  // Delete test-created pricebook items
  const priceItems = await db.priceBookItem.deleteMany({
    where: {
      tenantId: tenant.id,
      name: { startsWith: "Test Item" },
    },
  });
  if (priceItems.count > 0) console.log(`  Deleted ${priceItems.count} test pricebook items`);

  // Delete test-created estimates (for test customers)
  // These would already be gone if the customer was deleted via cascade

  console.log("  Cleanup complete");
  await pool.end();
}

cleanup().catch((e) => {
  console.error("Cleanup error:", e);
  process.exit(1);
});
