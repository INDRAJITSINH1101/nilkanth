import path from "path";
import type { NextRequest } from "next/server";
import { describe, it, expect } from "vitest";
import {
  checkRateLimit,
  detectSafeImageSignature,
  enforcePublicRateLimit,
  escapeCsvCell,
  getClientIp,
  resolveSafeUploadPath,
  sanitizeRedirectPath,
  UNKNOWN_IP,
} from "@/lib/security";

describe("security helpers", () => {
  it("detects valid image magic bytes and rejects svg/php/short buffers", () => {
    expect(detectSafeImageSignature(Buffer.from([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]))?.ext).toBe("jpg");
    expect(detectSafeImageSignature(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]))?.ext).toBe("png");
    expect(detectSafeImageSignature(Buffer.from("GIF89a000000"))?.ext).toBe("gif");
    expect(detectSafeImageSignature(Buffer.from("RIFF0000WEBP"))?.ext).toBe("webp");

    expect(detectSafeImageSignature(Buffer.from("<svg><script>alert(1)</script></svg>"))).toBeNull();
    expect(detectSafeImageSignature(Buffer.from("<?php echo 1; ?>"))).toBeNull();
    expect(detectSafeImageSignature(Buffer.from("short"))).toBeNull();
  });

  it("sanitizes redirect paths against open redirects", () => {
    expect(sanitizeRedirectPath("//evil.com")).toBe("/admin");
    expect(sanitizeRedirectPath("/\\evil")).toBe("/admin");
    expect(sanitizeRedirectPath("https://evil.com")).toBe("/admin");
    expect(sanitizeRedirectPath("javascript:alert(1)")).toBe("/admin");
    expect(sanitizeRedirectPath("/admin/projects")).toBe("/admin/projects");
  });

  it("escapes CSV formula injection prefixes", () => {
    expect(escapeCsvCell("=CMD()")).toBe(`"'=CMD()"`);
    expect(escapeCsvCell("+123")).toBe(`"'+123"`);
    expect(escapeCsvCell("-123")).toBe(`"'-123"`);
    expect(escapeCsvCell("@SUM(A1)")).toBe(`"'@SUM(A1)"`);
    expect(escapeCsvCell("Normal")).toBe(`"Normal"`);
  });

  it("enforces sliding window rate limits", () => {
    const key = `unit-test-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.retryAfterSec).toBeGreaterThanOrEqual(1);
  });

  it("prevents path traversal in resolveSafeUploadPath", () => {
    const root = path.resolve("public", "uploads");
    const safe = resolveSafeUploadPath(root, "../../etc/passwd");
    expect(safe.startsWith(root + path.sep)).toBe(true);
    expect(path.basename(safe)).toBe("passwd");
  });

  it("handles TRUST_PROXY in getClientIp and uses 3000 ceiling for unknown IP", () => {
    const fakeReq = {
      headers: new Headers({ "x-forwarded-for": "198.51.100.1, 203.0.113.9" }),
    } as unknown as NextRequest;

    delete process.env.TRUST_PROXY;
    expect(getClientIp(fakeReq)).toBe(UNKNOWN_IP);

    process.env.TRUST_PROXY = "true";
    expect(getClientIp(fakeReq)).toBe("203.0.113.9");
    delete process.env.TRUST_PROXY;

    // 300 rapid requests under UNKNOWN_IP must not trigger 429
    for (let i = 0; i < 300; i++) {
      expect(enforcePublicRateLimit(fakeReq)).toBeNull();
    }
  });
});
