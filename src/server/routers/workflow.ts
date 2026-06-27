import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, protectedProcedure, ownerProcedure } from "../trpc";

const workflowStepSchema = z.object({
  delayDays: z.number().int().min(0).max(365),
  action: z.enum(["SEND_SMS", "SEND_EMAIL", "CREATE_TASK"]),
  templateId: z.string().optional(),
  note: z.string().max(500).optional(),
});

export const workflowRouter = createRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    return ctx.db.workflow.findMany({
      where: { tenantId: ctx.tenantId },
      orderBy: { createdAt: "desc" },
    });
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const workflow = await ctx.db.workflow.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          logs: { orderBy: { createdAt: "desc" }, take: 20 },
        },
      });
      if (!workflow) throw new TRPCError({ code: "NOT_FOUND" });
      return workflow;
    }),

  create: ownerProcedure
    .input(z.object({
      name: z.string().min(1).max(200),
      trigger: z.enum(["JOB_COMPLETED", "ESTIMATE_SENT", "INVOICE_OVERDUE", "MAINTENANCE_DUE", "REVIEW_REQUEST"]),
      steps: z.array(workflowStepSchema).min(1).max(10),
      isActive: z.boolean().default(true),
    }))
    .mutation(async ({ ctx, input }) => {
      return ctx.db.workflow.create({
        data: {
          tenantId: ctx.tenantId,
          name: input.name,
          trigger: input.trigger,
          steps: input.steps,
          isActive: input.isActive,
        },
      });
    }),

  update: ownerProcedure
    .input(z.object({
      id: z.string(),
      data: z.object({
        name: z.string().min(1).max(200).optional(),
        trigger: z.enum(["JOB_COMPLETED", "ESTIMATE_SENT", "INVOICE_OVERDUE", "MAINTENANCE_DUE", "REVIEW_REQUEST"]).optional(),
        steps: z.array(workflowStepSchema).min(1).max(10).optional(),
      }),
    }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.workflow.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.workflow.update({ where: { id: input.id }, data: input.data });
    }),

  toggleActive: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.workflow.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      return ctx.db.workflow.update({
        where: { id: input.id },
        data: { isActive: !existing.isActive },
      });
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.workflow.findFirst({ where: { id: input.id, tenantId: ctx.tenantId } });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });
      await ctx.db.workflow.delete({ where: { id: input.id } });
      return { success: true };
    }),

  logList: protectedProcedure
    .input(z.object({ limit: z.number().int().min(1).max(100).default(20) }))
    .query(async ({ ctx, input }) => {
      return ctx.db.workflowLog.findMany({
        where: { tenantId: ctx.tenantId },
        include: { workflow: { select: { id: true, name: true, trigger: true } } },
        orderBy: { createdAt: "desc" },
        take: input.limit,
      });
    }),
});
