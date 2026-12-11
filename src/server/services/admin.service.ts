import "server-only";
import type { RowDataPacket } from "mysql2/promise";
import { dbExecute, dbQuery } from "@/lib/db";
import { hashPassword } from "@/lib/auth";
import {
  toAuditLogDTO,
  toInquiryDTO,
  toSafeUserDTO,
  type AdminRole,
  type AuditLogDTO,
  type InquiryDTO,
  type SafeUserDTO,
} from "@/lib/dto";

export async function createInquiry(input: {
  full_name: string;
  phone: string;
  email?: string;
  service_interest: string;
  project_location?: string;
  message: string;
  ip_address?: string;
}): Promise<number> {
  const res = await dbExecute(
    `INSERT INTO inquiries (full_name, phone, email, service_interest, project_location, message, ip_address)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      input.full_name,
      input.phone,
      input.email || null,
      input.service_interest,
      input.project_location || null,
      input.message,
      input.ip_address || null,
    ]
  );
  return res.insertId;
}

export async function listInquiries(filters: {
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
} = {}): Promise<{ inquiries: InquiryDTO[]; total: number }> {
  const where: string[] = [];
  const params: unknown[] = [];

  if (filters.status && filters.status !== "all") {
    where.push("status = ?");
    params.push(filters.status);
  }
  if (filters.search && filters.search.trim()) {
    const term = `%${filters.search.trim()}%`;
    where.push("(full_name LIKE ? OR phone LIKE ? OR email LIKE ? OR service_interest LIKE ? OR message LIKE ?)");
    params.push(term, term, term, term, term);
  }

  const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";
  const countRows = await dbQuery<RowDataPacket[]>(
    `SELECT COUNT(*) AS total FROM inquiries ${whereSql}`,
    params
  );
  const total = Number(countRows[0]?.total || 0);

  const safeLimit = Math.min(200, Math.max(1, filters.limit || 50));
  const safePage = Math.max(1, filters.page || 1);
  const offset = (safePage - 1) * safeLimit;

  const rows = await dbQuery<RowDataPacket[]>(
    `SELECT * FROM inquiries ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
    [...params, safeLimit, offset]
  );

  return { inquiries: rows.map((r) => toInquiryDTO(r)), total };
}

export async function updateInquiry(
  id: number,
  status: InquiryDTO["status"],
  notes?: string | null
): Promise<InquiryDTO | null> {
  const res = await dbExecute(
    "UPDATE inquiries SET status = ?, notes = ? WHERE id = ?",
    [status, notes ?? null, id]
  );
  if (res.affectedRows === 0) return null;
  const rows = await dbQuery<RowDataPacket[]>("SELECT * FROM inquiries WHERE id = ? LIMIT 1", [id]);
  return rows[0] ? toInquiryDTO(rows[0]) : null;
}

export async function deleteInquiry(id: number): Promise<boolean> {
  const res = await dbExecute("DELETE FROM inquiries WHERE id = ?", [id]);
  return res.affectedRows > 0;
}

export async function listAdminUsers(): Promise<SafeUserDTO[]> {
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT id, username, email, full_name, role, is_active, last_login_at, created_at FROM admin_users ORDER BY id ASC"
  );
  return rows.map((r) => toSafeUserDTO(r));
}

export async function createAdminUser(input: {
  username: string;
  email: string;
  full_name: string;
  password: string;
  role: AdminRole;
}): Promise<SafeUserDTO> {
  const hash = await hashPassword(input.password);
  const res = await dbExecute(
    "INSERT INTO admin_users (username, email, full_name, password_hash, role, is_active) VALUES (?, ?, ?, ?, ?, 1)",
    [input.username, input.email, input.full_name, hash, input.role]
  );
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT id, username, email, full_name, role, is_active, last_login_at, created_at FROM admin_users WHERE id = ? LIMIT 1",
    [res.insertId]
  );
  return toSafeUserDTO(rows[0]);
}

export async function updateAdminUser(
  id: number,
  input: { role?: AdminRole; is_active?: boolean; full_name?: string; password?: string }
): Promise<SafeUserDTO | null> {
  const existing = await dbQuery<RowDataPacket[]>("SELECT * FROM admin_users WHERE id = ? LIMIT 1", [id]);
  if (!existing[0]) return null;

  const newRole = input.role ?? (existing[0].role as AdminRole);
  const newActive = input.is_active !== undefined ? (input.is_active ? 1 : 0) : existing[0].is_active;
  const newName = input.full_name ?? String(existing[0].full_name);

  if (input.password && input.password.trim().length >= 10) {
    const hash = await hashPassword(input.password);
    await dbExecute(
      "UPDATE admin_users SET role = ?, is_active = ?, full_name = ?, password_hash = ?, token_version = token_version + 1 WHERE id = ?",
      [newRole, newActive, newName, hash, id]
    );
  } else if (newActive === 0) {
    await dbExecute(
      "UPDATE admin_users SET role = ?, is_active = ?, full_name = ?, token_version = token_version + 1 WHERE id = ?",
      [newRole, newActive, newName, id]
    );
  } else {
    await dbExecute(
      "UPDATE admin_users SET role = ?, is_active = ?, full_name = ? WHERE id = ?",
      [newRole, newActive, newName, id]
    );
  }

  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT id, username, email, full_name, role, is_active, last_login_at, created_at FROM admin_users WHERE id = ? LIMIT 1",
    [id]
  );
  return rows[0] ? toSafeUserDTO(rows[0]) : null;
}

export async function listAuditLogs(page = 1, limit = 40): Promise<{ logs: AuditLogDTO[]; total: number }> {
  const countRows = await dbQuery<RowDataPacket[]>("SELECT COUNT(*) AS total FROM audit_logs");
  const total = Number(countRows[0]?.total || 0);
  const safeLimit = Math.min(100, Math.max(1, limit));
  const offset = (Math.max(1, page) - 1) * safeLimit;
  const rows = await dbQuery<RowDataPacket[]>(
    "SELECT * FROM audit_logs ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?",
    [safeLimit, offset]
  );
  return { logs: rows.map((r) => toAuditLogDTO(r)), total };
}
