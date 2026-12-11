import { NextRequest, NextResponse } from "next/server";
import { writeFile, mkdir } from "fs/promises";
import crypto from "crypto";
import sharp from "sharp";
import { recordAuditLog } from "@/lib/audit";
import { getSessionUser, hasAllowedRole } from "@/lib/auth";
import { UPLOADS_ROOT } from "@/lib/paths";
import {
  checkRateLimit,
  detectSafeImageSignature,
  getClientIp,
  resolveSafeUploadPath,
  safeErrorResponse,
  verifySameOrigin,
} from "@/lib/security";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5MB

export async function POST(req: NextRequest) {
  try {
    if (!verifySameOrigin(req)) {
      return NextResponse.json({ success: false, error: "Cross-origin request blocked" }, { status: 403 });
    }

    const user = await getSessionUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 });
    }
    if (!hasAllowedRole(user.role, ["SUPER_ADMIN", "EDITOR"])) {
      return NextResponse.json({ success: false, error: "Forbidden: insufficient role permissions" }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rate = checkRateLimit(`upload:${user.sub}:${ip}`, 25, 10 * 60 * 1000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: "Upload rate limit exceeded. Please wait." },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const formData = await req.formData();
    const file = formData.get("file");
    if (!file || !(file instanceof File)) {
      return NextResponse.json({ success: false, error: "No file uploaded" }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_UPLOAD_BYTES) {
      return NextResponse.json(
        { success: false, error: "File size must be between 1 byte and 5 MB" },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    // Inspect binary magic bytes (rejects disguised .php, .html, and .svg scripts)
    const sig = detectSafeImageSignature(buffer);
    if (!sig) {
      return NextResponse.json(
        { success: false, error: "Invalid file format. Only real JPEG, PNG, WebP, or GIF images are allowed." },
        { status: 400 }
      );
    }

    await mkdir(UPLOADS_ROOT, { recursive: true });

    const safeFilename = `${crypto.randomUUID()}.${sig.ext}`;
    const targetPath = resolveSafeUploadPath(UPLOADS_ROOT, safeFilename);
    const cleanBuffer = sig.ext === "gif" ? buffer : await sharp(buffer).rotate().toBuffer();
    await writeFile(targetPath, cleanBuffer);

    const publicUrl = `/uploads/${safeFilename}`;
    await recordAuditLog({
      userId: Number(user.sub),
      actorUsername: user.username,
      action: "FILE_UPLOAD",
      entityType: "upload",
      entityId: safeFilename,
      summary: `Uploaded ${sig.mime} (${file.size} bytes) -> ${publicUrl}`,
      ipAddress: ip,
      userAgent: req.headers.get("user-agent") || "unknown",
    });

    return NextResponse.json({ success: true, url: publicUrl }, { status: 201 });
  } catch (error) {
    return safeErrorResponse(error, "File upload failed.");
  }
}
