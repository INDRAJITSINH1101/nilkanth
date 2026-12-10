import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { recordAuditLog } from "@/lib/audit";
import { createAdminHandler } from "@/lib/api-handler";
import { clientInputSchema } from "@/lib/validation";
import {
  createClient,
  deleteClient,
  listClients,
  updateClient,
} from "@/server/services/catalog.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR", "VIEWER"],
  handler: async () => {
    const clients = await listClients(false);
    return NextResponse.json({ success: true, clients });
  },
});

export const POST = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: clientInputSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    const client = await createClient({
      name: body.name,
      logo_url: body.logo_url,
      website_url: body.website_url || null,
      sort_order: body.sort_order,
      is_active: body.is_active,
    });
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "CLIENT_CREATE",
      entityType: "client",
      entityId: client.id,
      summary: `Created client "${client.name}"`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("clients");
    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json({ success: true, id: client.id, client }, { status: 201 });
  },
});

export const PUT = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: clientInputSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    if (!body.id) {
      return NextResponse.json({ success: false, error: "Client id is required" }, { status: 400 });
    }
    const client = await updateClient(body.id, {
      name: body.name,
      logo_url: body.logo_url,
      website_url: body.website_url || null,
      sort_order: body.sort_order,
      is_active: body.is_active,
    });
    if (!client) {
      return NextResponse.json({ success: false, error: "Client not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "CLIENT_UPDATE",
      entityType: "client",
      entityId: client.id,
      summary: `Updated client "${client.name}"`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("clients");
    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json({ success: true, id: client.id, client });
  },
});

export const DELETE = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  handler: async ({ req, user, ip, userAgent }) => {
    const idParam = req.nextUrl.searchParams.get("id");
    const id = Number(idParam);
    if (!idParam || !Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "Valid client id is required" }, { status: 400 });
    }
    const deleted = await deleteClient(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Client not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "CLIENT_DELETE",
      entityType: "client",
      entityId: id,
      summary: `Deleted client #${id}`,
      ipAddress: ip,
      userAgent,
    });
    revalidateTag("clients");
    revalidatePath("/");
    revalidatePath("/about");
    return NextResponse.json({ success: true });
  },
});
