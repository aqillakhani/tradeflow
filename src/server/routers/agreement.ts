import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, protectedProcedure, managerProcedure, ownerProcedure } from "../trpc";

export const agreementRouter = createRouter({
  list: protectedProcedure
    .input(z.object({
      status: z.enum(["ACTIVE", "EXPIRED", "CANCELLED"]).optional(),
      customerId: z.string().optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      const where: Record<string, unknown> = { tenantId: ctx.tenantId };
      if (input?.status) where.status = input.status;
      if (input?.customerId) where.customerId = input.customerId;

      return ctx.db.maintenanceAgreement.findMany({
        where,
        include: {
          customer: { select: { id: true, firstName: true, lastName: true } },
          _count: { select: { visits: true } },
        },
        orderBy: { createdAt: "desc" },
      });
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const agreement = await ctx.db.maintenanceAgreement.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, email: true, phone: true } },
          visits: { orderBy: { scheduledDate: "asc" } },
        },
      });
      if (!agreement) throw new TRPCError({ code: "NOT_FOUND" });
      return agreement;
    }),

  create: managerProcedure
    .input(z.object({
      customerId: z.string(),
      name: z.string().min(1).max(200),
      startDate: z.date(),
      endDate: z.date(),
      renewalType: z.enum(["AUTO", "MANUAL"]).default("MANUAL"),
      price: z.number().min(0),
      billingFrequency: z.enum(["MONTHLY", "QUARTERLY", "ANNUAL"]).default("ANNUAL"),
      coveredEquipmentIds: z.array(z.string()).default([]),
      visitsIncluded: z.number().int().min(1).default(1),
      benefits: z.string().max(1000).optional(),
      notes: z.string().max(2000).optional(),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.maintenanceAgreement.create({
        data: { ...input, tenantId: ctx.tenantId },
      });
    }),

  update: managerProcedure
    .input(z.object({
      id: z.string(),
      data: z.object({
        name: z.string().min(1).max(200).optional(),
        status: z.enum(["ACTIVE", "EXPIRED", "CANCELLED"]).optional(),
        endDate: z.date().optional(),
        renewalType: z.enum(["AUTO", "MANUAL"]).optional(),
        price: z.number().min(0).optional(),
        billingFrequency: z.enum(["MONTHLY", "QUARTERLY", "ANNUAL"]).optional(),
        coveredEquipmentIds: z.array(z.string()).optional(),
        visitsIncluded: z.number().int().min(1).optional(),
        benefits: z.string().max(1000).optional(),
        notes: z.string().max(2000).optional(),
      }),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.maintenanceAgreement.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.maintenanceAgreement.update({ where: { id: input.id }, data: input.data });
    }),

  addVisit: managerProcedure
    .input(z.object({ agreementId: z.string(), scheduledDate: z.date() }))
    .mutation(async ({ ctx, input }) => {
      const agreement = await ctx.db.maintenanceAgreement.findFirst({ where: { id: input.agreementId, tenantId: ctx.tenantId } });
      if (!agreement) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.maintenanceVisit.create({
        data: { agreementId: input.agreementId, scheduledDate: input.scheduledDate },
      });
    }),

  completeVisit: protectedProcedure
    .input(z.object({ visitId: z.string(), jobId: z.string().optional() }))
    .mutation(async ({ ctx, input }) => {
      const visit = await ctx.db.maintenanceVisit.findFirst({
        where: { id: input.visitId },
        include: { agreement: { select: { tenantId: true, id: true, visitsUsed: true } } },
      });
      if (!visit || visit.agreement.tenantId !== ctx.tenantId) throw new TRPCError({ code: "NOT_FOUND" });

      await ctx.db.maintenanceAgreement.update({
        where: { id: visit.agreement.id },
        data: { visitsUsed: visit.agreement.visitsUsed + 1 },
      });

      return ctx.db.maintenanceVisit.update({
        where: { id: input.visitId },
        data: { status: "COMPLETED", completedDate: new Date(), jobId: input.jobId },
      });
    }),

  createJobFromVisit: managerProcedure
    .input(z.object({ visitId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const visit = await ctx.db.maintenanceVisit.findFirst({
        where: { id: input.visitId },
        include: { agreement: { include: { customer: true } } },
      });
      if (!visit || visit.agreement.tenantId !== ctx.tenantId) throw new TRPCError({ code: "NOT_FOUND" });

      const lastJob = await ctx.db.job.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { jobNumber: "desc" },
        select: { jobNumber: true },
      });

      const job = await ctx.db.job.create({
        data: {
          tenantId: ctx.tenantId,
          jobNumber: (lastJob?.jobNumber ?? 0) + 1,
          customerId: visit.agreement.customerId,
          jobType: "MAINTENANCE",
          description: `Maintenance visit for: ${visit.agreement.name}`,
          scheduledDate: visit.scheduledDate,
          createdById: ctx.userId,
        },
      });

      await ctx.db.maintenanceVisit.update({
        where: { id: input.visitId },
        data: { jobId: job.id },
      });

      return job;
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.maintenanceAgreement.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.maintenanceAgreement.delete({ where: { id: input.id } });
      return { success: true };
    }),
});
