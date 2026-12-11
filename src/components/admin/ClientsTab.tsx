"use client";

import Image from "next/image";

import { useState } from "react";
import type { AdminRole, PublicClientDTO } from "@/lib/dto";
import { uploadImageFile, useAdminClients, useAdminMutation } from "@/hooks/admin/useAdminQueries";
import { ConfirmDialog, EmptyState, Modal, StatusBadge, useToast } from "@/components/ui/Primitives";

type ClientForm = {
  id?: number;
  name: string;
  logo_url: string;
  website_url: string;
  sort_order: number;
  is_active: boolean;
};

const EMPTY: ClientForm = {
  name: "",
  logo_url: "",
  website_url: "",
  sort_order: 0,
  is_active: true,
};

export function ClientsTab({ role }: { role: AdminRole }) {
  const { notify } = useToast();
  const canEdit = role === "SUPER_ADMIN" || role === "EDITOR";
  const canDelete = role === "SUPER_ADMIN";

  const { data, isLoading } = useAdminClients();
  const mutation = useAdminMutation(["clients"]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<ClientForm>(EMPTY);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PublicClientDTO | null>(null);

  function openCreate() {
    setForm(EMPTY);
    setModalOpen(true);
  }

  function openEdit(c: PublicClientDTO) {
    setForm({
      id: c.id,
      name: c.name,
      logo_url: c.logo_url,
      website_url: c.website_url || "",
      sort_order: c.sort_order,
      is_active: c.is_active,
    });
    setModalOpen(true);
  }

  async function handleLogoUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setForm((f) => ({ ...f, logo_url: url }));
      notify("Client logo uploaded", "success");
    } catch (err) {
      notify(err instanceof Error ? err.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate(
      {
        url: "/api/admin/clients",
        method: form.id ? "PUT" : "POST",
        body: {
          id: form.id,
          name: form.name,
          logo_url: form.logo_url,
          website_url: form.website_url || null,
          sort_order: Number(form.sort_order || 0),
          is_active: form.is_active,
        },
      },
      {
        onSuccess: () => {
          notify(form.id ? "Client updated" : "Client added", "success");
          setModalOpen(false);
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  function handleDelete() {
    if (!deleteTarget) return;
    mutation.mutate(
      { url: `/api/admin/clients?id=${deleteTarget.id}`, method: "DELETE" },
      {
        onSuccess: () => {
          notify("Client deleted", "success");
          setDeleteTarget(null);
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  const clients = data?.clients || [];

  return (
    <div className="admin-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", margin: 0 }}>Client Partners ({clients.length})</h2>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>
            Add, edit, reorder, and toggle visibility of institutional client logos
          </p>
        </div>
        {canEdit ? (
          <button type="button" className="btn btn-primary" style={{ color: "#fff", padding: "0.65rem 1.2rem" }} onClick={openCreate}>
            + Add Client
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="ui-skeleton" style={{ height: 180 }} />
      ) : clients.length === 0 ? (
        <EmptyState title="No clients yet" description="Add institutional or commercial client logos." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Logo</th>
                <th>Client Name</th>
                <th>Order</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {clients.map((c) => (
                <tr key={c.id}>
                  <td>
                    <Image src={c.logo_url} alt={c.name} width={100} height={38} style={{ height: 38, width: "auto", maxWidth: 100, objectFit: "contain" }} />
                  </td>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.sort_order}</td>
                  <td><StatusBadge label={c.is_active ? "Active" : "Hidden"} tone={c.is_active ? "success" : "neutral"} /></td>
                  <td>
                    <div style={{ display: "flex", gap: "0.45rem" }}>
                      {canEdit ? (
                        <button type="button" className="btn btn-outline-dark" style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem" }} onClick={() => openEdit(c)}>
                          Edit
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button type="button" className="btn btn-primary" style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem", color: "#fff" }} onClick={() => setDeleteTarget(c)}>
                          Delete
                        </button>
                      ) : null}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title={form.id ? "Edit Client Partner" : "Add Client Partner"} onClose={() => setModalOpen(false)} maxWidth="540px">
        <form onSubmit={handleSave} style={{ display: "grid", gap: "0.95rem" }}>
          <div>
            <label className="form-label" htmlFor="cl-name">Client Name *</label>
            <input id="cl-name" className="form-control" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          </div>
          <div>
            <label className="form-label" htmlFor="cl-logo">Logo URL *</label>
            <input id="cl-logo" className="form-control" required value={form.logo_url} onChange={(e) => setForm({ ...form, logo_url: e.target.value })} />
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ marginTop: "0.4rem", fontSize: "0.82rem" }} onChange={(e) => handleLogoUpload(e.target.files?.[0])} disabled={uploading} />
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 120px", gap: "0.75rem" }}>
            <div>
              <label className="form-label" htmlFor="cl-web">Website URL</label>
              <input id="cl-web" className="form-control" value={form.website_url} onChange={(e) => setForm({ ...form, website_url: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <label className="form-label" htmlFor="cl-sort">Sort Order</label>
              <input id="cl-sort" type="number" className="form-control" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
            </div>
          </div>
          <label style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 600 }}>
            <input type="checkbox" checked={form.is_active} onChange={(e) => setForm({ ...form, is_active: e.target.checked })} />
            Visible on public website
          </label>
          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button type="button" className="btn btn-outline-dark" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ color: "#fff" }} disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : form.id ? "Update Client" : "Add Client"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Client"
        message={`Remove client "${deleteTarget?.name}"?`}
        isPending={mutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
