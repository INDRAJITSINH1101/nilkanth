"use client";

import { useEffect, useState } from "react";
import type { AdminRole } from "@/lib/dto";
import { useAdminMutation, useAdminSettings } from "@/hooks/admin/useAdminQueries";
import { useToast } from "@/components/ui/Primitives";

const FIELDS = [
  { key: "hero_title", label: "Hero Headline", type: "text" },
  { key: "hero_subtitle", label: "Hero Subtitle", type: "textarea" },
  { key: "stat_years", label: "Stat: Years Experience", type: "text" },
  { key: "stat_projects", label: "Stat: Delivered Landmarks", type: "text" },
  { key: "stat_divisions", label: "Stat: Divisions", type: "text" },
  { key: "stat_disciplines", label: "Stat: Disciplines", type: "text" },
  { key: "contact_phone", label: "Contact Phone Display", type: "text" },
  { key: "contact_phone_raw", label: "Contact Phone Dial Link (+91...)", type: "text" },
  { key: "contact_email", label: "Official Contact Email", type: "text" },
  { key: "contact_hours", label: "Studio Opening Hours", type: "text" },
  { key: "whatsapp_url", label: "WhatsApp HTTPS Link", type: "text" },
  { key: "contact_address", label: "Studio Address", type: "textarea" },
  { key: "about_mission", label: "About / Mission Statement", type: "textarea" },
];

export function ContentTab({ role }: { role: AdminRole }) {
  const { notify } = useToast();
  const canEdit = role === "SUPER_ADMIN" || role === "EDITOR";
  const { data, isLoading } = useAdminSettings();
  const mutation = useAdminMutation(["settings"]);
  const [form, setForm] = useState<Record<string, string>>({});

  useEffect(() => {
    if (data?.settings) {
      setForm(data.settings);
    }
  }, [data]);

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const payload: Record<string, string> = {};
    for (const f of FIELDS) {
      if (form[f.key] !== undefined) payload[f.key] = form[f.key];
    }
    mutation.mutate(
      { url: "/api/admin/settings", method: "POST", body: { settings: payload } },
      {
        onSuccess: () => notify("Site settings updated cleanly", "success"),
        onError: (err: Error) => notify(err.message, "error"),
      }
    );
  }

  if (isLoading) return <div className="ui-skeleton" style={{ height: 320 }} />;

  return (
    <div className="admin-card">
      <h2 style={{ fontSize: "1.3rem", marginBottom: "0.35rem" }}>Site Content &amp; Dynamic Settings</h2>
      <p style={{ fontSize: "0.86rem", color: "var(--text-muted)", marginBottom: "1.5rem" }}>
        Updates persist directly to MySQL and refresh Home, About, Header, Footer, and Contact pages.
      </p>

      <form onSubmit={handleSave} style={{ display: "grid", gap: "1rem" }}>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "1rem" }}>
          {FIELDS.map((f) => (
            <div key={f.key} style={f.type === "textarea" ? { gridColumn: "1 / -1" } : undefined}>
              <label className="form-label" htmlFor={`set-${f.key}`}>{f.label}</label>
              {f.type === "textarea" ? (
                <textarea
                  id={`set-${f.key}`}
                  className="form-control"
                  style={{ minHeight: 80 }}
                  disabled={!canEdit}
                  value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              ) : (
                <input
                  id={`set-${f.key}`}
                  className="form-control"
                  disabled={!canEdit}
                  value={form[f.key] || ""}
                  onChange={(e) => setForm({ ...form, [f.key]: e.target.value })}
                />
              )}
            </div>
          ))}
        </div>

        {canEdit ? (
          <div style={{ display: "flex", justifyContent: "flex-end" }}>
            <button type="submit" className="btn btn-primary" style={{ color: "#fff" }} disabled={mutation.isPending}>
              {mutation.isPending ? "Saving..." : "Save Site Settings"}
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
