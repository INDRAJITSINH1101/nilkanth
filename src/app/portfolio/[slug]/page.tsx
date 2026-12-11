import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProjectCard } from "@/components/shared/ProjectCard";
import { ProjectGallerySuite } from "@/components/shared/ProjectGallerySuite";
import { getProjectBySlug, getRelatedProjects, listProjects } from "@/server/services/catalog.service";

export const revalidate = 300;

export async function generateStaticParams() {
  try {
    const { projects } = await listProjects();
    return projects.map((p) => ({ slug: p.slug }));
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
    const project = await getProjectBySlug(slug);
    if (!project) return { title: "Project Not Found" };
    return {
      title: `${project.title} — ${project.location}`,
      description: project.description.slice(0, 160),
      openGraph: {
        title: project.title,
        description: project.description.slice(0, 160),
        images: [{ url: project.image_url }],
      },
      alternates: { canonical: `/portfolio/${project.slug}` },
    };
  } catch {
    return { title: "Project Not Found" };
  }
}

export default async function ProjectCaseStudyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  let project: Awaited<ReturnType<typeof getProjectBySlug>> = null;
  try {
    project = await getProjectBySlug(slug);
  } catch {
    notFound();
  }
  if (!project) notFound();

  let related: Awaited<ReturnType<typeof getRelatedProjects>> = [];
  try {
    related = await getRelatedProjects(project.category, project.id, 3);
  } catch {
    // DB-less CI build fallback
  }

  const specs = [
    { label: "Category", value: project.category_name },
    { label: "Location", value: project.location },
    { label: "Completion Year", value: project.year },
    { label: "Client", value: project.client_name },
    { label: "Built-Up Area", value: project.built_up_area },
    { label: "Scope of Work", value: project.scope_of_work },
  ].filter((s) => Boolean(s.value));

  return (
    <>
      <section className="section-padding-sm bg-dark">
        <div className="container">
          <div style={{ marginBottom: "0.75rem", fontSize: "0.86rem", color: "#cbd5e1" }}>
            <Link prefetch={false} href="/portfolio">Portfolio</Link> /{" "}
            <Link prefetch={false} href={`/portfolio?category=${project.category}`}>{project.category_name}</Link> /{" "}
            <span style={{ color: "#fbbf24" }}>{project.title}</span>
          </div>
          <h1 className="section-title" style={{ color: "#fff" }}>{project.title}</h1>
          <p className="section-subtitle">
            📍 {project.location} • {project.year}
          </p>
        </div>
      </section>

      <section className="section-padding bg-canvas">
        <div className="container">
          <ProjectGallerySuite
            title={project.title}
            coverImage={project.image_url}
            galleryImages={project.gallery_images}
          />

          {project.video_url ? (
            <div style={{ marginTop: "2rem", background: "#0b0f19", borderRadius: "14px", padding: "1rem" }}>
              <strong style={{ color: "#fbbf24", display: "block", marginBottom: "0.65rem" }}>
                Architectural Walkthrough Video
              </strong>
              <video
                src={project.video_url}
                poster={project.image_url}
                controls
                playsInline
                preload="metadata"
                style={{ width: "100%", maxHeight: "520px", borderRadius: "10px", display: "block" }}
              />
            </div>
          ) : null}

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: "2rem",
              marginTop: "2.75rem",
            }}
          >
            <div className="admin-card" style={{ padding: "1.85rem" }}>
              <h2 style={{ fontSize: "1.55rem", marginBottom: "0.9rem", color: "var(--color-blue)" }}>
                Project Brief &amp; Architectural Narrative
              </h2>
              <p style={{ color: "var(--text-body)", lineHeight: 1.8, marginBottom: "1.5rem" }}>
                {project.description}
              </p>

              {project.design_philosophy ? (
                <div style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "1.05rem", color: "var(--color-wood)", marginBottom: "0.35rem" }}>
                    Design Philosophy
                  </h3>
                  <p style={{ color: "var(--text-body)", lineHeight: 1.7 }}>{project.design_philosophy}</p>
                </div>
              ) : null}

              {project.structural_highlights ? (
                <div style={{ marginBottom: "1.25rem" }}>
                  <h3 style={{ fontSize: "1.05rem", color: "var(--color-wood)", marginBottom: "0.35rem" }}>
                    Structural Highlights
                  </h3>
                  <p style={{ color: "var(--text-body)", lineHeight: 1.7 }}>{project.structural_highlights}</p>
                </div>
              ) : null}

              {project.materials_used ? (
                <div>
                  <h3 style={{ fontSize: "1.05rem", color: "var(--color-wood)", marginBottom: "0.35rem" }}>
                    Materials &amp; Finishes
                  </h3>
                  <p style={{ color: "var(--text-body)", lineHeight: 1.7 }}>{project.materials_used}</p>
                </div>
              ) : null}
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem" }}>
              <div className="admin-card" style={{ padding: "1.65rem" }}>
                <h3 style={{ fontSize: "1.2rem", color: "var(--color-blue)", marginBottom: "1rem" }}>
                  Project Specifications
                </h3>
                <div style={{ display: "grid", gap: "0.75rem" }}>
                  {specs.map((s) => (
                    <div
                      key={s.label}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        gap: "1rem",
                        paddingBottom: "0.55rem",
                        borderBottom: "1px solid #ece7df",
                        fontSize: "0.92rem",
                      }}
                    >
                      <span style={{ color: "var(--text-muted)", fontWeight: 600 }}>{s.label}</span>
                      <strong style={{ color: "var(--color-blue)", textAlign: "right" }}>{s.value}</strong>
                    </div>
                  ))}
                </div>
              </div>

              {project.key_features.length > 0 ? (
                <div className="admin-card" style={{ padding: "1.65rem" }}>
                  <h3 style={{ fontSize: "1.2rem", color: "var(--color-blue)", marginBottom: "0.9rem" }}>
                    Key Highlights
                  </h3>
                  <ul style={{ listStyle: "none", display: "grid", gap: "0.55rem" }}>
                    {project.key_features.map((feat) => (
                      <li key={feat} style={{ fontSize: "0.92rem", color: "var(--text-body)" }}>
                        ✦ {feat}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {project.client_testimonial ? (
                <blockquote
                  style={{
                    background: "var(--color-blue-dark)",
                    color: "#fff",
                    borderRadius: "14px",
                    padding: "1.5rem",
                    borderLeft: "4px solid var(--color-orange)",
                    margin: 0,
                    fontStyle: "italic",
                    lineHeight: 1.7,
                  }}
                >
                  “{project.client_testimonial}”
                </blockquote>
              ) : null}

              <Link prefetch={false} href={`/contact?service=${encodeURIComponent(project.category_name)}`} className="btn btn-primary" style={{ color: "#fff" }}>
                Discuss a Similar Project →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="section-padding bg-white">
          <div className="container">
            <h2 className="section-title" style={{ fontSize: "2rem", marginBottom: "2rem" }}>
              Similar Landmarks
            </h2>
            <div className="gallery-grid">
              {related.map((item) => (
                <ProjectCard key={item.id} project={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
