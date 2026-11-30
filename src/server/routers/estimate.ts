import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { nanoid } from "nanoid";
import { addDays } from "date-fns";
import type { EstimateStatus } from "@prisma/client";
import {
  createRouter,
  publicProcedure,
  protectedProcedure,
  managerProcedure,
  ownerProcedure,
} from "../trpc";

/** Statuses in which the customer can still accept or decline. */
const RESPONDABLE_STATUSES: EstimateStatus[] = ["SENT", "VIEWED"];

const ESTIMATE_EXPIRED_MESSAGE = "This estimate has expired. Please ask for an updated estimate.";

/** An estimate is expired once its status says so or its valid-until date has passed. */
function isEstimateExpired(estimate: { status: EstimateStatus; validUntil: Date | null }): boolean {
  return estimate.status === "EXPIRED" || (estimate.validUntil !== null && estimate.validUntil.getTime() < Date.now());
}

const SIGNATURE_MAX_LENGTH = 200_000;
const PNG_DATA_URL = /^data:image\/png;base64,[A-Za-z0-9+/]+=*$/;

/** Canvas signatures arrive as PNG data URLs. An empty string means no signature was drawn. */
const signatureUrlSchema = z
  .string()
  .max(SIGNATURE_MAX_LENGTH)
  .refine((value) => value === "" || PNG_DATA_URL.test(value), {
    message: "Signature must be a PNG image",
  });

export const estimateRouter = createRouter({
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(25),
        search: z.string().optional(),
        status: z.enum(["DRAFT", "SENT", "VIEWED", "ACCEPTED", "DECLINED", "EXPIRED"]).optional(),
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
        ctx.db.estimate.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: { customer: { select: { id: true, firstName: true, lastName: true } } },
        }),
        ctx.db.estimate.count({ where }),
      ]);
      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const estimate = await ctx.db.estimate.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true, street: true, city: true, state: true, zip: true } },
          job: { select: { id: true, jobNumber: true } },
          options: {
            include: { lineItems: { include: { priceBookItem: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } } },
            orderBy: { createdAt: "asc" },
          },
          createdBy: { select: { id: true, name: true } },
        },
      });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND" });
      return estimate;
    }),

  getByToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .query(async ({ ctx, input }) => {
      // Select only what the customer page renders. Internal fields such as
      // line item unitCost, tenant and user ids stay on the server.
      // Drafts are internal until sent, so they are not found through the token.
      const estimate = await ctx.db.estimate.findFirst({
        where: { token: input.token, status: { not: "DRAFT" } },
        select: {
          status: true,
          estimateNumber: true,
          isGoodBetterBest: true,
          notes: true,
          createdAt: true,
          validUntil: true,
          signedAt: true,
          tenant: { select: { name: true, address: true, phone: true, email: true, logo: true } },
          customer: { select: { firstName: true, lastName: true } },
          options: {
            select: {
              id: true,
              tier: true,
              name: true,
              description: true,
              subtotal: true,
              tax: true,
              total: true,
              lineItems: {
                select: { id: true, description: true, quantity: true, unitPrice: true, taxRate: true },
                orderBy: { createdAt: "asc" },
              },
            },
            orderBy: { createdAt: "asc" },
          },
        },
      });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND" });

      // Mark as viewed
      if (estimate.status === "SENT") {
        await ctx.db.estimate.updateMany({
          where: { token: input.token, status: "SENT" },
          data: { status: "VIEWED", viewedAt: new Date() },
        });
      }
      return { ...estimate, isExpired: isEstimateExpired(estimate) };
    }),

  create: managerProcedure
    .input(
      z.object({
        customerId: z.string(),
        jobId: z.string().optional(),
        isGoodBetterBest: z.boolean().default(false),
        notes: z.string().max(2000).optional(),
        validUntil: z.date().optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const lastEst = await ctx.db.estimate.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { estimateNumber: "desc" },
        select: { estimateNumber: true },
      });
      const estimateNumber = (lastEst?.estimateNumber ?? 0) + 1;

      const estimate = await ctx.db.estimate.create({
        data: {
          tenantId: ctx.tenantId,
          estimateNumber,
          token: nanoid(24),
          customerId: input.customerId,
          jobId: input.jobId,
          createdById: ctx.userId,
          isGoodBetterBest: input.isGoodBetterBest,
          notes: input.notes,
          validUntil: input.validUntil ?? addDays(new Date(), 30),
        },
      });

      // Create default option(s)
      if (input.isGoodBetterBest) {
        await ctx.db.estimateOption.createMany({
          data: [
            { estimateId: estimate.id, tier: "GOOD", name: "Good" },
            { estimateId: estimate.id, tier: "BETTER", name: "Better" },
            { estimateId: estimate.id, tier: "BEST", name: "Best" },
          ],
        });
      } else {
        await ctx.db.estimateOption.create({
          data: { estimateId: estimate.id, tier: "SINGLE", name: "Estimate" },
        });
      }

      return estimate;
    }),

  update: managerProcedure
    .input(
      z.object({
        id: z.string(),
        notes: z.string().max(2000).optional(),
        validUntil: z.date().optional(),
        discountType: z.enum(["PERCENT", "FIXED"]).optional(),
        discountAmount: z.number().min(0).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const existing = await ctx.db.estimate.findFirst({ where: { id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.estimate.update({ where: { id }, data });
    }),

  updateOption: managerProcedure
    .input(z.object({ optionId: z.string(), name: z.string().optional(), description: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const { optionId, ...data } = input;
      const option = await ctx.db.estimateOption.findFirst({
        where: { id: optionId },
        include: { estimate: { select: { tenantId: true } } },
      });
      if (!option || option.estimate.tenantId !== ctx.tenantId) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.estimateOption.update({ where: { id: optionId }, data });
    }),

  addLineItem: managerProcedure
    .input(
      z.object({
        optionId: z.string(),
        priceBookItemId: z.string().optional(),
        description: z.string().min(1).max(500),
        quantity: z.number().min(0.01).default(1),
        unitPrice: z.number().min(0),
        unitCost: z.number().min(0).default(0),
        taxRate: z.number().min(0).max(100).default(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const option = await ctx.db.estimateOption.findFirst({
        where: { id: input.optionId },
        include: { estimate: { select: { tenantId: true } } },
      });
      if (!option || option.estimate.tenantId !== ctx.tenantId) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.estimateLineItem.create({ data: input });
    }),

  removeLineItem: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.estimateLineItem.findFirst({
        where: { id: input.id },
        include: { option: { include: { estimate: { select: { tenantId: true } } } } },
      });
      if (!item || item.option.estimate.tenantId !== ctx.tenantId) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.estimateLineItem.delete({ where: { id: input.id } });
      return { success: true };
    }),

  recalculate: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const estimate = await ctx.db.estimate.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: { options: { include: { lineItems: true } } },
      });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND" });

      let estSubtotal = 0;
      let estTax = 0;

      for (const option of estimate.options) {
        let optSubtotal = 0;
        let optTax = 0;
        for (const item of option.lineItems) {
          const lineTotal = item.quantity * item.unitPrice;
          optSubtotal += lineTotal;
          optTax += lineTotal * (item.taxRate / 100);
        }
        const optTotal = optSubtotal + optTax;
        await ctx.db.estimateOption.update({
          where: { id: option.id },
          data: { subtotal: optSubtotal, tax: optTax, total: optTotal },
        });

        // For single option or the "selected" option, use as estimate total
        if (!estimate.isGoodBetterBest || estimate.options.length === 1) {
          estSubtotal = optSubtotal;
          estTax = optTax;
        }
      }

      // If GBB, use the first option as default display total
      if (estimate.isGoodBetterBest && estimate.options.length > 0) {
        const firstOption = estimate.options[0];
        estSubtotal = firstOption.lineItems.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
        estTax = firstOption.lineItems.reduce((sum, i) => sum + i.quantity * i.unitPrice * (i.taxRate / 100), 0);
      }

      let discount = 0;
      if (estimate.discountType === "PERCENT") {
        discount = estSubtotal * (estimate.discountAmount / 100);
      } else if (estimate.discountType === "FIXED") {
        discount = estimate.discountAmount;
      }

      const total = estSubtotal + estTax - discount;

      return ctx.db.estimate.update({
        where: { id: input.id },
        data: { subtotal: estSubtotal, tax: estTax, total: Math.max(0, total) },
      });
    }),

  send: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const estimate = await ctx.db.estimate.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.estimate.update({
        where: { id: input.id },
        data: { status: "SENT", sentAt: new Date() },
      });
    }),

  acceptByToken: publicProcedure
    .input(
      z.object({
        token: z.string(),
        selectedOptionId: z.string().optional(),
        signatureUrl: signatureUrlSchema.optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const estimate = await ctx.db.estimate.findUnique({
        where: { token: input.token },
        select: { status: true, validUntil: true, isGoodBetterBest: true, options: { select: { id: true } } },
      });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND" });
      if (isEstimateExpired(estimate)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: ESTIMATE_EXPIRED_MESSAGE });
      }
      if (!RESPONDABLE_STATUSES.includes(estimate.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Estimate cannot be accepted in its current state" });
      }
      if (!input.signatureUrl) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Please sign the estimate to accept it" });
      }
      if (input.selectedOptionId && !estimate.options.some((option) => option.id === input.selectedOptionId)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Selected option does not belong to this estimate" });
      }
      const isGoodBetterBest = estimate.isGoodBetterBest && estimate.options.length === 3;
      if (isGoodBetterBest && !input.selectedOptionId) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Please select an option" });
      }

      const { count } = await ctx.db.estimate.updateMany({
        where: { token: input.token, status: { in: RESPONDABLE_STATUSES } },
        data: {
          status: "ACCEPTED",
          selectedOptionId: input.selectedOptionId,
          signatureUrl: input.signatureUrl,
          signedAt: new Date(),
        },
      });
      if (count === 0) throw new TRPCError({ code: "CONFLICT", message: "This estimate was already answered" });
      return { success: true };
    }),

  declineByToken: publicProcedure
    .input(z.object({ token: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const estimate = await ctx.db.estimate.findUnique({
        where: { token: input.token },
        select: { status: true, validUntil: true },
      });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND" });
      if (isEstimateExpired(estimate)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: ESTIMATE_EXPIRED_MESSAGE });
      }
      if (!RESPONDABLE_STATUSES.includes(estimate.status)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Estimate cannot be declined in its current state" });
      }

      const { count } = await ctx.db.estimate.updateMany({
        where: { token: input.token, status: { in: RESPONDABLE_STATUSES } },
        data: { status: "DECLINED" },
      });
      if (count === 0) throw new TRPCError({ code: "CONFLICT", message: "This estimate was already answered" });
      return { success: true };
    }),

  convertToInvoice: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const estimate = await ctx.db.estimate.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId, status: "ACCEPTED" },
        include: { options: { include: { lineItems: true } }, invoice: true },
      });
      if (!estimate) throw new TRPCError({ code: "NOT_FOUND", message: "Accepted estimate not found" });
      if (estimate.invoice) throw new TRPCError({ code: "CONFLICT", message: "Invoice already exists for this estimate" });

      // Find selected option or use first
      const option = estimate.selectedOptionId
        ? estimate.options.find((o) => o.id === estimate.selectedOptionId)
        : estimate.options[0];
      if (!option) throw new TRPCError({ code: "BAD_REQUEST", message: "No option found" });

      const lastInv = await ctx.db.invoice.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { invoiceNumber: "desc" },
        select: { invoiceNumber: true },
      });
      const invoiceNumber = (lastInv?.invoiceNumber ?? 0) + 1;

      const invoice = await ctx.db.invoice.create({
        data: {
          tenantId: ctx.tenantId,
          invoiceNumber,
          token: nanoid(24),
          customerId: estimate.customerId,
          jobId: estimate.jobId,
          estimateId: estimate.id,
          createdById: ctx.userId,
          subtotal: option.subtotal,
          tax: option.tax,
          discountType: estimate.discountType,
          discountAmount: estimate.discountAmount,
          total: estimate.total,
          amountDue: estimate.total,
          dueDate: addDays(new Date(), 30),
        },
      });

      // Copy line items
      if (option.lineItems.length > 0) {
        await ctx.db.invoiceLineItem.createMany({
          data: option.lineItems.map((li) => ({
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

      return invoice;
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.estimate.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.estimate.delete({ where: { id: input.id } });
      return { success: true };
    }),
});
