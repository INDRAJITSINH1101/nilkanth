"use client";

import { useState } from "react";
import type { AdminRole, PublicProjectDTO } from "@/lib/dto";
import {
  uploadImageFile,
  useAdminMutation,
  useAdminProjects,
} from "@/hooks/admin/useAdminQueries";
import {
  ConfirmDialog,
  EmptyState,
  Modal,
  PaginationBar,
  StatusBadge,
  useToast,
} from "@/components/ui/Primitives";

const CATEGORIES = [
  { key: "architecture", label: "Architecture" },
  { key: "construction", label: "Turnkey Construction" },
  { key: "interior", label: "Luxury Interior" },
  { key: "commercial", label: "Commercial & Corporate" },
  { key: "consultancy", label: "Advisory & PMC" },
];

type FormState = {
  id?: number;
  title: string;
  slug: string;
  category: string;
  location: string;
  year: string;
  image_url: string;
  video_url: string;
  description: string;
  client_name: string;
  built_up_area: string;
  scope_of_work: string;
  design_philosophy: string;
  structural_highlights: string;
  materials_used: string;
  key_features_text: string;
  gallery_images: string[];
  client_testimonial: string;
  is_featured: boolean;
  sort_order: number;
};

const EMPTY_FORM: FormState = {
  title: "",
  slug: "",
  category: "architecture",
  location: "Ahmedabad, Gujarat",
  year: "2025",
  image_url: "",
  video_url: "",
  description: "",
  client_name: "",
  built_up_area: "",
  scope_of_work: "",
  design_philosophy: "",
  structural_highlights: "",
  materials_used: "",
  key_features_text: "",
  gallery_images: [],
  client_testimonial: "",
  is_featured: false,
  sort_order: 0,
};

export function ProjectsTab({ role }: { role: AdminRole }) {
  const { notify } = useToast();
  const canEdit = role === "SUPER_ADMIN" || role === "EDITOR";
  const canDelete = role === "SUPER_ADMIN";

  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [uploading, setUploading] = useState(false);
  const [newGalleryUrl, setNewGalleryUrl] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PublicProjectDTO | null>(null);

  const { data, isLoading } = useAdminProjects({
    category: categoryFilter,
    search,
    page,
    limit: 12,
  });
  const mutation = useAdminMutation(["projects"]);

  function openCreate() {
    setForm(EMPTY_FORM);
    setNewGalleryUrl("");
    setModalOpen(true);
  }

  function openEdit(p: PublicProjectDTO) {
    setForm({
      id: p.id,
      title: p.title,
      slug: p.slug,
      category: p.category,
      location: p.location,
      year: p.year,
      image_url: p.image_url,
      video_url: p.video_url || "",
      description: p.description,
      client_name: p.client_name || "",
      built_up_area: p.built_up_area || "",
      scope_of_work: p.scope_of_work || "",
      design_philosophy: p.design_philosophy || "",
      structural_highlights: p.structural_highlights || "",
      materials_used: p.materials_used || "",
      key_features_text: p.key_features.join("\n"),
      gallery_images: p.gallery_images,
      client_testimonial: p.client_testimonial || "",
      is_featured: p.is_featured,
      sort_order: p.sort_order,
    });
    setNewGalleryUrl("");
    setModalOpen(true);
  }

  async function handleFileUpload(file: File | undefined, target: "cover" | "gallery") {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      if (target === "cover") {
        setForm((f) => ({ ...f, image_url: url }));
      } else {
        setForm((f) => ({ ...f, gallery_images: [...f.gallery_images, url] }));
      }
      notify("Image uploaded securely", "success");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload = {
      id: form.id,
      title: form.title,
      slug: form.slug || undefined,
      category: form.category,
      location: form.location,
      year: form.year,
      image_url: form.image_url,
      video_url: form.video_url || null,
      description: form.description,
      client_name: form.client_name || null,
      built_up_area: form.built_up_area || null,
      scope_of_work: form.scope_of_work || null,
      design_philosophy: form.design_philosophy || null,
      structural_highlights: form.structural_highlights || null,
      materials_used: form.materials_used || null,
      key_features: form.key_features_text
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter(Boolean),
      gallery_images: form.gallery_images,
      client_testimonial: form.client_testimonial || null,
      is_featured: form.is_featured,
      sort_order: Number(form.sort_order || 0),
    };

    mutation.mutate(
      {
        url: "/api/admin/projects",
        method: form.id ? "PUT" : "POST",
        body: payload,
      },
      {
        onSuccess: () => {
          notify(form.id ? "Project updated" : "Project created", "success");
          setModalOpen(false);
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  function handleDelete() {
    if (!deleteTarget) return;
    mutation.mutate(
      { url: `/api/admin/projects?id=${deleteTarget.id}`, method: "DELETE" },
      {
        onSuccess: () => {
          notify("Project deleted", "success");
          setDeleteTarget(null);
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  const projects = data?.projects || [];
  const total = data?.total || 0;

  return (
    <div className="admin-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", margin: 0 }}>Portfolio Projects ({total})</h2>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>
            Manage architectural landmarks, multi-photo galleries, and technical case studies
          </p>
        </div>
        {canEdit ? (
          <button type="button" className="btn btn-primary" style={{ color: "#fff", padding: "0.65rem 1.2rem" }} onClick={openCreate}>
            + Add Project
          </button>
        ) : null}
      </div>

      <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        <input
          type="search"
          className="form-control"
          style={{ maxWidth: "300px", padding: "0.6rem 0.9rem" }}
          placeholder="Search title or location..."
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
        />
        <select
          className="form-control"
          style={{ maxWidth: "220px", padding: "0.6rem 0.9rem" }}
          value={categoryFilter}
          onChange={(e) => {
            setCategoryFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="all">All Categories</option>
          {CATEGORIES.map((c) => (
            <option key={c.key} value={c.key}>{c.label}</option>
          ))}
        </select>
      </div>

      {isLoading ? (
        <div className="ui-skeleton" style={{ height: 240 }} />
      ) : projects.length === 0 ? (
        <EmptyState title="No projects match" description="Try resetting your filters or add a new project." />
      ) : (
        <>
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Project</th>
                  <th>Category</th>
                  <th>Location</th>
                  <th>Year</th>
                  <th>Gallery</th>
                  <th>Featured</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {projects.map((p) => (
                  <tr key={p.id}>
                    <td>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <img
                          src={p.image_url}
                          alt={p.title}
                          style={{ width: 52, height: 38, objectFit: "cover", borderRadius: 6, flexShrink: 0 }}
                        />
                        <div>
                          <strong style={{ display: "block", color: "var(--color-blue)" }}>{p.title}</strong>
                          <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>/portfolio/{p.slug}</span>
                        </div>
                      </div>
                    </td>
                    <td>{p.category_name}</td>
                    <td>{p.location}</td>
                    <td>{p.year}</td>
                    <td>{p.gallery_images.length || 1} photos</td>
                    <td>
                      <StatusBadge label={p.is_featured ? "Featured" : "Standard"} tone={p.is_featured ? "success" : "neutral"} />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "0.45rem" }}>
                        {canEdit ? (
                          <button type="button" className="btn btn-outline-dark" style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem" }} onClick={() => openEdit(p)}>
                            Edit
                          </button>
                        ) : null}
                        {canDelete ? (
                          <button type="button" className="btn btn-primary" style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem", color: "#fff" }} onClick={() => setDeleteTarget(p)}>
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
          <PaginationBar page={page} total={total} limit={12} onPageChange={setPage} />
        </>
      )}

      <Modal open={modalOpen} title={form.id ? `Edit Project: ${form.title}` : "Add New Portfolio Project"} onClose={() => setModalOpen(false)} maxWidth="880px">
        <form onSubmit={handleSave} style={{ display: "grid", gap: "1rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.9rem" }}>
            <div>
              <label className="form-label" htmlFor="p-title">Title *</label>
              <input id="p-title" className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-slug">URL Slug (auto if blank)</label>
              <input id="p-slug" className="form-control" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-cat">Category *</label>
              <select id="p-cat" className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}
              </select>
            </div>
            <div>
              <label className="form-label" htmlFor="p-loc">Location *</label>
              <input id="p-loc" className="form-control" required value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-year">Year *</label>
              <input id="p-year" className="form-control" required value={form.year} onChange={(e) => setForm({ ...form, year: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-sort">Sort Order</label>
              <input id="p-sort" type="number" className="form-control" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.9rem" }}>
            <div>
              <label className="form-label" htmlFor="p-img">Cover Image URL *</label>
              <input id="p-img" className="form-control" required value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ marginTop: "0.4rem", fontSize: "0.82rem" }} onChange={(e) => handleFileUpload(e.target.files?.[0], "cover")} disabled={uploading} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-vid">Video URL (Optional)</label>
              <input id="p-vid" className="form-control" value={form.video_url} onChange={(e) => setForm({ ...form, video_url: e.target.value })} placeholder="/videos/..." />
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="p-desc">Description *</label>
            <textarea id="p-desc" className="form-control" required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "0.9rem" }}>
            <div>
              <label className="form-label" htmlFor="p-client">Client Name</label>
              <input id="p-client" className="form-control" value={form.client_name} onChange={(e) => setForm({ ...form, client_name: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-area">Built-Up Area</label>
              <input id="p-area" className="form-control" value={form.built_up_area} onChange={(e) => setForm({ ...form, built_up_area: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-scope">Scope of Work</label>
              <input id="p-scope" className="form-control" value={form.scope_of_work} onChange={(e) => setForm({ ...form, scope_of_work: e.target.value })} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.9rem" }}>
            <div>
              <label className="form-label" htmlFor="p-phil">Design Philosophy</label>
              <textarea id="p-phil" className="form-control" style={{ minHeight: 80 }} value={form.design_philosophy} onChange={(e) => setForm({ ...form, design_philosophy: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-struct">Structural Highlights</label>
              <textarea id="p-struct" className="form-control" style={{ minHeight: 80 }} value={form.structural_highlights} onChange={(e) => setForm({ ...form, structural_highlights: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-mat">Materials Used</label>
              <textarea id="p-mat" className="form-control" style={{ minHeight: 80 }} value={form.materials_used} onChange={(e) => setForm({ ...form, materials_used: e.target.value })} />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.9rem" }}>
            <div>
              <label className="form-label" htmlFor="p-feat">Key Features (One per line)</label>
              <textarea id="p-feat" className="form-control" style={{ minHeight: 80 }} value={form.key_features_text} onChange={(e) => setForm({ ...form, key_features_text: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="p-test">Client Testimonial</label>
              <textarea id="p-test" className="form-control" style={{ minHeight: 80 }} value={form.client_testimonial} onChange={(e) => setForm({ ...form, client_testimonial: e.target.value })} />
            </div>
          </div>

          <div style={{ background: "#faf8f4", border: "1px solid var(--border-light)", borderRadius: 10, padding: "0.9rem" }}>
            <strong style={{ display: "block", marginBottom: "0.5rem", fontSize: "0.86rem" }}>
              Gallery Photos ({form.gallery_images.length})
            </strong>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", marginBottom: "0.6rem" }}>
              <input
                type="text"
                className="form-control"
                style={{ flex: 1, minWidth: 200, padding: "0.5rem 0.75rem" }}
                placeholder="Paste image path /images/..."
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
              />
              <button
                type="button"
                className="btn btn-outline-dark"
                style={{ padding: "0.5rem 0.9rem", fontSize: "0.78rem" }}
                onClick={() => {
                  if (!newGalleryUrl.trim()) return;
                  setForm((f) => ({ ...f, gallery_images: [...f.gallery_images, newGalleryUrl.trim()] }));
                  setNewGalleryUrl("");
                }}
              >
                + Add URL
              </button>
              <label className="btn btn-outline-wood" style={{ padding: "0.5rem 0.9rem", fontSize: "0.78rem", cursor: "pointer" }}>
                {uploading ? "Uploading..." : "Upload Photo"}
                <input type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => handleFileUpload(e.target.files?.[0], "gallery")} />
              </label>
            </div>
            {form.gallery_images.length > 0 ? (
              <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                {form.gallery_images.map((g, i) => (
                  <div key={`${g}-${i}`} style={{ position: "relative", width: 72, height: 54 }}>
                    <img src={g} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }} />
                    <button
                      type="button"
                      aria-label="Remove gallery photo"
                      onClick={() => setForm((f) => ({ ...f, gallery_images: f.gallery_images.filter((_, idx) => idx !== i) }))}
                      style={{
                        position: "absolute",
                        top: -6,
                        right: -6,
                        width: 20,
                        height: 20,
                        borderRadius: "50%",
                        background: "#b91c1c",
                        color: "#fff",
                        border: "none",
                        fontSize: "0.7rem",
                        cursor: "pointer",
                      }}
                    >
                      ✕
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
          </div>

          <label style={{ display: "flex", alignItems: "center", gap: "0.6rem", fontWeight: 600 }}>
            <input type="checkbox" checked={form.is_featured} onChange={(e) => setForm({ ...form, is_featured: e.target.checked })} />
            Feature this project on Homepage Showcase
          </label>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button type="button" className="btn btn-outline-dark" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ color: "#fff" }} disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : form.id ? "Update Project" : "Create Project"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        message={`Permanently delete "${deleteTarget?.title}"? This action cannot be undone.`}
        isPending={mutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
