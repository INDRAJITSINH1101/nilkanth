import { NextRequest, NextResponse } from "next/server";
import { readFile } from "fs/promises";
import path from "path";
import { resolveSafeUploadPath } from "@/lib/security";

const NAME_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png|webp|gif)$/;
const MIME: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(_req: NextRequest, { params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  const match = NAME_RE.exec(name);
  if (!match) {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }
  try {
    const uploadsRoot = path.join(process.cwd(), "public", "uploads");
    const file = await readFile(resolveSafeUploadPath(uploadsRoot, name));
    return new NextResponse(new Uint8Array(file), {
      status: 200,
      headers: {
        "Content-Type": MIME[match[1]],
        "X-Content-Type-Options": "nosniff",
        "Content-Disposition": "inline",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ success: false, error: "Not found" }, { status: 404 });
  }
}
