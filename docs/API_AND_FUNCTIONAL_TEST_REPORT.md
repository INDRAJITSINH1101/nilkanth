# Functional, API, Database Backup & Performance Test Report

**Environment:** `http://127.0.0.1:3000` (`npm run start`) + MariaDB `10.4.32` (`nilkanth_architect`)  
**Overall Verdict:** **PASS (`46/46` staging assertions passed + DB Backup/Restore verified)**

## 1. Functional & Route Coverage (`PASS`)
All core, service hub, dynamic service, portfolio, blog, and SEO routes verified HTTP `200` (and `404` for unknown routes):
- `/` (Home): `200 OK` (`832ms`)
- `/about`: `200 OK` (`102ms`)
- `/services`: `200 OK` (`85ms`)
- `/services/architecture`, `/construction`, `/consultancy`, `/interior`: `200 OK` (`59–115ms`)
- `/services/architecture-design`, `/turnkey-construction`: `200 OK` (`102–146ms`)
- `/portfolio` & `/portfolio?search=Nikol`: `200 OK` (`98ms` / `103ms`)
- `/portfolio/modern-bungalow-design`: `200 OK` (`85ms`)
- `/blog` & `/blog/gdcr-guidelines-auda-amc-sanctions`: `200 OK` (`61ms` / `74ms`)
- `/contact`: `200 OK` (`122ms`)
- `/sitemap.xml`: `200 OK` (`76` dynamic URLs)
- `/robots.txt`: `200 OK` (disallows `/admin/` & `/api/`)
- Unknown route (`/non-existent-architect-page-xyz`): `404 Not Found`

## 2. API Contract Verification (`PASS`)
- `GET /api/health` -> `200` (`{ ok: true, database: "connected" }`)
- `GET /api/projects` -> `200` (bounded default `24` rows, `total: 33`; `?limit=100000` capped `<= 100`; `search` capped at `64` chars; `120 req/min` rate limit)
- `GET /uploads/<uuid>.png` -> `200` (`image/png` via `/api/files/[name]` rewrite, served without server restart)
- `POST /api/contact` (invalid payload) -> `400`
- `POST /api/contact` (valid payload) -> `201` (`status: "success"`)
- `POST /api/admin/login` (valid `VIEWER`, `EDITOR`, `SUPER_ADMIN`) -> `200` (`HttpOnly` cookie set)
- `GET /api/admin/users`, `GET /api/admin/audit-logs` (`SUPER_ADMIN`) -> `200`

## 3. Database Backup & Restore Verification (`PASS`)
Executed: `powershell -ExecutionPolicy Bypass -File scripts/backup-db.ps1 -VerifyRestore`
- Backup generated: `157.31 KB` (`SHA256: 3FD49126262621F6015496DFBBB1C0FD612DC90D441C85658B9511EC11E19C8F`)
- Restored into temporary database `nilkanth_verify_restore` and verified row counts:
  - `projects`: `33`
  - `services`: `30`
  - `service_hubs`: `4`
  - `faqs`: `6`
  - `clients`: `5`
  - `blogs`: `3`
  - `admin_users`: `3`
- Temporary restore DB cleaned up cleanly (`RESTORE_VERIFY_OK`).

## 4. Build & Performance Summary (`PASS`)
- `npm run typecheck` (`tsc --noEmit`): **0 errors**
- `npm run lint` (`next lint`): **0 warnings / 0 errors**
- `npm run build` (`next build`):
  - Shared First Load JS: `103 kB`
  - Edge Middleware: `39.2 kB`
  - **96/96 static/ISR routes** (`○` Static / `●` SSG with `revalidate = 300`, `generateStaticParams`, and DB-less CI build fallback verified via `.github/workflows/ci.yml`)
  - Consolidated 4x duplicated 86.5KB CSS into a single stylesheet (`src/app/globals.css`), self-hosted `@fontsource/space-grotesk` & `@fontsource/plus-jakarta-sans` fonts, added `React.cache()` + `unstable_cache` (5-min TTL) + `experimental.staleTimes` (`300s`), `next/image` + `sharp`, lazy-loaded modals via `next/dynamic`, removed duplicate `drive_projects/` media bloat, and compressed `48` oversized `public/images/` files (`59.72 MB -> 15.32 MB`, saving `45,461 KB`).
