import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, protectedProcedure, managerProcedure, ownerProcedure } from "../trpc";
import { sendSMS } from "@/lib/sms";
import { sendEmail } from "@/lib/email";

export const communicationRouter = createRouter({
  list: protectedProcedure
    .input(z.object({
      page: z.number().int().min(1).default(1),
      limit: z.number().int().min(1).max(100).default(50),
      customerId: z.string().optional(),
      type: z.enum(["SMS", "EMAIL", "PHONE_CALL", "NOTE"]).optional(),
    }))
    .query(async ({ ctx, input }) => {
      const { page, limit, customerId, type } = input;
      const skip = (page - 1) * limit;
      const where: Record<string, unknown> = { tenantId: ctx.tenantId };
      if (customerId) where.customerId = customerId;
      if (type) where.type = type;

      const [items, total] = await Promise.all([
        ctx.db.communication.findMany({
          where,
          skip,
          take: limit,
          orderBy: { sentAt: "desc" },
          include: {
            customer: { select: { id: true, firstName: true, lastName: true } },
            sentBy: { select: { id: true, name: true } },
          },
        }),
        ctx.db.communication.count({ where }),
      ]);
      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  listByCustomer: protectedProcedure
    .input(z.object({ customerId: z.string() }))
    .query(async ({ ctx, input }) => {
      return ctx.db.communication.findMany({
        where: { tenantId: ctx.tenantId, customerId: input.customerId },
        include: { sentBy: { select: { id: true, name: true } } },
        orderBy: { sentAt: "desc" },
        take: 100,
      });
    }),

  sendSMS: managerProcedure
    .input(z.object({
      customerId: z.string(),
      jobId: z.string().optional(),
      to: z.string().min(1),
      body: z.string().min(1).max(1600),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await sendSMS({ to: input.to, body: input.body });

      return ctx.db.communication.create({
        data: {
          tenantId: ctx.tenantId,
          customerId: input.customerId,
          jobId: input.jobId,
          type: "SMS",
          direction: "OUTBOUND",
          content: input.body,
          sentById: ctx.userId,
          status: result.status === "sent" ? "SENT" : "FAILED",
        },
      });
    }),

  sendEmail: managerProcedure
    .input(z.object({
      customerId: z.string(),
      jobId: z.string().optional(),
      to: z.string().email(),
      subject: z.string().min(1).max(200),
      body: z.string().min(1).max(10000),
    }))
    .mutation(async ({ ctx, input }) => {
      const result = await sendEmail({ to: input.to, subject: input.subject, body: input.body });

      return ctx.db.communication.create({
        data: {
          tenantId: ctx.tenantId,
          customerId: input.customerId,
          jobId: input.jobId,
          type: "EMAIL",
          direction: "OUTBOUND",
          content: input.body,
          subject: input.subject,
          sentById: ctx.userId,
          status: result.status === "sent" ? "SENT" : "FAILED",
        },
      });
    }),

  logPhoneCall: protectedProcedure
    .input(z.object({
      customerId: z.string(),
      jobId: z.string().optional(),
      content: z.string().min(1).max(2000),
      direction: z.enum(["INBOUND", "OUTBOUND"]).default("OUTBOUND"),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.communication.create({
        data: {
          tenantId: ctx.tenantId,
          customerId: input.customerId,
          jobId: input.jobId,
          type: "PHONE_CALL",
          direction: input.direction,
          content: input.content,
          sentById: ctx.userId,
          status: "DELIVERED",
        },
      });
    }),

  addNote: protectedProcedure
    .input(z.object({
      customerId: z.string(),
      jobId: z.string().optional(),
      content: z.string().min(1).max(2000),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.communication.create({
        data: {
          tenantId: ctx.tenantId,
          customerId: input.customerId,
          jobId: input.jobId,
          type: "NOTE",
          direction: "OUTBOUND",
          content: input.content,
          sentById: ctx.userId,
          status: "DELIVERED",
        },
      });
    }),

  // ─── Templates ───────────────────────────────────────

  templateList: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.messageTemplate.findMany({
      where: { tenantId: ctx.tenantId },
      orderBy: { name: "asc" },
    });
  }),

  templateCreate: managerProcedure
    .input(z.object({
      name: z.string().min(1).max(100),
      type: z.enum(["SMS", "EMAIL"]),
      subject: z.string().max(200).optional(),
      body: z.string().min(1).max(5000),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.messageTemplate.create({
        data: { ...input, tenantId: ctx.tenantId },
      });
    }),

  templateUpdate: managerProcedure
    .input(z.object({
      id: z.string(),
      data: z.object({
        name: z.string().min(1).max(100).optional(),
        subject: z.string().max(200).optional(),
        body: z.string().min(1).max(5000).optional(),
        isActive: z.boolean().optional(),
      }),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.messageTemplate.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.messageTemplate.update({ where: { id: input.id }, data: input.data });
    }),

  templateDelete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.messageTemplate.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.messageTemplate.delete({ where: { id: input.id } });
      return { success: true };
    }),
});
