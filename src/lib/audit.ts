import "server-only";
import { dbExecute } from "@/lib/db";

export interface AuditEntryInput {
  userId?: number | null;
  actorUsername: string;
  action: string;
  entityType?: string | null;
  entityId?: string | number | null;
  summary: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function recordAuditLog(entry: AuditEntryInput): Promise<void> {
  try {
    await dbExecute(
      `INSERT INTO audit_logs (user_id, actor_username, action, entity_type, entity_id, summary, ip_address, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.userId ?? null,
        entry.actorUsername.slice(0, 80),
        entry.action.slice(0, 80),
        entry.entityType ? entry.entityType.slice(0, 80) : null,
        entry.entityId !== undefined && entry.entityId !== null ? String(entry.entityId).slice(0, 80) : null,
        entry.summary.slice(0, 500),
        entry.ipAddress ? entry.ipAddress.slice(0, 64) : null,
        entry.userAgent ? entry.userAgent.slice(0, 255) : null,
      ]
    );
  } catch (err) {
    console.error("[AuditLogError]", err);
  }
}
