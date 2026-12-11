import { NextRequest, NextResponse } from "next/server";
import { checkRateLimit, getClientIp, safeErrorResponse } from "@/lib/security";
import { getServiceBySlug, listServiceHubs, listServices } from "@/server/services/catalog.service";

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
