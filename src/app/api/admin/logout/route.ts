import { NextRequest, NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { buildSessionCookieOptions, getSessionUser } from "@/lib/auth";
import { dbExecute } from "@/lib/db";
import { getClientIp, verifySameOrigin } from "@/lib/security";

export async function POST(req: NextRequest) {
  if (!verifySameOrigin(req)) {
    return NextResponse.json({ success: false, error: "Cross-origin request blocked" }, { status: 403 });
  }

  const user = await getSessionUser();
  if (user) {
    await dbExecute("UPDATE admin_users SET token_version = token_version + 1 WHERE id = ?", [Number(user.sub)]);
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "LOGOUT",
      entityType: "auth",
      summary: "Admin signed out",
      ipAddress: getClientIp(req),
      userAgent: req.headers.get("user-agent") || "unknown",
    });
  }

  const res = NextResponse.json({ success: true });
  const cookieOpts = buildSessionCookieOptions();
  res.cookies.set(cookieOpts.name, "", { ...cookieOpts, maxAge: 0 });
  return res;
}
