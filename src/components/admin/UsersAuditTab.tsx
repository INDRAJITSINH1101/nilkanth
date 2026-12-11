"use client";

import { useState } from "react";
import type { AdminRole, SafeUserDTO } from "@/lib/dto";
import {
  useAdminAuditLogs,
  useAdminMutation,
  useAdminUsers,
} from "@/hooks/admin/useAdminQueries";
import { Modal, PaginationBar, PasswordInput, SelectDropdown, StatusBadge, useToast } from "@/components/ui/Primitives";

export function UsersAuditTab({ currentUserId }: { currentUserId: number }) {
  const { notify } = useToast();
  const [logPage, setLogPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<AdminRole>("EDITOR");

  const { data: usersData, isLoading: usersLoading } = useAdminUsers(true);
  const { data: logsData, isLoading: logsLoading } = useAdminAuditLogs(true, logPage);
  const mutation = useAdminMutation(["users", "audit-logs"]);

  function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate(
      {
        url: "/api/admin/users",
        method: "POST",
        body: { username, email, full_name: fullName, password, role },
      },
      {
        onSuccess: () => {
          notify("RBAC user created", "success");
          setModalOpen(false);
          setUsername("");
          setEmail("");
          setFullName("");
          setPassword("");
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  function toggleUserActive(u: SafeUserDTO) {
    mutation.mutate(
      {
        url: "/api/admin/users",
        method: "PUT",
        body: { id: u.id, is_active: !u.is_active },
      },
      {
        onSuccess: () => notify(`Updated ${u.username}`, "success"),
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  function changeUserRole(u: SafeUserDTO, newRole: AdminRole) {
    mutation.mutate(
      {
        url: "/api/admin/users",
        method: "PUT",
        body: { id: u.id, role: newRole },
      },
      {
        onSuccess: () => notify(`Updated role for ${u.username}`, "success"),
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  const users = usersData?.users || [];
  const logs = logsData?.logs || [];

  return (
    <div style={{ display: "grid", gap: "1.5rem" }}>
      <div className="admin-card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
          <div>
            <h2 style={{ fontSize: "1.3rem", margin: 0 }}>RBAC Access Control ({users.length} Accounts)</h2>
            <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>
              Manage SUPER_ADMIN, EDITOR, and VIEWER permissions
            </p>
          </div>
          <button type="button" className="btn btn-primary" style={{ color: "#fff", padding: "0.65rem 1.2rem" }} onClick={() => setModalOpen(true)}>
            + Add Admin User
          </button>
        </div>

        {usersLoading ? (
          <div className="ui-skeleton" style={{ height: 150 }} />
        ) : (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Username</th>
                  <th>Name &amp; Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id}>
                    <td><strong>{u.username}</strong></td>
                    <td>
                      <div>{u.full_name}</div>
                      <span style={{ fontSize: "0.78rem", color: "var(--text-muted)" }}>{u.email}</span>
                    </td>
                    <td>
                      <SelectDropdown
                        compact
                        style={{ width: 165 }}
                        value={u.role}
                        disabled={u.id === currentUserId}
                        options={[
                          { value: "SUPER_ADMIN", label: "SUPER_ADMIN" },
                          { value: "EDITOR", label: "EDITOR" },
                          { value: "VIEWER", label: "VIEWER" },
                        ]}
                        onChange={(val) => changeUserRole(u, val as AdminRole)}
                      />
                    </td>
                    <td>
                      <StatusBadge label={u.is_active ? "Active" : "Disabled"} tone={u.is_active ? "success" : "danger"} />
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-outline-dark"
                        style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem" }}
                        disabled={u.id === currentUserId}
                        onClick={() => toggleUserActive(u)}
                      >
                        {u.is_active ? "Disable" : "Activate"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="admin-card">
        <h2 style={{ fontSize: "1.3rem", marginBottom: "0.35rem" }}>Security Audit Trail</h2>
        <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
          Immutable log of logins, failed sign-ins, uploads, and admin data mutations
        </p>

        {logsLoading ? (
          <div className="ui-skeleton" style={{ height: 220 }} />
        ) : (
          <>
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Actor</th>
                    <th>Action</th>
                    <th>Summary</th>
                    <th>IP</th>
                  </tr>
                </thead>
                <tbody>
                  {logs.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontSize: "0.8rem", whiteSpace: "nowrap" }}>
                        {new Date(l.created_at).toLocaleString()}
                      </td>
                      <td><strong>{l.actor_username}</strong></td>
                      <td>
                        <StatusBadge
                          label={l.action}
                          tone={l.action.includes("FAIL") || l.action.includes("DELETE") ? "danger" : "info"}
                        />
                      </td>
                      <td style={{ fontSize: "0.85rem" }}>{l.summary}</td>
                      <td style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>{l.ip_address || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar page={logPage} total={logsData?.total || 0} limit={25} onPageChange={setLogPage} />
          </>
        )}
      </div>

      <Modal open={modalOpen} title="Create RBAC Admin Account" onClose={() => setModalOpen(false)} maxWidth="480px">
        <form onSubmit={handleCreateUser} style={{ display: "grid", gap: "0.9rem" }}>
          <div>
            <label className="form-label" htmlFor="u-user">Username *</label>
            <input id="u-user" className="form-control" required value={username} onChange={(e) => setUsername(e.target.value)} />
          </div>
          <div>
            <label className="form-label" htmlFor="u-name">Full Name *</label>
            <input id="u-name" className="form-control" required value={fullName} onChange={(e) => setFullName(e.target.value)} />
          </div>
          <div>
            <label className="form-label" htmlFor="u-email">Email *</label>
            <input id="u-email" type="email" className="form-control" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div>
            <label className="form-label" htmlFor="u-pass">Password (min 10 chars) *</label>
            <PasswordInput
              id="u-pass"
              minLength={10}
              required
              autoComplete="new-password"
              placeholder="Minimum 10 characters"
              value={password}
              onChange={setPassword}
            />
          </div>
          <div>
            <label className="form-label" htmlFor="u-role">Role *</label>
            <SelectDropdown
              id="u-role"
              value={role}
              options={[
                { value: "EDITOR", label: "EDITOR (Manage Content & Uploads)" },
                { value: "VIEWER", label: "VIEWER (Read-Only Audit)" },
                { value: "SUPER_ADMIN", label: "SUPER_ADMIN (Full Access)" },
              ]}
              onChange={(val) => setRole(val as AdminRole)}
            />
          </div>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button type="button" className="btn btn-outline-dark" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ color: "#fff" }} disabled={mutation.isPending}>
              {mutation.isPending ? "Creating..." : "Create Account"}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
