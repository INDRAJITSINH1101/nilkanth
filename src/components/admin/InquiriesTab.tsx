"use client";

import { useState } from "react";
import type { AdminRole, InquiryDTO } from "@/lib/dto";
import { useAdminInquiries, useAdminMutation } from "@/hooks/admin/useAdminQueries";
import { ConfirmDialog, EmptyState, PaginationBar, StatusBadge, useToast } from "@/components/ui/Primitives";

function csvSafeCell(value: unknown): string {
  let str = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(str)) str = "'" + str;
  return `"${str.replace(/"/g, '""')}"`;
}

export function InquiriesTab({ role }: { role: AdminRole }) {
  const { notify } = useToast();
  const canEdit = role === "SUPER_ADMIN" || role === "EDITOR";
  const canDelete = role === "SUPER_ADMIN";

  const [statusFilter, setStatusFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<InquiryDTO | null>(null);

  const { data, isLoading } = useAdminInquiries({ status: statusFilter, search, page });
  const mutation = useAdminMutation(["inquiries"]);

  const inquiries = data?.inquiries || [];
  const total = data?.total || 0;

  function updateStatus(inq: InquiryDTO, nextStatus: InquiryDTO["status"]) {
    mutation.mutate(
      {
        url: "/api/admin/inquiries",
        method: "PUT",
        body: { id: inq.id, status: nextStatus, notes: inq.notes },
      },
      {
        onSuccess: () => notify(`Inquiry #${inq.id} marked ${nextStatus}`, "success"),
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  function exportCsv() {
    const header = ["ID", "Name", "Phone", "Email", "Service", "Location", "Status", "Message", "Created At"];
    const rows = inquiries.map((i) => [
      csvSafeCell(i.id),
      csvSafeCell(i.full_name),
      csvSafeCell(i.phone),
      csvSafeCell(i.email || ""),
      csvSafeCell(i.service_interest),
      csvSafeCell(i.project_location || ""),
      csvSafeCell(i.status),
      csvSafeCell(i.message),
      csvSafeCell(i.created_at),
    ]);
    const csv = [header.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `nilkanth-inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const toneMap: Record<InquiryDTO["status"], "danger" | "warning" | "info" | "success"> = {
    new: "danger",
    contacted: "info",
    in_progress: "warning",
    closed: "success",
  };

  return (
    <div className="admin-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", margin: 0 }}>Client Inquiries CRM ({total})</h2>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>
            Track project leads, update status, and export formula-safe CSV reports
          </p>
        </div>
        <button type="button" className="btn btn-outline-dark" style={{ padding: "0.6rem 1.05rem", fontSize: "0.8rem" }} onClick={exportCsv} disabled={inquiries.length === 0}>
          Export CSV ↓
        </button>
      </div>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        <input
          type="search"
          className="form-control"
          style={{ maxWidth: "300px", padding: "0.6rem 0.9rem" }}
          placeholder="Search client, phone, service..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="form-control"
          style={{ maxWidth: "200px", padding: "0.6rem 0.9rem" }}
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Statuses</option>
          <option value="new">New</option>
          <option value="contacted">Contacted</option>
          <option value="in_progress">In Progress</option>
          <option value="closed">Closed</option>
        </select>
      </div>

      {isLoading ? (
        <div className="ui-skeleton" style={{ height: 220 }} />
      ) : inquiries.length === 0 ? (
        <EmptyState title="No inquiries found" description="Incoming leads from the Contact page appear here." />
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Client</th>
                  <th>Service &amp; Location</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {inquiries.map((inq) => (
                  <tr key={inq.id}>
                    <td>
                      <strong>{inq.full_name}</strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{inq.phone}</div>
                      {inq.email ? <div style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{inq.email}</div> : null}
                    </td>
                    <td>
                      <strong>{inq.service_interest}</strong>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{inq.project_location || "—"}</div>
                    </td>
                    <td style={{ maxWidth: 280, fontSize: "0.85rem" }}>{inq.message}</td>
                    <td>
                      {canEdit ? (
                        <select
                          className="form-control"
                          style={{ padding: "0.35rem 0.55rem", fontSize: "0.8rem", width: 130 }}
                          value={inq.status}
                          onChange={(e) => updateStatus(inq, e.target.value as InquiryDTO["status"])}
                        >
                          <option value="new">new</option>
                          <option value="contacted">contacted</option>
                          <option value="in_progress">in_progress</option>
                          <option value="closed">closed</option>
                        </select>
                      ) : (
                        <StatusBadge label={inq.status} tone={toneMap[inq.status]} />
                      )}
                    </td>
                    <td>
                      {canDelete ? (
                        <button
                          type="button"
                          className="btn btn-primary"
                          style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem", color: "#fff" }}
                          onClick={() => setDeleteTarget(inq)}
                        >
                          Delete
                        </button>
                      ) : (
                        <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>Read-only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <PaginationBar page={page} total={total} limit={50} onPageChange={setPage} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Inquiry"
        message={`Delete inquiry from "${deleteTarget?.full_name}"?`}
        isPending={mutation.isPending}
        onConfirm={() => {
          if (!deleteTarget) return;
          mutation.mutate(
            { url: `/api/admin/inquiries?id=${deleteTarget.id}`, method: "DELETE" },
            {
              onSuccess: () => {
                notify("Inquiry deleted", "success");
                setDeleteTarget(null);
              },
              onError: (err: Error) => notify(err.message, "error"),
            }
          );
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
