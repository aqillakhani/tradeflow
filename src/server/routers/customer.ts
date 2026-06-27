import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createRouter,
  protectedProcedure,
  managerProcedure,
  ownerProcedure,
} from "../trpc";

const customerInput = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().max(20).optional().or(z.literal("")),
  street: z.string().max(200).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(2).optional(),
  zip: z.string().max(10).optional(),
  notes: z.string().max(2000).optional(),
  tags: z.array(z.string()).max(10).default([]),
  source: z
    .enum([
      "GOOGLE",
      "YELP",
      "ANGI",
      "REFERRAL",
      "WEBSITE",
      "PHONE",
      "WALK_IN",
      "REPEAT",
      "OTHER",
    ])
    .default("OTHER"),
});

export const customerRouter = createRouter({
  list: protectedProcedure
    .input(
      z.object({
        page: z.number().int().min(1).default(1),
        limit: z.number().int().min(1).max(100).default(25),
        search: z.string().optional(),
        source: z
          .enum([
            "GOOGLE",
            "YELP",
            "ANGI",
            "REFERRAL",
            "WEBSITE",
            "PHONE",
            "WALK_IN",
            "REPEAT",
            "OTHER",
          ])
          .optional(),
        tags: z.array(z.string()).optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const { page, limit, search, source, tags } = input;
      const skip = (page - 1) * limit;

      const where: Record<string, unknown> = { tenantId: ctx.tenantId };

      if (search) {
        where.OR = [
          { firstName: { contains: search, mode: "insensitive" } },
          { lastName: { contains: search, mode: "insensitive" } },
          { email: { contains: search, mode: "insensitive" } },
          { phone: { contains: search } },
        ];
      }

      if (source) {
        where.source = source;
      }

      if (tags && tags.length > 0) {
        where.tags = { hasSome: tags };
      }

      const [items, total] = await Promise.all([
        ctx.db.customer.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
          include: {
            _count: { select: { equipment: true } },
          },
        }),
        ctx.db.customer.count({ where }),
      ]);

      return {
        items,
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      };
    }),

  getById: protectedProcedure
    .input(z.object({ id: z.string() }))
    .query(async ({ ctx, input }) => {
      const customer = await ctx.db.customer.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
        include: {
          equipment: { orderBy: { createdAt: "desc" } },
          createdBy: { select: { id: true, name: true } },
        },
      });
      if (!customer) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Customer not found",
        });
      }
      return customer;
    }),

  create: managerProcedure
    .input(customerInput)
    .mutation(async ({ ctx, input }) => {
      const { email, phone, ...rest } = input;
      const cleanEmail = email || null;
      const cleanPhone = phone || null;

      const customer = await ctx.db.customer.create({
        data: {
          ...rest,
          email: cleanEmail,
          phone: cleanPhone,
          tenantId: ctx.tenantId,
          createdById: ctx.userId,
        },
      });
      return customer;
    }),

  update: managerProcedure
    .input(
      z.object({
        id: z.string(),
        data: customerInput.partial(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.customer.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Customer not found",
        });
      }

      const { email, phone, ...rest } = input.data;
      const data: Record<string, unknown> = { ...rest };
      if (email !== undefined) data.email = email || null;
      if (phone !== undefined) data.phone = phone || null;

      const updated = await ctx.db.customer.update({
        where: { id: input.id },
        data,
      });
      return updated;
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.customer.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Customer not found",
        });
      }

      await ctx.db.customer.delete({ where: { id: input.id } });
      return { success: true };
    }),

  checkDuplicate: protectedProcedure
    .input(
      z.object({
        email: z.string().email().optional(),
        phone: z.string().optional(),
        excludeId: z.string().optional(),
      })
    )
    .query(async ({ ctx, input }) => {
      const conditions: Record<string, unknown>[] = [];

      if (input.email) {
        conditions.push({
          tenantId: ctx.tenantId,
          email: input.email,
          ...(input.excludeId ? { NOT: { id: input.excludeId } } : {}),
        });
      }

      if (input.phone) {
        conditions.push({
          tenantId: ctx.tenantId,
          phone: input.phone,
          ...(input.excludeId ? { NOT: { id: input.excludeId } } : {}),
        });
      }

      if (conditions.length === 0) return { isDuplicate: false, match: null };

      const match = await ctx.db.customer.findFirst({
        where: { OR: conditions },
        select: { id: true, firstName: true, lastName: true, email: true, phone: true },
      });

      return {
        isDuplicate: !!match,
        match,
      };
    }),

  importBatch: ownerProcedure
    .input(
      z.object({
        customers: z.array(customerInput).min(1).max(500),
      })
    )
    .mutation(async ({ ctx, input }) => {
      let imported = 0;
      let skipped = 0;
      const errors: string[] = [];

      for (const customer of input.customers) {
        try {
          const cleanEmail = customer.email || null;
          const cleanPhone = customer.phone || null;

          // Check for duplicates
          if (cleanEmail) {
            const emailDup = await ctx.db.customer.findFirst({
              where: { tenantId: ctx.tenantId, email: cleanEmail },
            });
            if (emailDup) {
              skipped++;
              continue;
            }
          }

          await ctx.db.customer.create({
            data: {
              firstName: customer.firstName,
              lastName: customer.lastName,
              email: cleanEmail,
              phone: cleanPhone,
              street: customer.street,
              city: customer.city,
              state: customer.state,
              zip: customer.zip,
              notes: customer.notes,
              tags: customer.tags,
              source: customer.source,
              tenantId: ctx.tenantId,
              createdById: ctx.userId,
            },
          });
          imported++;
        } catch (err) {
          skipped++;
          errors.push(
            `Row ${imported + skipped}: ${err instanceof Error ? err.message : "Unknown error"}`
          );
        }
      }

      return { imported, skipped, errors };
    }),
});
