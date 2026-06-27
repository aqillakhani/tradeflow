import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { renderToBuffer } from "@react-pdf/renderer";
import { db } from "@/server/db";
import { EstimatePDF } from "@/lib/pdf";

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

  const estimate = await db.estimate.findFirst({
    where: { id, tenantId: tenant.id },
    include: {
      customer: { select: { firstName: true, lastName: true, street: true, city: true, state: true, zip: true } },
      options: { include: { lineItems: true }, orderBy: { createdAt: "asc" } },
    },
  });

  if (!estimate) {
    return NextResponse.json({ error: "Estimate not found" }, { status: 404 });
  }

  const pdfElement = EstimatePDF({
    company: { name: tenant.name, address: tenant.address, phone: tenant.phone, email: tenant.email },
    customer: estimate.customer,
    estimateNumber: estimate.estimateNumber,
    status: estimate.status,
    options: estimate.options.map((opt) => ({
      name: opt.name,
      lineItems: opt.lineItems.map((li) => ({
        description: li.description,
        quantity: li.quantity,
        unitPrice: li.unitPrice,
      })),
      subtotal: opt.subtotal,
      tax: opt.tax,
      total: opt.total,
    })),
    subtotal: estimate.subtotal,
    tax: estimate.tax,
    discountAmount: estimate.discountAmount,
    total: estimate.total,
    validUntil: estimate.validUntil,
    notes: estimate.notes,
    signedAt: estimate.signedAt,
  });

  const buffer = await renderToBuffer(pdfElement as any);

  return new NextResponse(buffer as any, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="estimate-${estimate.estimateNumber}.pdf"`,
    },
  });
}
