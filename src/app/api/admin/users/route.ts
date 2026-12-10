import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { createAdminHandler } from "@/lib/api-handler";
import { adminUserCreateSchema, adminUserUpdateSchema } from "@/lib/validation";
import {
  createAdminUser,
  listAdminUsers,
  updateAdminUser,
} from "@/server/services/admin.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  handler: async () => {
    const users = await listAdminUsers();
    return NextResponse.json({ success: true, users });
  },
});

export const POST = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  schema: adminUserCreateSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    const created = await createAdminUser(body);
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "USER_CREATE",
      entityType: "admin_user",
      entityId: created.id,
      summary: `Created user "${created.username}" with role ${created.role}`,
      ipAddress: ip,
      userAgent,
    });
    return NextResponse.json({ success: true, user: created }, { status: 201 });
  },
});

export const PUT = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  schema: adminUserUpdateSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    if (Number(user.sub) === body.id && (body.is_active === false || (body.role && body.role !== "SUPER_ADMIN"))) {
      return NextResponse.json(
        { success: false, error: "You cannot deactivate or demote your own active SUPER_ADMIN account" },
        { status: 400 }
      );
    }

    const updated = await updateAdminUser(body.id, {
      role: body.role,
      is_active: body.is_active,
      full_name: body.full_name,
      password: body.password || undefined,
    });
    if (!updated) {
      return NextResponse.json({ success: false, error: "User not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "USER_UPDATE",
      entityType: "admin_user",
      entityId: updated.id,
      summary: `Updated user "${updated.username}" (role=${updated.role}, active=${updated.is_active})`,
      ipAddress: ip,
      userAgent,
    });
    return NextResponse.json({ success: true, user: updated });
  },
});
