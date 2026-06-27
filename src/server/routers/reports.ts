import { z } from "zod";
import { createRouter, protectedProcedure } from "../trpc";
import { subDays, startOfDay, endOfDay, startOfMonth, endOfMonth } from "date-fns";

export const reportsRouter = createRouter({
  revenueOverview: protectedProcedure
    .input(z.object({ days: z.number().int().min(7).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      const since = subDays(new Date(), input.days);

      const [payments, previousPayments] = await Promise.all([
        ctx.db.payment.findMany({
          where: {
            invoice: { tenantId: ctx.tenantId },
            processedAt: { gte: since },
          },
          select: { amount: true, processedAt: true },
        }),
        ctx.db.payment.findMany({
          where: {
            invoice: { tenantId: ctx.tenantId },
            processedAt: {
              gte: subDays(since, input.days),
              lt: since,
            },
          },
          select: { amount: true },
        }),
      ]);

      const totalRevenue = payments.reduce((sum, p) => sum + p.amount, 0);
      const previousRevenue = previousPayments.reduce((sum, p) => sum + p.amount, 0);
      const trend = previousRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;

      // Group by date for chart
      const byDate = new Map<string, number>();
      for (const p of payments) {
        const key = startOfDay(p.processedAt).toISOString();
        byDate.set(key, (byDate.get(key) ?? 0) + p.amount);
      }

      const chartData = Array.from(byDate.entries())
        .map(([date, amount]) => ({ date, amount }))
        .sort((a, b) => a.date.localeCompare(b.date));

      return { totalRevenue, previousRevenue, trend, chartData };
    }),

  revenueByJobType: protectedProcedure.query(async ({ ctx }) => {
    const jobs = await ctx.db.job.findMany({
      where: { tenantId: ctx.tenantId, status: "INVOICED" },
      include: {
        invoices: { select: { total: true } },
      },
    });

    // Workaround: aggregate manually since Prisma groupBy doesn't support relation sums easily
    const byType = new Map<string, number>();
    for (const job of jobs) {
      const revenue = job.invoices.reduce((sum, inv) => sum + inv.total, 0);
      byType.set(job.jobType, (byType.get(job.jobType) ?? 0) + revenue);
    }

    return Array.from(byType.entries()).map(([type, revenue]) => ({ type, revenue }));
  }),

  revenueByTechnician: protectedProcedure.query(async ({ ctx }) => {
    const techs = await ctx.db.user.findMany({
      where: { tenantId: ctx.tenantId, isActive: true },
      select: { id: true, name: true },
    });

    const jobs = await ctx.db.job.findMany({
      where: { tenantId: ctx.tenantId, status: { in: ["COMPLETED", "INVOICED"] } },
      select: { assignedTechIds: true, invoices: { select: { total: true } } },
    });

    const techRevenue = new Map<string, number>();
    const techJobs = new Map<string, number>();
    for (const job of jobs) {
      const revenue = job.invoices.reduce((sum, inv) => sum + inv.total, 0);
      for (const techId of job.assignedTechIds) {
        techRevenue.set(techId, (techRevenue.get(techId) ?? 0) + revenue);
        techJobs.set(techId, (techJobs.get(techId) ?? 0) + 1);
      }
    }

    return techs.map((t) => ({
      id: t.id,
      name: t.name,
      revenue: techRevenue.get(t.id) ?? 0,
      jobsCompleted: techJobs.get(t.id) ?? 0,
    }));
  }),

  jobMetrics: protectedProcedure
    .input(z.object({ days: z.number().int().min(7).max(365).default(30) }))
    .query(async ({ ctx, input }) => {
      const since = subDays(new Date(), input.days);

      const [total, completed, cancelled, byStatus, byType] = await Promise.all([
        ctx.db.job.count({ where: { tenantId: ctx.tenantId, createdAt: { gte: since } } }),
        ctx.db.job.count({ where: { tenantId: ctx.tenantId, status: { in: ["COMPLETED", "INVOICED"] }, createdAt: { gte: since } } }),
        ctx.db.job.count({ where: { tenantId: ctx.tenantId, status: "CANCELLED", createdAt: { gte: since } } }),
        ctx.db.job.groupBy({ by: ["status"], where: { tenantId: ctx.tenantId }, _count: { id: true } }),
        ctx.db.job.groupBy({ by: ["jobType"], where: { tenantId: ctx.tenantId, createdAt: { gte: since } }, _count: { id: true } }),
      ]);

      const cancellationRate = total > 0 ? (cancelled / total) * 100 : 0;

      // Average completion time
      const completedJobs = await ctx.db.job.findMany({
        where: {
          tenantId: ctx.tenantId,
          status: { in: ["COMPLETED", "INVOICED"] },
          actualStartTime: { not: null },
          actualEndTime: { not: null },
          createdAt: { gte: since },
        },
        select: { actualStartTime: true, actualEndTime: true },
      });

      let avgCompletionMin = 0;
      if (completedJobs.length > 0) {
        const totalMin = completedJobs.reduce((sum, j) => {
          if (j.actualStartTime && j.actualEndTime) {
            return sum + (j.actualEndTime.getTime() - j.actualStartTime.getTime()) / 60000;
          }
          return sum;
        }, 0);
        avgCompletionMin = Math.round(totalMin / completedJobs.length);
      }

      return {
        total,
        completed,
        cancelled,
        cancellationRate,
        avgCompletionMin,
        byStatus: byStatus.map((s) => ({ status: s.status, count: s._count.id })),
        byType: byType.map((t) => ({ type: t.jobType, count: t._count.id })),
      };
    }),

  leadSourceROI: protectedProcedure.query(async ({ ctx }) => {
    const leads = await ctx.db.lead.groupBy({
      by: ["source", "status"],
      where: { tenantId: ctx.tenantId },
      _count: { id: true },
      _sum: { estimatedValue: true },
    });

    const sources = new Map<string, { total: number; won: number; value: number }>();
    for (const l of leads) {
      const existing = sources.get(l.source) ?? { total: 0, won: 0, value: 0 };
      existing.total += l._count.id;
      if (l.status === "WON") existing.won += l._count.id;
      existing.value += l._sum.estimatedValue ?? 0;
      sources.set(l.source, existing);
    }

    return Array.from(sources.entries()).map(([source, data]) => ({
      source,
      leads: data.total,
      won: data.won,
      value: data.value,
      conversionRate: data.total > 0 ? (data.won / data.total) * 100 : 0,
    }));
  }),

  invoiceAging: protectedProcedure.query(async ({ ctx }) => {
    const unpaid = await ctx.db.invoice.findMany({
      where: {
        tenantId: ctx.tenantId,
        status: { in: ["SENT", "VIEWED", "PARTIALLY_PAID", "OVERDUE"] },
        amountDue: { gt: 0 },
      },
      select: { amountDue: true, dueDate: true, createdAt: true },
    });

    const now = new Date();
    const buckets = { current: 0, days30: 0, days60: 0, days90: 0, days90plus: 0 };

    for (const inv of unpaid) {
      const daysSince = Math.floor((now.getTime() - (inv.dueDate ?? inv.createdAt).getTime()) / 86400000);
      if (daysSince <= 0) buckets.current += inv.amountDue;
      else if (daysSince <= 30) buckets.days30 += inv.amountDue;
      else if (daysSince <= 60) buckets.days60 += inv.amountDue;
      else if (daysSince <= 90) buckets.days90 += inv.amountDue;
      else buckets.days90plus += inv.amountDue;
    }

    const totalOutstanding = unpaid.reduce((sum, inv) => sum + inv.amountDue, 0);

    return { ...buckets, totalOutstanding };
  }),
});
