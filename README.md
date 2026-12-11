# Nilkanth Architects — Dynamic Full-Stack Website & Admin Studio

Production-ready, security-hardened **Next.js App Router + TypeScript + MySQL** web application for **Nilkanth Architects & Construction And Consultancy** (Est. 1972, Ahmedabad).

## Key Architecture & Features
- **Full-Stack Next.js App Router (`src/app/`)**: Server Components for SEO-critical public pages (`/` , `/about`, `/services`, `/services/[slug]`, `/portfolio`, `/portfolio/[slug]`, `/blog`, `/blog/[slug]`, `/contact`), dynamic `sitemap.xml`, `robots.ts`, and `loading.tsx`/`error.tsx` boundaries.
- **3-Layer Backend (`Route Handlers -> Service Layer -> MySQL Pool`)**:
  - `src/app/api/**`: Backward-compatible `/api/contact`, `/api/projects`, `/api/services`, `/api/health`, `/api/upload`, and secured `/api/admin/*`.
  - `src/server/services/*`: Parameterized `mysql2/promise` queries with DTO serialization firewall (`src/lib/dto.ts`).
- **OWASP Security & Server-Side RBAC**:
  - `src/middleware.ts`: Server-side JWT session check protecting `/admin/*` and `/api/admin/*`.
  - **RBAC Roles**: `SUPER_ADMIN`, `EDITOR`, `VIEWER` verified against active DB status.
  - `bcryptjs` password hashing + `HttpOnly` HS256 JWT cookies + timing-safe login verification + Open Redirect prevention.
  - Shared **Zod** validation (`src/lib/validation.ts`), **DOMPurify** Stored XSS sanitization (`src/lib/security.ts`), magic-byte upload verification (`.svg` blocked), sliding-window rate limiting, CSRF origin verification, CSV formula-injection escaping, and security HTTP headers (`next.config.ts`).
- **Dynamic Admin Studio (`/admin`)**:
  - Powered by **TanStack Query (`@tanstack/react-query`)** with responsive mobile/tablet drawer, 16-field Projects + multi-gallery editor, Clients Add/Edit/Delete, Blog Draft/Published editor, Inquiries CRM + CSV export, Site Settings, and `SUPER_ADMIN` Users & Audit Logs.

## Quick Local / Staging Setup

1. **Start MySQL** (e.g. XAMPP MySQL on `127.0.0.1:3306`).
2. **Configure Environment**:
   ```powershell
   Copy-Item .env.example .env.local
   # Fill DB_*, a >= 32-char JWT_SECRET, and SEED_*_PASSWORD values in .env.local
   ```
3. **Install Dependencies & Initialize MySQL Database**:
   ```powershell
   npm install
   npm run db:setup
   # Flags: pass `--reseed` to overwrite existing domain rows, or `--force` in NODE_ENV=production
   ```
4. **Run Development or Staging Production Server**:
   ```powershell
   npm run dev
   # OR staging production check:
   npm run build
   npm start
   ```
5. **Run Verification & Backup**:
   ```powershell
   npm run typecheck
   npm run lint
   npm run test:staging
   powershell -ExecutionPolicy Bypass -File scripts/backup-db.ps1 -VerifyRestore
   ```
