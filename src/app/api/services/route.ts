import { NextRequest, NextResponse } from "next/server";
import { enforcePublicRateLimit, safeErrorResponse } from "@/lib/security";
import { getServiceBySlug, listServiceHubs, listServices } from "@/server/services/catalog.service";

export async function GET(req: NextRequest) {
  try {
    const limited = enforcePublicRateLimit(req);
    if (limited) return limited;

    const sp = req.nextUrl.searchParams;
    const slug = sp.get("slug");
    if (slug) {
      const service = await getServiceBySlug(slug);
      if (!service) {
        return NextResponse.json({ success: false, error: "Service not found" }, { status: 404 });
      }
      return NextResponse.json({ success: true, service });
    }

    const division = sp.get("division") || undefined;
    const [services, hubs] = await Promise.all([listServices(division), listServiceHubs()]);
    return NextResponse.json({ success: true, services, hubs });
  } catch (error) {
    return safeErrorResponse(error, "Failed to load services.");
  }
}
