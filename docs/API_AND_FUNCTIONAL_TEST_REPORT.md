# Functional, API, Database Backup & Performance Test Report

**Environment:** `http://127.0.0.1:3000` (`npm run start`) + MariaDB `10.4.32` (`nilkanth_architect`)  
**Overall Verdict:** **PASS (`43/43` staging assertions passed + DB Backup/Restore verified)**

## 1. Functional & Route Coverage (`PASS`)
All core, service hub, dynamic service, portfolio, blog, and SEO routes verified HTTP `200` (and `404` for unknown routes):
- `/` (Home): `200 OK` (`337ms`)
- `/about`: `200 OK` (`265ms`)
- `/services`: `200 OK` (`240ms`)
- `/services/architecture`, `/construction`, `/consultancy`, `/interior`: `200 OK` (`90–183ms`)
- `/services/architecture-design`, `/turnkey-construction`: `200 OK` (`126–131ms`)
- `/portfolio` & `/portfolio?search=Nikol`: `200 OK` (`141ms` / `83ms`)
- `/portfolio/modern-bungalow-design`: `200 OK` (`88ms`)
- `/blog` & `/blog/gdcr-guidelines-auda-amc-sanctions`: `200 OK` (`79ms` / `145ms`)
- `/contact`: `200 OK` (`101ms`)
- `/sitemap.xml`: `200 OK` (`76` dynamic URLs)
- `/robots.txt`: `200 OK` (disallows `/admin/` & `/api/`)
- Unknown route (`/non-existent-architect-page-xyz`): `404 Not Found`

## 2. API Contract Verification (`PASS`)
- `GET /api/health` -> `200` (`{ ok: true, database: "connected" }`, `268ms`)
- `GET /api/projects` -> `200` (`33` seeded projects preserved)
- `POST /api/contact` (invalid payload) -> `400`
- `POST /api/contact` (valid payload) -> `201` (`status: "success"`)
- `POST /api/admin/login` (valid `VIEWER`, `EDITOR`, `SUPER_ADMIN`) -> `200` (`HttpOnly` cookie set)
- `GET /api/admin/users`, `GET /api/admin/audit-logs` (`SUPER_ADMIN`) -> `200`

## 3. Database Backup & Restore Verification (`PASS`)
Executed: `powershell -ExecutionPolicy Bypass -File scripts/backup-db.ps1 -VerifyRestore`
- Backup generated: `154.42 KB` (`SHA256: CDB254D927B12945BB0D58AB23EB69A75C344CAAE4C326BAC2572D8B21F4FE26`)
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
  - Consolidated 4x duplicated 86.5KB CSS into a single stylesheet (`src/app/globals.css`), added `next/font/google`, lazy-loaded modals via `next/dynamic`, and removed duplicate `drive_projects/` media bloat.
