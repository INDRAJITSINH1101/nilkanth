import { NextResponse } from "next/server";
import { pingDatabase } from "@/lib/db";

export async function GET() {
  const dbOk = await pingDatabase();
  if (!dbOk) {
    return NextResponse.json(
      { ok: false, status: "degraded", database: "unavailable" },
      { status: 503 }
    );
  }
  return NextResponse.json({ ok: true, status: "healthy", database: "connected" });
}
