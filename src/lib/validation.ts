import { z } from "zod";

const SAFE_URL_REGEX = /^(https?:\/\/|\/(?!\/))[A-Za-z0-9\-._~:/?#[\]@!$&'()*+,;=%]+$/;

export const safeUrlSchema = z
  .string()
  .trim()
  .max(500, "URL must be under 500 characters")
  .refine((val) => !val || SAFE_URL_REGEX.test(val), {
    message: "URL must be a safe relative path or http/https URL",
  });

export const safeImageUrlSchema = safeUrlSchema.refine(
  (val) => {
    if (!val || !val.startsWith("http")) return true;
    if (typeof window !== "undefined") return true;
    const allowedHosts = (process.env.IMAGE_HOSTS || "")
      .split(",")
      .map((h) => h.trim().toLowerCase())
      .filter(Boolean);
    if (allowedHosts.length === 0) return false;
    try {
      const host = new URL(val).hostname.toLowerCase();
      return allowedHosts.includes(host);
    } catch {
      return false;
    }
  },
  {
    message: "External image URL host is not in IMAGE_HOSTS allow-list",
  }
);

export const slugSchema = z
  .string()
  .trim()
  .min(2)
  .max(180)
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers, and hyphens");

export const contactSchema = z.object({
  full_name: z.string().trim().min(2, "Full name is required (min 2 chars)").max(150),
  phone: z
    .string()
    .trim()
    .min(7, "Valid phone number is required")
    .max(30)
    .regex(/^[+\d\s()-]{7,30}$/, "Enter a valid phone number"),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .max(160)
    .optional()
    .or(z.literal("")),
  service_interest: z.string().trim().min(2).max(150).default("General Consultation"),
  project_location: z.string().trim().max(180).optional().or(z.literal("")),
  message: z.string().trim().min(5, "Please describe your project requirements").max(3000),
  website: z.string().max(200).optional().or(z.literal("")),
});

export const loginSchema = z.object({
  username: z
    .string()
    .trim()
    .min(2, "Username is required")
    .max(80)
    .regex(/^[a-zA-Z0-9._@-]+$/, "Invalid username characters"),
  password: z.string().min(6, "Password is required").max(128),
});

export const projectCategorySchema = z.enum([
  "architecture",
  "construction",
  "interior",
  "commercial",
  "consultancy",
]);

export const projectInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(2, "Project title is required").max(200),
  slug: z.string().trim().max(200).optional().or(z.literal("")),
  category: projectCategorySchema,
  category_name: z.string().trim().max(120).optional().or(z.literal("")),
  image_url: safeImageUrlSchema.refine((v) => v.length > 0, "Cover image URL is required"),
  video_url: safeUrlSchema.optional().nullable().or(z.literal("")),
  location: z.string().trim().min(2, "Location is required").max(180),
  year: z.string().trim().min(2, "Year is required").max(20),
  description: z.string().trim().min(10, "Description is required").max(4000),
  is_featured: z.coerce.boolean().default(false),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  client_name: z.string().trim().max(200).optional().nullable().or(z.literal("")),
  built_up_area: z.string().trim().max(120).optional().nullable().or(z.literal("")),
  scope_of_work: z.string().trim().max(255).optional().nullable().or(z.literal("")),
  design_philosophy: z.string().trim().max(3000).optional().nullable().or(z.literal("")),
  structural_highlights: z.string().trim().max(3000).optional().nullable().or(z.literal("")),
  materials_used: z.string().trim().max(3000).optional().nullable().or(z.literal("")),
  key_features: z.array(z.string().trim().min(1).max(200)).max(30).default([]),
  gallery_images: z.array(safeImageUrlSchema).max(60).default([]),
  client_testimonial: z.string().trim().max(2000).optional().nullable().or(z.literal("")),
});

export const clientInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  name: z.string().trim().min(2, "Client name is required").max(160),
  logo_url: safeImageUrlSchema.refine((v) => v.length > 0, "Logo image URL is required"),
  website_url: safeUrlSchema.optional().nullable().or(z.literal("")),
  sort_order: z.coerce.number().int().min(0).max(9999).default(0),
  is_active: z.coerce.boolean().default(true),
});

export const blogInputSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(3, "Article title is required").max(240),
  slug: z.string().trim().max(200).optional().or(z.literal("")),
  excerpt: z.string().trim().min(10, "Excerpt is required").max(1000),
  content: z.string().trim().min(20, "Article content is required").max(100_000),
  cover_image: safeImageUrlSchema.default("/images/gallery/654628309.jpg"),
  author: z.string().trim().min(2).max(120).default("Nilkanth Architects"),
  category: z.string().trim().min(2).max(80).default("Architecture"),
  read_time: z.string().trim().min(2).max(40).default("5 min read"),
  status: z.enum(["draft", "published"]).default("published"),
  published_at: z.string().trim().max(40).optional().nullable(),
});

export const inquiryUpdateSchema = z.object({
  id: z.coerce.number().int().positive(),
  status: z.enum(["new", "contacted", "in_progress", "closed"]),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const ALLOWED_SETTING_KEYS = new Set([
  "site_name",
  "short_name",
  "hero_title",
  "hero_subtitle",
  "stat_years",
  "stat_projects",
  "stat_divisions",
  "stat_disciplines",
  "contact_phone",
  "contact_phone_raw",
  "contact_email",
  "contact_hours",
  "contact_address",
  "whatsapp_url",
  "about_mission",
]);

export const settingsUpdateSchema = z.object({
  settings: z.record(z.string(), z.string().max(4000)),
});

export const adminUserCreateSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3)
    .max(60)
    .regex(/^[a-zA-Z0-9._-]+$/, "Username may contain letters, numbers, dot, underscore, hyphen"),
  email: z.string().trim().email().max(160),
  full_name: z.string().trim().min(2).max(140),
  password: z
    .string()
    .min(10, "Password must be at least 10 characters")
    .max(128),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "VIEWER"]),
});

export const adminUserUpdateSchema = z.object({
  id: z.coerce.number().int().positive(),
  role: z.enum(["SUPER_ADMIN", "EDITOR", "VIEWER"]).optional(),
  is_active: z.coerce.boolean().optional(),
  full_name: z.string().trim().min(2).max(140).optional(),
  password: z.string().min(10).max(128).optional().or(z.literal("")),
});
