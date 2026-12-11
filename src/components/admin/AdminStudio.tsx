"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AdminRole } from "@/lib/dto";
import {
  useAdminBlogs,
  useAdminClients,
  useAdminInquiries,
  useAdminProjects,
} from "@/hooks/admin/useAdminQueries";
import { StatusBadge } from "@/components/ui/Primitives";

const ProjectsTab = dynamic(() => import("@/components/admin/ProjectsTab").then((m) => m.ProjectsTab));
const ClientsTab = dynamic(() => import("@/components/admin/ClientsTab").then((m) => m.ClientsTab));
const BlogsTab = dynamic(() => import("@/components/admin/BlogsTab").then((m) => m.BlogsTab));
const ContentTab = dynamic(() => import("@/components/admin/ContentTab").then((m) => m.ContentTab));
const InquiriesTab = dynamic(() => import("@/components/admin/InquiriesTab").then((m) => m.InquiriesTab));
const UsersAuditTab = dynamic(() => import("@/components/admin/UsersAuditTab").then((m) => m.UsersAuditTab));

type TabKey = "overview" | "projects" | "clients" | "blogs" | "content" | "inquiries" | "security";

export function AdminStudio({
  user,
}: {
  user: { id: number; username: string; fullName: string; role: AdminRole };
}) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabKey>("overview");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const { data: projData } = useAdminProjects({ limit: 5 });
  const { data: clientData } = useAdminClients();
  const { data: blogData } = useAdminBlogs();
  const { data: inqData } = useAdminInquiries({ page: 1 });

  async function handleLogout() {
    await fetch("/api/admin/logout", { method: "POST" });
    router.replace("/admin/login");
    router.refresh();
  }

  const navItems: { key: TabKey; label: string; icon: string; superAdminOnly?: boolean }[] = [
    { key: "overview", label: "Overview", icon: "📊" },
    { key: "projects", label: "Projects", icon: "🏛️" },
    { key: "clients", label: "Clients", icon: "🤝" },
    { key: "blogs", label: "Blogs & Insights", icon: "📝" },
    { key: "content", label: "Site Content", icon: "⚙️" },
    { key: "inquiries", label: "Inquiries CRM", icon: "📩" },
    { key: "security", label: "Users & Audit Logs", icon: "🛡️", superAdminOnly: true },
  ];

  const visibleNav = navItems.filter((n) => !n.superAdminOnly || user.role === "SUPER_ADMIN");
  const inquiries = inqData?.inquiries || [];
  const newCount = inquiries.filter((i) => i.status === "new").length;

  return (
    <div className="admin-shell">
      <div
        className={`admin-drawer-backdrop ${sidebarOpen ? "open" : ""}`}
        onClick={() => setSidebarOpen(false)}
        aria-hidden="true"
      />

      <aside className={`admin-sidebar ${sidebarOpen ? "open" : ""}`} aria-label="Admin Navigation">
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem", padding: "0.35rem 0.5rem 1.25rem", borderBottom: "1px solid rgba(255,255,255,0.12)", marginBottom: "1rem" }}>
          <Image src="/images/logo-official.png" alt="Nilkanth" width={110} height={38} style={{ height: 38, width: "auto", background: "#fff", borderRadius: 6, padding: 3 }} />
          <div>
            <strong style={{ display: "block", fontSize: "1rem" }}>Nilkanth Studio</strong>
            <span style={{ fontSize: "0.7rem", color: "#fbbf24", letterSpacing: "0.08em" }}>ADMIN PORTAL</span>
          </div>
        </div>

        <nav style={{ display: "grid", gap: "0.35rem", flex: 1 }}>
          {visibleNav.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`admin-nav-btn ${activeTab === item.key ? "active" : ""}`}
              onClick={() => {
                setActiveTab(item.key);
                setSidebarOpen(false);
              }}
            >
              <span>{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div style={{ marginTop: "auto", paddingTop: "1rem", borderTop: "1px solid rgba(255,255,255,0.12)", display: "grid", gap: "0.65rem" }}>
          <Link prefetch={false} href="/" target="_blank" className="admin-nav-btn" style={{ color: "#93c5fd" }}>
            ↗ View Live Website
          </Link>
          <button type="button" className="admin-nav-btn" style={{ color: "#fca5a5" }} onClick={handleLogout}>
            ⎋ Sign Out
          </button>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <div style={{ display: "flex", alignItems: "center", gap: "0.85rem" }}>
            <button
              type="button"
              className="admin-mobile-menu-btn"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open admin sidebar"
            >
              ☰
            </button>
            <div>
              <strong style={{ color: "var(--color-blue)", fontSize: "1.05rem" }}>
                {visibleNav.find((n) => n.key === activeTab)?.label || "Dashboard"}
              </strong>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
            <span style={{ fontSize: "0.86rem", color: "var(--text-muted)" }}>
              Signed in as <strong style={{ color: "var(--color-blue)" }}>{user.fullName}</strong>
            </span>
            <StatusBadge
              label={user.role}
              tone={user.role === "SUPER_ADMIN" ? "danger" : user.role === "EDITOR" ? "info" : "neutral"}
            />
          </div>
        </header>

        <div className="admin-content">
          {activeTab === "overview" ? (
            <div style={{ display: "grid", gap: "1.5rem" }}>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))", gap: "1rem" }}>
                <div className="admin-card">
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>Portfolio Projects</span>
                  <div style={{ fontSize: "2rem", fontWeight: 800, color: "var(--color-blue)" }}>{projData?.total ?? "—"}</div>
                </div>
                <div className="admin-card">
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>Clients</span>
                  <div style={{ fontSize: "2rem", fontWeight: 800, color: "var(--color-blue)" }}>{clientData?.clients.length ?? "—"}</div>
                </div>
                <div className="admin-card">
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>Blog Articles</span>
                  <div style={{ fontSize: "2rem", fontWeight: 800, color: "var(--color-blue)" }}>{blogData?.blogs.length ?? "—"}</div>
                </div>
                <div className="admin-card">
                  <span style={{ fontSize: "0.78rem", color: "var(--text-muted)", fontWeight: 700, textTransform: "uppercase" }}>New Inquiries</span>
                  <div style={{ fontSize: "2rem", fontWeight: 800, color: "var(--color-red)" }}>{newCount}</div>
                </div>
              </div>

              <div className="admin-card">
                <h3 style={{ marginBottom: "0.85rem", color: "var(--color-blue)" }}>Recent Client Inquiries</h3>
                {inquiries.length === 0 ? (
                  <p style={{ color: "var(--text-muted)", margin: 0 }}>No inquiries recorded yet.</p>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th>Name</th>
                          <th>Service</th>
                          <th>Phone</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {inquiries.slice(0, 6).map((inq) => (
                          <tr key={inq.id}>
                            <td><strong>{inq.full_name}</strong></td>
                            <td>{inq.service_interest}</td>
                            <td>{inq.phone}</td>
                            <td><StatusBadge label={inq.status} tone={inq.status === "new" ? "danger" : "info"} /></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : null}

          {activeTab === "projects" ? <ProjectsTab role={user.role} /> : null}
          {activeTab === "clients" ? <ClientsTab role={user.role} /> : null}
          {activeTab === "blogs" ? <BlogsTab role={user.role} /> : null}
          {activeTab === "content" ? <ContentTab role={user.role} /> : null}
          {activeTab === "inquiries" ? <InquiriesTab role={user.role} /> : null}
          {activeTab === "security" && user.role === "SUPER_ADMIN" ? (
            <UsersAuditTab currentUserId={user.id} />
          ) : null}
        </div>
      </div>
    </div>
  );
}
