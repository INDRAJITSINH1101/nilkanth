# Architecture & MySQL Database Reference

## 1. Layered Application Architecture

- **Presentation & Routing (`src/app/`)**:
  - Public SEO routes (`/`, `/about`, `/services`, `/services/[slug]`, `/portfolio`, `/portfolio/[slug]`, `/blog`, `/blog/[slug]`, `/contact`) are **React Server Components** querying data strictly on the server.
  - Interactive client islands (`PortfolioCatalog`, `ContactForm`, `AdminStudio`) use **`@tanstack/react-query`** for cached API reads & mutations.
  - Heavy modals (`LightboxModal`, `VideoModal`, Admin editors) use **`next/dynamic(..., { ssr: false })`**.
- **Edge & Auth Guard (`src/middleware.ts`)**:
  - Verifies `HttpOnly` HS256 JWT (`nilkanth_admin_session`) on `/admin/:path*` and `/api/admin/:path*`.
- **API Route Layer (`src/app/api/`)**:
  - Shared `createAdminHandler()` (`src/lib/api-handler.ts`) enforces CSRF Same-Origin, active session check, RBAC role matrix, `Content-Type: application/json` (`415`), 150KB body cap (`413`), Zod validation (`400`), and generic safe error responses (`500`).
- **Service & DTO Layer (`src/server/services/`, `src/lib/dto.ts`)**:
  - All SQL queries live in `server-only` services using parameterized `mysql2/promise` prepared statements.
  - Explicit DTO mappers strip internal fields (`password_hash`, `ip_address`) before serialization.

## 2. Database Schema (`nilkanth_architect`)

| Table | Purpose | Key Constraints & Indexes |
| --- | --- | --- |
| `projects` | 33+ portfolio landmarks & galleries | `PK(id)`, `UNIQUE(slug)`, `idx_projects_cat_sort`, `idx_projects_featured`, `idx_projects_title` |
| `service_hubs` | 4 division hub pages | `PK(id)`, `UNIQUE(slug)`, `idx_hubs_sort` |
| `services` | 30 specialized disciplines | `PK(id)`, `UNIQUE(slug)`, `idx_services_div_sort` |
| `faqs` | Interactive AEO FAQs | `PK(id)`, `idx_faqs_active_sort` |
| `clients` | Partner logos | `PK(id)`, `idx_clients_active_sort` |
| `blogs` | Draft/published articles | `PK(id)`, `UNIQUE(slug)`, `idx_blogs_status_created` |
| `inquiries` | Contact leads CRM | `PK(id)`, `idx_inquiries_status_created` |
| `site_settings` | Dynamic copy/stats/contact | `PK(setting_key)` |
| `admin_users` | RBAC accounts | `PK(id)`, `UNIQUE(username)`, `UNIQUE(email)`, `idx_admin_role_active` |
| `audit_logs` | Immutable security audit trail | `PK(id)`, `FK(user_id) -> admin_users(id) ON DELETE SET NULL` |

## 3. RBAC Permissions Matrix

| Action / Endpoint | `SUPER_ADMIN` | `EDITOR` | `VIEWER` | Unauthenticated |
| --- | --- | --- | --- | --- |
| Read Projects / Clients / Blogs / Inquiries / Settings | 200 | 200 | 200 | 401 |
| Create / Update Projects, Clients, Blogs, Settings, Inquiries | 200/201 | 200/201 | **403** | 401 |
| Upload Verified Images (`POST /api/upload`) | 201 | 201 | **403** | 401 |
| Delete Projects / Clients / Blogs / Inquiries | 200 | **403** | **403** | 401 |
| Manage Users & View Audit Logs (`/api/admin/users`, `/audit-logs`) | 200/201 | **403** | **403** | 401 |
