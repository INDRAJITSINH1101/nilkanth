import { NextRequest, NextResponse } from "next/server";
import type { RowDataPacket } from "mysql2/promise";
import { recordAuditLog } from "@/lib/audit";
import { parseJsonBodySafely } from "@/lib/api-handler";
import { buildSessionCookieOptions, signSessionToken, verifyPassword } from "@/lib/auth";
import { dbExecute, dbQuery } from "@/lib/db";
import type { AdminRole } from "@/lib/dto";
import { checkRateLimit, getClientIp, safeErrorResponse, verifySameOrigin } from "@/lib/security";
import { loginSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOrigin(req)) {
      return NextResponse.json({ success: false, error: "Cross-origin request blocked" }, { status: 403 });
    }

    const ip = getClientIp(req);
    const ua = req.headers.get("user-agent") || "unknown";

    const parsed = await parseJsonBodySafely(req, loginSchema);
    if (parsed.errorResponse) return parsed.errorResponse;

    const { username, password } = parsed.data!;
    const windowMs = 15 * 60 * 1000;
    const ipRate = checkRateLimit(`login:ip:${ip}`, 30, windowMs);
    const userRate = checkRateLimit(`login:user:${username.toLowerCase()}:${ip}`, 10, windowMs);
    if (!ipRate.allowed || !userRate.allowed) {
      const retryAfterSec = Math.max(ipRate.retryAfterSec, userRate.retryAfterSec);
      return NextResponse.json(
        { success: false, error: "Too many login attempts. Please try again later." },
        { status: 429, headers: { "Retry-After": String(retryAfterSec) } }
      );
    }

    const rows = await dbQuery<RowDataPacket[]>(
      "SELECT id, username, full_name, password_hash, role, is_active, token_version FROM admin_users WHERE username = ? LIMIT 1",
      [username]
    );
    const userRow = rows[0];

    const passwordOk = await verifyPassword(
      password,
      userRow ? String(userRow.password_hash) : null
    );

    if (!userRow || !userRow.is_active || !passwordOk) {
      await recordAuditLog({
        userId: userRow ? Number(userRow.id) : null,
        actorUsername: username,
        action: "LOGIN_FAILED",
        entityType: "auth",
        summary: `Failed login attempt for username "${username}"`,
        ipAddress: ip,
        userAgent: ua,
      });
      return NextResponse.json(
        { success: false, error: "Invalid username or password" },
        { status: 401 }
      );
    }

    const role = userRow.role as AdminRole;
    const token = await signSessionToken({
      id: Number(userRow.id),
      username: String(userRow.username),
      fullName: String(userRow.full_name),
      role,
      tokenVersion: Number(userRow.token_version ?? 0),
    });

    await dbExecute("UPDATE admin_users SET last_login_at = NOW() WHERE id = ?", [userRow.id]);
    await recordAuditLog({
      userId: Number(userRow.id),
      actorUsername: String(userRow.username),
      action: "LOGIN_SUCCESS",
      entityType: "auth",
      summary: `Signed in with role ${role}`,
      ipAddress: ip,
      userAgent: ua,
    });

    const response = NextResponse.json({
      success: true,
      user: {
        id: Number(userRow.id),
        username: String(userRow.username),
        fullName: String(userRow.full_name),
        role,
      },
    });
    const cookieOpts = buildSessionCookieOptions();
    response.cookies.set(cookieOpts.name, token, cookieOpts);
    return response;
  } catch (error) {
    return safeErrorResponse(error, "Unable to sign in right now.");
  }
}
