import type { MetadataRoute } from "next";
import { listBlogs, listProjects, listServiceHubs, listServices } from "@/server/services/catalog.service";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://www.nilkantharchitect.in";
  const now = new Date();

  const staticRoutes = ["", "/about", "/services", "/portfolio", "/blog", "/contact"].map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: "weekly" as const,
    priority: route === "" ? 1.0 : 0.85,
  }));

  try {
    const [{ projects }, services, hubs, blogs] = await Promise.all([
      listProjects(),
      listServices(),
      listServiceHubs(),
      listBlogs(false),
    ]);

    return [
      ...staticRoutes,
      ...hubs.map((h) => ({
        url: `${baseUrl}/services/${h.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.85,
      })),
      ...services.map((s) => ({
        url: `${baseUrl}/services/${s.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.8,
      })),
      ...projects.map((p) => ({
        url: `${baseUrl}/portfolio/${p.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.75,
      })),
      ...blogs.map((b) => ({
        url: `${baseUrl}/blog/${b.slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.7,
      })),
    ];
  } catch {
    return staticRoutes;
  }
}
