import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, protectedProcedure, managerProcedure, ownerProcedure } from "../trpc";

const leadInput = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(20).optional(),
  source: z.enum(["GOOGLE", "YELP", "ANGI", "REFERRAL", "WEBSITE", "PHONE", "WALK_IN", "REPEAT", "OTHER"]).default("OTHER"),
  estimatedValue: z.number().min(0).default(0),
  assignedToId: z.string().optional(),
  followUpDate: z.date().optional(),
  customerId: z.string().optional(),
});

export const leadRouter = createRouter({
  list: protectedProcedure
    .input(z.object({
      status: z.enum(["NEW", "CONTACTED", "ESTIMATE_SENT", "FOLLOW_UP", "WON", "LOST"]).optional(),
      source: z.enum(["GOOGLE", "YELP", "ANGI", "REFERRAL", "WEBSITE", "PHONE", "WALK_IN", "REPEAT", "OTHER"]).optional(),
      assignedToId: z.string().optional(),
    }).optional())
    .query(async ({ ctx, input }) => {
      const where: Record<string, unknown> = { tenantId: ctx.tenantId };
      if (input?.status) where.status = input.status;
      if (input?.source) where.source = input.source;
      if (input?.assignedToId) where.assignedToId = input.assignedToId;

      return ctx.db.lead.findMany({
        where,
        include: {
          customer: { select: { id: true, firstName: true, lastName: true } },
          assignedTo: { select: { id: true, name: true } },
          _count: { select: { notes: true } },
        },
        orderBy: [{ status: "asc" }, { createdAt: "desc" }],
      });
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const lead = await ctx.db.lead.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          customer: { select: { id: true, firstName: true, lastName: true } },
          assignedTo: { select: { id: true, name: true } },
          notes: { include: { user: { select: { id: true, name: true } } }, orderBy: { createdAt: "desc" } },
        },
      });
      if (!lead) throw new TRPCError({ code: "NOT_FOUND" });
      return lead;
    }),

  create: managerProcedure.input(leadInput).mutation(async ({ ctx, input }) => {
    const { email, ...rest } = input;
    return ctx.db.lead.create({
      data: { ...rest, email: email || null, tenantId: ctx.tenantId },
    });
  }),

  update: managerProcedure
    .input(z.object({ id: z.string(), data: leadInput.partial() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.lead.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.lead.update({ where: { id: input.id }, data: input.data });
    }),

  updateStatus: protectedProcedure
    .input(z.object({ id: z.string(), status: z.enum(["NEW", "CONTACTED", "ESTIMATE_SENT", "FOLLOW_UP", "WON", "LOST"]) }))
    .mutation(async ({ ctx, input }) => {
      const lead = await ctx.db.lead.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!lead) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.lead.update({
        where: { id: input.id },
        data: { status: input.status, ...(input.status === "LOST" ? {} : { lostReason: null }) },
      });
    }),

  addNote: protectedProcedure
    .input(z.object({ leadId: z.string(), content: z.string().min(1).max(2000) }))
    .mutation(async ({ ctx, input }) => {
      const lead = await ctx.db.lead.findFirst({ where: { id: input.leadId, tenantId: ctx.tenantId } });
      if (!lead) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.leadNote.create({
        data: { leadId: input.leadId, userId: ctx.userId, content: input.content },
        include: { user: { select: { id: true, name: true } } },
      });
    }),

  convertToJob: managerProcedure
    .input(z.object({ id: z.string(), jobType: z.enum(["SERVICE_CALL", "INSTALLATION", "MAINTENANCE", "INSPECTION", "EMERGENCY"]).default("SERVICE_CALL") }))
    .mutation(async ({ ctx, input }) => {
      const lead = await ctx.db.lead.findFirst({ where: { id: input.id, tenantId: ctx.tenantId, status: "WON" } });
      if (!lead) throw new TRPCError({ code: "NOT_FOUND", message: "Won lead not found" });

      // Create or find customer
      let customerId = lead.customerId;
      if (!customerId) {
        const customer = await ctx.db.customer.create({
          data: {
            tenantId: ctx.tenantId,
            firstName: lead.firstName,
            lastName: lead.lastName,
            email: lead.email,
            phone: lead.phone,
            source: lead.source,
            createdById: ctx.userId,
          },
        });
        customerId = customer.id;
        await ctx.db.lead.update({ where: { id: lead.id }, data: { customerId } });
      }

      const lastJob = await ctx.db.job.findFirst({
        where: { tenantId: ctx.tenantId },
        orderBy: { jobNumber: "desc" },
        select: { jobNumber: true },
      });

      return ctx.db.job.create({
        data: {
          tenantId: ctx.tenantId,
          jobNumber: (lastJob?.jobNumber ?? 0) + 1,
          customerId,
          jobType: input.jobType,
          description: `Converted from lead: ${lead.firstName} ${lead.lastName}`,
          createdById: ctx.userId,
        },
      });
    }),

  sourceStats: protectedProcedure.query(async ({ ctx }) => {
    const leads = await ctx.db.lead.groupBy({
      by: ["source"],
      where: { tenantId: ctx.tenantId },
      _count: { id: true },
      _sum: { estimatedValue: true },
    });
    return leads.map((l) => ({
      source: l.source,
      count: l._count.id,
      totalValue: l._sum.estimatedValue ?? 0,
    }));
  }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.lead.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.lead.delete({ where: { id: input.id } });
      return { success: true };
    }),
});
