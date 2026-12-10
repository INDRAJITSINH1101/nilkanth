import { NextRequest, NextResponse } from "next/server";
import { safeErrorResponse } from "@/lib/security";
import { getProjectBySlug, listProjects } from "@/server/services/catalog.service";

export async function GET(req: NextRequest) {
  try {
    const sp = req.nextUrl.searchParams;
    const slug = sp.get("slug");
    if (slug) {
      const project = await getProjectBySlug(slug);
      if (!project) {
        return NextResponse.json({ success: false, error: "Project not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, project });
    }

    const category = sp.get("category") || undefined;
    const search = sp.get("search") || undefined;
    const featuredOnly = sp.get("featured") === "1" || sp.get("featured") === "true";
    const page = sp.get("page") ? Number(sp.get("page")) : undefined;
    const limit = sp.get("limit") ? Number(sp.get("limit")) : undefined;

    const result = await listProjects({ category, search, featuredOnly, page, limit });
    return NextResponse.json({
      success: true,
      projects: result.projects,
      total: result.total,
      page: page || 1,
    });
  } catch (error) {
    return safeErrorResponse(error, "Failed to load portfolio projects.");
  }
}
