import "server-only";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery, withTransaction } from "@/lib/db";
import {
  toBlogDTO,
  toClientDTO,
  toProjectDTO,
  toServiceDTO,
  toServiceHubDTO,
  type FaqDTO,
  type NavServiceDTO,
  type PublicBlogDTO,
  type PublicClientDTO,
  type PublicProjectDTO,
  type PublicServiceDTO,
  type ServiceHubDTO,
} from "@/lib/dto";
import { sanitizeBlogHtml } from "@/lib/sanitize";
import { slugify } from "@/lib/security";
import { ALLOWED_SETTING_KEYS } from "@/lib/validation";

const CATEGORY_NAME_MAP: Record<string, string> = {
  architecture: "Architecture",
  construction: "Turnkey Construction",
  interior: "Luxury Interior",
  commercial: "Commercial & Corporate",
  consultancy: "Advisory & PMC",
};

async function ensureUniqueSlug(table: "projects" | "blogs", baseSlug: string, excludeId?: number): Promise<string> {
  let candidate = slugify(baseSlug);
  let counter = 1;
  while (true) {
    const rows = await dbQuery<RowDataPacket[]>(
      `SELECT id FROM \`${table}\` WHERE slug = ? ${excludeId ? "AND id != ?" : ""} LIMIT 1`,
      excludeId ? [candidate, excludeId] : [candidate]
    );
    if (rows.length === 0) return candidate;
    counter += 1;
    candidate = `${slugify(baseSlug)}-${counter}`;
  }
}

const PUBLIC_COLS =
  "id, title, slug, category, category_name, image_url, video_url, location, year, description, is_featured, sort_order, client_name, built_up_area, scope_of_work, key_features, gallery_images";
const FULL_COLS = `${PUBLIC_COLS}, design_philosophy, structural_highlights, materials_used, client_testimonial`;
const VALID_SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function isValidSlug(slug: string): boolean {
  return Boolean(slug) && slug.length <= 180 && VALID_SLUG_RE.test(slug);
}

function toBooleanQuery(input: string): string {
  return (
    input
      .replace(/[+\-<>()~*"@]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length >= 3)
      .map((t) => `+${t}*`)
      .join(" ") || "zzzzzz_no_match"
  );
}

async function _listProjectsRaw(filters: {
  category?: string;
  search?: string;
  featuredOnly?: boolean;
  page?: number;
  limit?: number;
  full?: boolean;
} = {}): Promise<{ projects: PublicProjectDTO[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (filters.category && filters.category !== "all") {
    where.push("category = ?");
    params.push(filters.category);
  }
  if (filters.featuredOnly) {
    where.push("is_featured = 1");
  }
  if (filters.search && filters.search.trim()) {
    where.push("MATCH(title, location, category_name, description) AGAINST (? IN BOOLEAN MODE)");
    params.push(toBooleanQuery(filters.search.trim()));
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await dbQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM projects ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  let limitSql = "";
  const queryParams = [...params];
  if (filters.limit && filters.limit > 0) {
    const safeLimit = Math.min(100, Math.max(1, filters.limit));
    const safePage = Math.max(1, filters.page || 1);
    const offset = (safePage - 1) * safeLimit;
    limitSql = "LIMIT ? OFFSET ?";
    queryParams.push(safeLimit, offset);
  }

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT ${filters.full ? FULL_COLS : PUBLIC_COLS} FROM projects ${whereSql} ORDER BY sort_order ASC, id DESC ${limitSql}`,
    queryParams
  );
  return { projects: rows.map((r) => toProjectDTO(r)), total };
}

export const listProjects = cache(async (filters: {
  category?: string;
  search?: string;
  featuredOnly?: boolean;
  page?: number;
  limit?: number;
  full?: boolean;
} = {}): Promise<{ projects: PublicProjectDTO[]; total: number }> => {
  if (filters.search && filters.search.trim()) {
    return _listProjectsRaw(filters);
  }
  const key = JSON.stringify({
    c: filters.category || "all",
    s: filters.search?.trim() || "",
    f: Boolean(filters.featuredOnly),
    p: filters.page || 1,
    l: filters.limit || 0,
    u: Boolean(filters.full),
  });
  const cachedFn = unstable_cache(
    () => _listProjectsRaw(filters),
    ["projects-list", key],
    { revalidate: 300, tags: ["projects"] }
  );
  return cachedFn();
});

export const getProjectBySlug = cache(async (slug: string): Promise<PublicProjectDTO | null> => {
  if (!isValidSlug(slug)) return null;
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>(
        "SELECT * FROM projects WHERE slug = ? LIMIT 1",
        [slug]
      );
      return rows[0] ? toProjectDTO(rows[0]) : null;
    },
    ["project-slug", slug],
    { revalidate: 300, tags: ["projects"] }
  );
  return cachedFn();
});

export async function getRelatedProjects(category: string, excludeId: number, limit = 3): Promise<PublicProjectDTO[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT * FROM projects WHERE id != ? ORDER BY (category = ?) DESC, sort_order ASC LIMIT ?",
    [excludeId, category, limit]
  );
  return rows.map((r) => toProjectDTO(r));
}

export async function createProject(input: Record<string, unknown>): Promise<PublicProjectDTO> {
  const rawSlug = typeof input.slug === "string" && input.slug.trim() ? input.slug : String(input.title);
  const slug = await ensureUniqueSlug("projects", rawSlug);
  const cat = String(input.category || "architecture");
  const catName = String(input.category_name || CATEGORY_NAME_MAP[cat] || "Architecture");

  const res = await dbExecute(
    `INSERT INTO projects (
      title, slug, category, category_name, image_url, video_url, location, year,
      description, is_featured, sort_order, client_name, built_up_area, scope_of_work,
      design_philosophy, structural_highlights, materials_used, key_features,
      gallery_images, client_testimonial
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title,
      slug,
      cat,
      catName,
      input.image_url,
      input.video_url || null,
      input.location,
      input.year,
      input.description,
      input.is_featured ? 1 : 0,
      Number(input.sort_order || 0),
      input.client_name || null,
      input.built_up_area || null,
      input.scope_of_work || null,
      input.design_philosophy || null,
      input.structural_highlights || null,
      input.materials_used || null,
      JSON.stringify(Array.isArray(input.key_features) ? input.key_features : []),
      JSON.stringify(Array.isArray(input.gallery_images) ? input.gallery_images : []),
      input.client_testimonial || null,
    ]
  );

  const created = await dbQuery<RowDataPacket[]>("SELECT * FROM projects WHERE id = ? LIMIT 1", [res.insertId]);
  return toProjectDTO(created[0]);
}

export async function updateProject(id: number, input: Record<string, unknown>): Promise<PublicProjectDTO | null> {
  const existing = await dbQuery<RowDataPacket[]>("SELECT * FROM projects WHERE id = ? LIMIT 1", [id]);
  if (!existing[0]) return null;

  const rawSlug =
    typeof input.slug === "string" && input.slug.trim()
      ? input.slug
      : String(input.title || existing[0].title);
  const slug = await ensureUniqueSlug("projects", rawSlug, id);
  const cat = String(input.category || existing[0].category);
  const catName = String(input.category_name || CATEGORY_NAME_MAP[cat] || existing[0].category_name);

  await dbExecute(
    `UPDATE projects SET
      title = ?, slug = ?, category = ?, category_name = ?, image_url = ?, video_url = ?,
      location = ?, year = ?, description = ?, is_featured = ?, sort_order = ?,
      client_name = ?, built_up_area = ?, scope_of_work = ?, design_philosophy = ?,
      structural_highlights = ?, materials_used = ?, key_features = ?, gallery_images = ?,
      client_testimonial = ?
     WHERE id = ?`,
    [
      input.title,
      slug,
      cat,
      catName,
      input.image_url,
      input.video_url || null,
      input.location,
      input.year,
      input.description,
      input.is_featured ? 1 : 0,
      Number(input.sort_order ?? 0),
      input.client_name || null,
      input.built_up_area || null,
      input.scope_of_work || null,
      input.design_philosophy || null,
      input.structural_highlights || null,
      input.materials_used || null,
      JSON.stringify(Array.isArray(input.key_features) ? input.key_features : []),
      JSON.stringify(Array.isArray(input.gallery_images) ? input.gallery_images : []),
      input.client_testimonial || null,
      id,
    ]
  );

  const updated = await dbQuery<RowDataPacket[]>("SELECT * FROM projects WHERE id = ? LIMIT 1", [id]);
  return updated[0] ? toProjectDTO(updated[0]) : null;
}

export async function deleteProject(id: number): Promise<boolean> {
  const res = await dbExecute("DELETE FROM projects WHERE id = ?", [id]);
  return res.affectedRows > 0;
}

async function _listServicesRaw(division?: string): Promise<PublicServiceDTO[]> {
  const where = division ? "WHERE is_active = 1 AND division = ?" : "WHERE is_active = 1";
  const params = division ? [division] : [];
  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT * FROM services ${where} ORDER BY sort_order ASC, id ASC`,
    params
  );
  return rows.map((r) => toServiceDTO(r));
}

export const listServices = cache(async (division?: string): Promise<PublicServiceDTO[]> => {
  const cachedFn = unstable_cache(
    () => _listServicesRaw(division),
    ["services-list", division || "all"],
    { revalidate: 300, tags: ["services"] }
  );
  return cachedFn();
});

export const listNavServices = cache(async (): Promise<NavServiceDTO[]> => {
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>(
        "SELECT slug, name, division FROM services WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
      );
      return rows.map((r) => ({
        slug: String(r.slug ?? ""),
        name: String(r.name ?? ""),
        division: String(r.division ?? "architecture"),
      }));
    },
    ["services-nav-slim"],
    { revalidate: 300, tags: ["services"] }
  );
  return cachedFn();
});

export const getServiceBySlug = cache(async (slug: string): Promise<PublicServiceDTO | null> => {
  if (!isValidSlug(slug)) return null;
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>(
        "SELECT * FROM services WHERE slug = ? AND is_active = 1 LIMIT 1",
        [slug]
      );
      return rows[0] ? toServiceDTO(rows[0]) : null;
    },
    ["service-slug", slug],
    { revalidate: 300, tags: ["services"] }
  );
  return cachedFn();
});

export const listServiceHubs = cache(async (): Promise<ServiceHubDTO[]> => {
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM service_hubs ORDER BY sort_order ASC");
      return rows.map((r) => toServiceDTOHubSafe(r));
    },
    ["service-hubs-all"],
    { revalidate: 300, tags: ["hubs"] }
  );
  return cachedFn();
});

function toServiceDTOHubSafe(r: RowDataPacket): ServiceHubDTO {
  return toServiceHubDTO(r);
}

export const getServiceHubBySlug = cache(async (slug: string): Promise<ServiceHubDTO | null> => {
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM service_hubs WHERE slug = ? LIMIT 1", [slug]);
      return rows[0] ? toServiceHubDTO(rows[0]) : null;
    },
    ["service-hub-slug", slug],
    { revalidate: 300, tags: ["hubs"] }
  );
  return cachedFn();
});

export const listFaqs = cache(async (): Promise<FaqDTO[]> => {
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>(
        "SELECT id, question, answer, category, sort_order FROM faqs WHERE is_active = 1 ORDER BY sort_order ASC"
      );
      return rows.map((r) => ({
        id: Number(r.id),
        question: String(r.question),
        answer: String(r.answer),
        category: String(r.category),
        sort_order: Number(r.sort_order),
      }));
    },
    ["faqs-active"],
    { revalidate: 300, tags: ["faqs"] }
  );
  return cachedFn();
});

export const listClients = cache(async (onlyActive = true): Promise<PublicClientDTO[]> => {
  const cachedFn = unstable_cache(
    async () => {
      const sql = onlyActive
        ? "SELECT * FROM clients WHERE is_active = 1 ORDER BY sort_order ASC, id ASC"
        : "SELECT * FROM clients ORDER BY sort_order ASC, id ASC";
      const rows = await dbQuery<RowDataPacket[]>(sql);
      return rows.map((r) => toClientDTO(r));
    },
    ["clients-list", onlyActive ? "active" : "all"],
    { revalidate: 300, tags: ["clients"] }
  );
  return cachedFn();
});

export async function createClient(input: {
  name: string;
  logo_url: string;
  website_url?: string | null;
  sort_order: number;
  is_active: boolean;
}): Promise<PublicClientDTO> {
  const res = await dbExecute(
    "INSERT INTO clients (name, logo_url, website_url, sort_order, is_active) VALUES (?, ?, ?, ?, ?)",
    [input.name, input.logo_url, input.website_url || null, input.sort_order, input.is_active ? 1 : 0]
  );
  const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM clients WHERE id = ? LIMIT 1", [res.insertId]);
  return toClientDTO(rows[0]);
}

export async function updateClient(
  id: number,
  input: { name: string; logo_url: string; website_url?: string | null; sort_order: number; is_active: boolean }
): Promise<PublicClientDTO | null> {
  const res = await dbExecute(
    "UPDATE clients SET name = ?, logo_url = ?, website_url = ?, sort_order = ?, is_active = ? WHERE id = ?",
    [input.name, input.logo_url, input.website_url || null, input.sort_order, input.is_active ? 1 : 0, id]
  );
  if (res.affectedRows === 0) return null;
  const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM clients WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? toClientDTO(rows[0]) : null;
}

export async function deleteClient(id: number): Promise<boolean> {
  const res = await dbExecute("DELETE FROM clients WHERE id = ?", [id]);
  return res.affectedRows > 0;
}

export const listBlogs = cache(async (includeDrafts = false): Promise<PublicBlogDTO[]> => {
  const cachedFn = unstable_cache(
    async () => {
      const sql = includeDrafts
        ? "SELECT * FROM blogs ORDER BY created_at DESC, id DESC"
        : "SELECT * FROM blogs WHERE status = 'published' ORDER BY created_at DESC, id DESC";
      const rows = await dbQuery<RowDataPacket[]>(sql);
      return rows.map((r) => toBlogDTO(r));
    },
    ["blogs-list", includeDrafts ? "all" : "published"],
    { revalidate: 300, tags: ["blogs"] }
  );
  return cachedFn();
});

export const getBlogBySlug = cache(async (slug: string, includeDrafts = false): Promise<PublicBlogDTO | null> => {
  if (!isValidSlug(slug)) return null;
  const cachedFn = unstable_cache(
    async () => {
      const sql = includeDrafts
        ? "SELECT * FROM blogs WHERE slug = ? LIMIT 1"
        : "SELECT * FROM blogs WHERE slug = ? AND status = 'published' LIMIT 1";
      const rows = await dbQuery<RowDataPacket[]>(sql, [slug]);
      return rows[0] ? toBlogDTO(rows[0]) : null;
    },
    ["blog-slug", slug, includeDrafts ? "all" : "pub"],
    { revalidate: 300, tags: ["blogs"] }
  );
  return cachedFn();
});

export async function createBlog(input: {
  title: string;
  slug?: string;
  excerpt: string;
  content: string;
  cover_image: string;
  author: string;
  category: string;
  read_time: string;
  status: "draft" | "published";
  published_at?: string | null;
}): Promise<PublicBlogDTO> {
  const slug = await ensureUniqueSlug("blogs", input.slug?.trim() || input.title);
  const safeHtml = sanitizeBlogHtml(input.content);
  const pubDate = input.published_at || new Date().toISOString().slice(0, 10);

  const res = await dbExecute(
    `INSERT INTO blogs (title, slug, excerpt, content, cover_image, author, category, read_time, status, published_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      input.title,
      slug,
      input.excerpt,
      safeHtml,
      input.cover_image,
      input.author,
      input.category,
      input.read_time,
      input.status,
      pubDate,
    ]
  );
  const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM blogs WHERE id = ? LIMIT 1", [res.insertId]);
  return toBlogDTO(rows[0]);
}

export async function updateBlog(
  id: number,
  input: {
    title: string;
    slug?: string;
    excerpt: string;
    content: string;
    cover_image: string;
    author: string;
    category: string;
    read_time: string;
    status: "draft" | "published";
    published_at?: string | null;
  }
): Promise<PublicBlogDTO | null> {
  const existing = await dbQuery<RowDataPacket[]>("SELECT id FROM blogs WHERE id = ? LIMIT 1", [id]);
  if (!existing[0]) return null;

  const slug = await ensureUniqueSlug("blogs", input.slug?.trim() || input.title, id);
  const safeHtml = sanitizeBlogHtml(input.content);

  await dbExecute(
    `UPDATE blogs SET title = ?, slug = ?, excerpt = ?, content = ?, cover_image = ?, author = ?, category = ?, read_time = ?, status = ?, published_at = ?
     WHERE id = ?`,
    [
      input.title,
      slug,
      input.excerpt,
      safeHtml,
      input.cover_image,
      input.author,
      input.category,
      input.read_time,
      input.status,
      input.published_at || new Date().toISOString().slice(0, 10),
      id,
    ]
  );
  const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM blogs WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? toBlogDTO(rows[0]) : null;
}

export async function deleteBlog(id: number): Promise<boolean> {
  const res = await dbExecute("DELETE FROM blogs WHERE id = ?", [id]);
  return res.affectedRows > 0;
}

export const getSiteSettings = cache(async (): Promise<Record<string, string>> => {
  const cachedFn = unstable_cache(
    async () => {
      const rows = await dbQuery<RowDataPacket[]>("SELECT setting_key, setting_value FROM site_settings");
      const out: Record<string, string> = {};
      for (const r of rows) {
        out[String(r.setting_key)] = String(r.setting_value ?? "");
      }
      return out;
    },
    ["site-settings-all"],
    { revalidate: 300, tags: ["settings"] }
  );
  return cachedFn();
});

export async function updateSiteSettings(settings: Record<string, string>): Promise<Record<string, string>> {
  const entries = Object.entries(settings).filter(([key]) => ALLOWED_SETTING_KEYS.has(key));
  await withTransaction(async (conn) => {
    for (const [key, val] of entries) {
      await conn.execute(
        "INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)",
        [key, val]
      );
    }
  });
  return getSiteSettings();
}
