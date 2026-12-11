"use client";

import Image from "next/image";
import Link from "next/link";
import type { PublicProjectDTO } from "@/lib/dto";

export function ProjectCard({
  project,
  onQuickInspect,
  onPlayVideo,
}: {
  project: PublicProjectDTO;
  onQuickInspect?: (project: PublicProjectDTO) => void;
  onPlayVideo?: (project: PublicProjectDTO) => void;
}) {
  return (
    <article className="gallery-card">
      <div
        className="gallery-thumb-wrap"
        onClick={() => onQuickInspect?.(project)}
        role={onQuickInspect ? "button" : undefined}
        tabIndex={onQuickInspect ? 0 : undefined}
        onKeyDown={(e) => {
          if (onQuickInspect && (e.key === "Enter" || e.key === " ")) {
            e.preventDefault();
            onQuickInspect(project);
          }
        }}
        aria-label={onQuickInspect ? `Quick preview ${project.title}` : undefined}
      >
        <Image
          src={project.image_url}
          alt={`${project.title} — ${project.location}`}
          className="gallery-thumb"
          width={640}
          height={420}
          sizes="(max-width: 768px) 100vw, 33vw"
        />
        <div className="gallery-overlay">
          <span className="gallery-zoom-icon" aria-hidden="true">
            {project.video_url ? "▶" : "⊕"}
          </span>
        </div>
      </div>
      <div className="gallery-info">
        <div className="gallery-meta">
          <span>{project.category_name}</span>
          <span>{project.year}</span>
        </div>
        <h3 className="gallery-title">
          <Link prefetch={false} href={`/portfolio/${project.slug}`}>{project.title}</Link>
        </h3>
        <p className="gallery-desc" style={{ marginBottom: "0.85rem" }}>
          {project.description.length > 135
            ? project.description.slice(0, 132) + "..."
            : project.description}
        </p>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "0.75rem", flexWrap: "wrap" }}>
          <span style={{ fontSize: "0.82rem", color: "var(--text-muted)", fontWeight: 600 }}>
            📍 {project.location}
          </span>
          <div style={{ display: "flex", gap: "0.5rem" }}>
            {project.video_url && onPlayVideo ? (
              <button
                type="button"
                className="btn-outline-wood"
                style={{ padding: "0.35rem 0.7rem", borderRadius: "6px", fontSize: "0.75rem", fontWeight: 700, cursor: "pointer" }}
                onClick={() => onPlayVideo(project)}
              >
                ▶ Video
              </button>
            ) : null}
            <Link prefetch={false}
              href={`/portfolio/${project.slug}`}
              style={{
                fontSize: "0.8rem",
                fontWeight: 700,
                color: "var(--color-red)",
              }}
            >
              Case Study →
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
