import Image from "next/image";
import Link from "next/link";
import { ClientLogos } from "@/components/shared/ClientLogos";
import { DivisionsShowcase } from "@/components/shared/DivisionsShowcase";
import { FAQAccordion } from "@/components/shared/FAQAccordion";
import { PortfolioShowcase } from "@/components/shared/PortfolioShowcase";
import { ServiceCard } from "@/components/shared/ServiceCard";
import { StatsShowcase } from "@/components/shared/StatsShowcase";
import {
  getSiteSettings,
  listClients,
  listFaqs,
  listProjects,
  listServiceHubs,
  listServices,
} from "@/server/services/catalog.service";

export const revalidate = 300;

const TRUST_FOUNDATIONS = [
  { num: "01", title: "54+ Years Heritage", desc: "Established in 1972 with multi-generational architectural authority in Ahmedabad & Gujarat." },
  { num: "02", title: "Single-Point Turnkey", desc: "Design, civil RCC execution, interiors, and statutory sanctions under one accountable roof." },
  { num: "03", title: "Zero Cost-Overruns", desc: "Transparent BOQ estimation, milestone engineering audits, and disciplined material procurement." },
  { num: "04", title: "GDCR & NBC Compliance", desc: "100% statutory precision across AUDA, AMC, Fire NOC, RERA, and structural safety codes." },
  { num: "05", title: "Vastu & Climate Smart", desc: "Contemporary spatial design balanced with Vastu energy, daylighting, and passive cooling." },
];

const GEO_NODES = [
  { zone: "Nikol & Naroda", focus: "Corporate HQ, Commercial Plazas, & Residential Townships" },
  { zone: "SG Highway & Sindhu Bhavan", focus: "Luxury Corporate Towers, Showrooms & Executive Interiors" },
  { zone: "Bopal & Shela", focus: "Bespoke Luxury Bungalows, Villas & High-Rise Living" },
  { zone: "GIFT City & Gandhinagar", focus: "Institutional Campuses, Commercial Offices & Smart Infrastructure" },
  { zone: "Changodar & Sanand", focus: "Industrial PEB Structures, Warehouses & EPC Facilities" },
];

export default async function HomePage() {
  let settings: Awaited<ReturnType<typeof getSiteSettings>> = {};
  let projects: Awaited<ReturnType<typeof listProjects>>["projects"] = [];
  let services: Awaited<ReturnType<typeof listServices>> = [];
  let hubs: Awaited<ReturnType<typeof listServiceHubs>> = [];
  let clients: Awaited<ReturnType<typeof listClients>> = [];
  let faqs: Awaited<ReturnType<typeof listFaqs>> = [];

  try {
    const [s, projRes, svcs, hubRows, clientRows, faqRows] = await Promise.all([
      getSiteSettings(),
      listProjects(),
      listServices(),
      listServiceHubs(),
      listClients(true),
      listFaqs(),
    ]);
    settings = s;
    projects = projRes.projects;
    services = svcs;
    hubs = hubRows;
    clients = clientRows;
    faqs = faqRows;
  } catch {
    // Allow static prerender during DB-less CI builds; ISR revalidates at runtime
  }

  const featuredProjects = projects.filter((p) => p.is_featured);
  const showcaseProjects = (featuredProjects.length > 0 ? featuredProjects : projects)
    .slice(0, 12)
    .map((p) => ({
      ...p,
      design_philosophy: null,
      structural_highlights: null,
      materials_used: null,
      client_testimonial: null,
      key_features: [],
      gallery_images: p.gallery_images.slice(0, 3),
    }));

  return (
    <>
      {/* Hero Section */}
      <section className="hero-atelier">
        <div
          className="hero-atelier-bg"
          style={{ backgroundImage: "url('/images/gallery/654628309.jpg')" }}
          aria-hidden="true"
        />
        <div className="hero-atelier-overlay" aria-hidden="true" />
        <div className="container hero-atelier-content">
          <div className="hero-atelier-badge">
            <span>EST. 1972 • AHMEDABAD, GUJARAT</span>
          </div>
          <h1 className="hero-atelier-title">
            Architecture.
            <span>Engineering &amp; Turnkey Precision.</span>
          </h1>
          <p className="hero-atelier-desc">
            {settings.hero_subtitle ||
              "Multidisciplinary architectural design, luxury interior architecture, turnkey construction, and AUDA/AMC consultancy delivering iconic landmarks since 1972."}
          </p>
          <div className="hero-atelier-actions">
            <Link prefetch={false} href="/portfolio" className="btn btn-primary" style={{ color: "#fff" }}>
              Explore {projects.length} Landmarks →
            </Link>
            <Link prefetch={false} href="/contact" className="btn btn-outline-light">
              Schedule Studio Consultation
            </Link>
          </div>
        </div>
      </section>

      {/* Stats Ribbon */}
      <StatsShowcase
        years={settings.stat_years}
        projects={settings.stat_projects}
        divisions={settings.stat_divisions}
        disciplines={settings.stat_disciplines}
      />

      {/* Heritage & Studio Overview */}
      <section className="section-padding bg-canvas">
        <div className="container">
          <div className="spotlight-atelier-grid">
            <div>
              <span className="section-tag">Since 1972 • Ridham Plaza, Nikol</span>
              <h2 className="section-title">Going Beyond Imagination in Everything We Build</h2>
              <p style={{ color: "var(--text-body)", lineHeight: 1.8, marginBottom: "1.25rem" }}>
                {settings.about_mission ||
                  "Nilkanth Architects & Construction And Consultancy unites architectural vision, structural engineering, and turnkey delivery across commercial, healthcare, residential, and industrial sectors in Gujarat."}
              </p>
              <div style={{ display: "flex", gap: "1rem", flexWrap: "wrap", marginTop: "1.5rem" }}>
                <Link prefetch={false} href="/about" className="btn btn-blue" style={{ color: "#fff" }}>
                  Our 54-Year Heritage →
                </Link>
                <Link prefetch={false} href="/services" className="btn btn-outline-dark">
                  View All {services.length} Services
                </Link>
              </div>
            </div>
            <div className="spotlight-img-box">
              <Image
                src="/images/gallery/654628309.jpg"
                alt="Nilkanth Architects Landmark Exterior"
                className="spotlight-photo"
                width={800}
                height={600}
                sizes="(max-width: 900px) 100vw, 50vw"
              />
              <div className="spotlight-pill">54+ Years of Trust</div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive 3-Division Showcase */}
      <section className="section-padding bg-white">
        <div className="container">
          <div className="section-header">
            <span className="section-tag">Integrated Practice</span>
            <h2 className="section-title">Core Multidisciplinary Divisions</h2>
            <p className="section-subtitle">
              Seamless collaboration across Architecture, Turnkey Construction, and Advisory/PMC ensures single-point accountability from concept to Building Use (BU) handover.
            </p>
          </div>
          <DivisionsShowcase hubs={hubs} />
        </div>
      </section>

      {/* Portfolio Showcase */}
      <section className="section-padding bg-canvas">
        <div className="container">
          <div className="section-header" style={{ textAlign: "center" }}>
            <span className="section-tag">Curated Works</span>
            <h2 className="section-title">Featured Architectural Landmarks</h2>
            <p className="section-subtitle" style={{ margin: "0 auto" }}>
              Explore luxury bungalows, hospitality venues, hospitals, commercial complexes, and industrial structures across Gujarat.
            </p>
          </div>
          <PortfolioShowcase projects={showcaseProjects} totalCount={projects.length} />
        </div>
      </section>

      {/* 30 Specialized Services Matrix (Sample + Link to Full 30) */}
      <section className="section-padding bg-white">
        <div className="container">
          <div className="section-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "1.5rem" }}>
            <div>
              <span className="section-tag">30 In-House Disciplines</span>
              <h2 className="section-title">Comprehensive Service Spectrum</h2>
              <p className="section-subtitle">
                Every technical capability required for modern real estate, residential, and industrial execution.
              </p>
            </div>
            <Link prefetch={false} href="/services" className="btn btn-outline-dark">
              Explore All {services.length} Services →
            </Link>
          </div>
          <div className="service-ref-grid">
            {services.slice(0, 6).map((svc, idx) => (
              <ServiceCard key={svc.slug} service={svc} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* Interior Spotlight */}
      <section className="section-padding spotlight-atelier">
        <div className="container">
          <div className="spotlight-atelier-grid">
            <div className="spotlight-img-box">
              <Image
                src="/images/resource/interior.jpg"
                alt="Luxury Bespoke Interior Architecture"
                className="spotlight-photo"
                width={800}
                height={600}
                sizes="(max-width: 900px) 100vw, 50vw"
              />
            </div>
            <div>
              <span className="section-tag">Bespoke Studio</span>
              <h2 className="section-title" style={{ color: "#fff" }}>
                Luxury Interior Architecture &amp; Turnkey Fit-Outs
              </h2>
              <ul className="spotlight-bullets">
                <li>Italian stone, custom acoustic paneling &amp; millwork precision</li>
                <li>Hospitality cafes, corporate suites, and ultra-luxury residences</li>
                <li>Integrated MEP, concealed HVAC &amp; architectural lighting design</li>
              </ul>
              <Link prefetch={false} href="/services/interior" className="btn btn-accent" style={{ color: "#fff" }}>
                Explore Interior Studio →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Foundations & Vision */}
      <section className="section-padding bg-dark">
        <div className="container">
          <div className="section-header" style={{ textAlign: "center" }}>
            <span className="section-tag">Why Nilkanth Architects</span>
            <h2 className="section-title" style={{ color: "#fff" }}>5 Foundations of Delivery Trust</h2>
          </div>
          <div className="pillars-atelier-grid" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))" }}>
            {TRUST_FOUNDATIONS.map((f) => (
              <div key={f.num} className="vm-atelier-card" style={{ padding: "1.85rem" }}>
                <div style={{ color: "#fbbf24", fontWeight: 800, fontSize: "1.5rem", marginBottom: "0.5rem" }}>{f.num}</div>
                <h3 style={{ fontSize: "1.2rem", marginBottom: "0.6rem" }}>{f.title}</h3>
                <p style={{ color: "#cbd5e1", fontSize: "0.92rem", lineHeight: 1.65 }}>{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Clients */}
      <ClientLogos clients={clients} />

      {/* Ahmedabad GEO Nodes */}
      <section className="section-padding-sm bg-canvas">
        <div className="container">
          <div className="section-header" style={{ textAlign: "center", marginBottom: "2rem" }}>
            <span className="section-tag">Regional Footprint</span>
            <h2 className="section-title" style={{ fontSize: "2.15rem" }}>Serving Key Ahmedabad &amp; Gujarat Corridors</h2>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))", gap: "1rem" }}>
            {GEO_NODES.map((g) => (
              <div key={g.zone} style={{ background: "#fff", border: "1px solid var(--border-light)", borderRadius: "12px", padding: "1.25rem" }}>
                <strong style={{ color: "var(--color-blue)", display: "block", marginBottom: "0.35rem" }}>📍 {g.zone}</strong>
                <span style={{ color: "var(--text-muted)", fontSize: "0.88rem" }}>{g.focus}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* FAQs */}
      <section className="section-padding bg-white">
        <div className="container">
          <div className="section-header" style={{ textAlign: "center" }}>
            <span className="section-tag">Knowledge Base</span>
            <h2 className="section-title">Frequently Asked Questions</h2>
          </div>
          <FAQAccordion faqs={faqs} />
        </div>
      </section>

      {/* Final CTA */}
      <section className="section-padding-sm bg-dark" style={{ textAlign: "center" }}>
        <div className="container" style={{ maxWidth: "740px" }}>
          <h2 className="section-title" style={{ color: "#fff", fontSize: "2.25rem" }}>
            Ready to Commission Your Next Landmark?
          </h2>
          <p style={{ color: "#cbd5e1", marginBottom: "1.75rem" }}>
            Speak directly with our principal architects and turnkey engineering team in Ahmedabad.
          </p>
          <Link prefetch={false} href="/contact" className="btn btn-primary" style={{ color: "#fff" }}>
            Book a Private Consultation →
          </Link>
        </div>
      </section>
    </>
  );
}
