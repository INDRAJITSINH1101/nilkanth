import { NextRequest, NextResponse } from "next/server";
import path from "path";

const globalRateStore = globalThis as unknown as {
  __nilkanthRateMap?: Map<string, number[]>;
};

function getRateMap(): Map<string, number[]> {
  if (!globalRateStore.__nilkanthRateMap) {
    globalRateStore.__nilkanthRateMap = new Map<string, number[]>();
  }
  return globalRateStore.__nilkanthRateMap;
}

const TRUSTED_PROXY_HOPS = 1; // number of reverse proxies in front of the app (nginx/Vercel/etc.)
const MAX_BUCKETS = 10_000;
const SWEEP_EVERY_MS = 60_000;
const STALE_AFTER_MS = 30 * 60 * 1000;
const sweepState = globalThis as unknown as { __nilkanthLastSweep?: number };

function sweepRateMap(map: Map<string, number[]>, now: number) {
  if (now - (sweepState.__nilkanthLastSweep ?? 0) < SWEEP_EVERY_MS) return;
  sweepState.__nilkanthLastSweep = now;
  for (const [key, ts] of map) {
    if (ts.length === 0 || ts[ts.length - 1] < now - STALE_AFTER_MS) map.delete(key);
  }
  if (map.size > MAX_BUCKETS) {
    let toDrop = map.size - MAX_BUCKETS;
    for (const key of map.keys()) {
      map.delete(key);
      if (--toDrop <= 0) break;
    }
  }
}

export const UNKNOWN_IP = "unknown";

export function getClientIp(req: NextRequest): string {
  const trustProxy = process.env.TRUST_PROXY === "true";
  if (trustProxy) {
    // Set by the trusted proxy (nginx: proxy_set_header X-Real-IP $remote_addr)
    const realIp = req.headers.get("x-real-ip");
    if (realIp) return realIp.trim().slice(0, 64);

    // Use the entry added by OUR proxy (counted from the right), never the first (client-controlled) one
    const xff = req.headers.get("x-forwarded-for");
    if (xff) {
      const parts = xff.split(",").map((s) => s.trim()).filter(Boolean);
      const ip = parts[Math.max(0, parts.length - TRUSTED_PROXY_HOPS)];
      if (ip) return ip.slice(0, 64);
    }
  }
  return UNKNOWN_IP;
}

/** Returns a 429 response if the caller is over the public-API limit, otherwise null. */
export function enforcePublicRateLimit(req: NextRequest): NextResponse | null {
  const ip = getClientIp(req);
  // If we cannot identify the client, do NOT share one tiny bucket across all visitors.
  // Pages/API are cached (ISR), so use a high global safety ceiling instead.
  const max = ip === UNKNOWN_IP ? 3000 : 120;
  const rate = checkRateLimit(`public:${ip}`, max, 60_000);
  if (rate.allowed) return null;
  return NextResponse.json(
    { success: false, error: "Too many requests" },
    { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
  );
}

export function checkRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const map = getRateMap();
  sweepRateMap(map, now);
  const cutoff = now - windowMs;
  const timestamps = (map.get(bucketKey) || []).filter((t) => t > cutoff);

  if (timestamps.length >= maxAttempts) {
    const oldest = timestamps[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    map.set(bucketKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  map.set(bucketKey, timestamps);
  return { allowed: true, retryAfterSec: 0 };
}

export function verifySameOrigin(req: NextRequest): boolean {
  const method = req.method.toUpperCase();
  if (method === "GET" || method === "HEAD" || method === "OPTIONS") {
    return true;
  }

  const host = req.headers.get("host");
  if (!host) return false;

  const origin = req.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = req.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  // Non-browser API clients without Origin/Referer must still carry valid HttpOnly cookie auth
  return true;
}

export function sanitizeRedirectPath(nextPath: string | null | undefined, fallback = "/admin"): string {
  if (!nextPath || typeof nextPath !== "string") return fallback;
  const trimmed = nextPath.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  if (/^[a-zA-Z]+:/.test(trimmed)) return fallback;
  return trimmed;
}

export function detectSafeImageSignature(
  buffer: Buffer
): { ext: "jpg" | "png" | "webp" | "gif"; mime: string } | null {
  if (buffer.length < 12) return null;

  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: "jpg", mime: "image/jpeg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: "png", mime: "image/png" };
  }
  // GIF: GIF87a / GIF89a
  const gifHead = buffer.subarray(0, 6).toString("ascii");
  if (gifHead === "GIF87a" || gifHead === "GIF89a") {
    return { ext: "gif", mime: "image/gif" };
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: "webp", mime: "image/webp" };
  }

  return null;
}

export function resolveSafeUploadPath(uploadsRoot: string, filename: string): string {
  const base = path.basename(filename);
  const resolvedRoot = path.resolve(uploadsRoot);
  const target = path.resolve(resolvedRoot, base);
  if (!target.startsWith(resolvedRoot + path.sep)) {
    throw new Error("Invalid upload destination path");
  }
  return target;
}

export function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
  return base || `item-${Date.now()}`;
}

export function escapeCsvCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) {
    str = "'" + str;
  }
  return `"${str.replace(/"/g, '""')}"`;
}

export function safeErrorResponse(
  error: unknown,
  publicMessage = "An unexpected error occurred. Please try again later.",
  status = 500
): NextResponse {
  console.error("[ServerError]", error);
  return NextResponse.json(
    { success: false, status: "error", error: publicMessage, message: publicMessage },
    { status }
  );
}
