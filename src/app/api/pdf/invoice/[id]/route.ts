import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/server/db";
import { InvoicePDF } from "@/lib/pdf";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { userId: clerkUserId, orgId } = await auth();
  if (!clerkUserId || !orgId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;

  const tenant = await db.tenant.findUnique({ where: { clerkOrgId: orgId } });
  if (!tenant) {
    return NextResponse.json({ error: "Tenant not found" }, { status: 404 });
  }

  const invoice = await db.invoice.findFirst({
    where: { id, tenantId: tenant.id },
    include: {
      customer: { select: { firstName: true, lastName: true, street: true, city: true, state: true, zip: true } },
      lineItems: { orderBy: { createdAt: "asc" } },
    },
  });

  if (!invoice) {
    return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
  }

  const pdfElement = InvoicePDF({
    company: { name: tenant.name, address: tenant.address, phone: tenant.phone, email: tenant.email },
    customer: invoice.customer,
    invoiceNumber: invoice.invoiceNumber,
    status: invoice.status,
    lineItems: invoice.lineItems.map((li) => ({
      description: li.description,
      quantity: li.quantity,
      unitPrice: li.unitPrice,
    })),
    subtotal: invoice.subtotal,
    tax: invoice.tax,
    discountAmount: invoice.discountAmount,
    total: invoice.total,
    amountPaid: invoice.amountPaid,
    amountDue: invoice.amountDue,
    dueDate: invoice.dueDate,
    notes: invoice.notes,
  });

  const buffer = await renderToBuffer(pdfElement as any);

  return new NextResponse(buffer as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="invoice-${invoice.invoiceNumber}.pdf"`,
    },
  });
}
