import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { addDays } from "date-fns";
import type { InvoiceStatus } from "@prisma/client";
import {
  createRouter,
  publicProcedure,
  protectedProcedure,
  managerProcedure,
  ownerProcedure,
} from "../trpc";

/** Statuses in which a customer can pay through the public payment link. */
const PAYABLE_INVOICE_STATUSES: InvoiceStatus[] = ["SENT", "VIEWED", "PARTIALLY_PAID", "OVERDUE"];

/**
 * Online card payment is not connected to Stripe yet, so processPaymentByToken only records
 * a mock payment. It stays off unless a developer sets ENABLE_MOCK_ONLINE_PAYMENTS=true
 * outside production.
 */
const MOCK_ONLINE_PAYMENTS_ENABLED =
  process.env.NODE_ENV !== "production" && process.env.ENABLE_MOCK_ONLINE_PAYMENTS === "true";

export const invoiceRouter = createRouter({
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(25),
        search: z.string().optional(),
        status: z.enum(["DRAFT", "SENT", "VIEWED", "PARTIALLY_PAID", "PAID", "OVERDUE", "VOID"]).optional(),
        customerId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, search, status, customerId } = input;
      const skip = (page - 1) * limit;
      const where: Record<string, unknown> = { tenantId: ctx.tenantId };
      if (status) where.status = status;
      if (customerId) where.customerId = customerId;
      if (search) {
        where.OR = [
          { customer: { firstName: { contains: search, mode: "insensitive" } } },
          { customer: { lastName: { contains: search, mode: "insensitive" } } },
        ];
      }

      const [items, total] = await Promise.all([
        ctx.db.invoice.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: { customer: { select: { id: true, firstName: true, lastName: true } } },
        }),
        ctx.db.invoice.count({ where }),
      ]);
      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, street: true, city: true, state: true, zip: true } },
          job: { select: { id: true, jobNumber: true } },
          estimate: { select: { id: true, estimateNumber: true } },
          lineItems: { include: { priceBookItem: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } },
          payments: { orderBy: { processedAt: "desc" } },
          createdBy: { select: { id: true, name: true } },
        },
      });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });
      return invoice;
    }),

  getByToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      // Select only what the customer page renders. Internal fields such as
      // line item unitCost, payment references and tenant ids stay on the server.
      // Drafts are internal until sent, so they are not found through the token.
      const invoice = await ctx.db.invoice.findFirst({
        where: { token: input.token, status: { not: "DRAFT" } },
        select: {
          status: true,
          invoiceNumber: true,
          dueDate: true,
          paidAt: true,
          subtotal: true,
          tax: true,
          total: true,
          amountPaid: true,
          amountDue: true,
          tenant: { select: { name: true, address: true, phone: true, email: true, logo: true } },
          customer: { select: { firstName: true, lastName: true } },
          lineItems: {
            select: { id: true, description: true, quantity: true, unitPrice: true, taxRate: true },
            orderBy: { createdAt: "asc" },
          },
        },
      });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

      if (invoice.status === "SENT") {
        await ctx.db.invoice.updateMany({
          where: { token: input.token, status: "SENT" },
          data: { status: "VIEWED", viewedAt: new Date() },
        });
      }
      return { ...invoice, onlinePaymentsAvailable: MOCK_ONLINE_PAYMENTS_ENABLED };
    }),

  create: managerProcedure
    .input(
      z.object({
        customerId: z.string(),
        jobId: z.string().optional(),
        notes: z.string().max(2000).optional(),
        dueDate: z.date().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lastInv = await ctx.db.invoice.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { invoiceNumber: "desc" },
        select: { invoiceNumber: true },
      });
      const invoiceNumber = (lastInv?.invoiceNumber ?? 0) + 1;

      return ctx.db.invoice.create({
        data: {
          tenantId: ctx.tenantId,
          invoiceNumber,
          token: nanoid(24),
          customerId: input.customerId,
          jobId: input.jobId,
          createdById: ctx.userId,
          notes: input.notes,
          dueDate: input.dueDate ?? addDays(new Date(), 30),
        },
      });
    }),

  createFromJob: managerProcedure
    .input(z.object({ jobId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
        include: { lineItems: true },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      const lastInv = await ctx.db.invoice.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { invoiceNumber: "desc" },
        select: { invoiceNumber: true },
      });
      const invoiceNumber = (lastInv?.invoiceNumber ?? 0) + 1;

      let subtotal = 0;
      let tax = 0;
      for (const item of job.lineItems) {
        const lineTotal = item.quantity * item.unitPrice;
        subtotal += lineTotal;
        tax += lineTotal * (item.taxRate / 100);
      }
      const total = subtotal + tax;

      const invoice = await ctx.db.invoice.create({
        data: {
          tenantId: ctx.tenantId,
          invoiceNumber,
          token: nanoid(24),
          customerId: job.customerId,
          jobId: job.id,
          createdById: ctx.userId,
          subtotal,
          tax,
          total,
          amountDue: total,
          dueDate: addDays(new Date(), 30),
        },
      });

      if (job.lineItems.length > 0) {
        await ctx.db.invoiceLineItem.createMany({
          data: job.lineItems.map((li) => ({
            invoiceId: invoice.id,
            priceBookItemId: li.priceBookItemId,
            description: li.description,
            quantity: li.quantity,
            unitPrice: li.unitPrice,
            unitCost: li.unitCost,
            taxRate: li.taxRate,
          })),
        });
      }

      // Update job status to INVOICED
      await ctx.db.job.update({
        where: { id: job.id },
        data: { status: "INVOICED" },
      });

      return invoice;
    }),

  update: managerProcedure
    .input(
      z.object({
        id: z.string(),
        notes: z.string().max(2000).optional(),
        dueDate: z.date().optional(),
        discountType: z.enum(["PERCENT", "FIXED"]).optional(),
        discountAmount: z.number().min(0).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const existing = await ctx.db.invoice.findFirst({ where: { id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.invoice.update({ where: { id }, data });
    }),

  addLineItem: managerProcedure
    .input(
      z.object({
        invoiceId: z.string(),
        priceBookItemId: z.string().optional(),
        description: z.string().min(1).max(500),
        quantity: z.number().min(0.01).default(1),
        unitPrice: z.number().min(0),
        unitCost: z.number().min(0).default(0),
        taxRate: z.number().min(0).max(100).default(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findFirst({ where: { id: input.invoiceId, tenantId: ctx.tenantId } });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.invoiceLineItem.create({ data: input });
    }),

  removeLineItem: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.invoiceLineItem.findFirst({
        where: { id: input.id },
        include: { invoice: { select: { tenantId: true } } },
      });
      if (!item || item.invoice.tenantId !== ctx.tenantId) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.invoiceLineItem.delete({ where: { id: input.id } });
      return { success: true };
    }),

  recalculate: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: { lineItems: true },
      });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

      let subtotal = 0;
      let tax = 0;
      for (const item of invoice.lineItems) {
        const lineTotal = item.quantity * item.unitPrice;
        subtotal += lineTotal;
        tax += lineTotal * (item.taxRate / 100);
      }

      let discount = 0;
      if (invoice.discountType === "PERCENT") {
        discount = subtotal * (invoice.discountAmount / 100);
      } else if (invoice.discountType === "FIXED") {
        discount = invoice.discountAmount;
      }

      const total = Math.max(0, subtotal + tax - discount);
      const amountDue = Math.max(0, total - invoice.amountPaid);

      return ctx.db.invoice.update({
        where: { id: input.id },
        data: { subtotal, tax, total, amountDue },
      });
    }),

  send: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.invoice.update({
        where: { id: input.id },
        data: { status: "SENT", sentAt: new Date() },
      });
    }),

  recordPayment: managerProcedure
    .input(
      z.object({
        invoiceId: z.string(),
        amount: z.number().min(0.01),
        paymentMethod: z.enum(["CARD", "ACH", "CASH", "CHECK"]),
        notes: z.string().max(500).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const invoice = await ctx.db.invoice.findFirst({ where: { id: input.invoiceId, tenantId: ctx.tenantId } });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });

      const payment = await ctx.db.payment.create({
        data: {
          invoiceId: input.invoiceId,
          amount: input.amount,
          paymentMethod: input.paymentMethod,
          notes: input.notes,
        },
      });

      const newAmountPaid = invoice.amountPaid + input.amount;
      const newAmountDue = Math.max(0, invoice.total - newAmountPaid);
      const newStatus = newAmountDue <= 0 ? "PAID" : "PARTIALLY_PAID";

      await ctx.db.invoice.update({
        where: { id: invoice.id },
        data: {
          amountPaid: newAmountPaid,
          amountDue: newAmountDue,
          status: newStatus,
          paidAt: newStatus === "PAID" ? new Date() : undefined,
        },
      });

      return payment;
    }),

  processPaymentByToken: publicProcedure
    .input(
      z.object({
        token: z.string(),
        amount: z.number().min(0.01),
      })
    )
    .mutation(async ({ ctx, input }) => {
      if (!MOCK_ONLINE_PAYMENTS_ENABLED) {
        throw new TRPCError({ code: "PRECONDITION_FAILED", message: "Online payment is not available yet" });
      }
      const invoice = await ctx.db.invoice.findUnique({
        where: { token: input.token },
        select: { id: true, status: true, total: true, amountPaid: true, amountDue: true },
      });
      if (!invoice) throw new TRPCError({ code: "NOT_FOUND" });
      if (invoice.status === "PAID") throw new TRPCError({ code: "BAD_REQUEST", message: "Invoice already paid" });
      if (!PAYABLE_INVOICE_STATUSES.includes(invoice.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invoice cannot be paid in its current state" });
      }
      // Compare in cents so float rounding cannot reject a payment of the exact amount due
      if (Math.round(input.amount * 100) > Math.round(invoice.amountDue * 100)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Payment is more than the amount due" });
      }

      const newAmountPaid = invoice.amountPaid + input.amount;
      const newAmountDue = Math.max(0, invoice.total - newAmountPaid);
      const newStatus = newAmountDue <= 0 ? "PAID" : "PARTIALLY_PAID";

      // Mock Stripe payment. The invoice update only applies if amountPaid is still the
      // value validated above, so two concurrent payments cannot both apply.
      const payment = await ctx.db.$transaction(async (tx) => {
        const { count } = await tx.invoice.updateMany({
          where: { id: invoice.id, amountPaid: invoice.amountPaid, status: { in: PAYABLE_INVOICE_STATUSES } },
          data: {
            amountPaid: newAmountPaid,
            amountDue: newAmountDue,
            status: newStatus,
            paidAt: newStatus === "PAID" ? new Date() : undefined,
          },
        });
        if (count === 0) {
          throw new TRPCError({ code: "CONFLICT", message: "This invoice was just updated. Reload the page and try again." });
        }
        return tx.payment.create({
          data: {
            invoiceId: invoice.id,
            amount: input.amount,
            paymentMethod: "CARD",
            stripePaymentId: `pi_mock_${Date.now()}`,
          },
        });
      });

      return { success: true, paymentId: payment.id };
    }),

  void: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.invoice.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.invoice.update({ where: { id: input.id }, data: { status: "VOID" } });
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.invoice.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.invoice.delete({ where: { id: input.id } });
      return { success: true };
    }),
});
