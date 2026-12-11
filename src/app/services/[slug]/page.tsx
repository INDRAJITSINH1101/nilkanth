import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { ServiceCard } from "@/components/shared/ServiceCard";
import {
  getServiceBySlug,
  getServiceHubBySlug,
  listProjects,
  listServiceHubs,
  listServices,
} from "@/server/services/catalog.service";

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const [hubs, services] = await Promise.all([listServiceHubs(), listServices()]);
    return [
      ...hubs.map((h) => ({ slug: h.slug })),
      ...services.map((s) => ({ slug: s.slug })),
    ];
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  try {
    const hub = await getServiceHubBySlug(slug);
    if (hub) {
      return {
        title: hub.title,
        description: hub.subtitle,
        alternates: { canonical: `/services/${hub.slug}` },
      };
    }
    const svc = await getServiceBySlug(slug);
    if (svc) {
      return {
        title: svc.name,
        description: svc.tagline || svc.standards || svc.description.slice(0, 155),
        alternates: { canonical: `/services/${svc.slug}` },
      };
    }
  } catch {
    // DB-less CI build fallback
  }
  return { title: "Service Not Found" };
}

export default async function ServiceOrHubPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  // 1. Check if slug is one of the 4 Division Hubs (architecture, construction, consultancy, interior)
  let hub: Awaited<ReturnType<typeof getServiceHubBySlug>> = null;
  try {
    hub = await getServiceHubBySlug(slug);
  } catch {
    notFound();
  }
  if (hub) {
    const divisionKey = slug === "interior" ? "architecture" : slug;
    let divServices: Awaited<ReturnType<typeof listServices>> = [];
    let projects: Awaited<ReturnType<typeof listProjects>>["projects"] = [];
    try {
      const [svcs, projRes] = await Promise.all([
        listServices(divisionKey),
        listProjects({ category: slug === "interior" ? "interior" : divisionKey, limit: 6 }),
      ]);
      divServices = svcs;
      projects = projRes.projects;
    } catch {
      // DB-less CI build fallback
    }

    return (
      <>
        <section className="section-padding-sm bg-dark">
          <div className="container">
            <span className="section-tag">{hub.badge}</span>
            <h1 className="section-title" style={{ color: "#fff" }}>{hub.title}</h1>
            <p className="section-subtitle">{hub.subtitle}</p>
          </div>
        </section>

        <section className="section-padding bg-canvas">
          <div className="container">
            <div className="spotlight-atelier-grid">
              <div>
                <h2 className="section-title" style={{ fontSize: "2rem" }}>Division Overview</h2>
                <p style={{ color: "var(--text-body)", lineHeight: 1.8, marginBottom: "1.5rem" }}>
                  {hub.description}
                </p>
                <ul style={{ listStyle: "none", display: "grid", gap: "0.7rem", marginBottom: "2rem" }}>
                  {hub.highlights.map((h) => (
                    <li key={h} style={{ fontWeight: 600, color: "var(--color-blue)" }}>
                      ✦ {h}
                    </li>
                  ))}
                </ul>
                <Link prefetch={false} href={`/contact?service=${encodeURIComponent(hub.title)}`} className="btn btn-primary" style={{ color: "#fff" }}>
                  Consult Division Lead →
                </Link>
              </div>
              <div className="spotlight-img-box">
                <Image
                  src={hub.hero_image}
                  alt={hub.title}
                  className="spotlight-photo"
                  width={800}
                  height={600}
                  sizes="(max-width: 900px) 100vw, 50vw"
                />
              </div>
            </div>
          </div>
        </section>

        <section className="section-padding bg-white">
          <div className="container">
            <h2 className="section-title" style={{ fontSize: "2.1rem", marginBottom: "2rem" }}>
              Specialized Disciplines ({divServices.length})
            </h2>
            <div className="service-ref-grid">
              {divServices.map((s, idx) => (
                <ServiceCard key={s.slug} service={s} index={idx} />
              ))}
            </div>
          </div>
        </section>

        {projects.length > 0 ? (
          <section className="section-padding bg-canvas">
            <div className="container">
              <h2 className="section-title" style={{ fontSize: "2.1rem", marginBottom: "2rem" }}>
                Delivered Projects in This Division
              </h2>
              <div className="gallery-grid">
                {projects.map((p) => (
                  <ProjectCard key={p.id} project={p} />
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </>
    );
  }

  // 2. Otherwise resolve individual specialized service (30 services)
  let service: Awaited<ReturnType<typeof getServiceBySlug>> = null;
  try {
    service = await getServiceBySlug(slug);
  } catch {
    notFound();
  }
  if (!service) notFound();

  let relatedProjects: Awaited<ReturnType<typeof listProjects>>["projects"] = [];
  try {
    const res = await listProjects({ category: service.division, limit: 3 });
    relatedProjects = res.projects;
  } catch {
    // DB-less CI build fallback
  }

  return (
    <>
      <section className="section-padding-sm bg-dark">
        <div className="container">
          <div style={{ marginBottom: "0.85rem", fontSize: "0.86rem", color: "#cbd5e1" }}>
            <Link prefetch={false} href="/services">Services</Link> /{" "}
            <Link prefetch={false} href={`/services/${service.division}`}>{service.division_label}</Link> /{" "}
            <span style={{ color: "#fbbf24" }}>{service.name}</span>
          </div>
          <h1 className="section-title" style={{ color: "#fff" }}>{service.name}</h1>
          <p className="section-subtitle">{service.tagline}</p>
        </div>
      </section>

      <section className="section-padding bg-canvas">
        <div className="container">
          <div className="spotlight-atelier-grid">
            <div>
              <span className="section-tag">{service.division_label}</span>
              <h2 className="section-title" style={{ fontSize: "2rem" }}>Practice Overview</h2>
              <p style={{ color: "var(--text-body)", lineHeight: 1.8, marginBottom: "1.75rem" }}>
                {service.description}
              </p>

              {service.capabilities.length > 0 ? (
                <div style={{ marginBottom: "1.75rem" }}>
                  <h3 style={{ marginBottom: "0.75rem", color: "var(--color-blue)" }}>Key Capabilities</h3>
                  <ul style={{ listStyle: "none", display: "grid", gap: "0.55rem" }}>
                    {service.capabilities.map((cap) => (
                      <li key={cap} style={{ color: "var(--text-body)", fontWeight: 500 }}>
                        ▸ {cap}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              <Link prefetch={false} href={`/contact?service=${encodeURIComponent(service.name)}`} className="btn btn-primary" style={{ color: "#fff" }}>
                Inquire About {service.name} →
              </Link>
            </div>

            <div className="spotlight-img-box">
              <Image
                src={service.hero_image}
                alt={service.name}
                className="spotlight-photo"
                width={800}
                height={600}
                sizes="(max-width: 900px) 100vw, 50vw"
              />
            </div>
          </div>

          {service.deliverables.length > 0 || service.workflow.length > 0 ? (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: "2rem", marginTop: "3.5rem" }}>
              {service.deliverables.length > 0 ? (
                <div className="admin-card">
                  <h3 style={{ marginBottom: "1rem", color: "var(--color-blue)" }}>Project Deliverables</h3>
                  <ul style={{ listStyle: "none", display: "grid", gap: "0.65rem" }}>
                    {service.deliverables.map((d) => (
                      <li key={d} style={{ fontSize: "0.94rem", color: "var(--text-body)" }}>
                        ✓ {d}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {service.workflow.length > 0 ? (
                <div className="admin-card">
                  <h3 style={{ marginBottom: "1rem", color: "var(--color-blue)" }}>Execution Workflow</h3>
                  <div style={{ display: "grid", gap: "0.85rem" }}>
                    {service.workflow.map((w) => (
                      <div key={w.step} style={{ borderLeft: "3px solid var(--color-orange)", paddingLeft: "0.85rem" }}>
                        <strong style={{ color: "var(--color-blue)", display: "block" }}>
                          {w.step}. {w.title}
                        </strong>
                        <span style={{ fontSize: "0.88rem", color: "var(--text-muted)" }}>{w.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}

          {service.geoAhmedabad ? (
            <div style={{ marginTop: "2.5rem", background: "#fff", border: "1px solid var(--color-wood-border)", borderRadius: "14px", padding: "1.5rem" }}>
              <strong style={{ color: "var(--color-wood)", display: "block", marginBottom: "0.4rem" }}>
                Ahmedabad &amp; Gujarat Regional Context
              </strong>
              <p style={{ margin: 0, color: "var(--text-body)" }}>{service.geoAhmedabad}</p>
            </div>
          ) : null}
        </div>
      </section>

      {relatedProjects.length > 0 ? (
        <section className="section-padding bg-white">
          <div className="container">
            <h2 className="section-title" style={{ fontSize: "2rem", marginBottom: "2rem" }}>
              Related Showcase Projects
            </h2>
            <div className="gallery-grid">
              {relatedProjects.map((p) => (
                <ProjectCard key={p.id} project={p} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
