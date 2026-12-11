import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, safeErrorResponse } from "@/lib/security";
import { getProjectBySlug, listProjects } from "@/server/services/catalog.service";

const CATEGORIES = new Set(["architecture", "construction", "interior", "commercial", "consultancy"]);
const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function clampInt(raw: string | null, fallback: number, min: number, max: number): number {
  const n = Number(raw);
  if (!raw || !Number.isInteger(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export async function GET(req: NextRequest) {
  try {
    const ip = getClientIp(req);
    const rate = checkRateLimit(`public:${ip}`, 120, 60_000);
    if (!rate.allowed) {
      return NextResponse.json(
        { success: false, error: "Too many requests" },
        { status: 429, headers: { "Retry-After": String(rate.retryAfterSec) } }
      );
    }

    const sp = req.nextUrl.searchParams;
    const slug = sp.get("slug");
    if (slug) {
      if (slug.length > 180 || !VALID_SLUG_RE.test(slug)) {
        return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
      }
      const project = await getProjectBySlug(slug);
      if (!project) {
        return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, project });
    }

    const rawCategory = sp.get("category");
    const category = rawCategory && CATEGORIES.has(rawCategory) ? rawCategory : undefined;
    const search = (sp.get("search") || "").trim().slice(0, 64) || undefined;
    const featuredOnly = sp.get("featured") === "1" || sp.get("featured") === "true";
    const page = clampInt(sp.get("page"), 1, 1, 1000);
    const limit = clampInt(sp.get("limit"), 24, 1, 100);

    const result = await listProjects({ category, search, featuredOnly, page, limit });
    return NextResponse.json({
      success: true,
      projects: result.projects,
      total: result.total,
      page,
      limit,
    });
  } catch (error) {
    return safeErrorResponse(error, "Failed to load portfolio projects.");
  }
}
