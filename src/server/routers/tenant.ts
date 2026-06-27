import { z } from "zod";
import { createRouter, protectedProcedure, ownerProcedure } from "../trpc";

export const tenantRouter = createRouter({
  getCurrent: protectedProcedure.query(async ({ ctx }) => {
    const tenant = await ctx.db.tenant.findUniqueOrThrow({
      where: { id: ctx.tenantId },
    });
    return tenant;
  }),

  update: ownerProcedure
    .input(
      z.object({
        name: z.string().min(1).max(100).optional(),
        address: z.string().max(200).optional(),
        phone: z.string().max(20).optional(),
        email: z.string().email().optional(),
        timezone: z.string().optional(),
        tradeType: z.enum(["HVAC", "PLUMBING", "ELECTRICAL", "GENERAL"]).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const updated = await ctx.db.tenant.update({
        where: { id: ctx.tenantId },
        data: input,
      });
      return updated;
    }),

  completeOnboarding: ownerProcedure.mutation(async ({ ctx }) => {
    const updated = await ctx.db.tenant.update({
      where: { id: ctx.tenantId },
      data: { onboardingStatus: "COMPLETED" },
    });
    return updated;
  }),
});
