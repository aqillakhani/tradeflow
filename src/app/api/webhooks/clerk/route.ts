import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { Webhook } from "svix";
import { db } from "@/server/db";
import type { UserRole } from "@prisma/client";

interface ClerkOrganizationEvent {
  data: {
    id: string;
    name: string;
    slug: string;
    created_by: string;
  };
  type: string;
}

interface ClerkMembershipEvent {
  data: {
    id: string;
    organization: { id: string };
    public_user_data: {
      user_id: string;
      first_name: string | null;
      last_name: string | null;
      identifier: string;
      image_url: string | null;
    };
    role: string;
  };
  type: string;
}

function clerkRoleToUserRole(clerkRole: string): UserRole {
  switch (clerkRole) {
    case "org:admin":
      return "OWNER";
    case "org:office_manager":
      return "OFFICE_MANAGER";
    case "org:dispatcher":
      return "DISPATCHER";
    case "org:member":
    default:
      return "TECHNICIAN";
  }
}

export async function POST(req: Request) {
  const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Webhook secret not configured" },
      { status: 500 }
    );
  }

  const headerPayload = await headers();
  const svixId = headerPayload.get("svix-id");
  const svixTimestamp = headerPayload.get("svix-timestamp");
  const svixSignature = headerPayload.get("svix-signature");

  if (!svixId || !svixTimestamp || !svixSignature) {
    return NextResponse.json(
      { error: "Missing svix headers" },
      { status: 400 }
    );
  }

  const payload = await req.json();
  const body = JSON.stringify(payload);

  const wh = new Webhook(webhookSecret);
  let event: { type: string; data: Record<string, unknown> };

  try {
    event = wh.verify(body, {
      "svix-id": svixId,
      "svix-timestamp": svixTimestamp,
      "svix-signature": svixSignature,
    }) as typeof event;
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 400 }
    );
  }

  switch (event.type) {
    case "organization.created": {
      const evt = { data: event.data, type: event.type } as ClerkOrganizationEvent;
      await db.tenant.create({
        data: {
          clerkOrgId: evt.data.id,
          name: evt.data.name,
          slug: evt.data.slug || evt.data.id,
        },
      });
      break;
    }

    case "organization.updated": {
      const evt = { data: event.data, type: event.type } as ClerkOrganizationEvent;
      await db.tenant.update({
        where: { clerkOrgId: evt.data.id },
        data: {
          name: evt.data.name,
          slug: evt.data.slug,
        },
      });
      break;
    }

    case "organizationMembership.created": {
      const evt = { data: event.data, type: event.type } as ClerkMembershipEvent;
      const tenant = await db.tenant.findUnique({
        where: { clerkOrgId: evt.data.organization.id },
      });

      if (!tenant) {
        console.error(
          `Tenant not found for org ${evt.data.organization.id}`
        );
        break;
      }

      const userData = evt.data.public_user_data;
      const name = [userData.first_name, userData.last_name]
        .filter(Boolean)
        .join(" ") || userData.identifier;

      await db.user.upsert({
        where: {
          tenantId_clerkUserId: {
            tenantId: tenant.id,
            clerkUserId: userData.user_id,
          },
        },
        create: {
          tenantId: tenant.id,
          clerkUserId: userData.user_id,
          name,
          email: userData.identifier,
          avatar: userData.image_url,
          role: clerkRoleToUserRole(evt.data.role),
          isActive: true,
        },
        update: {
          name,
          email: userData.identifier,
          avatar: userData.image_url,
          role: clerkRoleToUserRole(evt.data.role),
          isActive: true,
        },
      });
      break;
    }

    case "organizationMembership.updated": {
      const evt = { data: event.data, type: event.type } as ClerkMembershipEvent;
      const tenant = await db.tenant.findUnique({
        where: { clerkOrgId: evt.data.organization.id },
      });

      if (!tenant) break;

      await db.user.updateMany({
        where: {
          tenantId: tenant.id,
          clerkUserId: evt.data.public_user_data.user_id,
        },
        data: {
          role: clerkRoleToUserRole(evt.data.role),
        },
      });
      break;
    }

    case "organizationMembership.deleted": {
      const evt = { data: event.data, type: event.type } as ClerkMembershipEvent;
      const tenant = await db.tenant.findUnique({
        where: { clerkOrgId: evt.data.organization.id },
      });

      if (!tenant) break;

      await db.user.updateMany({
        where: {
          tenantId: tenant.id,
          clerkUserId: evt.data.public_user_data.user_id,
        },
        data: { isActive: false },
      });
      break;
    }
  }

  return NextResponse.json({ received: true });
}
