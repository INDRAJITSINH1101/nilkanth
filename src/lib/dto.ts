export type AdminRole = "SUPER_ADMIN" | "EDITOR" | "VIEWER";

export interface PublicProjectDTO {
  id: number;
  title: string;
  slug: string;
  category: string;
  category_name: string;
  image_url: string;
  video_url: string | null;
  location: string;
  year: string;
  description: string;
  is_featured: boolean;
  sort_order: number;
  client_name: string | null;
  built_up_area: string | null;
  scope_of_work: string | null;
  design_philosophy: string | null;
  structural_highlights: string | null;
  materials_used: string | null;
  key_features: string[];
  gallery_images: string[];
  client_testimonial: string | null;
}

export interface PublicServiceDTO {
  id: number;
  slug: string;
  name: string;
  short_name: string;
  division: string;
  division_label: string;
  tagline: string;
  description: string;
  standards: string | null;
  hero_image: string;
  sort_order: number;
  capabilities: string[];
  deliverables: string[];
  workflow: { step: string; title: string; desc: string }[];
  geoAhmedabad: string;
  charterImage: string;
  icon: string;
}

export interface NavServiceDTO {
  slug: string;
  name: string;
  division: string;
}

export interface ServiceHubDTO {
  id: number;
  slug: string;
  title: string;
  subtitle: string;
  badge: string;
  hero_image: string;
  description: string;
  metrics: { label: string; value: string }[];
  highlights: string[];
  sort_order: number;
}

export interface PublicClientDTO {
  id: number;
  name: string;
  logo_url: string;
  website_url: string | null;
  sort_order: number;
  is_active: boolean;
}

export interface PublicBlogDTO {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  cover_image: string;
  author: string;
  category: string;
  read_time: string;
  status: "draft" | "published";
  published_at: string | null;
}

export interface FaqDTO {
  id: number;
  question: string;
  answer: string;
  category: string;
  sort_order: number;
}

export interface SafeUserDTO {
  id: number;
  username: string;
  email: string;
  full_name: string;
  role: AdminRole;
  is_active: boolean;
  last_login_at: string | null;
  created_at: string;
}

export interface InquiryDTO {
  id: number;
  full_name: string;
  phone: string;
  email: string | null;
  service_interest: string;
  project_location: string | null;
  message: string;
  status: "new" | "contacted" | "in_progress" | "closed";
  notes: string | null;
  created_at: string;
}

export interface AuditLogDTO {
  id: number;
  user_id: number | null;
  actor_username: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  summary: string;
  ip_address: string | null;
  created_at: string;
}

function safeParseJson<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== "string" || !raw.trim()) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function toProjectDTO(row: Record<string, unknown>): PublicProjectDTO {
  const keyFeatures = Array.isArray(row.key_features)
    ? row.key_features.map(String)
    : safeParseJson<string[]>(row.key_features, []);
  const galleryImages = Array.isArray(row.gallery_images)
    ? row.gallery_images.map(String)
    : safeParseJson<string[]>(row.gallery_images, []);

  return {
    id: Number(row.id),
    title: String(row.title ?? ""),
    slug: String(row.slug ?? ""),
    category: String(row.category ?? "architecture"),
    category_name: String(row.category_name ?? "Architecture"),
    image_url: String(row.image_url ?? ""),
    video_url: row.video_url ? String(row.video_url) : null,
    location: String(row.location ?? ""),
    year: String(row.year ?? ""),
    description: String(row.description ?? ""),
    is_featured: Boolean(row.is_featured),
    sort_order: Number(row.sort_order ?? 0),
    client_name: row.client_name ? String(row.client_name) : null,
    built_up_area: row.built_up_area ? String(row.built_up_area) : null,
    scope_of_work: row.scope_of_work ? String(row.scope_of_work) : null,
    design_philosophy: row.design_philosophy ? String(row.design_philosophy) : null,
    structural_highlights: row.structural_highlights ? String(row.structural_highlights) : null,
    materials_used: row.materials_used ? String(row.materials_used) : null,
    key_features: keyFeatures,
    gallery_images: galleryImages,
    client_testimonial: row.client_testimonial ? String(row.client_testimonial) : null,
  };
}

export function toServiceDTO(row: Record<string, unknown>): PublicServiceDTO {
  const extra = safeParseJson<{
    capabilities?: string[];
    deliverables?: string[];
    workflow?: { step: string; title: string; desc: string }[];
    geoAhmedabad?: string;
    charterImage?: string;
    icon?: string;
  }>(row.deliverables_json, {});

  return {
    id: Number(row.id),
    slug: String(row.slug ?? ""),
    name: String(row.name ?? ""),
    short_name: String(row.short_name ?? ""),
    division: String(row.division ?? "architecture"),
    division_label: String(row.division_label ?? "Architectural Services"),
    tagline: String(row.tagline ?? ""),
    description: String(row.description ?? ""),
    standards: row.standards ? String(row.standards) : null,
    hero_image: String(row.hero_image ?? "/images/gallery/654628309.jpg"),
    sort_order: Number(row.sort_order ?? 0),
    capabilities: Array.isArray(extra.capabilities) ? extra.capabilities : [],
    deliverables: Array.isArray(extra.deliverables) ? extra.deliverables : [],
    workflow: Array.isArray(extra.workflow) ? extra.workflow : [],
    geoAhmedabad: extra.geoAhmedabad || "",
    charterImage: extra.charterImage || "",
    icon: extra.icon || "🏛️",
  };
}

export function toServiceHubDTO(row: Record<string, unknown>): ServiceHubDTO {
  return {
    id: Number(row.id),
    slug: String(row.slug ?? ""),
    title: String(row.title ?? ""),
    subtitle: String(row.subtitle ?? ""),
    badge: String(row.badge ?? ""),
    hero_image: String(row.hero_image ?? ""),
    description: String(row.description ?? ""),
    metrics: safeParseJson(row.metrics_json, []),
    highlights: safeParseJson(row.highlights_json, []),
    sort_order: Number(row.sort_order ?? 0),
  };
}

export function toClientDTO(row: Record<string, unknown>): PublicClientDTO {
  return {
    id: Number(row.id),
    name: String(row.name ?? ""),
    logo_url: String(row.logo_url ?? ""),
    website_url: row.website_url ? String(row.website_url) : null,
    sort_order: Number(row.sort_order ?? 0),
    is_active: Boolean(row.is_active),
  };
}

export function toBlogDTO(row: Record<string, unknown>): PublicBlogDTO {
  return {
    id: Number(row.id),
    title: String(row.title ?? ""),
    slug: String(row.slug ?? ""),
    excerpt: String(row.excerpt ?? ""),
    content: String(row.content ?? ""),
    cover_image: String(row.cover_image ?? "/images/gallery/654628309.jpg"),
    author: String(row.author ?? "Nilkanth Architects"),
    category: String(row.category ?? "Architecture"),
    read_time: String(row.read_time ?? "5 min read"),
    status: row.status === "draft" ? "draft" : "published",
    published_at: row.published_at ? String(row.published_at) : null,
  };
}

export function toSafeUserDTO(row: Record<string, unknown>): SafeUserDTO {
  return {
    id: Number(row.id),
    username: String(row.username ?? ""),
    email: String(row.email ?? ""),
    full_name: String(row.full_name ?? ""),
    role: (row.role as AdminRole) || "VIEWER",
    is_active: Boolean(row.is_active),
    last_login_at: row.last_login_at ? new Date(String(row.last_login_at)).toISOString() : null,
    created_at: row.created_at ? new Date(String(row.created_at)).toISOString() : new Date().toISOString(),
  };
}

export function toInquiryDTO(row: Record<string, unknown>): InquiryDTO {
  return {
    id: Number(row.id),
    full_name: String(row.full_name ?? ""),
    phone: String(row.phone ?? ""),
    email: row.email ? String(row.email) : null,
    service_interest: String(row.service_interest ?? ""),
    project_location: row.project_location ? String(row.project_location) : null,
    message: String(row.message ?? ""),
    status: (row.status as InquiryDTO["status"]) || "new",
    notes: row.notes ? String(row.notes) : null,
    created_at: row.created_at ? new Date(String(row.created_at)).toISOString() : new Date().toISOString(),
  };
}

export function toAuditLogDTO(row: Record<string, unknown>): AuditLogDTO {
  return {
    id: Number(row.id),
    user_id: row.user_id !== null && row.user_id !== undefined ? Number(row.user_id) : null,
    actor_username: String(row.actor_username ?? "system"),
    action: String(row.action ?? ""),
    entity_type: row.entity_type ? String(row.entity_type) : null,
    entity_id: row.entity_id ? String(row.entity_id) : null,
    summary: String(row.summary ?? ""),
    ip_address: row.ip_address ? String(row.ip_address) : null,
    created_at: row.created_at ? new Date(String(row.created_at)).toISOString() : new Date().toISOString(),
  };
}
