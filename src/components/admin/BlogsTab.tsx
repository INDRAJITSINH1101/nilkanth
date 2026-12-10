"use client";

import { useState } from "react";
import type { AdminRole, PublicBlogDTO } from "@/lib/dto";
import { uploadImageFile, useAdminBlogs, useAdminMutation } from "@/hooks/admin/useAdminQueries";
import { ConfirmDialog, EmptyState, Modal, SelectDropdown, StatusBadge, useToast } from "@/components/ui/Primitives";

type BlogForm = {
  id?: number;
  title: string;
  slug: string;
  category: string;
  author: string;
  read_time: string;
  cover_image: string;
  excerpt: string;
  content: string;
  status: "draft" | "published";
};

const EMPTY_BLOG: BlogForm = {
  title: "",
  slug: "",
  category: "Architecture",
  author: "Nilkanth Architects",
  read_time: "5 min read",
  cover_image: "/images/gallery/654628309.jpg",
  excerpt: "",
  content: "<p>Write architectural insight content here...</p>",
  status: "published",
};

export function BlogsTab({ role }: { role: AdminRole }) {
  const { notify } = useToast();
  const canEdit = role === "SUPER_ADMIN" || role === "EDITOR";
  const canDelete = role === "SUPER_ADMIN";

  const { data, isLoading } = useAdminBlogs();
  const mutation = useAdminMutation(["blogs"]);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState<BlogForm>(EMPTY_BLOG);
  const [uploading, setUploading] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<PublicBlogDTO | null>(null);

  function openCreate() {
    setForm(EMPTY_BLOG);
    setModalOpen(true);
  }

  function openEdit(b: PublicBlogDTO) {
    setForm({
      id: b.id,
      title: b.title,
      slug: b.slug,
      category: b.category,
      author: b.author,
      read_time: b.read_time,
      cover_image: b.cover_image,
      excerpt: b.excerpt,
      content: b.content,
      status: b.status,
    });
    setModalOpen(true);
  }

  async function handleCoverUpload(file: File | undefined) {
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadImageFile(file);
      setForm((f) => ({ ...f, cover_image: url }));
      notify("Cover uploaded", "success");
    } catch (e) {
      notify(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setUploading(false);
    }
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    mutation.mutate(
      {
        url: "/api/admin/blogs",
        method: form.id ? "PUT" : "POST",
        body: { ...form, slug: form.slug || undefined },
      },
      {
        onSuccess: () => {
          notify(form.id ? "Article updated" : "Article published", "success");
          setModalOpen(false);
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  function handleDelete() {
    if (!deleteTarget) return;
    mutation.mutate(
      { url: `/api/admin/blogs?id=${deleteTarget.id}`, method: "DELETE" },
      {
        onSuccess: () => {
          notify("Article deleted", "success");
          setDeleteTarget(null);
        },
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  const blogs = data?.blogs || [];

  return (
    <div className="admin-card">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", flexWrap: "wrap", marginBottom: "1.25rem" }}>
        <div>
          <h2 style={{ fontSize: "1.3rem", margin: 0 }}>Architectural Insights &amp; Blogs ({blogs.length})</h2>
          <p style={{ margin: 0, fontSize: "0.86rem", color: "var(--text-muted)" }}>
            HTML content is automatically sanitized on save &amp; render (XSS-safe)
          </p>
        </div>
        {canEdit ? (
          <button type="button" className="btn btn-primary" style={{ color: "#fff", padding: "0.65rem 1.2rem" }} onClick={openCreate}>
            + Write Article
          </button>
        ) : null}
      </div>

      {isLoading ? (
        <div className="ui-skeleton" style={{ height: 180 }} />
      ) : blogs.length === 0 ? (
        <EmptyState title="No articles yet" description="Create architectural insights or GDCR guides." />
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Category</th>
                <th>Status</th>
                <th>Read Time</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {blogs.map((b) => (
                <tr key={b.id}>
                  <td>
                    <strong style={{ display: "block", color: "var(--color-blue)" }}>{b.title}</strong>
                    <span style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>/blog/{b.slug}</span>
                  </td>
                  <td>{b.category}</td>
                  <td><StatusBadge label={b.status} tone={b.status === "published" ? "success" : "warning"} /></td>
                  <td>{b.read_time}</td>
                  <td>
                    <div style={{ display: "flex", gap: "0.45rem" }}>
                      {canEdit ? (
                        <button type="button" className="btn btn-outline-dark" style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem" }} onClick={() => openEdit(b)}>
                          Edit
                        </button>
                      ) : null}
                      {canDelete ? (
                        <button type="button" className="btn btn-primary" style={{ padding: "0.35rem 0.7rem", fontSize: "0.76rem", color: "#fff" }} onClick={() => setDeleteTarget(b)}>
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

      <Modal open={modalOpen} title={form.id ? "Edit Article" : "New Blog Article"} onClose={() => setModalOpen(false)} maxWidth="840px">
        <form onSubmit={handleSave} style={{ display: "grid", gap: "0.95rem" }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
            <div>
              <label className="form-label" htmlFor="b-title">Article Title *</label>
              <input id="b-title" className="form-control" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="b-slug">Slug (auto if blank)</label>
              <input id="b-slug" className="form-control" value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="b-cat">Category *</label>
              <input id="b-cat" className="form-control" required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="b-status">Status *</label>
              <SelectDropdown
                id="b-status"
                value={form.status}
                options={[
                  { value: "published", label: "Published (Live)" },
                  { value: "draft", label: "Draft (Hidden)" },
                ]}
                onChange={(val) => setForm({ ...form, status: val as "draft" | "published" })}
              />
            </div>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: "0.85rem" }}>
            <div>
              <label className="form-label" htmlFor="b-cover">Cover Image URL</label>
              <input id="b-cover" className="form-control" value={form.cover_image} onChange={(e) => setForm({ ...form, cover_image: e.target.value })} />
              <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ marginTop: "0.4rem", fontSize: "0.82rem" }} onChange={(e) => handleCoverUpload(e.target.files?.[0])} disabled={uploading} />
            </div>
            <div>
              <label className="form-label" htmlFor="b-author">Author</label>
              <input id="b-author" className="form-control" value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} />
            </div>
            <div>
              <label className="form-label" htmlFor="b-read">Read Time</label>
              <input id="b-read" className="form-control" value={form.read_time} onChange={(e) => setForm({ ...form, read_time: e.target.value })} />
            </div>
          </div>

          <div>
            <label className="form-label" htmlFor="b-ex">Summary Excerpt *</label>
            <textarea id="b-ex" className="form-control" style={{ minHeight: 75 }} required value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} />
          </div>

          <div>
            <label className="form-label" htmlFor="b-html">Article HTML Body *</label>
            <textarea id="b-html" className="form-control" style={{ minHeight: 190, fontFamily: "monospace", fontSize: "0.86rem" }} required value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} />
          </div>

          <div style={{ display: "flex", justifyContent: "flex-end", gap: "0.75rem" }}>
            <button type="button" className="btn btn-outline-dark" onClick={() => setModalOpen(false)}>Cancel</button>
            <button type="submit" className="btn btn-primary" style={{ color: "#fff" }} disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : form.id ? "Update Article" : "Save Article"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Article"
        message={`Delete "${deleteTarget?.title}" permanently?`}
        isPending={mutation.isPending}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
