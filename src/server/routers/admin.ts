import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { initTRPC } from "@trpc/server";
import { createRouter, publicProcedure } from "../trpc";
import type { TRPCContext } from "../trpc";
import { auth } from "@clerk/nextjs/server";
import { db } from "../db";
import { subDays } from "date-fns";

/** Admin emails from env — comma-separated */
function getAdminEmails(): string[] {
  return (process.env.PLATFORM_ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

/** Procedure that requires platform admin access */
const t = initTRPC.context<TRPCContext>().create();

const adminProcedure = t.procedure.use(async ({ next }) => {
  const { userId: clerkUserId } = await auth();
  if (!clerkUserId) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  // Look up user email from any tenant
  const user = await db.user.findFirst({
    where: { clerkUserId },
    select: { email: true },
  });

  if (!user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }

  const adminEmails = getAdminEmails();
  if (!adminEmails.includes(user.email.toLowerCase())) {
    throw new TRPCError({ code: "FORBIDDEN", message: "Platform admin access required" });
  }

  return next({ ctx: { db } });
});

export const adminRouter = createRouter({
  dashboard: adminProcedure.query(async ({ ctx }) => {
    const thirtyDaysAgo = subDays(new Date(), 30);

    const [
      totalTenants,
      totalUsers,
      newTenantsThisMonth,
      recentTenants,
      totalPaymentVolume,
    ] = await Promise.all([
      ctx.db.tenant.count(),
      ctx.db.user.count(),
      ctx.db.tenant.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      ctx.db.tenant.findMany({
        orderBy: { createdAt: "desc" },
        take: 10,
        select: {
          id: true,
          name: true,
          slug: true,
          tradeType: true,
          stripeConnectStatus: true,
          createdAt: true,
          _count: { select: { users: true, jobs: true } },
        },
      }),
      ctx.db.payment.aggregate({ _sum: { amount: true } }),
    ]);

    const platformFeePercent = parseFloat(process.env.STRIPE_PLATFORM_FEE_PERCENT ?? "0.5");
    const totalVolume = totalPaymentVolume._sum.amount ?? 0;
    const platformFeeRevenue = totalVolume * (platformFeePercent / 100);

    return {
      totalTenants,
      totalUsers,
      newTenantsThisMonth,
      totalPaymentVolume: totalVolume,
      platformFeeRevenue,
      recentTenants,
    };
  }),

  tenantList: adminProcedure
    .input(
      z.object({
        search: z.string().optional(),
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(25),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, search } = input;
      const skip = (page - 1) * limit;
      const where: Record<string, unknown> = {};
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { slug: { contains: search, mode: "insensitive" } },
        ];
      }

      const [items, total] = await Promise.all([
        ctx.db.tenant.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            name: true,
            slug: true,
            tradeType: true,
            subscriptionTier: true,
            stripeConnectStatus: true,
            createdAt: true,
            _count: { select: { users: true, jobs: true, invoices: true, customers: true } },
          },
        }),
        ctx.db.tenant.count({ where }),
      ]);

      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  tenantDetail: adminProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const tenant = await ctx.db.tenant.findUnique({
        where: { id: input.id },
        include: {
          users: { select: { id: true, name: true, email: true, role: true, isActive: true }, orderBy: { createdAt: "asc" } },
          _count: { select: { jobs: true, customers: true, invoices: true, estimates: true } },
        },
      });
      if (!tenant) throw new TRPCError({ code: "NOT_FOUND" });

      const paymentVolume = await ctx.db.payment.aggregate({
        where: { invoice: { tenantId: input.id } },
        _sum: { amount: true },
      });

      return { ...tenant, paymentVolume: paymentVolume._sum.amount ?? 0 };
    }),
});
