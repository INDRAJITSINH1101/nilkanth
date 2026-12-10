import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { createAdminHandler } from "@/lib/api-handler";
import { inquiryUpdateSchema } from "@/lib/validation";
import {
  deleteInquiry,
  listInquiries,
  updateInquiry,
} from "@/server/services/admin.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR", "VIEWER"],
  handler: async ({ req }) => {
    const sp = req.nextUrl.searchParams;
    const result = await listInquiries({
      status: sp.get("status") || undefined,
      search: sp.get("search") || undefined,
      page: sp.get("page") ? Number(sp.get("page")) : 1,
      limit: sp.get("limit") ? Number(sp.get("limit")) : 50,
    });
    return NextResponse.json({ success: true, ...result });
  },
});

export const PUT = createAdminHandler({
  roles: ["SUPER_ADMIN", "EDITOR"],
  schema: inquiryUpdateSchema,
  handler: async ({ user, body, ip, userAgent }) => {
    const updated = await updateInquiry(body.id, body.status, body.notes);
    if (!updated) {
      return NextResponse.json({ success: false, error: "Inquiry not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "INQUIRY_UPDATE",
      entityType: "inquiry",
      entityId: updated.id,
      summary: `Marked inquiry #${updated.id} as ${updated.status}`,
      ipAddress: ip,
      userAgent,
    });
    return NextResponse.json({ success: true, inquiry: updated });
  },
});

export const DELETE = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  handler: async ({ req, user, ip, userAgent }) => {
    const idParam = req.nextUrl.searchParams.get("id");
    const id = Number(idParam);
    if (!idParam || !Number.isInteger(id) || id <= 0) {
      return NextResponse.json({ success: false, error: "Valid inquiry id is required" }, { status: 400 });
    }
    const deleted = await deleteInquiry(id);
    if (!deleted) {
      return NextResponse.json({ success: false, error: "Inquiry not found" }, { status: 404 });
    }
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "INQUIRY_DELETE",
      entityType: "inquiry",
      entityId: id,
      summary: `Deleted inquiry #${id}`,
      ipAddress: ip,
      userAgent,
    });
    return NextResponse.json({ success: true });
  },
});
