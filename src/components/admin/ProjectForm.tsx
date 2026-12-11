"use client";

import type React from "react";
import { SelectDropdown } from "@/components/ui/Primitives";

export const PROJECT_CATEGORIES = [
  { key: "architecture", label: "Architecture" },
  { key: "construction", label: "Turnkey Construction" },
  { key: "interior", label: "Luxury Interior" },
  { key: "commercial", label: "Commercial & Corporate" },
  { key: "consultancy", label: "Advisory & PMC" },
];

export type ProjectFormState = {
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

export const EMPTY_PROJECT_FORM: ProjectFormState = {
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

export function ProjectForm({
  form,
  setForm,
  newGalleryUrl,
  setNewGalleryUrl,
  uploading,
  isPending,
  onFileUpload,
  onSubmit,
  onCancel,
}: {
  form: ProjectFormState;
  setForm: React.Dispatch<React.SetStateAction<ProjectFormState>>;
  newGalleryUrl: string;
  setNewGalleryUrl: (val: string) => void;
  uploading: boolean;
  isPending: boolean;
  onFileUpload: (file: File | undefined, target: "cover" | "gallery") => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}) {
  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: "1rem" }}>
      <div className="admin-form-grid">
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
          <SelectDropdown
            id="p-cat"
            value={form.category}
            options={PROJECT_CATEGORIES.map((c) => ({ value: c.key, label: c.label }))}
            onChange={(val) => setForm({ ...form, category: val })}
          />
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

      <div className="admin-form-grid">
        <div>
          <label className="form-label" htmlFor="p-img">Cover Image URL *</label>
          <input id="p-img" className="form-control" required value={form.image_url} onChange={(e) => setForm({ ...form, image_url: e.target.value })} />
          <input type="file" accept="image/jpeg,image/png,image/webp,image/gif" style={{ marginTop: "0.4rem", fontSize: "0.82rem" }} onChange={(e) => onFileUpload(e.target.files?.[0], "cover")} disabled={uploading} />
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

      <div className="admin-form-grid">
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

      <div className="admin-form-grid">
        <div>
          <label className="form-label" htmlFor="p-phil">Design Philosophy</label>
          <textarea id="p-phil" className="form-control textarea-sm" value={form.design_philosophy} onChange={(e) => setForm({ ...form, design_philosophy: e.target.value })} />
        </div>
        <div>
          <label className="form-label" htmlFor="p-struct">Structural Highlights</label>
          <textarea id="p-struct" className="form-control textarea-sm" value={form.structural_highlights} onChange={(e) => setForm({ ...form, structural_highlights: e.target.value })} />
        </div>
        <div>
          <label className="form-label" htmlFor="p-mat">Materials Used</label>
          <textarea id="p-mat" className="form-control textarea-sm" value={form.materials_used} onChange={(e) => setForm({ ...form, materials_used: e.target.value })} />
        </div>
      </div>

      <div className="admin-form-grid">
        <div>
          <label className="form-label" htmlFor="p-feat">Key Features (One per line)</label>
          <textarea id="p-feat" className="form-control textarea-sm" value={form.key_features_text} onChange={(e) => setForm({ ...form, key_features_text: e.target.value })} />
        </div>
        <div>
          <label className="form-label" htmlFor="p-test">Client Testimonial</label>
          <textarea id="p-test" className="form-control textarea-sm" value={form.client_testimonial} onChange={(e) => setForm({ ...form, client_testimonial: e.target.value })} />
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
            <input type="file" hidden accept="image/jpeg,image/png,image/webp,image/gif" onChange={(e) => onFileUpload(e.target.files?.[0], "gallery")} />
          </label>
        </div>
        {form.gallery_images.length > 0 ? (
          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
            {form.gallery_images.map((g, i) => (
              <div key={`${g}-${i}`} style={{ position: "relative", width: 72, height: 54 }}>
                {/* Admin gallery preview may hold newly uploaded / blob URLs */}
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
        <button type="button" className="btn btn-outline-dark" onClick={onCancel}>Cancel</button>
        <button type="submit" className="btn btn-primary" style={{ color: "#fff" }} disabled={isPending}>
          {isPending ? "Saving..." : form.id ? "Update Project" : "Create Project"}
        </button>
      </div>
    </form>
  );
}
