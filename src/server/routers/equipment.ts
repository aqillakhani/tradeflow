import { z } from "zod";
import { TRPCError } from "@trpc/server";
import {
  createRouter,
  protectedProcedure,
  managerProcedure,
  ownerProcedure,
} from "../trpc";

const equipmentInput = z.object({
  customerId: z.string(),
  equipmentType: z.enum([
    "FURNACE",
    "AC_UNIT",
    "HEAT_PUMP",
    "WATER_HEATER",
    "BOILER",
    "THERMOSTAT",
    "DUCTWORK",
    "AIR_HANDLER",
    "MINI_SPLIT",
    "OTHER",
  ]),
  brand: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  installDate: z.date().optional(),
  warrantyExpiration: z.date().optional(),
  lastServiceDate: z.date().optional(),
  notes: z.string().max(2000).optional(),
});

export const equipmentRouter = createRouter({
  listByCustomer: protectedProcedure
    .input(z.object({ customerId: z.string() }))
    .query(async ({ ctx, input }) => {
      // Verify customer belongs to tenant
      const customer = await ctx.db.customer.findFirst({
        where: { id: input.customerId, tenantId: ctx.tenantId },
      });
      if (!customer) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Customer not found",
        });
      }

      const equipment = await ctx.db.customerEquipment.findMany({
        where: { customerId: input.customerId, tenantId: ctx.tenantId },
        orderBy: { createdAt: "desc" },
      });
      return equipment;
    }),

  create: managerProcedure
    .input(equipmentInput)
    .mutation(async ({ ctx, input }) => {
      // Verify customer belongs to tenant
      const customer = await ctx.db.customer.findFirst({
        where: { id: input.customerId, tenantId: ctx.tenantId },
      });
      if (!customer) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Customer not found",
        });
      }

      const equipment = await ctx.db.customerEquipment.create({
        data: {
          ...input,
          tenantId: ctx.tenantId,
        },
      });
      return equipment;
    }),

  update: managerProcedure
    .input(
      z.object({
        id: z.string(),
        data: equipmentInput.omit({ customerId: true }).partial(),
      })
    )
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.customerEquipment.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Equipment not found",
        });
      }

      const updated = await ctx.db.customerEquipment.update({
        where: { id: input.id },
        data: input.data,
      });
      return updated;
    }),

  delete: ownerProcedure
    .input(z.object({ id: z.string() }))
    .mutation(async ({ ctx, input }) => {
      const existing = await ctx.db.customerEquipment.findFirst({
        where: { id: input.id, tenantId: ctx.tenantId },
      });
      if (!existing) {
        throw new TRPCError({
          code: "NOT_FOUND",
          message: "Equipment not found",
        });
      }

      await ctx.db.customerEquipment.delete({ where: { id: input.id } });
      return { success: true };
    }),
});
