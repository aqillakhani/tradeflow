import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { createRouter, protectedProcedure, ownerProcedure } from "../trpc";

export const userRouter = createRouter({
  list: protectedProcedure.query(async ({ ctx }) => {
    const users = await ctx.db.user.findMany({
      where: { tenantId: ctx.tenantId },
      orderBy: { createdAt: "asc" },
    });
    return users;
  }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const user = await ctx.db.user.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
      }
      return user;
    }),

  getCurrent: protectedProcedure.query(async ({ ctx }) => {
    const user = await ctx.db.user.findFirst({
      where: { id: ctx.userId, tenantId: ctx.tenantId },
      include: { tenant: true },
    });
    if (!user) {
      throw new TRPCError({
        code: "NOT_FOUND",
        message: "Current user not found",
      });
    }
    return user;
  }),

  invite: ownerProcedure
    .input(
      z.object({
        email: z.string().email(),
        name: z.string().min(1).max(100),
        role: z.enum(["OWNER", "OFFICE_MANAGER", "DISPATCHER", "TECHNICIAN"]),
      })
    )
    .mutation(async ({ ctx, input }) => {
      // Check for existing user with this email in the tenant
      const existing = await ctx.db.user.findFirst({
        where: { tenantId: ctx.tenantId, email: input.email },
      });
      if (existing) {
        throw new TRPCError({
          code: "CONFLICT",
          message: "A user with this email already exists in your organization.",
        });
      }

      // Create user record — Clerk invitation should be sent separately via Clerk Dashboard or API
      // For now, create a placeholder user that will be matched on webhook
      const user = await ctx.db.user.create({
        data: {
          tenantId: ctx.tenantId,
          clerkUserId: `pending_${Date.now()}`, // Placeholder until Clerk webhook fires
          name: input.name,
          email: input.email,
          role: input.role,
          isActive: true,
        },
      });

      return user;
    }),

  update: ownerProcedure
    .input(
      z.object({
        id: z.string(),
        role: z
          .enum(["OWNER", "OFFICE_MANAGER", "DISPATCHER", "TECHNICIAN"])
          .optional(),
        isActive: z.boolean().optional(),
        name: z.string().min(1).max(100).optional(),
        phone: z.string().max(20).optional(),
        hourlyRate: z.number().min(0).optional(),
        color: z.string().max(7).optional(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const { id, ...data } = input;

      // Ensure user belongs to this tenant
      const user = await ctx.db.user.findFirst({
        where: { id, tenantId: ctx.tenantId },
      });
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
      }

      // Prevent demoting the last owner
      if (user.role === "OWNER" && data.role && data.role !== "OWNER") {
        const ownerCount = await ctx.db.user.count({
          where: { tenantId: ctx.tenantId, role: "OWNER", isActive: true },
        });
        if (ownerCount <= 1) {
          throw new TRPCError({
            code: "BAD_REQUEST",
            message: "Cannot change role of the last Owner.",
          });
        }
      }

      const updated = await ctx.db.user.update({
        where: { id },
        data,
      });
      return updated;
    }),

  remove: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const user = await ctx.db.user.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!user) {
        throw new TRPCError({ code: "NOT_FOUND", message: "User not found" });
      }

      // Prevent removing yourself
      if (user.id === ctx.userId) {
        throw new TRPCError({
          code: "BAD_REQUEST",
          message: "You cannot remove yourself.",
        });
      }

      const updated = await ctx.db.user.update({
        where: { id: input.id },
        data: { isActive: false },
      });
      return updated;
    }),
});
