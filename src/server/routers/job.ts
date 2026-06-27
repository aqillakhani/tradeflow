import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createRouter,
  protectedProcedure,
  managerProcedure,
  ownerProcedure,
} from "../trpc";
import { JOB_STATUS_TRANSITIONS } from "@/lib/constants";

const jobCreateInput = z.object({
  customerId: z.string(),
  jobType: z.enum(["SERVICE_CALL", "INSTALLATION", "MAINTENANCE", "INSPECTION", "EMERGENCY"]),
  priority: z.enum(["NORMAL", "URGENT", "EMERGENCY"]).default("NORMAL"),
  description: z.string().max(2000).optional(),
  notesInternal: z.string().max(2000).optional(),
  scheduledDate: z.date().optional(),
  scheduledTimeWindow: z.enum(["MORNING", "AFTERNOON", "SPECIFIC"]).optional(),
  scheduledStartTime: z.date().optional(),
  scheduledEndTime: z.date().optional(),
  estimatedDurationMin: z.number().int().min(15).max(480).default(60),
  address: z.string().max(200).optional(),
  addressCity: z.string().max(100).optional(),
  addressState: z.string().max(2).optional(),
  addressZip: z.string().max(10).optional(),
  equipmentId: z.string().optional(),
  assignedTechIds: z.array(z.string()).default([]),
});

export const jobRouter = createRouter({
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(25),
        search: z.string().optional(),
        status: z.enum(["UNSCHEDULED", "SCHEDULED", "DISPATCHED", "EN_ROUTE", "IN_PROGRESS", "COMPLETED", "ON_HOLD", "CANCELLED", "INVOICED"]).optional(),
        jobType: z.enum(["SERVICE_CALL", "INSTALLATION", "MAINTENANCE", "INSPECTION", "EMERGENCY"]).optional(),
        priority: z.enum(["NORMAL", "URGENT", "EMERGENCY"]).optional(),
        customerId: z.string().optional(),
        techId: z.string().optional(),
        dateFrom: z.date().optional(),
        dateTo: z.date().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, search, status, jobType, priority, customerId, techId, dateFrom, dateTo } = input;
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = { tenantId: ctx.tenantId };
      if (search) {
        where.OR = [
          { description: { contains: search, mode: "insensitive" } },
          { customer: { firstName: { contains: search, mode: "insensitive" } } },
          { customer: { lastName: { contains: search, mode: "insensitive" } } },
        ];
      }
      if (status) where.status = status;
      if (jobType) where.jobType = jobType;
      if (priority) where.priority = priority;
      if (customerId) where.customerId = customerId;
      if (techId) where.assignedTechIds = { has: techId };
      if (dateFrom || dateTo) {
        where.scheduledDate = {
          ...(dateFrom ? { gte: dateFrom } : {}),
          ...(dateTo ? { lte: dateTo } : {}),
        };
      }

      const [items, total] = await Promise.all([
        ctx.db.job.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            customer: { select: { id: true, firstName: true, lastName: true } },
          },
        }),
        ctx.db.job.count({ where }),
      ]);

      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true, phone: true, email: true, street: true, city: true, state: true, zip: true } },
          equipment: { select: { id: true, equipmentType: true, brand: true, model: true } },
          lineItems: { include: { priceBookItem: { select: { id: true, name: true, category: true } } }, orderBy: { createdAt: "asc" } },
          notes: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
          timeEntries: { include: { user: { select: { id: true, name: true } } }, orderBy: { clockIn: "asc" } },
          createdBy: { select: { id: true, name: true } },
        },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });
      return job;
    }),

  create: managerProcedure
    .input(jobCreateInput)
    .mutation(async ({ ctx, input }) => {
      // Auto-generate job number
      const lastJob = await ctx.db.job.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { jobNumber: "desc" },
        select: { jobNumber: true },
      });
      const jobNumber = (lastJob?.jobNumber ?? 0) + 1;

      const status = input.scheduledDate
        ? input.assignedTechIds.length > 0 ? "DISPATCHED" : "SCHEDULED"
        : "UNSCHEDULED";

      return ctx.db.job.create({
        data: {
          ...input,
          tenantId: ctx.tenantId,
          createdById: ctx.userId,
          jobNumber,
          status,
        },
      });
    }),

  update: managerProcedure
    .input(
      z.object({
        id: z.string(),
        data: jobCreateInput.partial(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.job.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.job.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  updateStatus: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        status: z.enum(["UNSCHEDULED", "SCHEDULED", "DISPATCHED", "EN_ROUTE", "IN_PROGRESS", "COMPLETED", "ON_HOLD", "CANCELLED", "INVOICED"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      const allowed = JOB_STATUS_TRANSITIONS[job.status] ?? [];
      if (!allowed.includes(input.status)) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: `Cannot transition from ${job.status} to ${input.status}`,
        });
      }

      if (input.status === "COMPLETED" && job.assignedTechIds.length === 0) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "Cannot complete a job with no assigned technician",
        });
      }

      const data: Record<string, unknown> = { status: input.status };
      if (input.status === "IN_PROGRESS" && !job.actualStartTime) {
        data.actualStartTime = new Date();
      }
      if (input.status === "COMPLETED" && !job.actualEndTime) {
        data.actualEndTime = new Date();
      }

      return ctx.db.job.update({ where: { id: input.id }, data });
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.job.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.job.delete({ where: { id: input.id } });
      return { success: true };
    }),

  // ─── Line Items ──────────────────────────────────────

  addLineItem: protectedProcedure
    .input(
      z.object({
        jobId: z.string(),
        priceBookItemId: z.string().optional(),
        description: z.string().min(1).max(500),
        quantity: z.number().min(0.01).default(1),
        unitPrice: z.number().min(0),
        unitCost: z.number().min(0).default(0),
        taxRate: z.number().min(0).max(100).default(0),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.jobLineItem.create({ data: input });
    }),

  updateLineItem: protectedProcedure
    .input(
      z.object({
        id: z.string(),
        description: z.string().min(1).max(500).optional(),
        quantity: z.number().min(0.01).optional(),
        unitPrice: z.number().min(0).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;
      const item = await ctx.db.jobLineItem.findFirst({
        where: { id },
        include: { job: { select: { tenantId: true } } },
      });
      if (!item || item.job.tenantId !== ctx.tenantId) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      return ctx.db.jobLineItem.update({ where: { id }, data });
    }),

  removeLineItem: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const item = await ctx.db.jobLineItem.findFirst({
        where: { id: input.id },
        include: { job: { select: { tenantId: true } } },
      });
      if (!item || item.job.tenantId !== ctx.tenantId) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      await ctx.db.jobLineItem.delete({ where: { id: input.id } });
      return { success: true };
    }),

  // ─── Notes ───────────────────────────────────────────

  addNote: protectedProcedure
    .input(
      z.object({
        jobId: z.string(),
        content: z.string().min(1).max(2000),
        isInternal: z.boolean().default(true),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.jobNote.create({
        data: { ...input, userId: ctx.userId },
        include: { user: { select: { id: true, name: true } } },
      });
    }),

  // ─── Time Entries ────────────────────────────────────

  clockIn: protectedProcedure
    .input(
      z.object({
        jobId: z.string(),
        entryType: z.enum(["TRAVEL", "ON_SITE", "BREAK"]).default("ON_SITE"),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.jobTimeEntry.create({
        data: {
          jobId: input.jobId,
          userId: ctx.userId,
          clockIn: new Date(),
          entryType: input.entryType,
        },
      });
    }),

  clockOut: protectedProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const entry = await ctx.db.jobTimeEntry.findFirst({
        where: { id: input.id },
        include: { job: { select: { tenantId: true } } },
      });
      if (!entry || entry.job.tenantId !== ctx.tenantId) {
        throw new TRPCError({ code: "NOT_FOUND" });
      }
      if (entry.clockOut) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Already clocked out" });
      }

      const clockOut = new Date();
      const durationMin = Math.round(
        (clockOut.getTime() - entry.clockIn.getTime()) / 60000
      );

      return ctx.db.jobTimeEntry.update({
        where: { id: input.id },
        data: { clockOut, durationMin },
      });
    }),
});
