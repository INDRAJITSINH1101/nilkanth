import "server-only";
import mysql, { type Pool, type PoolConnection, type RowDataPacket, type ResultSetHeader } from "mysql2/promise";

const globalForDb = globalThis as unknown as {
  __nilkanthMysqlPool?: Pool;
};

function createPool(): Pool {
  return mysql.createPool({
    host: process.env.DB_HOST || "127.0.0.1",
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER || "root",
    password: process.env.DB_PASSWORD || "",
    database: process.env.DB_NAME || "nilkanth_architect",
    waitForConnections: true,
    connectionLimit: 10,
    maxIdle: 5,
    idleTimeout: 60_000,
    queueLimit: 0,
    connectTimeout: 10_000,
    charset: "utf8mb4",
  });
}

export function getPool(): Pool {
  if (!globalForDb.__nilkanthMysqlPool) {
    globalForDb.__nilkanthMysqlPool = createPool();
  }
  return globalForDb.__nilkanthMysqlPool;
}

export async function dbQuery<T extends RowDataPacket[]>(
  sql: string,
  params: unknown[] = []
): Promise<T> {
  const [rows] = await getPool().query<T>({ sql, timeout: 15_000 }, params as never);
  return rows;
}

export async function dbExecute(
  sql: string,
  params: unknown[] = []
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>({ sql, timeout: 15_000 }, params as never);
  return result;
}

export async function withTransaction<T>(
  fn: (conn: PoolConnection) => Promise<T>
): Promise<T> {
  const conn = await getPool().getConnection();
  try {
    await conn.beginTransaction();
    const res = await fn(conn);
    await conn.commit();
    return res;
  } catch (error) {
    await conn.rollback();
    throw error;
  } finally {
    conn.release();
  }
}

export async function pingDatabase(): Promise<boolean> {
  try {
    await getPool().query({ sql: "SELECT 1", timeout: 3000 });
    return true;
  } catch {
    return false;
  }
}
