"use client";

import Image from "next/image";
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
  SelectDropdown,
  StatusBadge,
  useToast,
} from "@/components/ui/Primitives";

import {
  EMPTY_PROJECT_FORM,
  PROJECT_CATEGORIES,
  ProjectForm,
  type ProjectFormState,
} from "@/components/admin/ProjectForm";

const CATEGORIES = PROJECT_CATEGORIES;
type FormState = ProjectFormState;
const EMPTY_FORM = EMPTY_PROJECT_FORM;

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
        <SelectDropdown
          id="proj-cat-filter"
          style={{ maxWidth: "240px" }}
          value={categoryFilter}
          options={[
            { value: "all", label: "All Categories" },
            ...CATEGORIES.map((c) => ({ value: c.key, label: c.label })),
          ]}
          onChange={(val) => {
            setCategoryFilter(val);
            setPage(1);
          }}
        />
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
                        <Image
                          src={p.image_url}
                          alt={p.title}
                          width={52}
                          height={38}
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
        <ProjectForm
          form={form}
          setForm={setForm}
          newGalleryUrl={newGalleryUrl}
          setNewGalleryUrl={setNewGalleryUrl}
          uploading={uploading}
          isPending={mutation.isPending}
          onFileUpload={handleFileUpload}
          onSubmit={handleSave}
          onCancel={() => setModalOpen(false)}
        />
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
