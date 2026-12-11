# Staging Setup & Production Deployment Guide

## 1. Staging Prerequisites
- Node.js 20+ and npm 10+
- MySQL 8.0+ or MariaDB 10.4+ (XAMPP MySQL supported on `127.0.0.1:3306`)

## 2. Staging Environment Variables (`.env.local`)
Copy `.env.example` to `.env.local` and configure:
- `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME=nilkanth_architect`
- `JWT_SECRET`: >= 32-character cryptographically random hex secret
- `NEXT_PUBLIC_SITE_URL`: Staging or production canonical URL
- `SEED_SUPER_ADMIN_PASSWORD`, `SEED_EDITOR_PASSWORD`, `SEED_VIEWER_PASSWORD`: Strong initial bootstrap passwords (never stored in frontend code; rotate after first sign-in in production)

## 3. Staging Database Provisioning & Backup
1. Run `npm run db:setup` (applies `database/schema.sql`, `database/migrations/*.sql`, `database/seed.sql`, and bcrypt-hashed RBAC accounts).
   - Run `npm run db:setup` after every deploy; it applies new files from `database/migrations/` automatically and records them in `schema_migrations`.
2. Verify backup & restore readiness:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/backup-db.ps1 -VerifyRestore
   ```

## 4. Mandatory Pre-Production Release Gates
Production deployment is permitted ONLY after all 5 gates pass in staging:
1. **Functional Testing**: All public routes, portfolio search, galleries, contact form, and Admin CRUD pass (`npm run test:staging`).
2. **Database Backup Verification**: `scripts/backup-db.ps1 -VerifyRestore` restores cleanly with exact row counts.
3. **Security Testing (OWASP)**: Auth redirects, RBAC `401/403`, Stored XSS stripping, magic-byte upload checks, SQLi parameterization, `429` rate limit, HTTP security headers, and zero static bundle secret scan pass.
4. **API Testing**: Positive & negative Zod validation envelopes verified.
5. **Performance Testing**: `npm run typecheck`, `npm run lint`, `npm run build` pass with zero errors and healthy latency.

## 5. Reverse Proxy (`TRUST_PROXY`)
```nginx
location / {
  proxy_pass http://127.0.0.1:3000;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;          # overwrite, never append client-supplied values
  proxy_set_header X-Forwarded-For $remote_addr;    # overwrite, so the right-most hop is the real client
  proxy_set_header X-Forwarded-Proto $scheme;
}
```
Set `TRUST_PROXY=true` **only** when the app is reachable exclusively through that proxy; if the app is exposed directly, keep `TRUST_PROXY=false`.
