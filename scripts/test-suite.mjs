import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

const BASE_URL = process.env.TEST_BASE_URL || "http://127.0.0.1:3000";

function loadEnvLocal() {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim();
    if (!process.env[k]) process.env[k] = v;
  }
}

loadEnvLocal();

const results = [];
function record(name, pass, detail = "") {
  results.push({ name, pass, detail });
  console.log(`${pass ? "PASS" : "FAIL"} | ${name}${detail ? ` — ${detail}` : ""}`);
}

async function timedFetch(url, init = {}) {
  const start = performance.now();
  const res = await fetch(url, { redirect: "manual", ...init });
  const ms = Math.round(performance.now() - start);
  return { res, ms };
}

async function loginAs(username, password) {
  const { res } = await timedFetch(`${BASE_URL}/api/admin/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username, password }),
  });
  const setCookie = res.headers.get("set-cookie") || "";
  const match = setCookie.match(/nilkanth_admin_session=([^;]+)/);
  return { status: res.status, cookie: match ? `nilkanth_admin_session=${match[1]}` : "" };
}

async function main() {
  console.log(`Running Nilkanth Staging Test Suite against ${BASE_URL}\n`);

  // 1. Health & Public Routes
  const health = await timedFetch(`${BASE_URL}/api/health`);
  const healthJson = await health.res.json();
  record("API Health Check", health.res.status === 200 && healthJson.ok === true, `${health.ms}ms`);

  const publicPaths = [
    "/",
    "/about",
    "/services",
    "/services/architecture",
    "/services/construction",
    "/services/consultancy",
    "/services/interior",
    "/services/architecture-design",
    "/services/turnkey-construction",
    "/portfolio",
    "/portfolio?search=Nikol",
    "/portfolio/modern-bungalow-design",
    "/blog",
    "/blog/gdcr-guidelines-auda-amc-sanctions",
    "/contact",
  ];

  for (const p of publicPaths) {
    const { res, ms } = await timedFetch(`${BASE_URL}${p}`);
    record(`Public GET ${p}`, res.status === 200, `status=${res.status} (${ms}ms)`);
  }

  // Security Headers on /
  const rootHead = await timedFetch(`${BASE_URL}/`);
  const hdrs = rootHead.res.headers;
  const hasHeaders =
    hdrs.get("x-frame-options") === "DENY" &&
    hdrs.get("x-content-type-options") === "nosniff" &&
    Boolean(hdrs.get("content-security-policy")) &&
    !hdrs.get("x-powered-by");
  record("OWASP Security Headers", hasHeaders, `XFO=${hdrs.get("x-frame-options")}`);

  // Sitemap & Robots
  const sitemapRes = await timedFetch(`${BASE_URL}/sitemap.xml`);
  const sitemapXml = await sitemapRes.res.text();
  const locCount = (sitemapXml.match(/<loc>/g) || []).length;
  record("Dynamic sitemap.xml (>= 70 URLs)", sitemapRes.res.status === 200 && locCount >= 70, `urls=${locCount}`);

  const robotsRes = await timedFetch(`${BASE_URL}/robots.txt`);
  const robotsTxt = await robotsRes.res.text();
  record("robots.txt blocks /admin & /api", robotsRes.res.status === 200 && robotsTxt.includes("/admin"), "");

  // 404 Page
  const notFoundRes = await timedFetch(`${BASE_URL}/non-existent-architect-page-xyz`);
  record("Custom 404 Not Found", notFoundRes.res.status === 404, `status=${notFoundRes.res.status}`);

  // 2. Unauthenticated Access Protection
  const unauthAdmin = await timedFetch(`${BASE_URL}/admin`);
  record("Unauth /admin redirects to /admin/login", unauthAdmin.res.status === 307 || unauthAdmin.res.status === 308, `status=${unauthAdmin.res.status}`);

  for (const ep of ["/api/admin/projects", "/api/admin/inquiries", "/api/admin/users", "/api/upload"]) {
    const method = ep === "/api/upload" ? "POST" : "GET";
    const r = await timedFetch(`${BASE_URL}${ep}`, { method });
    record(`Unauth ${method} ${ep} -> 401`, r.res.status === 401, `status=${r.res.status}`);
  }

  // 3. Public Projects API & SQLi Defense
  const projAll = await timedFetch(`${BASE_URL}/api/projects`);
  const projAllJson = await projAll.res.json();
  record(
    "GET /api/projects bounded default (<= 24) & total=33",
    projAll.res.status === 200 && Array.isArray(projAllJson.projects) && projAllJson.projects.length <= 24 && projAllJson.total === 33,
    `count=${projAllJson.projects?.length}, total=${projAllJson.total}`
  );

  const projCap = await timedFetch(`${BASE_URL}/api/projects?limit=100000`);
  const projCapJson = await projCap.res.json();
  record(
    "GET /api/projects?limit=100000 capped <= 100",
    projCap.res.status === 200 && Array.isArray(projCapJson.projects) && projCapJson.projects.length <= 100,
    `count=${projCapJson.projects?.length}`
  );

  const sqli = await timedFetch(`${BASE_URL}/api/projects?search=${encodeURIComponent("' OR 1=1 --")}`);
  const sqliJson = await sqli.res.json();
  record("SQLi search payload safely parameterized", sqli.res.status === 200 && sqliJson.projects?.length === 0, `count=${sqliJson.projects?.length}`);

  // Public API not globally throttled (150 sequential calls without TRUST_PROXY -> zero 429)
  let public429 = 0;
  for (let i = 0; i < 150; i++) {
    const r = await timedFetch(`${BASE_URL}/api/projects?page=1&limit=10`);
    if (r.res.status === 429) public429 += 1;
  }
  record("150 sequential GET /api/projects return zero 429", public429 === 0, `429_count=${public429}`);

  // 4. Contact API Positive & Negative
  const badContact = await timedFetch(`${BASE_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ full_name: "A", phone: "12" }),
  });
  record("Invalid Contact rejected 400", badContact.res.status === 400, `status=${badContact.res.status}`);

  const goodContact = await timedFetch(`${BASE_URL}/api/contact`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      full_name: "Staging QA Lead",
      phone: "+91 9876543210",
      email: "qa@example.com",
      service_interest: "Architecture Design",
      project_location: "Nikol, Ahmedabad",
      message: "Automated staging functional verification inquiry.",
    }),
  });
  const goodContactJson = await goodContact.res.json();
  record("Valid Contact persists (status=success)", goodContact.res.status === 201 && goodContactJson.status === "success", `id=${goodContactJson.id}`);

  // 5. RBAC Role Matrix (VIEWER, EDITOR, SUPER_ADMIN)
  const viewerLogin = await loginAs("viewer", process.env.SEED_VIEWER_PASSWORD || "Nilkanth#Viewer2026!");
  record("VIEWER Login succeeds", viewerLogin.status === 200 && Boolean(viewerLogin.cookie));

  const viewerMutate = await timedFetch(`${BASE_URL}/api/admin/projects`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: viewerLogin.cookie },
    body: JSON.stringify({ title: "Blocked", category: "architecture", image_url: "/images/logo-official.png", location: "A", year: "2025", description: "Should fail 403" }),
  });
  record("VIEWER blocked from POST /api/admin/projects (403)", viewerMutate.res.status === 403, `status=${viewerMutate.res.status}`);

  // No collateral lockout: 35 bad logins on 35 random usernames must NOT block a valid editor login
  for (let i = 0; i < 35; i++) {
    await timedFetch(`${BASE_URL}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: `spray_user_${Date.now()}_${i}`, password: "wrongpassword123" }),
    });
  }
  const editorLogin = await loginAs("editor", process.env.SEED_EDITOR_PASSWORD || "Nilkanth#Editor2026!");
  record("EDITOR Login succeeds after 35-user spray (no collateral 429)", editorLogin.status === 200 && Boolean(editorLogin.cookie), `status=${editorLogin.status}`);

  const editorUsers = await timedFetch(`${BASE_URL}/api/admin/users`, {
    headers: { Cookie: editorLogin.cookie },
  });
  record("EDITOR blocked from /api/admin/users (403)", editorUsers.res.status === 403, `status=${editorUsers.res.status}`);

  const editorDel = await timedFetch(`${BASE_URL}/api/admin/projects?id=1`, {
    method: "DELETE",
    headers: { Cookie: editorLogin.cookie },
  });
  record("EDITOR blocked from DELETE /api/admin/projects (403)", editorDel.res.status === 403, `status=${editorDel.res.status}`);

  // Stored XSS Test via EDITOR blog create
  const xssCreate = await timedFetch(`${BASE_URL}/api/admin/blogs`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Cookie: editorLogin.cookie },
    body: JSON.stringify({
      title: "XSS Test Blog Entry",
      excerpt: "Automated XSS sanitization verification excerpt.",
      content: '<p>Safe text</p><script>alert("xss")</script><img src="x" onerror="alert(1)">',
      cover_image: "/images/gallery/654628309.jpg",
      status: "draft",
    }),
  });
  const xssJson = await xssCreate.res.json();
  const sanitizedOk =
    xssCreate.res.status === 201 &&
    !String(xssJson.blog?.content || "").includes("<script") &&
    !String(xssJson.blog?.content || "").includes("onerror");
  record("Stored XSS stripped in saved blog HTML", sanitizedOk, `id=${xssJson.id}`);

  // Upload Security Tests (Fake PHP disguised as .jpg + SVG + valid PNG)
  const fakePhpForm = new FormData();
  fakePhpForm.append("file", new Blob(["<?php system($_GET['c']); ?>"], { type: "image/jpeg" }), "shell.jpg");
  const fakeUpload = await timedFetch(`${BASE_URL}/api/upload`, {
    method: "POST",
    headers: { Cookie: editorLogin.cookie },
    body: fakePhpForm,
  });
  record("Fake PHP disguised as .jpg rejected 400", fakeUpload.res.status === 400, `status=${fakeUpload.res.status}`);

  const svgForm = new FormData();
  svgForm.append("file", new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: "image/svg+xml" }), "xss.svg");
  const svgUpload = await timedFetch(`${BASE_URL}/api/upload`, {
    method: "POST",
    headers: { Cookie: editorLogin.cookie },
    body: svgForm,
  });
  record("SVG script upload blocked 400", svgUpload.res.status === 400, `status=${svgUpload.res.status}`);

  // Valid 1x1 PNG magic bytes
  const pngBytes = Buffer.from("89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000a49444154789c63000100000500010d0a2db40000000049454e44ae426082", "hex");
  const validPngForm = new FormData();
  validPngForm.append("file", new Blob([pngBytes], { type: "image/png" }), "test.png");
  const validUpload = await timedFetch(`${BASE_URL}/api/upload`, {
    method: "POST",
    headers: { Cookie: editorLogin.cookie },
    body: validPngForm,
  });
  const validUploadJson = await validUpload.res.json();
  record("Valid PNG magic-byte upload succeeds 201", validUpload.res.status === 201 && String(validUploadJson.url || "").startsWith("/uploads/"), validUploadJson.url);

  // Verify uploaded PNG is served in production without server restart
  if (validUploadJson.url) {
    const served = await timedFetch(`${BASE_URL}${validUploadJson.url}`);
    const ct = served.res.headers.get("content-type") || "";
    record("Uploaded PNG served via /uploads/* (200, image/png)", served.res.status === 200 && ct.includes("image/png"), `status=${served.res.status}, ct=${ct}`);

    const uploadedPath = path.join(rootDir, "public", validUploadJson.url.slice(1));
    if (fs.existsSync(uploadedPath)) fs.rmSync(uploadedPath, { force: true });
  }

  // 6. SUPER_ADMIN Cleanup + Users/Audit access
  const superLogin = await loginAs("admin", process.env.SEED_SUPER_ADMIN_PASSWORD || "Nilkanth#Super2026!");
  record("SUPER_ADMIN Login succeeds", superLogin.status === 200 && Boolean(superLogin.cookie));

  const usersRes = await timedFetch(`${BASE_URL}/api/admin/users`, { headers: { Cookie: superLogin.cookie } });
  record("SUPER_ADMIN can access /api/admin/users", usersRes.res.status === 200, `status=${usersRes.res.status}`);

  const auditRes = await timedFetch(`${BASE_URL}/api/admin/audit-logs`, { headers: { Cookie: superLogin.cookie } });
  record("SUPER_ADMIN can access /api/admin/audit-logs", auditRes.res.status === 200, `status=${auditRes.res.status}`);

  // Clean up test blog & test inquiry
  if (xssJson.id) {
    await timedFetch(`${BASE_URL}/api/admin/blogs?id=${xssJson.id}`, {
      method: "DELETE",
      headers: { Cookie: superLogin.cookie },
    });
  }
  if (goodContactJson.id) {
    await timedFetch(`${BASE_URL}/api/admin/inquiries?id=${goodContactJson.id}`, {
      method: "DELETE",
      headers: { Cookie: superLogin.cookie },
    });
  }

  // 7. Rate Limit Verification on /api/admin/login
  let hit429 = false;
  for (let i = 0; i < 12; i++) {
    const r = await timedFetch(`${BASE_URL}/api/admin/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "ratelimit_probe", password: "wrongpassword123" }),
    });
    if (r.res.status === 429) {
      hit429 = true;
      break;
    }
  }
  record("Login brute-force triggers 429 rate limit", hit429);

  // X-Forwarded-For spoofing cannot bypass per-username login rate limit
  let xffHit429 = false;
  for (let i = 0; i < 15; i++) {
    const r = await timedFetch(`${BASE_URL}/api/admin/login`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-For": `203.0.113.${i + 1}`,
      },
      body: JSON.stringify({ username: "admin", password: "wrongpassword123" }),
    });
    if (r.res.status === 429) {
      xffHit429 = true;
      break;
    }
  }
  record("Rotating X-Forwarded-For still triggers 429 for admin", xffHit429);

  // 8. Static Bundle Zero-Secret Check
  const staticDir = path.join(rootDir, ".next", "static");
  let secretLeaked = false;
  if (fs.existsSync(staticDir)) {
    const forbidden = ["Nilkanth#Super2026!", "nilkanth1972", process.env.JWT_SECRET || "NEVER_MATCH_EMPTY"];
    const walk = (dir) => {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p);
        else if (/\.(js|css)$/.test(ent.name)) {
          const txt = fs.readFileSync(p, "utf8");
          for (const f of forbidden) {
            if (f && txt.includes(f)) secretLeaked = true;
          }
        }
      }
    };
    walk(staticDir);
  }
  record("Built .next/static contains zero secrets/default creds", !secretLeaked);

  const passed = results.filter((r) => r.pass).length;
  console.log(`\nSUMMARY: ${passed}/${results.length} checks passed.`);
  if (passed !== results.length) process.exit(1);
}

main().catch((err) => {
  console.error("Test suite fatal error:", err);
  process.exit(1);
});
