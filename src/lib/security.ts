import { NextRequest, NextResponse } from "next/server";
import DOMPurify from "isomorphic-dompurify";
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

export function getClientIp(req: NextRequest): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 64);
  const realIp = req.headers.get("x-real-ip");
  if (realIp) return realIp.trim().slice(0, 64);
  return "127.0.0.1";
}

export function checkRateLimit(
  bucketKey: string,
  maxAttempts: number,
  windowMs: number
): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const map = getRateMap();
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

export function sanitizeBlogHtml(dirtyHtml: string): string {
  return DOMPurify.sanitize(dirtyHtml, {
    ALLOWED_TAGS: [
      "h1", "h2", "h3", "h4", "h5", "h6",
      "p", "br", "hr", "blockquote", "pre", "code",
      "ul", "ol", "li", "strong", "b", "em", "i", "u",
      "a", "img", "table", "thead", "tbody", "tr", "th", "td",
      "div", "span",
    ],
    ALLOWED_ATTR: ["href", "target", "rel", "src", "alt", "title", "class", "style"],
    FORBID_TAGS: ["script", "iframe", "object", "embed", "form", "input", "svg", "math"],
    FORBID_ATTR: ["onerror", "onload", "onclick", "onmouseover", "onfocus", "srcdoc"],
    ALLOW_DATA_ATTR: false,
  });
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
