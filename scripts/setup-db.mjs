import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, "..");

function loadEnvLocal() {
  const envPath = path.join(rootDir, ".env.local");
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (!process.env[key]) process.env[key] = val;
  }
}

async function main() {
  const force = process.argv.includes("--force");
  if (process.env.NODE_ENV === "production" && !force) {
    console.error("Refusing to run setup-db in production without --force.");
    process.exit(1);
  }

  loadEnvLocal();

  const required = ["SEED_SUPER_ADMIN_PASSWORD", "SEED_EDITOR_PASSWORD", "SEED_VIEWER_PASSWORD"];
  for (const k of required) {
    const v = process.env[k];
    if (!v || v.length < 12 || v.startsWith("replace-")) {
      console.error(`Missing or weak ${k} (min 12 chars, not the .env.example placeholder).`);
      process.exit(1);
    }
  }

  const dbHost = process.env.DB_HOST || "127.0.0.1";
  const dbPort = Number(process.env.DB_PORT || 3306);
  const dbUser = process.env.DB_USER || "root";
  const dbPassword = process.env.DB_PASSWORD || "";
  const dbName = process.env.DB_NAME || "nilkanth_architect";

  const conn = await mysql.createConnection({
    host: dbHost,
    port: dbPort,
    user: dbUser,
    password: dbPassword,
    multipleStatements: true,
    charset: "utf8mb4",
  });

  try {
    console.log(`Connected to MySQL at ${dbHost}:${dbPort}`);

    const schemaSql = fs.readFileSync(path.join(rootDir, "database", "schema.sql"), "utf8");
    await conn.query(schemaSql);
    console.log("Schema applied cleanly.");

    await conn.query(`USE \`${dbName}\``);

    await conn.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(190) PRIMARY KEY,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    const migrationsDir = path.join(rootDir, "database", "migrations");
    const migrationFiles = fs.existsSync(migrationsDir)
      ? fs.readdirSync(migrationsDir).filter((f) => f.endsWith(".sql")).sort()
      : [];

    // MySQL/MariaDB "already exists" errors: duplicate column / key / table
    const ALREADY_APPLIED = new Set([1060, 1061, 1050]);

    for (const file of migrationFiles) {
      const [[done]] = await conn.query("SELECT COUNT(*) AS c FROM schema_migrations WHERE name = ?", [file]);
      if (Number(done.c) > 0) continue;
      try {
        await conn.query(fs.readFileSync(path.join(migrationsDir, file), "utf8"));
        console.log(`Migration applied: ${file}`);
      } catch (err) {
        if (!ALREADY_APPLIED.has(err.errno)) throw err;
        console.log(`Migration already satisfied by schema: ${file}`);
      }
      await conn.query("INSERT INTO schema_migrations (name) VALUES (?)", [file]);
    }

    const [[{ cnt }]] = await conn.query("SELECT COUNT(*) AS cnt FROM projects");
    if (Number(cnt) > 0 && !process.argv.includes("--reseed")) {
      console.log("Projects table not empty — skipping seed.sql (use --reseed to overwrite).");
    } else {
      const seedSql = fs.readFileSync(path.join(rootDir, "database", "seed.sql"), "utf8");
      await conn.query(seedSql);
      console.log("Core domain seed data applied cleanly.");
    }

    const seedUsers = [
      {
        username: "admin",
        email: "admin@nilkantharchitect.in",
        full_name: "Nilkanth Super Admin",
        password: process.env.SEED_SUPER_ADMIN_PASSWORD,
        role: "SUPER_ADMIN",
      },
      {
        username: "editor",
        email: "editor@nilkantharchitect.in",
        full_name: "Studio Content Editor",
        password: process.env.SEED_EDITOR_PASSWORD,
        role: "EDITOR",
      },
      {
        username: "viewer",
        email: "viewer@nilkantharchitect.in",
        full_name: "Audit & Operations Viewer",
        password: process.env.SEED_VIEWER_PASSWORD,
        role: "VIEWER",
      },
    ];

    for (const u of seedUsers) {
      const hash = await bcrypt.hash(u.password, 12);
      await conn.execute(
        `INSERT INTO admin_users (username, email, full_name, password_hash, role, is_active)
         VALUES (?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE id = id`,
        [u.username, u.email, u.full_name, hash, u.role]
      );
    }
    console.log("RBAC admin_users seeded (3 roles: SUPER_ADMIN, EDITOR, VIEWER).");

    const [counts] = await conn.query(`
      SELECT 'projects' AS tbl, COUNT(*) AS cnt FROM projects
      UNION ALL SELECT 'services', COUNT(*) FROM services
      UNION ALL SELECT 'service_hubs', COUNT(*) FROM service_hubs
      UNION ALL SELECT 'faqs', COUNT(*) FROM faqs
      UNION ALL SELECT 'clients', COUNT(*) FROM clients
      UNION ALL SELECT 'blogs', COUNT(*) FROM blogs
      UNION ALL SELECT 'site_settings', COUNT(*) FROM site_settings
      UNION ALL SELECT 'admin_users', COUNT(*) FROM admin_users
    `);
    console.table(counts);
  } finally {
    await conn.end();
  }
}

main().catch((err) => {
  console.error("DB setup failed:", err.message);
  process.exit(1);
});
