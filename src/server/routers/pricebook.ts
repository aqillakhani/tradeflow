import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createRouter,
  protectedProcedure,
  managerProcedure,
} from "../trpc";

const priceBookInput = z.object({
  name: z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  category: z.enum(["SERVICE", "LABOR", "MATERIAL", "BUNDLE"]),
  tradeCategory: z.enum(["HVAC", "PLUMBING", "ELECTRICAL", "GENERAL"]).default("GENERAL"),
  unitPrice: z.number().min(0),
  unitCost: z.number().min(0).default(0),
  durationMinutes: z.number().int().min(0).optional(),
  taxRate: z.number().min(0).max(100).default(0),
  sku: z.string().max(50).optional(),
});

export const priceBookRouter = createRouter({
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(50),
        search: z.string().optional(),
        category: z.enum(["SERVICE", "LABOR", "MATERIAL", "BUNDLE"]).optional(),
        tradeCategory: z.enum(["HVAC", "PLUMBING", "ELECTRICAL", "GENERAL"]).optional(),
        activeOnly: z.boolean().default(true),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, search, category, tradeCategory, activeOnly } = input;
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = { tenantId: ctx.tenantId };
      if (search) {
        where.OR = [
          { name: { contains: search, mode: "insensitive" } },
          { sku: { contains: search, mode: "insensitive" } },
        ];
      }
      if (category) where.category = category;
      if (tradeCategory) where.tradeCategory = tradeCategory;
      if (activeOnly) where.isActive = true;

      const [items, total] = await Promise.all([
        ctx.db.priceBookItem.findMany({
          where,
          skip,
          take: limit,
          orderBy: { name: "asc" },
        }),
        ctx.db.priceBookItem.count({ where }),
      ]);

      return { items, total, page, limit, totalPages: Math.ceil(total / limit) };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const item = await ctx.db.priceBookItem.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          bundleChildren: { include: { item: true } },
        },
      });
      if (!item) throw new TRPCError({ code: "NOT_FOUND" });
      return item;
    }),

  create: managerProcedure
    .input(priceBookInput)
    .mutation(async ({ ctx, input }) => {
      return ctx.db.priceBookItem.create({
        data: { ...input, tenantId: ctx.tenantId },
      });
    }),

  update: managerProcedure
    .input(z.object({ id: z.string(), data: priceBookInput.partial() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.priceBookItem.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.priceBookItem.update({
        where: { id: input.id },
        data: input.data,
      });
    }),

  toggleActive: managerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.priceBookItem.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) throw new TRPCError({ code: "NOT_FOUND" });

      return ctx.db.priceBookItem.update({
        where: { id: input.id },
        data: { isActive: !existing.isActive },
      });
    }),

  setBundleItems: managerProcedure
    .input(
      z.object({
        bundleId: z.string(),
        items: z.array(z.object({ itemId: z.string(), quantity: z.number().int().min(1).default(1) })),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const bundle = await ctx.db.priceBookItem.findFirst({
        where: { id: input.bundleId, tenantId: ctx.tenantId, category: "BUNDLE" },
      });
      if (!bundle) throw new TRPCError({ code: "NOT_FOUND", message: "Bundle not found" });

      // Replace all bundle items
      await ctx.db.priceBookBundleItem.deleteMany({ where: { bundleId: input.bundleId } });

      if (input.items.length > 0) {
        await ctx.db.priceBookBundleItem.createMany({
          data: input.items.map((i) => ({
            bundleId: input.bundleId,
            itemId: i.itemId,
            quantity: i.quantity,
          })),
        });
      }

      return ctx.db.priceBookItem.findFirst({
        where: { id: input.bundleId },
        include: { bundleChildren: { include: { item: true } } },
      });
    }),
});
