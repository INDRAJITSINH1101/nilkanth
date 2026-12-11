import type { Metadata } from "next";
import Link from "next/link";
import { ClientLogos } from "@/components/shared/ClientLogos";
import { StatsShowcase } from "@/components/shared/StatsShowcase";
import { getSiteSettings, listClients } from "@/server/services/catalog.service";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About Our Firm (Est. 1972)",
  description:
    "Discover the 54+ year heritage of Nilkanth Architects & Construction And Consultancy in Ahmedabad, Gujarat.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  let settings: Awaited<ReturnType<typeof getSiteSettings>> = {};
  let clients: Awaited<ReturnType<typeof listClients>> = [];
  try {
    [settings, clients] = await Promise.all([getSiteSettings(), listClients(true)]);
  } catch {
    // DB-less CI build fallback
  }

  return (
    <>
      <section className="section-padding bg-dark" style={{ textAlign: "center" }}>
        <div className="container" style={{ maxWidth: "820px" }}>
          <span className="section-tag">Established 1972 • Ahmedabad</span>
          <h1 className="section-title" style={{ color: "#fff" }}>
            Over Five Decades of Architectural Leadership
          </h1>
          <p className="section-subtitle" style={{ margin: "0 auto" }}>
            {settings.about_mission ||
              "From bespoke luxury residences to complex commercial towers and industrial PEB facilities, Nilkanth Architects bridges visionary design with disciplined execution."}
          </p>
        </div>
      </section>

      <StatsShowcase
        years={settings.stat_years}
        projects={settings.stat_projects}
        divisions={settings.stat_divisions}
        disciplines={settings.stat_disciplines}
      />

      <section className="section-padding bg-canvas">
        <div className="container">
          <div className="vm-grid">
            <div className="vm-atelier-card" style={{ background: "#fff", color: "var(--text-main)", borderColor: "var(--border-light)" }}>
              <h2 className="vm-atelier-title" style={{ color: "var(--color-blue)" }}>Our Vision</h2>
              <p className="vm-atelier-text" style={{ color: "var(--text-body)" }}>
                To set the gold standard in climate-responsive, Vastu-aligned, and structurally resilient architecture across Gujarat—combining craft, technology, and transparent engineering.
              </p>
            </div>
            <div className="vm-atelier-card">
              <h2 className="vm-atelier-title">Our Mission</h2>
              <p className="vm-atelier-text">
                Deliver every residential, commercial, healthcare, and industrial commission with single-point accountability—eliminating cost overruns, approval delays, and fragmentation.
              </p>
            </div>
          </div>

          <div style={{ textAlign: "center", marginTop: "3rem", display: "flex", justifyContent: "center", gap: "1rem", flexWrap: "wrap" }}>
            <Link prefetch={false} href="/portfolio" className="btn btn-blue" style={{ color: "#fff" }}>
              View Our Portfolio →
            </Link>
            <Link prefetch={false} href="/contact" className="btn btn-outline-dark">
              Visit Ridham Plaza Studio
            </Link>
          </div>
        </div>
      </section>

      <ClientLogos clients={clients} />
    </>
  );
}
