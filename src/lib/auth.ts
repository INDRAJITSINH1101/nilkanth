import "server-only";
import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import type { RowDataPacket } from "mysql2/promise";
import { dbQuery } from "@/lib/db";
import type { AdminRole } from "@/lib/dto";

export const SESSION_COOKIE_NAME = "nilkanth_admin_session";

// Valid pre-computed bcrypt hash used for timing-safe dummy comparison when username is missing
const DUMMY_BCRYPT_HASH = "$2b$12$C6UzMDM.H6dfI/f/IKcEeO7y5z4Q0dS2bX0E9e8vF5j3f2v8k7i2m";

export interface SessionPayload {
  sub: string;
  username: string;
  fullName: string;
  role: AdminRole;
}

function getJwtSecretKey(): Uint8Array {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("JWT_SECRET environment variable must be configured with at least 32 characters");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}

export async function verifyPassword(plain: string, hash: string | null): Promise<boolean> {
  if (!hash) {
    await bcrypt.compare(plain, DUMMY_BCRYPT_HASH);
    return false;
  }
  return bcrypt.compare(plain, hash);
}

export async function signSessionToken(user: {
  id: number;
  username: string;
  fullName: string;
  role: AdminRole;
  tokenVersion: number;
}): Promise<string> {
  const expiresIn = process.env.JWT_EXPIRES_IN || "8h";
  return new SignJWT({
    username: user.username,
    fullName: user.fullName,
    role: user.role,
    tv: user.tokenVersion,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(String(user.id))
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(getJwtSecretKey());
}

export async function verifySessionToken(token: string): Promise<(SessionPayload & { tv: number }) | null> {
  try {
    const { payload } = await jwtVerify(token, getJwtSecretKey(), {
      algorithms: ["HS256"],
    });
    if (!payload.sub || !payload.username || !payload.role) return null;
    return {
      sub: String(payload.sub),
      username: String(payload.username),
      fullName: String(payload.fullName || payload.username),
      role: payload.role as AdminRole,
      tv: Number(payload.tv ?? 0),
    };
  } catch {
    return null;
  }
}

export async function getSessionUser(): Promise<SessionPayload | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const claims = await verifySessionToken(token);
  if (!claims) return null;

  // Re-verify active status, token_version, and current role against MySQL
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT id, username, full_name, role, is_active, token_version FROM admin_users WHERE id = ? LIMIT 1",
    [Number(claims.sub)]
  );
  const row = rows[0];
  if (!row || !row.is_active) return null;
  if (Number(row.token_version ?? 0) !== claims.tv) return null;

  return {
    sub: String(row.id),
    username: String(row.username),
    fullName: String(row.full_name),
    role: row.role as AdminRole,
  };
}

export function hasAllowedRole(userRole: AdminRole, allowed?: AdminRole[]): boolean {
  if (!allowed || allowed.length === 0) return true;
  return allowed.includes(userRole);
}

export function buildSessionCookieOptions() {
  return {
    name: SESSION_COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 8,
  };
}
