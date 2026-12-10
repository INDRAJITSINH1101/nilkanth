import { NextResponse } from "next/server";
import { createAdminHandler } from "@/lib/api-handler";
import { listAuditLogs } from "@/server/services/admin.service";

export const GET = createAdminHandler({
  roles: ["SUPER_ADMIN"],
  handler: async ({ req }) => {
    const sp = req.nextUrl.searchParams;
    const page = sp.get("page") ? Number(sp.get("page")) : 1;
    const limit = sp.get("limit") ? Number(sp.get("limit")) : 40;
    const result = await listAuditLogs(page, limit);
    return NextResponse.json({ success: true, ...result });
  },
});
