import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, protectedProcedure, managerProcedure } from "../trpc";
import { startOfDay, endOfDay } from "date-fns";

export const dispatchRouter = createRouter({
  getBoardData: protectedProcedure
    .input(z.object({ date: z.date() }))
    .query(async ({ ctx, input }) => {
      const dayStart = startOfDay(input.date);
      const dayEnd = endOfDay(input.date);

      const [techs, scheduledJobs, unassignedJobs] = await Promise.all([
        // Active technicians
        ctx.db.user.findMany({
          where: {
            tenantId: ctx.tenantId,
            isActive: true,
            role: { in: ["TECHNICIAN", "OWNER", "OFFICE_MANAGER"] },
          },
          select: { id: true, name: true, color: true, role: true },
          orderBy: { name: "asc" },
        }),
        // Jobs scheduled for this day with assigned techs
        ctx.db.job.findMany({
          where: {
            tenantId: ctx.tenantId,
            scheduledDate: { gte: dayStart, lte: dayEnd },
            assignedTechIds: { isEmpty: false },
            status: { notIn: ["CANCELLED"] },
          },
          include: {
            customer: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { scheduledStartTime: "asc" },
        }),
        // Unassigned jobs (no date filter — show all unassigned)
        ctx.db.job.findMany({
          where: {
            tenantId: ctx.tenantId,
            status: { in: ["UNSCHEDULED", "SCHEDULED"] },
            assignedTechIds: { isEmpty: true },
          },
          include: {
            customer: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: [{ priority: "desc" }, { createdAt: "asc" }],
          take: 50,
        }),
      ]);

      return { techs, scheduledJobs, unassignedJobs };
    }),

  assignJob: managerProcedure
    .input(
      z.object({
        jobId: z.string(),
        techId: z.string(),
        scheduledDate: z.date(),
        scheduledStartTime: z.date(),
        scheduledEndTime: z.date(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      // Verify tech belongs to tenant
      const tech = await ctx.db.user.findFirst({
        where: { id: input.techId, tenantId: ctx.tenantId, isActive: true },
      });
      if (!tech) throw new TRPCError({ code: "NOT_FOUND", message: "Technician not found" });

      return ctx.db.job.update({
        where: { id: input.jobId },
        data: {
          assignedTechIds: { set: [input.techId] },
          scheduledDate: input.scheduledDate,
          scheduledStartTime: input.scheduledStartTime,
          scheduledEndTime: input.scheduledEndTime,
          status: "DISPATCHED",
        },
      });
    }),

  reassignJob: managerProcedure
    .input(
      z.object({
        jobId: z.string(),
        toTechId: z.string(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      const tech = await ctx.db.user.findFirst({
        where: { id: input.toTechId, tenantId: ctx.tenantId, isActive: true },
      });
      if (!tech) throw new TRPCError({ code: "NOT_FOUND", message: "Technician not found" });

      return ctx.db.job.update({
        where: { id: input.jobId },
        data: { assignedTechIds: { set: [input.toTechId] } },
      });
    }),

  rescheduleJob: managerProcedure
    .input(
      z.object({
        jobId: z.string(),
        scheduledDate: z.date(),
        scheduledStartTime: z.date(),
        scheduledEndTime: z.date(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.job.update({
        where: { id: input.jobId },
        data: {
          scheduledDate: input.scheduledDate,
          scheduledStartTime: input.scheduledStartTime,
          scheduledEndTime: input.scheduledEndTime,
        },
      });
    }),

  unassignJob: managerProcedure
    .input(z.object({ jobId: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const job = await ctx.db.job.findFirst({
        where: { id: input.jobId, tenantId: ctx.tenantId },
      });
      if (!job) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.job.update({
        where: { id: input.jobId },
        data: {
          assignedTechIds: { set: [] },
          scheduledStartTime: null,
          scheduledEndTime: null,
          status: "UNSCHEDULED",
        },
      });
    }),
});
