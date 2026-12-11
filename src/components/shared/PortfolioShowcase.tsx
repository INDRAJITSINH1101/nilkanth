"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import type { PublicProjectDTO } from "@/lib/dto";
import { ProjectCard } from "@/components/shared/ProjectCard";

const LightboxModal = dynamic(
  () => import("@/components/shared/LightboxModal").then((m) => m.LightboxModal),
  { ssr: false }
);
const VideoModal = dynamic(
  () => import("@/components/shared/VideoModal").then((m) => m.VideoModal),
  { ssr: false }
);

const CATEGORIES = [
  { key: "all", label: "All Works" },
  { key: "architecture", label: "Architecture" },
  { key: "construction", label: "Construction" },
  { key: "interior", label: "Luxury Interiors" },
  { key: "commercial", label: "Commercial" },
  { key: "consultancy", label: "Consultancy" },
];

export function PortfolioShowcase({
  projects,
  totalCount,
}: {
  projects: PublicProjectDTO[];
  totalCount?: number;
}) {
  const [category, setCategory] = useState("all");
  const [lightboxSlides, setLightboxSlides] = useState<{ src: string; title: string; subtitle?: string }[]>([]);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [videoProject, setVideoProject] = useState<PublicProjectDTO | null>(null);

  const visible =
    category === "all"
      ? projects.slice(0, 9)
      : projects.filter((p) => p.category === category).slice(0, 9);

  return (
    <div>
      <div className="portfolio-filters" role="tablist" aria-label="Filter featured portfolio">
        {CATEGORIES.map((c) => (
          <button
            key={c.key}
            type="button"
            role="tab"
            aria-selected={category === c.key}
            className={`filter-btn ${category === c.key ? "active" : ""}`}
            onClick={() => setCategory(c.key)}
          >
            {c.label}
          </button>
        ))}
      </div>

      <div className="gallery-grid">
        {visible.map((p) => (
          <ProjectCard
            key={p.id}
            project={p}
            onQuickInspect={(item) => {
              const imgs = item.gallery_images.length ? item.gallery_images : [item.image_url];
              setLightboxSlides(
                imgs.map((src) => ({
                  src,
                  title: item.title,
                  subtitle: `${item.category_name} • ${item.location} (${item.year})`,
                }))
              );
              setLightboxOpen(true);
            }}
            onPlayVideo={(item) => setVideoProject(item)}
          />
        ))}
      </div>

      <div style={{ textAlign: "center", marginTop: "3rem" }}>
        <Link prefetch={false} href="/portfolio" className="btn btn-blue" style={{ color: "#fff" }}>
          Explore Complete Portfolio ({totalCount ?? projects.length} Landmarks) →
        </Link>
      </div>

      {lightboxOpen ? (
        <LightboxModal
          open={lightboxOpen}
          slides={lightboxSlides}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}

      {videoProject ? (
        <VideoModal
          open={Boolean(videoProject)}
          title={videoProject.title}
          videoUrl={videoProject.video_url}
          onClose={() => setVideoProject(null)}
        />
      ) : null}
    </div>
  );
}
