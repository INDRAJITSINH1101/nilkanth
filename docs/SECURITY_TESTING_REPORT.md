# OWASP Security Testing Report — Nilkanth Architects Staging

**Environment:** `http://127.0.0.1:3000` (Next.js `15.5.29` production build) + MariaDB `10.4.32`  
**Test Suite:** `npm run test:staging` (`scripts/test-suite.mjs`)  
**Verdict:** **PASS** (All security checks passed after final build)

## 1. Remediated Vulnerabilities (Before vs After)

| Finding | Legacy Static Export State | Hardened Production State |
| --- | --- | --- |
| Hardcoded Credentials | `admin / nilkanth1972` leaked in login JS | Removed completely; `bcryptjs` (cost 12) hashes in MySQL `admin_users` |
| DB Schema Disclosure | `nilkanth_architect (MySQL)` printed in Admin UI | Removed completely from all client UI components |
| Unprotected Admin Route | Static `/admin` HTML served without server session check | `src/middleware.ts` + `src/app/admin/page.tsx` enforce signed `HttpOnly` HS256 JWT (`307` redirect) |
| Missing RBAC | No role differentiation | 3-role matrix (`SUPER_ADMIN`, `EDITOR`, `VIEWER`) enforced server-side (`401`/`403`) |
| Stored XSS in Blogs | Raw `dangerouslySetInnerHTML` | `DOMPurify` allowlist (`sanitizeBlogHtml`) strips `<script>`, `<iframe>`, `on*`, `javascript:` on save & render |
| Unrestricted File Upload | Client `accept="image/*"` only | Magic-byte binary inspection (`JPEG/PNG/WebP/GIF` only), SVG banned, 5MB limit, UUID filename, `path.resolve` guard |
| Injection & Abuse | No Zod schemas or throttling | Shared Zod v4 (`^4.6.7`) schemas (`src/lib/validation.ts`), `mysql2` prepared statements, bounded rate limiter (`429`, per-IP + per-username, rightmost trusted proxy IP + memory sweep), Same-Origin CSRF + contact honeypot, 150KB body cap (`413`) |
| Missing HTTP Headers | Default static headers | `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, `CSP`, `poweredByHeader: false` |
| Insecure Links & Crawling | `http://wa.me` + `/admin` not in `robots.txt` | Upgraded to `https://wa.me`; `/admin/` and `/api/` disallowed in `src/app/robots.ts` |

## 2. Observed Automated Penetration Test Output

- `Unauth /admin redirects to /admin/login` -> **PASS (`307`)**
- `Unauth GET /api/admin/projects` -> **PASS (`401`)**
- `Unauth GET /api/admin/inquiries` -> **PASS (`401`)**
- `Unauth GET /api/admin/users` -> **PASS (`401`)**
- `Unauth POST /api/upload` -> **PASS (`401`)**
- `VIEWER blocked from POST /api/admin/projects` -> **PASS (`403`)**
- `EDITOR blocked from /api/admin/users` -> **PASS (`403`)**
- `EDITOR blocked from DELETE /api/admin/projects` -> **PASS (`403`)**
- `SQLi search payload (' OR 1=1 --) safely parameterized` -> **PASS (`200`, `0` rows)**
- `Stored XSS stripped in saved blog HTML` -> **PASS (`<script>` & `onerror` removed)**
- `Fake PHP disguised as .jpg rejected` -> **PASS (`400`)**
- `SVG script upload blocked` -> **PASS (`400`)**
- `Valid PNG magic-byte upload succeeds` -> **PASS (`201`)** & served dynamically via `/uploads/*` (`200`, `image/png`)
- `Login brute-force triggers 429 rate limit` -> **PASS (`429`)**
- `Rotating X-Forwarded-For spoofing still triggers 429 for admin` -> **PASS (`429`)**
- `OWASP Security Headers` -> **PASS (`XFO=DENY`, `nosniff`, `CSP` verified)**
- `Built .next/static contains zero secrets/default creds` -> **PASS**
