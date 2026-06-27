import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { auth } from "@clerk/nextjs/server";
import { db } from "./db";
import type { UserRole } from "@prisma/client";

export interface TRPCContext {
  userId: string | null;
  clerkUserId: string | null;
  tenantId: string | null;
  userRole: UserRole | null;
  db: typeof db;
}

export async function createTRPCContext(): Promise<TRPCContext> {
  const { userId: clerkUserId, orgId } = await auth();

  if (!clerkUserId || !orgId) {
    return {
      userId: null,
      clerkUserId: null,
      tenantId: null,
      userRole: null,
      db,
    };
  }

  // Single query: find user + tenant in one round-trip
  const user = await db.user.findFirst({
    where: {
      tenant: { clerkOrgId: orgId },
      clerkUserId,
      isActive: true,
    },
    select: {
      id: true,
      role: true,
      tenantId: true,
    },
  });

  if (!user) {
    return {
      userId: null,
      clerkUserId,
      tenantId: null,
      userRole: null,
      db,
    };
  }

  return {
    userId: user.id,
    clerkUserId,
    tenantId: user.tenantId,
    userRole: user.role,
    db,
  };
}

const t = initTRPC.context<TRPCContext>().create({
  transformer: superjson,
  errorFormatter({ shape }) {
    return shape;
  },
});

export const createRouter = t.router;
export const createCallerFactory = t.createCallerFactory;

/** Public procedure — no auth required */
export const publicProcedure = t.procedure;

/** Requires authenticated user with an active tenant */
export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.userId || !ctx.tenantId || !ctx.userRole) {
    throw new TRPCError({
      code: "UNAUTHORIZED",
      message: "You must be signed in with an organization selected.",
    });
  }

  return next({
    ctx: {
      ...ctx,
      userId: ctx.userId,
      tenantId: ctx.tenantId,
      userRole: ctx.userRole,
    },
  });
});

/** Requires OWNER role */
export const ownerProcedure = protectedProcedure.use(async ({ ctx, next }) => {
  if (ctx.userRole !== "OWNER") {
    throw new TRPCError({
      code: "FORBIDDEN",
      message: "Only the Owner can perform this action.",
    });
  }
  return next({ ctx });
});

/** Requires OWNER or OFFICE_MANAGER role */
export const managerProcedure = protectedProcedure.use(
  async ({ ctx, next }) => {
    if (ctx.userRole !== "OWNER" && ctx.userRole !== "OFFICE_MANAGER") {
      throw new TRPCError({
        code: "FORBIDDEN",
        message: "Only Owners and Office Managers can perform this action.",
      });
    }
    return next({ ctx });
  }
);
